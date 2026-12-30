'use strict'

const axios = require('axios')

const DEFAULT_INSTANCES = [
  // These two instances were the only working stream endpoints in the
  // latest available public-instance check (2026-12-08).
  'https://pipedapi.ducks.party',
  'https://api.piped.private.coffee',
  // Secondary fallbacks; public instances can be intermittently unavailable.
  'https://pipedapi.kavin.rocks',
  'https://pipedapi.leptons.xyz',
  'https://pipedapi.nosebs.ru'
]
const MAX_BYTES = 100 * 1024 * 1024
const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36',
  Accept: 'application/json, */*'
}

function extractVideoId(input) {
  const value = String(input || '').trim()
  const match = value.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?.*?v=|shorts\/|embed\/|live\/))([A-Za-z0-9_-]{11})/)
  if (match) return match[1]
  if (/^[A-Za-z0-9_-]{11}$/.test(value)) return value
  throw new Error('Tautan YouTube tidak valid.')
}

function getInstances() {
  const custom = String(process.env.PIPED_API_INSTANCES || '')
    .split(',')
    .map(value => value.trim().replace(/\/$/, ''))
    .filter(Boolean)
  return [...new Set([...custom, ...DEFAULT_INSTANCES])]
}

async function getStreams(videoId) {
  const errors = []
  for (const base of getInstances()) {
    try {
      const response = await axios.get(base + '/streams/' + encodeURIComponent(videoId), {
        headers: HEADERS,
        timeout: 18000,
        maxContentLength: 2 * 1024 * 1024,
        validateStatus: status => status >= 200 && status < 500
      })
      if (response.status !== 200 || !response.data || !Array.isArray(response.data.videoStreams)) {
        throw new Error('API mengembalikan status ' + response.status)
      }
      return { base, data: response.data }
    } catch (error) {
      errors.push(base + ': ' + (error.response?.status || error.code || error.message))
    }
  }
  throw new Error('Semua instance Piped gagal diakses. ' + errors.join(' | ').slice(0, 350))
}

async function downloadPipedVideo(input) {
  const videoId = extractVideoId(input)
  const { data } = await getStreams(videoId)
  if (data.error || data.message) {
    throw new Error(String(data.message || data.error).slice(0, 220))
  }

  const streams = data.videoStreams
    .filter(stream => stream && stream.url && /^video\/mp4/i.test(stream.mimeType || '') && stream.videoOnly !== true)
    .sort((a, b) => Number(b.height || 0) - Number(a.height || 0))

  if (!streams.length) {
    throw new Error('Piped tidak menyediakan stream MP4 gabungan untuk video ini.')
  }

  let lastError
  for (const stream of streams) {
    try {
      const response = await axios.get(stream.url, {
        responseType: 'arraybuffer',
        headers: { 'User-Agent': HEADERS['User-Agent'] },
        timeout: 150000,
        maxContentLength: MAX_BYTES,
        maxBodyLength: MAX_BYTES
      })
      const buffer = Buffer.from(response.data)
      if (!buffer.length) throw new Error('Stream video kosong.')
      if (buffer.length > MAX_BYTES) throw new Error('Ukuran video melebihi batas 100 MB.')
      return {
        buffer,
        title: String(data.title || 'YouTube Video').replace(/[\r\n]+/g, ' ').slice(0, 160),
        uploader: data.uploader || '',
        ext: 'mp4',
        videoId,
        quality: stream.quality || (stream.height ? stream.height + 'p' : 'unknown')
      }
    } catch (error) {
      lastError = error
    }
  }
  throw new Error('Gagal mengambil stream dari Piped: ' + (lastError?.message || 'stream tidak tersedia'))
}

module.exports = { downloadPipedVideo, extractVideoId }
