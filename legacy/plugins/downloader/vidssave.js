// DAFZZ BOT — VidsSave video resolver memakai btch-downloader tanpa VXAPI.
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["vidssave", "vidssavedl"],
  category: "downloader",
  owner: false,
  group: false,
  admin: false,
  botAdmin: false,
  desc: "Video downloader untuk tautan publik yang didukung",
  usage: ".vidssave <url>"
}
const __vdir = __dirname.split('\\').join('/')
module.exports = __vx.plugin("vxnew/downloader/vidssave", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/vidssave.js"
  const { resolveMedia } = require("../../lib/ext/src/scraper/btch-media.js")

  const handler = async (m, { conn, text, usedPrefix, command }) => {
    if (!text) return m.reply(
      '*VIDSSAVE DOWNLOADER*\n\n' +
      'Gunakan: ' + usedPrefix + command + ' <url>\n' +
      'Contoh: ' + usedPrefix + command + ' https://www.tiktok.com/@user/video/123'
    )
    await m.react('[wait]').catch(() => {})
    try {
      const result = await resolveMedia(text.trim(), { videoOnly: true })
      const caption = '*DAFZZ BOT — ' + result.platform.toUpperCase() + ' VIDEO*\n\n' +
        '*Judul:* ' + result.title + '\n' +
        '*Request:* ' + (m.pushName || 'User') + '\n\n' +
        'Pastikan Anda memiliki izin untuk mengunduh dan membagikan video ini.'
      for (const item of result.media) {
        await conn.sendMessage(m.chat, {
          video: { url: item.url },
          caption,
          fileName: (result.title.slice(0, 60) || 'video') + '.mp4'
        }, { quoted: m })
      }
      await m.react('✓').catch(() => {})
    } catch (error) {
      await m.react('✕').catch(() => {})
      return m.reply('✕ *VidsSave gagal:* ' + (error.message || 'Video tidak tersedia.'))
    }
  }
  handler.help = ['vidssave <url>', 'vidssavedl <url>']
  handler.tags = ['downloader']
  handler.command = /^(vidssave|vidssavedl)$/i
  handler.limit = true
  return handler
})
