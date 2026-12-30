'use strict'

const axios = require('axios')
const crypto = require('node:crypto')

const API_BASE = 'https://youtube-download-flashdata.p.rapidapi.com'
const API_HOST = 'youtube-download-flashdata.p.rapidapi.com'
const MAX_BYTES = 50 * 1000 * 1000
const REQUEST_TIMEOUT = 30000
const DOWNLOAD_TIMEOUT = 120000

function extractVideoId(input) {
  const value = String(input || '').trim()
  const match = value.match(/(?:youtu\\.be\\/|youtube(?:-nocookie)?\\.com\\/(?:watch\\?.*?v=|shorts\\/|embed\\/|live\\/))([A-Za-z0-9_-]{11})/)
  if (match) return match[1]
  if (/^[A-Za-z0-9_-]{11}$/.test(value)) return value
  throw new Error('Tautan YouTube tidak valid.')
}

function getPayload(response) {
  const data = response?.data
  if (data && typeof data === 'object' && data.data && typeof data.data === 'object') {
    return { ...data, ...data.data }
  }
  return data || {}
}

function getErrorMessage(data, fallback) {
  const payload = getPayload({ data })
  const detail = payload.message || payload.error_description || payload.error || payload.detail
  if (typeof detail === 'string') return detail.slice(0, 220)
  if (detail && typeof detail === 'object') return String(detail.message || JSON.stringify(detail)).slice(0, 220)
  return fallback
}

function apiUrl(path) {
  const url = new URL(path, API_BASE)
  if (url.origin !== API_BASE) throw new Error('FlashData memberikan alamat API yang tidak valid.')
  return url.toString()
}

function apiHeaders(apiKey, extra = {}) {
  return {
    'X-RapidAPI-Key': apiKey,
    'X-RapidAPI-Host': API_HOST,
    Accept: 'application/json',
    ...extra
  }
}

function retryDelay(response, attempt) {
  const raw = response?.headers?.['retry-after']
  const seconds = Number(raw)
  if (Number.isFinite(seconds) && seconds > 0) return Math.min(seconds * 1000, 10000)
  return Math.min(1500 + attempt * 500, 5000)
}

