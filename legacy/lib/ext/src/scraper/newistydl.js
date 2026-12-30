'use strict'

const axios = require('axios')

const API = 'https://prexzyapis.com/download/ytmp4'
const MAX_BYTES = 100 * 1024 * 1024
const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/124.0.0.0 Mobile Safari/537.36',
  Accept: 'application/json, video/mp4, */*'
}

function extractVideoId(input) {
  const value = String(input || '').trim()
  const match = value.match(/(?:youtu\\.be\\/|youtube(?:-nocookie)?\\.com\\/(?:watch\\?.*?v=|shorts\\/|embed\\/|live\\/))([A-Za-z0-9_-]{11})/)
  if (match) return match[1]
  if (/^[A-Za-z0-9_-]{11}$/.test(value)) return value
  throw new Error('Tautan YouTube tidak valid.')
}

function findMediaUrl(value, depth = 0) {
  if (!value || depth > 6) return null
  if (typeof value === 'string') {
    if (/^https?:\\/\\//i.test(value) && /\\.(mp4|m4v|webm)(?:[?#]|$)|download|video|media/i.test(value)) return value
    return null
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findMediaUrl(item, depth + 1)
      if (found) return found
    }
    return null
  }
  if (typeof value !== 'object') return null

  const preferred = [
    'download_url', 'downloadUrl', 'direct_url', 'directUrl',
    'video_url', 'videoUrl', 'mp4', 'download', 'url', 'link'
  ]
  for (const key of preferred) {
    if (value[key] !== undefined) {
      const found = findMediaUrl(value[key], depth + 1)
      if (found) return found
    }
  }
  for (const [key, child] of Object.entries(value)) {
    if (preferred.includes(key)) continue
    const found = findMediaUrl(child, depth + 1)
    if (found) return found
  }
  return null
}

function findTitle(value, depth = 0) {
  if (!value || typeof value !== 'object' || depth > 5) return ''
  for (const key of ['title', 'video_title', 'videoTitle', 'name', 'filename', 'file_name']) {
    if (typeof value[key] === 'string' && value[key].trim()) return value[key].trim()
  }
  for (const child of Object.values(value)) {
    const found = findTitle(child, depth + 1)
    if (found) return found
  }
  return ''
}

async function downloadPrexzyVideo(input) {
  const videoId = extractVideoId(input)
  const youtubeUrl = 'https://www.youtube.com/watch?v=' + videoId

  const response = await axios.get(API, {
    params: { url: youtubeUrl },
    headers: HEADERS,
    responseType: 'arraybuffer',
    timeout: 120000,
    maxContentLength: MAX_BYTES,
    maxBodyLength: MAX_BYTES,
    validateStatus: status => status >= 200 && status < 500
  })

  const contentType = String(response.headers?.['content-type'] || '').toLowerCase()
  const raw = Buffer.from(response.data || [])

  if (response.status < 200 || response.status >= 300) {
    let detail = ''
    try {
      const body = JSON.parse(raw.toString('utf8'))
      detail = body.message || body.error || body.msg || ''
    } catch {}
    throw new Error(detail ? 'Prexzy: ' + String(detail).slice(0, 180) : 'Prexzy mengembalikan HTTP ' + response.status)
  }

  // Some endpoints return the MP4 stream directly; others return JSON containing a temporary URL.
  if (contentType.includes('video/') || contentType.includes('application/octet-stream') ||
      (raw.length > 12 && raw.toString('ascii', 4, 8) === 'ftyp')) {
    if (!raw.length) throw new Error('Prexzy mengembalikan file kosong.')
    return {
      buffer: raw,
      title: 'YouTube-' + videoId,
      filename: 'YouTube-' + videoId + '.mp4',
      videoId
    }
  }

  let payload
  try {
    payload = JSON.parse(raw.toString('utf8'))
  } catch {
    throw new Error('Respons Prexzy bukan JSON atau file MP4 yang valid.')
  }

  const mediaUrl = findMediaUrl(payload)
  if (!mediaUrl || mediaUrl === youtubeUrl || /youtube\\.com\\/(?:watch|shorts)/i.test(mediaUrl)) {
    const message = payload?.message || payload?.error || payload?.msg
    throw new Error(String(message || 'Prexzy tidak memberikan tautan video MP4.').slice(0, 220))
  }

  const fileResponse = await axios.get(mediaUrl, {
    responseType: 'arraybuffer',
    headers: HEADERS,
    timeout: 120000,
    maxContentLength: MAX_BYTES,
    maxBodyLength: MAX_BYTES
  })
  const buffer = Buffer.from(fileResponse.data || [])
  if (!buffer.length) throw new Error('File hasil unduhan Prexzy kosong.')
  if (buffer.length > MAX_BYTES) throw new Error('Ukuran video melebihi batas 100 MB.')
  if (buffer.toString('ascii', 4, 8) !== 'ftyp' &&
      !String(fileResponse.headers?.['content-type'] || '').toLowerCase().includes('video/')) {
    throw new Error('Tautan Prexzy tidak menghasilkan file video MP4.')
  }

  const title = findTitle(payload) || ('YouTube-' + videoId)
  const filename = /\\.mp4$/i.test(title) ? title : title + '.mp4'
  return { buffer, title: title.replace(/\\.mp4$/i, ''), filename, videoId }
}

module.exports = { downloadPrexzyVideo, extractVideoId }
