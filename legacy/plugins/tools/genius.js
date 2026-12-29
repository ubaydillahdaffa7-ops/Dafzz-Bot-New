// DAFZZ BOT — Genius metadata search via public geniURL service (no API key).
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["genius", "geniuslyrics"],
  category: "tools",
  owner: false, group: false, admin: false, botAdmin: false,
  desc: "Cari metadata lagu dan tautan Genius melalui endpoint publik.",
  usage: ".genius <judul lagu / artis>"
}
module.exports = __vx.plugin("vxnew/tools/genius", __meta, async function () {
  const handler = async (m, { conn, text, usedPrefix, command }) => {
    const query = String(text || "").trim()
    if (!query) return m.reply("⌜ GENIUS SEARCH ⌟\n\nContoh: " + usedPrefix + command + " Coldplay Yellow")
    if (query.length > 180) return m.reply("Query maksimal 180 karakter.")
    try {
      await conn.sendMessage(m.chat, { react: { text: "◌", key: m.key } })
      const url = "https://api.sv443.net/geniurl/search?q=" + encodeURIComponent(query) + "&format=json"
      const response = await fetch(url, { headers: { accept: "application/json", "user-agent": "DAFZZ-BOT/1.0" }, signal: AbortSignal.timeout(15000) })
      if (!response.ok) throw new Error("Layanan publik Genius merespons HTTP " + response.status + ".")
      const data = await response.json()
      if (data.error || !Array.isArray(data.all) || !data.all.length) throw new Error(data.message || "Lagu tidak ditemukan.")
      const results = data.all.slice(0, 5)
      let output = "♪ *GENIUS MUSIC SEARCH*\nQuery: " + query + "\n\n"
      for (let i = 0; i < results.length; i++) {
        const item = results[i] || {}
        const meta = item.meta || {}
        const artist = meta.artists || (meta.primaryArtist && meta.primaryArtist.name) || "Artis tidak tersedia"
        output += "*" + (i + 1) + ". " + (meta.title || meta.fullTitle || "Judul tidak tersedia") + "*\n"
        output += "• Artis: " + artist + "\n"
        if (meta.releaseDate && meta.releaseDate.year) output += "• Rilis: " + meta.releaseDate.year + "\n"
        if (item.url) output += "• Genius: " + item.url + "\n"
        output += "\n"
      }
      output += "_Metadata dan tautan saja; lirik lengkap tetap dibaca di situs Genius._\nSumber: geniURL public endpoint."
      const imageUrl = results[0] && results[0].resources && results[0].resources.thumbnail
      if (imageUrl && /^https:\/\//i.test(imageUrl)) {
        await conn.sendMessage(m.chat, { image: { url: imageUrl }, caption: output.trim() }, { quoted: m }).catch(() => m.reply(output.trim()))
      } else await m.reply(output.trim())
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (e) {
      console.error("[GENIUS PUBLIC]", e)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {})
      await m.reply("✕ Genius search gagal: " + (e.message || e) + "\nLayanan publik dapat membatasi request.")
    }
  }
  handler.help = ["genius <judul lagu / artis>"]
  handler.tags = ["tools", "search"]
  handler.command = /^(genius|geniuslyrics)$/i
  handler.limit = 1
  return handler
})
