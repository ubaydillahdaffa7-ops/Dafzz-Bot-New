'use strict'

const axios = require('axios')

const DEFAULT_INSTANCES = [
  'https://pipedapi.kavin.rocks',
  'https://pipedapi.leptons.xyz',
  'https://pipedapi.nosebs.ru',
  'https://pipedapi.ducks.party',
  'https://api.piped.private.coffee'
]
const INSTANCES_API = 'https://piped-instances.kavin.rocks/'
const INSTANCES_MARKDOWN = 'https://raw.githubusercontent.com/TeamPiped/documentation/refs/heads/main/content/docs/public-instances/index.md'
const MAX_BYTES = 100 * 1024 * 1024
const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36',
  Accept: 'application/json, */*'
}

let cachedInstances = []
let cacheExpiresAt = 0

function extractVideoId(input) {
  const value = String(input || '').trim()
  const match = value.match(/(?:youtu\\.be\\/|youtube(?:-nocookie)?\\.com\\/(?:watch\\?.*?v=|shorts\\/|embed\\/|live\\/))([A-Za-z0-9_-]{11})/)
  if (match) return match[1]
  if (/^[A-Za-z0-9_-]{11}$/.test(value)) return value
  throw new Error('Tautan YouTube tidak valid.')
}

function normalizeInstances(values) {
  return [...new Set((values || [])
    .map(value => String(value || '').trim().replace(/\\/$/, ''))
    .filter(value => /^https:\\/\\//i.test(value)))]
}

async function fetchDynamicInstances() {
  if (Date.now() < cacheExpiresAt && cachedInstances.length) return cachedInstances

  // The official monitor API only exposes instances it currently detects as active.
  try {
    const response = await axios.get(INSTANCES_API, {
      headers: HEADERS,
      timeout: 8000,
      maxContentLength: 512 * 1024
    })
    if (Array.isArray(response.data)) {
      const active = response.data
        .filter(item => item && item.api_url && Number(item.uptime_24h) > 0)
        .map(item => item.api_url)
      if (active.length) {
        cachedInstances = normalizeInstances(active)
        cacheExpiresAt = Date.now() + 30 * 60 * 1000
        return cachedInstances
      }
    }
  } catch {}

  // Fallback to TeamPiped's maintained public-instance table.
  try {
    const response = await axios.get(INSTANCES_MARKDOWN, {
      headers: HEADERS,
      timeout: 8000,
      maxContentLength: 256 * 1024
    })
    const urls = String(response.data || '').split('\\n')
      .map(line => line.split('|')[1]?.trim())
      .filter(value => value && /^https:\\/\\//i.test(value))
    if (urls.length) {
      cachedInstances = normalizeInstances(urls)
      cacheExpiresAt = Date.now() + 15 * 60 * 1000
      return cachedInstances
    }
  } catch {}

  return []
}

async function getInstances() {
  const custom = String(process.env.PIPED_API_INSTANCES || '')
    .split(',')
  const dynamic = await fetchDynamicInstances()
  return normalizeInstances([...custom, ...dynamic, ...DEFAULT_INSTANCES])
}

async function getStreams(videoId) {
  const instances = await getInstances()
  const errors = []

  // Try available instances concurrently so one dead host cannot stall the command.
  const attempts = instances.map(async base => {
    try {
      const response = await axios.get(base + '/streams/' + encodeURIComponent(videoId), {
        headers: HEADERS,
        timeout: 10000,
        maxContentLength: 2 * 1024 * 1024,
        validateStatus: status => status >= 200 && status < 500
      })
      if (response.status !== 200 || !response.data || !Array.isArray(response.data.videoStreams)) {
        throw new Error('API mengembalikan status ' + response.status)
      }
      if (response.data.error || response.data.message) {
        throw new Error(String(response.data.message || response.data.error).slice(0, 160))
      }
      return { base, data: response.data }
    } catch (error) {
      errors.push(base + ': ' + (error.response?.status || error.code || error.message))
      throw error
    }
  })

  try {
    return await Promise.any(attempts)
  } catch {
    throw new Error('Semua instance Piped gagal diakses. ' + errors.join(' | ').slice(0, 500))
  }
}

async function downloadPipedVideo(input) {
  const videoId = extractVideoId(input)
  const { data } = await getStreams(videoId)

  const streams = data.videoStreams
    .filter(stream => stream && stream.url && /^video\\/mp4/i.test(stream.mimeType || '') && stream.videoOnly !== true)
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
        title: String(data.title || 'YouTube Video').replace(/[\\r\\n]+/g, ' ').slice(0, 160),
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
