'use strict'

const API_BASE = process.env.DAFZZ_GETDOWN_URL || 'http://127.0.0.1:3010'
const MAX_BYTES = 100 * 1024 * 1024
const JOB_TIMEOUT_MS = 30 * 60 * 1000
const POLL_INTERVAL_MS = 1000

function extractVideoId(input) {
  const value = String(input || '').trim()
  const match = value.match(/(?:youtu\\.be\\/|youtube(?:-nocookie)?\\.com\\/(?:watch\\?.*?v=|shorts\\/|embed\\/|live\\/))([A-Za-z0-9_-]{11})/)
  if (match) return match[1]
  if (/^[A-Za-z0-9_-]{11}$/.test(value)) return value
  throw new Error('Tautan YouTube tidak valid.')
}

function safeTitle(value, fallback) {
  const title = String(value || fallback || 'YouTube')
    .replace(/[\\/:*?"<>|\\u0000-\\u001f]/g, ' ')
    .replace(/\\s+/g, ' ')
    .trim()
    .slice(0, 120)
  return title || fallback || 'YouTube'
}

async function readJson(response, label) {
  const raw = await response.text()
  let data
  try {
    data = JSON.parse(raw)
  } catch {
    throw new Error(label + ': respons server bukan JSON (HTTP ' + response.status + ').')
  }
  if (!response.ok) {
    throw new Error(label + ': ' + String(data?.error || data?.message || ('HTTP ' + response.status)).slice(0, 220))
  }
  return data
}

async function downloadGetDownVideo(input) {
  const videoId = extractVideoId(input)
  const youtubeUrl = 'https://www.youtube.com/watch?v=' + videoId
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), JOB_TIMEOUT_MS)

  try {
    const createResponse = await fetch(API_BASE + '/api/jobs', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        url: youtubeUrl,
        format: 'mp4',
        quality: 'best',
        title: 'YouTube-' + videoId
      }),
      signal: controller.signal
    })
    const created = await readJson(createResponse, 'GetDown')
    const id = created?.job?.id
    if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
      throw new Error('GetDown tidak mengembalikan ID job yang valid.')
    }

    const startedAt = Date.now()
    let job = created.job
    while (job.status !== 'completed') {
      if (job.status === 'failed' || job.status === 'cancelled') {
        throw new Error(String(job.error || 'GetDown gagal memproses video.').slice(0, 220))
      }
      if (Date.now() - startedAt > JOB_TIMEOUT_MS) {
        await fetch(API_BASE + '/api/jobs/' + id, { method: 'DELETE' }).catch(() => {})
        throw new Error('Unduhan GetDown melewati batas waktu 30 menit.')
      }
      await new Promise(resolve => setTimeout(resolve, POLL_INTERVAL_MS))
      const statusResponse = await fetch(API_BASE + '/api/jobs/' + id, {
        headers: { accept: 'application/json' },
        signal: controller.signal
      })
      const statusData = await readJson(statusResponse, 'Status GetDown')
      job = statusData?.job
      if (!job) throw new Error('GetDown tidak mengembalikan status job.')
    }

    const filePath = job.fileUrl
    if (typeof filePath !== 'string' || !/^\\/api\\/jobs\\/[0-9a-f-]{36}\\/file$/i.test(filePath)) {
      throw new Error('GetDown tidak memberikan lokasi file yang valid.')
    }
    const fileResponse = await fetch(API_BASE + filePath, {
      headers: { accept: 'video/mp4, application/octet-stream' },
      signal: controller.signal
    })
    if (!fileResponse.ok) {
      throw new Error('Gagal mengambil file GetDown (HTTP ' + fileResponse.status + ').')
    }
    const contentType = String(fileResponse.headers.get('content-type') || '').toLowerCase()
    const buffer = Buffer.from(await fileResponse.arrayBuffer())
    if (!buffer.length) throw new Error('GetDown mengembalikan file kosong.')
    if (buffer.length > MAX_BYTES) throw new Error('Video melebihi batas pengiriman DAFZZ sebesar 100 MB.')
    if (!contentType.includes('video/') && buffer.toString('ascii', 4, 8) !== 'ftyp') {
      throw new Error('File GetDown bukan video MP4 yang valid.')
    }

    const title = safeTitle(job.fileName, 'YouTube-' + videoId).replace(/\\.mp4$/i, '')
    return {
      buffer,
      title,
      filename: title + '.mp4',
      videoId
    }
  } catch (error) {
    if (error?.name === 'AbortError') throw new Error('Koneksi ke GetDown timeout setelah 30 menit.')
    throw error
  } finally {
    clearTimeout(timer)
  }
}

module.exports = { downloadGetDownVideo, extractVideoId }
