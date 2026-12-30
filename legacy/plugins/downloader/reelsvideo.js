// downloader/reelsvideo — local yt-dlp, tanpa API key/token
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["reelsvideo", "reelsdl"],
  category: "downloader",
  owner: false,
  group: false,
  admin: false,
  botAdmin: false,
  desc: "INSTAGRAM REELS",
  usage: ".reelsvideo <url>"
}
const __vdir = __dirname.split('\\').join('/')
module.exports = __vx.plugin("vxnew/downloader/reelsvideo", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/reelsvideo.js"
  const { downloadSocial, cleanup } = require("../../lib/ext/src/scraper/socialdl.js")

  const handler = async (m, { conn, text, usedPrefix, command }) => {
    if (!text) return m.reply("*Format salah!*\n\nContoh: " + usedPrefix + command + " https://...")
    await m.react("[wait]").catch(() => {})
    let result
    try {
      result = await downloadSocial(text.trim(), "instagram")
      const caption = "*INSTAGRAM REELS*\n\n" + result.title +
        (result.uploader ? "\n*Author:* " + result.uploader : "") +
        "\n✦ *Request by:* " + (m.pushName || "User")
      const buffer = require("fs").readFileSync(result.file)
      const video = ["mp4", "m4v", "webm", "mov"].includes(result.ext)
      const payload = video
        ? { video: buffer, caption, mimetype: result.ext === "webm" ? "video/webm" : "video/mp4", fileName: "dafzz_instagram_" + Date.now() + "." + result.ext }
        : { document: buffer, caption, mimetype: "application/octet-stream", fileName: "dafzz_instagram_" + Date.now() + "." + result.ext }
      await conn.sendMessage(m.chat, payload, { quoted: m })
      await m.react("✓").catch(() => {})
    } catch (error) {
      await m.react("✕").catch(() => {})
      await m.reply("✕ *Error:* " + (error.message || "Gagal mengunduh media publik."))
    } finally {
      cleanup(result)
    }
  }

  handler.help = ["reelsvideo <url>", "reelsdl <url>"]
  handler.tags = ["downloader"]
  handler.command = /^(?:reelsvideo|reelsdl)$/i
  handler.limit = true

  return { default: handler }
})
