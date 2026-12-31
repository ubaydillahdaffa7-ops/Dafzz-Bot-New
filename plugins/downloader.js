// ═══════════════════════════════════════════════════════════
// plugins/downloader.js • TikTok (video / foto / audio)
// Tambah downloader lain dengan pola yang sama.
// ═══════════════════════════════════════════════════════════
import config from '../config.js'
import { isUrl } from '../lib/myfunc.js'
import axios from 'axios'
import * as cheerio from 'cheerio'

const p = () => config.prefix[0]

function normalizeTikTokUrl(input) {
  let parsed
  try { parsed = new URL(String(input || '').trim()) } catch { throw new Error('Link TikTok tidak valid.') }
  const host = parsed.hostname.toLowerCase().replace(/^www\./, '')
  if (!['tiktok.com', 'm.tiktok.com', 'vt.tiktok.com', 'vm.tiktok.com'].includes(host) && !host.endsWith('.tiktok.com')) {
    throw new Error('Gunakan tautan dari domain resmi TikTok.')
  }
  if (parsed.protocol !== 'https:') throw new Error('Link TikTok harus menggunakan HTTPS.')
  return parsed.toString()
}

const SAVETT_URL = 'https://savett.cc/en1/download'
const SAVETT_HEADERS = {
  'Content-Type': 'application/x-www-form-urlencoded',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  Origin: 'https://savett.cc',
  Referer: SAVETT_URL,
  'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
}

