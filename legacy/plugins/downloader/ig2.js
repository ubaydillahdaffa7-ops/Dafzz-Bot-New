// downloader/ig2 — satu file: metadata + kode fitur (gabungan dari engine2/plugins/downloader/ig2.js)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": [
    "ig2"
  ],
  "category": "downloader",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Fitur ig2 (dari DAFZZ BOT-pack)"
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/downloader").split('\\').join('/')
module.exports = __vx.plugin("downloader/ig2", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/ig2.js'
  const __vxExports = {};
  // Instagram Downloader + Caption
  // ESM Plugin
  // Command: .ig
  
  const API_URL = 'https://all-media-downloader-api.onrender.com'
  const API_KEY = process.env.INSTAGRAM_DOWNLOADER_API_KEY || global.api?.instagram?.key || 'm41nul'
  
  let handler = async (m, { conn, args }) => {
      const url = args[0]
  
      if (!url) {
          return m.reply(
              '[dl] *INSTAGRAM DOWNLOADER*\n\n' +
              'Contoh:\n' +
              '.ig https://www.instagram.com/reel/xxxxx/'
          )
      }
  
      if (!/^https?:\/\/(www\.)?instagram\.com\//i.test(url)) {
          return m.reply('✕ Link Instagram tidak valid.')
      }
  
      if (!API_KEY) return m.reply('✕ API Instagram belum dikonfigurasi di environment server.')
      await m.reply('[wait] Sedang mengunduh media Instagram...')
  
      try {
          const response = await fetch(
              `${API_URL}/api/instagram?url=${encodeURIComponent(url)}`,
              {
                  headers: {
                      'x-api-key': API_KEY,
                      'Accept': 'application/json'
                  },
                  signal: AbortSignal.timeout(30000)
              }
          )
  
          if (!response.ok) {
              const errorBody = await response.text().catch(() => '')
              let detail = errorBody
              try {
                  const parsedError = JSON.parse(errorBody)
                  detail = parsedError.message || parsedError.detail || parsedError.error || errorBody
                  if (typeof detail !== 'string') detail = JSON.stringify(detail)
              } catch {}
              detail = String(detail || 'Tidak ada detail dari server API').slice(0, 500)
              console.error('IG Downloader API response:', response.status, detail)
              throw new Error(`API HTTP ${response.status}: ${detail}`)
          }

          const data = await response.json()
  
          if (!data.success) {
              throw new Error(data.message || 'Media Instagram tidak ditemukan.')
          }
  
          // Ambil caption dari beberapa kemungkinan field API
          const caption =
              data.caption ||
              data.description ||
              data.text ||
              data.data?.caption ||
              data.data?.description ||
              ''
  
          // Bisa video atau foto
          const mediaUrl =
              data.video_url ||
              data.image_url ||
              data.url ||
              data.data?.video_url ||
              data.data?.image_url
  
          if (!mediaUrl) throw new Error('URL media tidak ditemukan dari API.')
          const parsedMediaUrl = new URL(mediaUrl)
          if (!['https:', 'http:'].includes(parsedMediaUrl.protocol)) throw new Error('Protokol URL media tidak valid.')
  
          const mediaResponse = await fetch(parsedMediaUrl, {
              headers: { 'User-Agent': 'Mozilla/5.0' },
              signal: AbortSignal.timeout(60000)
          })
  
          if (!mediaResponse.ok) {
              throw new Error('Gagal mengambil file Instagram.')
          }
  
          const declaredSize = Number(mediaResponse.headers.get('content-length') || 0)
          if (declaredSize > 80 * 1024 * 1024) throw new Error('Ukuran media melebihi batas 80 MB.')
          const buffer = Buffer.from(await mediaResponse.arrayBuffer())
          if (buffer.length > 80 * 1024 * 1024) throw new Error('Ukuran media melebihi batas 80 MB.')
  
          if (!buffer.length) {
              throw new Error('File media kosong.')
          }
  
          // Tentukan jenis file
          const contentType =
              mediaResponse.headers.get('content-type') || ''
  
          const isImage =
              contentType.startsWith('image/') ||
              /\.(jpg|jpeg|png|webp)(\?|$)/i.test(mediaUrl)
  
          const finalCaption =
              caption.trim() ||
              '[dl] Instagram Downloader'
  
          if (isImage) {
              // Kirim foto + caption asli
              await conn.sendMessage(
                  m.chat,
                  {
                      image: buffer,
                      mimetype: contentType || 'image/jpeg',
                      caption: finalCaption
                  },
                  { quoted: m }
              )
          } else {
              // Kirim video + caption asli
              await conn.sendMessage(
                  m.chat,
                  {
                      video: buffer,
                      mimetype: contentType || 'video/mp4',
                      caption: finalCaption
                  },
                  { quoted: m }
              )
          }
  
      } catch (error) {
          console.error('IG Downloader Error:', error)
  
          await m.reply(
              `✕ *Gagal mengunduh Instagram*\n\n` +
              `Penyebab: ${error.message}`
          )
      }
  }
  
  handler.help = ['ig2']
  handler.tags = ['downloader']
  handler.command = /^ig2$/i
  handler.limit = true
  
  const __vxDefault = handler
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