async function downloadFlashDataVideo(input) {
  const apiKey = String(process.env.FLASHDATA_RAPIDAPI_KEY || process.env.RAPIDAPI_KEY || '').trim()
  if (!apiKey) {
    throw new Error('FLASHDATA_RAPIDAPI_KEY belum diisi pada Environment Pterodactyl.')
  }

  const videoId = extractVideoId(input)
  const youtubeUrl = 'https://www.youtube.com/watch?v=' + videoId
  const headers = apiHeaders(apiKey, {
    'Content-Type': 'application/json',
    'Idempotency-Key': crypto.randomUUID()
  })

  let created
  try {
    const response = await axios.post(
      apiUrl('/rapidapi/youtube-download/jobs'),
      { url: youtubeUrl, quality: '1080' },
      { headers, timeout: REQUEST_TIMEOUT, maxContentLength: 1024 * 1024 }
    )
    created = getPayload(response)
  } catch (error) {
    const body = error.response?.data
    throw new Error('FlashData gagal membuat tugas: ' +
      (body ? getErrorMessage(body, 'HTTP ' + error.response.status) : error.message))
  }

  const jobId = created.id || created.job_id || created.jobId
  if (!jobId) {
    throw new Error(getErrorMessage(created, 'FlashData tidak mengembalikan ID tugas.'))
  }

  const statusPath = created.links?.status || created.status_url ||
    '/rapidapi/youtube-download/jobs/' + encodeURIComponent(jobId)
  const filePath = created.links?.file || created.file_url ||
    '/rapidapi/youtube-download/jobs/' + encodeURIComponent(jobId) + '/file'

  let statusData = created
  let completed = /^(completed|complete|done|success|succeeded)$/i.test(String(statusData.status || ''))
  let failed = /^(failed|error|expired|cancelled|canceled)$/i.test(String(statusData.status || ''))

  for (let attempt = 0; !completed && !failed && attempt < 90; attempt++) {
    await new Promise(resolve => setTimeout(resolve, retryDelay(null, attempt)))
    let response
    try {
      response = await axios.get(apiUrl(statusPath), {
        headers: apiHeaders(apiKey),
        timeout: REQUEST_TIMEOUT,
        maxContentLength: 1024 * 1024
      })
    } catch (error) {
      const body = error.response?.data
      throw new Error('FlashData gagal memeriksa status: ' +
        (body ? getErrorMessage(body, 'HTTP ' + error.response.status) : error.message))
    }

    statusData = getPayload(response)
    const status = String(statusData.status || statusData.job?.status || '').toLowerCase()
    completed = ['completed', 'complete', 'done', 'success', 'succeeded'].includes(status)
    failed = ['failed', 'error', 'expired', 'cancelled', 'canceled'].includes(status)
    if (failed) {
      throw new Error('FlashData: ' + getErrorMessage(statusData, 'Tugas unduhan gagal.'))
    }
  }

  if (!completed) throw new Error('FlashData: proses unduhan melewati batas waktu (90 pemeriksaan).')

  let fileData
  try {
    const response = await axios.get(apiUrl(filePath), {
      headers: apiHeaders(apiKey),
      timeout: REQUEST_TIMEOUT,
      maxContentLength: 1024 * 1024
    })
    fileData = getPayload(response)
  } catch (error) {
    const body = error.response?.data
    throw new Error('FlashData gagal mengambil tautan file: ' +
      (body ? getErrorMessage(body, 'HTTP ' + error.response.status) : error.message))
  }

  const downloadUrl = fileData.download_url || fileData.downloadUrl ||
    fileData.file?.download_url || fileData.result?.download_url
  if (!downloadUrl) {
    throw new Error(getErrorMessage(fileData, 'FlashData tidak memberikan tautan MP4.'))
  }

  let parsedDownloadUrl
  try {
    parsedDownloadUrl = new URL(downloadUrl)
  } catch {
    throw new Error('FlashData memberikan tautan unduhan yang tidak valid.')
  }
  if (!['https:', 'http:'].includes(parsedDownloadUrl.protocol)) {
    throw new Error('Protokol tautan unduhan FlashData tidak didukung.')
  }

  let fileResponse
  try {
    // Signed storage URL: do not forward RapidAPI credentials to the file host.
    fileResponse = await axios.get(parsedDownloadUrl.toString(), {
      responseType: 'arraybuffer',
      headers: { 'User-Agent': 'DAFZZ-BOT/2.1' },
      timeout: DOWNLOAD_TIMEOUT,
      maxContentLength: MAX_BYTES,
      maxBodyLength: MAX_BYTES
    })
  } catch (error) {
    if (error.response?.status === 413 || error.message?.includes('maxContentLength')) {
      throw new Error('Ukuran video melebihi batas gratis FlashData (50 MB).')
    }
    throw new Error('Gagal mengambil file dari FlashData: ' + error.message)
  }

  const buffer = Buffer.from(fileResponse.data || [])
  if (!buffer.length) throw new Error('File hasil FlashData kosong.')
  if (buffer.length > MAX_BYTES) throw new Error('Ukuran video melebihi batas gratis FlashData (50 MB).')

  const contentType = String(fileResponse.headers?.['content-type'] || fileData.content_type || '').toLowerCase()
  const isMp4 = buffer.length > 12 && buffer.toString('ascii', 4, 8) === 'ftyp'
  if (!isMp4 && !contentType.includes('video/')) {
    throw new Error('Tautan FlashData tidak menghasilkan file video yang valid.')
  }

  const filename = fileData.filename || fileData.file_name || ('YouTube-' + videoId + '.mp4')
  const title = String(filename).replace(/\\.mp4$/i, '') || ('YouTube-' + videoId)
  return { buffer, title, filename: /\\.mp4$/i.test(filename) ? filename : filename + '.mp4', videoId }
}

module.exports = { downloadFlashDataVideo, extractVideoId }
