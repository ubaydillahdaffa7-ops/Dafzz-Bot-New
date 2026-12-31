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
  const csrf = html.match(/name=["']csrf_token["']\\s+value=["']([^"']+)["']/i)?.[1]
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
        if (typeof url === 'string' && /^https:\\/\\//i.test(url)) result.images.push(url)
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
        if (typeof url !== 'string' || !/^https:\\/\\//i.test(url)) continue
        if (label.includes('mp3')) result.audio.push(url)
        else if (label.includes('mp4') && !label.includes('watermark')) result.videos.push(url)
      }
    } catch {}
  })
  return result
}

async function tikwm(url) {
  const safeUrl = normalizeTikTokUrl(url)
  const { csrf, cookie } = await getSaveTTSession()
  const response = await axios.post(
    SAVETT_URL,
    `csrf_token=${encodeURIComponent(csrf)}&url=${encodeURIComponent(safeUrl)}`,
    {
      timeout: 45000,
      headers: { ...SAVETT_HEADERS, Cookie: cookie },
      maxRedirects: 5
    }
  )
  const parsed = parseSaveTT(typeof response.data === 'string' ? response.data : '')
  if (!parsed.videos.length && !parsed.images.length && !parsed.audio.length) {
    throw new Error('SaveTT tidak mengembalikan media. Struktur halaman atau layanan mungkin berubah.')
  }
  return {
    title: parsed.username,
    author: { nickname: parsed.username, unique_id: parsed.username.replace(/^@/, '') },
    duration: parsed.duration,
    digg_count: 0,
    comment_count: 0,
    play: parsed.videos[0] || null,
    hdplay: parsed.videos[0] || null,
    images: parsed.images,
    music: parsed.audio[0] || null,
    music_info: { title: parsed.username || 'tiktok' }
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
