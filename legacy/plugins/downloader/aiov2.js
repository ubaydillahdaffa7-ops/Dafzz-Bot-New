// DAFZZ BOT — AIO V2 memakai method platform-specific btch-downloader tanpa VXAPI.
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["aiov2", "aiodlv2"],
  category: "downloader",
  owner: false,
  group: false,
  admin: false,
  botAdmin: false,
  desc: "All-in-one downloader tanpa API key",
  usage: ".aiov2 <url>"
}
const __vdir = __dirname.split('\\').join('/')
module.exports = __vx.plugin("vxnew/downloader/aiov2", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/aiov2.js"
  const { resolveMedia } = require("../../lib/ext/src/scraper/btch-media.js")

  const handler = async (m, { conn, text, usedPrefix, command }) => {
    if (!text) return m.reply(
      '*ALL IN ONE V2 DOWNLOADER*\n\n' +
      'Gunakan: ' + usedPrefix + command + ' <url>\n' +
      'Contoh: ' + usedPrefix + command + ' https://www.tiktok.com/@user/video/123'
    )
    await m.react('[wait]').catch(() => {})
    try {
      const result = await resolveMedia(text.trim())
      const caption = '*DAFZZ BOT — ' + result.platform.toUpperCase() + '*\n\n' +
        '*Judul:* ' + result.title + '\n' +
        '*Media:* ' + result.media.length + '\n' +
        '*Request:* ' + (m.pushName || 'User') + '\n\n' +
        'Pastikan Anda memiliki izin untuk mengunduh dan membagikan media ini.'
      for (const item of result.media) {
        if (item.type === 'video') {
          await conn.sendMessage(m.chat, {
            video: { url: item.url },
            caption,
            fileName: (result.title.slice(0, 60) || 'media') + '.mp4'
          }, { quoted: m })
        } else if (item.type === 'audio') {
          await conn.sendMessage(m.chat, {
            audio: { url: item.url },
            mimetype: 'audio/mpeg',
            fileName: (result.title.slice(0, 60) || 'audio') + '.mp3'
          }, { quoted: m })
        } else if (item.type === 'image') {
          await conn.sendMessage(m.chat, { image: { url: item.url }, caption }, { quoted: m })
        } else {
          await conn.sendMessage(m.chat, {
            document: { url: item.url },
            fileName: item.fileName || result.title,
            mimetype: 'application/octet-stream',
            caption
          }, { quoted: m })
        }
      }
      await m.react('✓').catch(() => {})
    } catch (error) {
      await m.react('✕').catch(() => {})
      return m.reply('✕ *AIO V2 gagal:* ' + (error.message || 'Layanan tidak tersedia.'))
    }
  }
  handler.help = ['aiov2 <url>', 'aiodlv2 <url>']
  handler.tags = ['downloader']
  handler.command = /^(aiov2|aiodlv2)$/i
  handler.limit = true
  return handler
})
