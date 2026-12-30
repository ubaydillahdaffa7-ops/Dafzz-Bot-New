'use strict'

const axios = require('axios')

const BASE = 'https://newisty.com/api/video-downloader'
const MAX_BYTES = 100 * 1024 * 1024
const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/124.0.0.0 Mobile Safari/537.36',
  Accept: 'application/json, video/mp4, */*'
}

function extractVideoId(input) {
  const value = String(input || '').trim()
  const match = value.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?.*?v=|shorts\/|embed\/|live\/))([A-Za-z0-9_-]{11})/)
  if (match) return match[1]
  if (/^[A-Za-z0-9_-]{11}$/.test(value)) return value
  throw new Error('Tautan YouTube tidak valid.')
}

async function requestJson(url, options = {}) {
  const response = await axios({
    url,
    ...options,
    headers: { ...HEADERS, ...(options.headers || {}) },
    timeout: options.timeout || 30000,
    maxContentLength: 2 * 1024 * 1024,
    validateStatus: status => status >= 200 && status < 500
  })
  if (response.status < 200 || response.status >= 300) {
    const message = response.data?.message || response.data?.error || ('HTTP ' + response.status)
    throw new Error(String(message).slice(0, 220))
  }
  if (!response.data || response.data.status !== true) {
    throw new Error(String(response.data?.message || 'Respons Newisty tidak valid.').slice(0, 220))
  }
  return response.data.data
}

async function downloadNewistyVideo(input) {
  const videoId = extractVideoId(input)
  const url = 'https://www.youtube.com/watch?v=' + videoId

  // The live route currently advertises GET/HEAD; send parameters in the query string.
  const started = await requestJson(BASE + '/start', {
    method: 'GET',
    params: { url, format: 'best-mp4' },
    timeout: 45000
  })

  if (started?.mode === 'direct' && started.download_url) {
    const direct = await axios.get(started.download_url, {
      responseType: 'arraybuffer',
      headers: HEADERS,
      timeout: 120000,
      maxContentLength: MAX_BYTES,
      maxBodyLength: MAX_BYTES
    })
    const buffer = Buffer.from(direct.data)
    if (!buffer.length || buffer.length > MAX_BYTES) throw new Error('File kosong atau melebihi batas 100 MB.')
    return { buffer, title: started.filename || 'YouTube Video', filename: started.filename || 'YouTube.mp4', videoId }
  }

  const jobId = started?.job_id
  if (!jobId) throw new Error('Newisty tidak mengembalikan job download yang valid.')

  let finalState
  let missingCount = 0
  for (let attempt = 0; attempt < 60; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 2500))
    try {
      const state = await requestJson(BASE + '/progress/' + encodeURIComponent(jobId))
      missingCount = 0
      const status = String(state?.status || '').toLowerCase()
      if (status === 'failed') throw new Error(state.message || 'Proses unduhan ditolak oleh server.')
      if (status === 'done') {
        finalState = state
        break
      }
    } catch (error) {
      if (/404|not found/i.test(error.message) && missingCount++ < 12) continue
      throw error
    }
  }

  if (!finalState) {
    try {
      await axios.delete(BASE + '/cancel/' + encodeURIComponent(jobId), { headers: HEADERS, timeout: 10000 })
    } catch {}
    throw new Error('Proses unduhan Newisty melewati batas waktu 150 detik.')
  }

  const response = await axios.get(BASE + '/download/' + encodeURIComponent(jobId), {
    responseType: 'arraybuffer',
    headers: HEADERS,
    timeout: 120000,
    maxContentLength: MAX_BYTES,
    maxBodyLength: MAX_BYTES
  })
  const buffer = Buffer.from(response.data)
  if (!buffer.length) throw new Error('File hasil unduhan kosong.')
  if (buffer.length > MAX_BYTES) throw new Error('Ukuran video melebihi batas 100 MB.')

  const filename = finalState.filename || ('YouTube-' + videoId + '.mp4')
  return {
    buffer,
    title: filename.replace(/\.mp4$/i, ''),
    filename: filename.toLowerCase().endsWith('.mp4') ? filename : filename + '.mp4',
    videoId
  }
}

module.exports = { downloadNewistyVideo, extractVideoId }
