// Berita Liputan6 melalui RSS publik — tanpa VXAPI/API key.
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["liputan6", "liputan6news"],
  category: "news",
  owner: false,
  group: false,
  admin: false,
  botAdmin: false,
  desc: "Berita terbaru Liputan6 dari RSS publik.",
  usage: ".liputan6"
}
const __vdir = __dirname.split('\\\\').join('/')
module.exports = __vx.plugin("vxnew/news/liputan6", __meta, async function () {
  const fetch = require("../../lib/newlib/fetch.js")
  const cheerio = require("cheerio")

  const handler = async (m, { conn }) => {
    try {
      await conn.sendMessage(m.chat, { react: { text: "◌", key: m.key } })
      const response = await fetch("https://feed.liputan6.com/rss/news", {
        headers: { "User-Agent": "DAFZZBot/1.0 (public RSS reader)", "Accept": "application/rss+xml, application/xml, text/xml" },
        timeout: 20000
      })
      if (!response.ok) throw new Error("RSS Liputan6 HTTP " + response.status)
      const xml = await response.text()
      const $ = cheerio.load(xml, { xmlMode: true })
      const items = $("item").toArray().slice(0, 7)
      if (!items.length) throw new Error("Feed RSS tidak berisi berita.")
      let output = "⌜ BERITA TERBARU LIPUTAN6 ⌟\n\n"
      items.forEach((node, index) => {
        const item = $(node)
        const title = item.find("title").first().text().trim()
        const link = item.find("link").first().text().trim()
        const date = item.find("pubDate").first().text().trim()
        if (!title || !link) return
        output += "*" + (index + 1) + ". " + title + "*\n"
        if (date) output += "Waktu: " + date + "\n"
        output += "Baca: " + link + "\n\n"
      })
      output += "Sumber: Liputan6 RSS • tanpa VXAPI/API key."
      await m.reply(output.trim())
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (error) {
      console.error("[LIPUTAN6]", error)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {})
      await m.reply("✕ Gagal memuat berita Liputan6: " + (error?.message || error))
    }
  }

  handler.help = ["liputan6", "liputan6news"]
  handler.tags = ["news"]
  handler.command = /^(liputan6|liputan6news)$/i
  handler.limit = 1
  return handler
})
