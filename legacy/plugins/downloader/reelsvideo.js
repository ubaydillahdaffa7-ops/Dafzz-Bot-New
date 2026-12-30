// downloader/reelsvideo — fitur tambahan (plugins.zip), disesuaikan untuk DAFZZ BOT
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": [
    "reelsvideo",
    "reelsdl"
  ],
  "category": "downloader",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Fitur reelsvideo",
  "usage": ".reelsvideo <url>"
}
const __vdir = __dirname.split('\\').join('/')
module.exports = __vx.plugin("vxnew/downloader/reelsvideo", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/reelsvideo.js"
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxImp = async (m) => { const r = require(m); return r && r.__esModule ? r : Object.assign({ default: r }, r) };
  const __vxExports = {};
  const fetch = __vxDef(require("../../lib/newlib/fetch.js"));
  
  const parseEasyDown = require("../../lib/ext/src/scraper/easydown.js")
  let handler = async (m, { conn, text, usedPrefix, command }) => {
    if (!text) return m.reply('*Format salah!*\n\nContoh: ' + usedPrefix + command + ' https://...')
    await m.react('[wait]').catch(() => {})
    try {
      const result = await parseEasyDown(text.trim(), "instagram")
      const media = result.media
      const platformData = result.platformData
      const videos = Array.isArray(media.videos) ? media.videos : []
      const images = Array.isArray(media.images) ? media.images : []
      const audios = Array.isArray(media.audios) ? media.audios : []
      let selectedVideos = videos
      if ("instagram" === 'tiktok' && videos.length > 1) {
        const withAudio = videos.filter(item => item.hasAudio === true)
        const pool = withAudio.length ? withAudio : videos
        selectedVideos = [pool.slice().sort((a, b) =>
          ((b.width || 0) * (b.height || 0)) - ((a.width || 0) * (a.height || 0))
        )[0]]
      }
      const items = [
        ...images.map(item => ({ ...item, mediaType: 'image' })),
        ...selectedVideos.map(item => ({ ...item, mediaType: 'video' }))
      ]
      if (!items.length && audios.length) items.push({ ...audios[0], mediaType: 'audio' })
      const unique = []
      const seen = new Set()
      for (const item of items) {
        let parsed
        try { parsed = new URL(item.url) } catch { continue }
        if (parsed.protocol !== 'https:' || seen.has(parsed.href)) continue
        seen.add(parsed.href)
        unique.push({ ...item, url: parsed.href })
      }
      if (!unique.length) throw new Error('EasyDown tidak mengembalikan URL media yang dapat dikirim.')
      const title = String(media.title || platformData.desc || platformData.text || 'Media').replace(/[\r\n]+/g, ' ').slice(0, 160)
      const author = platformData.author?.nickname || platformData.author?.unique_id ||
        platformData.user?.username || platformData.user?.name ||
        platformData.user?.screen_name || ''
      const baseCaption = '*INSTAGRAM REELS*\n\n' + title +
        (author ? '\n*Author:* ' + author : '') +
        '\n✦ *Request by:* ' + (m.pushName || 'User')
      for (let i = 0; i < unique.length; i++) {
        const item = unique[i]
        const caption = unique.length > 1 ? baseCaption + '\n\n*Media:* ' + (i + 1) + '/' + unique.length : baseCaption
        const file = { url: item.url, ...(item.headers && typeof item.headers === 'object' ? { headers: item.headers } : {}) }
        if (item.mediaType === 'video') {
          await conn.sendMessage(m.chat, {
            video: file,
            caption,
            mimetype: item.mimeType || 'video/mp4',
            fileName: 'easydown_' + Date.now() + '_' + (i + 1) + '.mp4'
          }, { quoted: m })
        } else if (item.mediaType === 'audio') {
          await conn.sendMessage(m.chat, {
            audio: file,
            mimetype: item.mimeType || 'audio/mpeg',
            fileName: 'easydown_' + Date.now() + '_' + (i + 1) + '.mp3'
          }, { quoted: m })
        } else {
          await conn.sendMessage(m.chat, { image: file, caption }, { quoted: m })
        }
      }
      await m.react('✓').catch(() => {})
    } catch (e) {
      await m.react('✕').catch(() => {})
      await m.reply('✕ *Error:* ' + (e.message || 'Gagal memproses media.'))
    }
  }

  handler.help = ['reelsvideo <url>', 'reelsdl <url>']
  handler.tags = ['downloader']
  handler.command = /^(reelsvideo|reelsdl)$/i
  
  handler.limit = true
  
  
  const __vxDefault = handler

  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  for (const k of ['before', 'all']) { if (typeof __vxExports[k] === 'function' && typeof __vxDefault === 'function' && !__vxDefault[k]) __vxDefault[k] = __vxExports[k] }
  return __vxExports
})
