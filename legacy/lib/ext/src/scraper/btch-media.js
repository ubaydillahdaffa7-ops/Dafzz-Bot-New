'use strict'

// Shared media resolver for DAFZZ downloader commands.
// Uses only the public methods documented by btch-downloader.
const btch = require('btch-downloader')

const HOSTS = [
  [/instagram\\.com$/i, 'instagram'],
  [/tiktok\\.com$/i, 'tiktok'],
  [/fb\\.watch$/i, 'facebook'],
  [/facebook\\.com$/i, 'facebook'],
  [/twitter\\.com$/i, 'twitter'],
  [/x\\.com$/i, 'twitter'],
  [/youtube\\.com$/i, 'youtube'],
  [/youtu\\.be$/i, 'youtube'],
  [/capcut\\.com$/i, 'capcut'],
  [/drive\\.google\\.com$/i, 'gdrive'],
  [/pinterest\\.com$/i, 'pinterest'],
  [/pin\\.it$/i, 'pinterest'],
  [/douyin\\.com$/i, 'douyin'],
  [/iesdouyin\\.com$/i, 'douyin'],
  [/xiaohongshu\\.com$/i, 'xiaohongshu'],
  [/xhslink\\.com$/i, 'xiaohongshu'],
  [/snackvideo\\.com$/i, 'snackvideo'],
  [/cocofun\\.com$/i, 'cocofun'],
  [/icocofun\\.com$/i, 'cocofun'],
  [/spotify\\.com$/i, 'spotify'],
  [/soundcloud\\.com$/i, 'soundcloud'],
  [/threads\\.net$/i, 'threads'],
  [/kuaishou\\.com$/i, 'kuaishou']
]

function parseInput(input) {
  let parsed
  try { parsed = new URL(String(input || '').trim()) } catch {
    throw new Error('URL tidak valid. Gunakan tautan publik http/https.')
  }
  if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) {
    throw new Error('URL harus menggunakan http/https dan tidak boleh berisi kredensial.')
  }
  const host = parsed.hostname.toLowerCase().replace(/^www\\./, '')
  const platform = HOSTS.find(([pattern]) => pattern.test(host))?.[1]
  if (!platform) throw new Error('Platform belum didukung oleh integrasi downloader ini.')
  return { url: parsed.href, platform, pathname: parsed.pathname.toLowerCase() }
}

function validMediaUrl(value) {
  if (typeof value !== 'string') return false
  try {
    const u = new URL(value)
    return (u.protocol === 'http:' || u.protocol === 'https:') && !u.username && !u.password
  } catch { return false }
}

function getTitle(data, fallback) {
  const r = data?.result && typeof data.result === 'object' ? data.result : {}
  return String(data?.title || r.title || r.caption || r.topic || data?.name || fallback || 'Media')
    .replace(/[\\r\\n]+/g, ' ').trim().slice(0, 120)
}