async function getSaveTTSession() {
  const response = await axios.get(SAVETT_URL, {
    timeout: 20000,
    headers: { 'User-Agent': SAVETT_HEADERS['User-Agent'], Accept: SAVETT_HEADERS.Accept }
  })
  const html = typeof response.data === 'string' ? response.data : ''
  const csrf = html.match(/name=["']csrf_token["']\s+value=["']([^"']+)["']/i)?.[1]
  const cookies = response.headers['set-cookie'] || []
  const cookie = cookies.map(value => value.split(';')[0]).filter(Boolean).join('; ')
  if (!csrf || !cookie) throw new Error('SaveTT tidak memberikan token sesi/CSRF. Scraper lama mungkin sudah berubah.')
  return { csrf, cookie }
}

function parseSaveTT(html) {
  const $ = cheerio.load(html)
  const result = {
    username: $('#video-info h3').first().text().trim() || '-',
    duration: $('#video-info p.text-muted').first().text().replace(/Duration:/i, '').trim() || '-',
    type: 'video',
    videos: [],
    audio: [],
    images: []
  }
  $('.carousel-item[data-data]').each((_, element) => {
    try {
      const raw = String($(element).attr('data-data') || '').replace(/&quot;/g, '"')
      const data = JSON.parse(raw)
      for (const url of Array.isArray(data.URL) ? data.URL : []) {
        if (typeof url === 'string' && /^https:\/\//i.test(url)) result.images.push(url)
      }
    } catch {}
  })
  if (result.images.length) {
    result.type = 'photo'
    return result
  }
  $('#formatselect option').each((_, element) => {
    try {
      const label = $(element).text().toLowerCase()
      const raw = $(element).attr('value')
      if (!raw) return
      const data = JSON.parse(String(raw).replace(/&quot;/g, '"'))
      const urls = Array.isArray(data.URL) ? data.URL : (typeof data.URL === 'string' ? [data.URL] : [])
      for (const url of urls) {
        if (typeof url !== 'string' || !/^https:\/\//i.test(url)) continue
        if (label.includes('mp3')) result.audio.push(url)
        else if (label.includes('mp4') && !label.includes('watermark')) result.videos.push(url)
      }
    } catch {}
  })
  return result
}

async function tikwm(url) {
  const safeUrl = normalizeTikTokUrl(url)
  const response = await axios.get('https://api.ttget.com/free/tiktok', {
    params: { url: safeUrl },
    timeout: 45000,
    headers: {
      Accept: 'application/json',
      'User-Agent': SAVETT_HEADERS['User-Agent']
    }
  })

  const payload = response.data
  if (!payload || typeof payload !== 'object') {
    throw new Error('TTGet mengirim respons yang tidak valid.')
  }
  if (payload.code === -1) {
    const error = new Error('Kuota gratis TTGet hari ini sudah habis (5 permintaan per IP per hari).')
    error.code = 'TTGET_QUOTA'
    throw error
  }

  const data = payload.data && typeof payload.data === 'object' ? payload.data : payload
  const pick = (...values) => values.find(value => typeof value === 'string' && /^https:\/\//i.test(value))
  const pickList = (...values) => {
    for (const value of values) {
      if (!Array.isArray(value)) continue
      const urls = value.map(item => typeof item === 'string' ? item : item?.url || item?.src).filter(item => typeof item === 'string' && /^https:\/\//i.test(item))
      if (urls.length) return urls
    }
    return []
  }

  const images = pickList(data.images, data.image_urls, data.photo_urls, data.photos, data.slides, data.image_list)
  const video = pick(data.video_link_nwm, data.video_url, data.video, data.play, data.hdplay)
  const music = pick(data.music_url, data.audio_url, data.music, data.audio)
  const authorData = data.author && typeof data.author === 'object' ? data.author : {}
  const authorName = authorData.nickname || authorData.name || authorData.unique_id || data.author_name || data.author_unique_id || '-'
  const title = data.title || data.desc || data.caption || data.description || authorName

  if (!video && !images.length && !music) {
    const message = payload.message || data.message || 'TTGet tidak mengembalikan tautan media yang dikenali.'
    throw new Error(String(message).slice(0, 220))
  }

  return {
    title,
    author: {
      nickname: authorData.nickname || authorData.name || authorName,
      unique_id: authorData.unique_id || authorData.username || data.author_unique_id || authorName
    },
    duration: data.duration || 0,
    digg_count: data.digg_count || data.like_count || data.likes || 0,
    comment_count: data.comment_count || data.comments || 0,
    play: video,
    hdplay: pick(data.video_link_nwm, data.video_hd_link_nwm, data.video_hd_url, video),
    images,
    music,
    music_info: { title: data.music_title || data.music_name || title || 'tiktok' }
  }
}

const abs = (u) => {
  if (typeof u !== 'string' || !u.trim()) return null
  const resolved = new URL(u, 'https://www.tikwm.com/')
  if (resolved.protocol !== 'https:') throw new Error('URL media tidak aman.')
  return resolved.toString()
}

async function fetchTikTokMedia(url, kind = 'video') {
  const mediaUrl = abs(url)
  if (!mediaUrl) throw new Error('Tautan media TikTok tidak tersedia.')
  const response = await axios.get(mediaUrl, {
    responseType: 'arraybuffer',
    timeout: 60000,
    maxContentLength: 100 * 1024 * 1024,
    maxBodyLength: 100 * 1024 * 1024,
    headers: {
      'User-Agent': SAVETT_HEADERS['User-Agent'],
      'Referer': 'https://www.tiktok.com/',
      'Accept': kind === 'image' ? 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8' : '*/*'
    }
  })
  const buffer = Buffer.from(response.data)
  if (!buffer.length) throw new Error('File media TikTok kosong.')
  if (buffer.length > 100 * 1024 * 1024) throw new Error('Ukuran media melebihi batas 100 MB.')
  return buffer
}

export default [
  {
    name: 'tiktok',
    alias: ['tt', 'ttdl'],
    category: 'downloader',
    desc: 'Unduh video/foto TikTok tanpa watermark',
    usage: '<link tiktok>',
    needsText: true,
    run: async ({ sock, m, text }) => {
      if (!isUrl(text)) return m.reply('✕ Link tidak valid. Kirim link TikTok yang lengkap.')
      await m.reply(config.msg.wait)

      const d = await tikwm(text)
      const caption = [
        '> ♪ *ᴛɪᴋᴛᴏᴋ ᴅᴏᴡɴʟᴏᴀᴅᴇʀ*',
        '',
        `▸ *Akun* : ${d.author?.nickname || '-'} (@${d.author?.unique_id || '-'})`,
        `▸ *Judul* : ${(d.title || '-').slice(0, 150)}`,
        `▸ *Durasi* : ${d.duration ?? 0} detik`,
        `▸ *Suka* : ${d.digg_count ?? 0} • *Komentar* : ${d.comment_count ?? 0}`
      ].join('\n')

      if (Array.isArray(d.images) && d.images.length) {
        const images = d.images.slice(0, 10).map(abs).filter(Boolean)
        if (!images.length) throw new Error('Tautan foto TikTok tidak tersedia.')
        for (const img of images) {
          const imageBuffer = await fetchTikTokMedia(img, 'image')
          await sock.sendMessage(m.chat, { image: imageBuffer }, { quoted: m.raw })
        }
        await m.reply(caption)
      } else {
        const videoUrl = abs(d.hdplay || d.play)
        if (!videoUrl) throw new Error('Tautan video TikTok tidak tersedia.')
        const videoBuffer = await fetchTikTokMedia(videoUrl, 'video', {
          sourceUrl: d.sourceUrl,
          quality: d.quality
        })
        await sock.sendMessage(m.chat, { video: videoBuffer, caption }, { quoted: m.raw })
      }

      if (d.music && typeof d.music === 'string') {
        await m.reply(`♫ Audio tersedia. Gunakan: ${p()}tiktokmp3 ${text}`)
      }
    }
  },
  {
    name: 'tiktokmp3',
    alias: ['ttmp3', 'ttaudio'],
    category: 'downloader',
    desc: 'Ambil audio dari video TikTok',
    usage: '<link tiktok>',
    needsText: true,
    run: async ({ sock, m, text }) => {
      if (!isUrl(text)) return m.reply('✕ Link tidak valid.')
      await m.reply(config.msg.wait)
      const d = await tikwm(text)
      if (!d.music) throw new Error('Audio tidak tersedia')
      const audioUrl = abs(d.music)
      if (!audioUrl) throw new Error('Tautan audio tidak tersedia.')
      const audioBuffer = await fetchTikTokMedia(audioUrl, 'audio')
      await sock.sendMessage(
        m.chat,
        { audio: audioBuffer, mimetype: 'audio/mpeg', fileName: `${(d.music_info?.title || 'tiktok').slice(0, 60)}.mp3` },
        { quoted: m.raw }
      )
    }
  }
]
