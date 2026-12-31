// downloader/savett — TTGet API gratis
const axios = require("axios")
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["savett", "savetiktok"],
  category: "downloader",
  owner: false,
  group: false,
  admin: false,
  botAdmin: false,
  desc: "TIKTOK",
  usage: ".savett <url>"
}
const __vdir = __dirname.split('\\').join('/')
module.exports = __vx.plugin("vxnew/downloader/savett", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/savett.js"
  const handler = async (m, { conn, text, usedPrefix, command }) => {
    if (!text) return m.reply("*Format salah!*\n\nContoh: " + usedPrefix + command + " https://...")
    try {
      await m.react("[wait]").catch(() => {})
      let parsed
      try { parsed = new URL(text.trim()) } catch { throw new Error("Link TikTok tidak valid.") }
      if (parsed.protocol !== "https:" || !/(^|\.)tiktok\.com$/i.test(parsed.hostname)) {
        throw new Error("Gunakan link HTTPS dari TikTok.")
      }
      const response = await axios.get("https://api.ttget.com/free/tiktok", {
        params: { url: parsed.toString() },
        timeout: 45000,
        headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0" }
      })
      const payload = response.data
      if (!payload || typeof payload !== "object") throw new Error("Respons TTGet tidak valid.")
      if (payload.code === -1) throw new Error("Kuota gratis TTGet habis (5 permintaan per IP per hari).")
      const data = payload.data && typeof payload.data === "object" ? payload.data : payload
      const pick = (...values) => values.find(v => typeof v === "string" && /^https:\/\//i.test(v))
      const list = (...values) => {
        for (const value of values) {
          if (!Array.isArray(value)) continue
          const urls = value.map(v => typeof v === "string" ? v : v?.url || v?.src)
            .filter(v => typeof v === "string" && /^https:\/\//i.test(v))
          if (urls.length) return urls
        }
        return []
      }
      const images = list(data.images, data.image_urls, data.photo_urls, data.photos, data.slides, data.image_list)
      const mediaUrl = images[0] || pick(data.video_link_nwm, data.video_url, data.video, data.play, data.hdplay)
      if (!mediaUrl) throw new Error(payload.message || data.message || "TTGet tidak menyediakan media untuk tautan ini.")
      const media = await axios.get(mediaUrl, {
        responseType: "arraybuffer",
        timeout: 60000,
        maxContentLength: 100 * 1024 * 1024
      })
      const buffer = Buffer.from(media.data)
      if (!buffer.length) throw new Error("File media kosong.")
      const author = data.author && typeof data.author === "object"
        ? (data.author.nickname || data.author.unique_id || data.author.name)
        : data.author_name
      const caption = "*TIKTOK*\n\n" + (data.title || data.desc || data.caption || "-") +
        (author ? "\n*Author:* " + author : "") +
        "\n✦ *Request by:* " + (m.pushName || "User")
      if (images.length) {
        await conn.sendMessage(m.chat, { image: buffer, caption }, { quoted: m })
      } else {
        await conn.sendMessage(m.chat, { video: buffer, mimetype: "video/mp4", caption }, { quoted: m })
      }
      await m.react("✓").catch(() => {})
    } catch (error) {
      await m.react("✕").catch(() => {})
      await m.reply("✕ *Error:* " + (error.message || "Gagal mengunduh media TikTok."))
    }
  }
  handler.help = ["savett <url>", "savetiktok <url>"]
  handler.tags = ["downloader"]
  handler.command = /^(?:savett|savetiktok)$/i
  handler.limit = true
  return { default: handler }
})