function resolveItems(platform, data, pathname) {
  if (!data || data.status === false || data.status === 'false' || data.success === false) {
    throw new Error(data?.message || data?.mess || 'Layanan tidak menemukan media publik dari tautan tersebut.')
  }
  const r = data.result && typeof data.result === 'object' ? data.result : {}
  const out = []
  const add = (url, type, name) => {
    if (!validMediaUrl(url)) return
    if (out.some(item => item.url === url)) return
    out.push({ url, type, fileName: name || null })
  }
  const addMany = (values, type) => {
    for (const value of Array.isArray(values) ? values : []) {
      if (typeof value === 'string') add(value, type)
      else if (value && typeof value === 'object') {
        const url = value.url || value.download_url || value.videoUrl || value.video_url || value.image_url
        const detected = String(value.type || value.mimeType || value.mimetype || '').toLowerCase()
        const itemType = detected.includes('audio') ? 'audio'
          : detected.includes('video') || /\\.(mp4|mov|webm|m4v)(?:$|\\?)/i.test(url || '') ? 'video'
          : value.is_video ? 'video' : type
        add(url, itemType, value.fileName || value.filename || value.title)
      }
    }
  }

  switch (platform) {
    case 'instagram': {
      const isReel = /\\/(reel|reels|tv)\\//i.test(pathname)
      for (const item of Array.isArray(data.result) ? data.result : []) {
        const extVideo = /\\.(mp4|mov|webm)(?:$|\\?)/i.test(item?.url || '')
        const type = item?.type === 'video' || item?.is_video || extVideo || isReel ? 'video' : 'image'
        add(item?.url || item?.download_url, type)
      }
      break
    }
    case 'tiktok':
      addMany(data.video, 'video')
      addMany(data.audio, 'audio')
      break
    case 'facebook':
      add(data.HD, 'video')
      add(data.Normal_video, 'video')
      break
    case 'twitter':
      add(data.url || r.url, 'video')
      break
    case 'youtube':
      add(data.mp4, 'video')
      add(data.mp3, 'audio')
      break
    case 'capcut':
      add(data.originalVideoUrl || r.originalVideoUrl, 'video')
      break
    case 'gdrive': {
      const fileUrl = r.downloadUrl || data.downloadUrl
      const mime = String(r.mimetype || r.mimeType || data.mimetype || '').toLowerCase()
      const ext = String(r.filename || data.filename || '').toLowerCase()
      add(fileUrl, mime.startsWith('video/') || /\\.(mp4|mov|webm|m4v)$/.test(ext) ? 'video' : 'file')
      break
    }
    case 'pinterest': {
      const pins = Array.isArray(r.result) ? r.result : (Array.isArray(data.result) ? data.result : [])
      for (const pin of pins) {
        if (pin?.video_url || pin?.is_video) add(pin.video_url || pin.videos?.default?.url || pin.videos?.video?.url, 'video')
        else add(pin?.image_url || pin?.images?.original || pin?.images?.large, 'image')
        if (pin?.images && typeof pin.images === 'object') {
          add(pin.images.original || pin.images.large, 'image')
        }
      }
      if (r.video_url || r.is_video) add(r.video_url || r.videos?.default?.url, 'video')
      else add(r.image || r.images?.original?.url, 'image')
      break
    }
    case 'douyin':
      addMany(r.links || data.links, 'video')
      break
    case 'xiaohongshu':
      addMany(r.downloads, 'video')
      addMany(r.images, 'image')
      break
    case 'snackvideo':
      add(r.videoUrl || r.url || data.videoUrl || data.url, 'video')
      break
    case 'cocofun':
      add(r.no_watermark || r.watermark || data.no_watermark || data.watermark, 'video')
      break
    case 'spotify':
      addMany((r.formats || []).map(item => ({ url: item.url, type: 'audio' })), 'audio')
      break
    case 'soundcloud':
      add(r.downloadMp3 || r.audio || data.downloadMp3 || data.audio, 'audio')
      break
    case 'threads':
      add(r.video || data.video, 'video')
      add(r.image || data.image, 'image')
      break
    case 'kuaishou':
      add(r.videoUrl || data.videoUrl, 'video')
      break
  }

  if (!out.length) throw new Error(data?.message || data?.mess || 'Respons layanan tidak berisi URL media yang dapat digunakan.')
  return out
}

const METHODS = {
  instagram: 'igdl',
  tiktok: 'ttdl',
  facebook: 'fbdown',
  twitter: 'twitter',
  youtube: 'youtube',
  capcut: 'capcut',
  gdrive: 'gdrive',
  pinterest: 'pinterest',
  douyin: 'douyin',
  xiaohongshu: 'xiaohongshu',
  snackvideo: 'snackvideo',
  cocofun: 'cocofun',
  spotify: 'spotify',
  soundcloud: 'soundcloud',
  threads: 'threads',
  kuaishou: 'kuaishou'
}

async function resolveMedia(input, options = {}) {
  const parsed = parseInput(input)
  const methodName = METHODS[parsed.platform]
  const method = btch[methodName]
  if (typeof method !== 'function') {
    throw new Error('Method ' + methodName + ' tidak tersedia pada versi btch-downloader yang terpasang.')
  }
  const response = await method(parsed.url)
  let media = resolveItems(parsed.platform, response, parsed.pathname)
  if (options.videoOnly) media = media.filter(item => item.type === 'video')
  if (!media.length) {
    throw new Error(options.videoOnly
      ? 'Tautan valid, tetapi media video tidak ditemukan.'
      : 'Tidak ada media yang bisa dikirim.')
  }
  return {
    platform: parsed.platform,
    title: getTitle(response, parsed.platform),
    media
  }
}

module.exports = { resolveMedia, parseInput }
