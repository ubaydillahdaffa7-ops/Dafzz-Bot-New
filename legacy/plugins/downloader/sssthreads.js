// downloader/sssthreads — Threads lokal, tanpa API key/token
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["sssthreads", "threadssave"],
  category: "downloader",
  owner: false,
  group: false,
  admin: false,
  botAdmin: false,
  desc: "THREADS DOWNLOADER",
  usage: ".sssthreads <url>"
}
const __vdir = __dirname.split('\\').join('/')
module.exports = __vx.plugin("vxnew/downloader/sssthreads", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/sssthreads.js"
  const { downloadThreads, cleanupThreads } = require("../../lib/ext/src/scraper/threadsdl.js")
  const fs = require("fs")

  const handler = async (m, { conn, text, usedPrefix, command }) => {
    if (!text) return m.reply("*Format salah!*\n\nContoh: " + usedPrefix + command + " https://www.threads.com/@username/post/...")
    await m.react("[wait]").catch(() => {})
    let result
    try {
      result = await downloadThreads(text.trim())
      const baseCaption = "*THREADS*\\n\\n✦ *Request by:* " + (m.pushName || "User")
      for (let i = 0; i < result.items.length; i++) {
        const item = result.items[i]
        const caption = result.items.length > 1
          ? baseCaption + "\\n*Media:* " + (i + 1) + "/" + result.items.length
          : baseCaption
        const buffer = fs.readFileSync(item.file)
        const stamp = Date.now() + "_" + (i + 1)
        if (item.type === "video") {
          await conn.sendMessage(m.chat, {
            video: buffer,
            caption,
            mimetype: "video/mp4",
            fileName: "dafzz_threads_" + stamp + ".mp4"
          }, { quoted: m })
        } else {
          const mimetype = item.ext === ".png" ? "image/png" : item.ext === ".webp" ? "image/webp" : "image/jpeg"
          await conn.sendMessage(m.chat, { image: buffer, caption, mimetype }, { quoted: m })
        }
      }
      if (result.warning) await m.reply("⚠️ " + result.warning)
      await m.react("✓").catch(() => {})
    } catch (error) {
      await m.react("✕").catch(() => {})
      await m.reply("✕ *Error:* " + (error.message || "Gagal mengunduh media Threads publik."))
    } finally {
      cleanupThreads(result)
    }
  }

  handler.help = ["sssthreads <url>", "threadssave <url>"]
  handler.tags = ["downloader"]
  handler.command = /^(?:sssthreads|threadssave)$/i
  handler.limit = true

  return { default: handler }
})
