const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["beautifulmeme"], category: "maker",
  owner: false, group: false, admin: false, botAdmin: false,
  desc: "Kolase dua gambar dengan renderer lokal.",
  usage: ".beautifulmeme <url_gambar1>|<url_gambar2>"
}
module.exports = __vx.plugin("vxnew/maker/beautifulmeme", __meta, async function () {
  const { renderBeautifulMeme } = require("../../lib/local-maker.js")
  const handler = async (m, { conn, text, usedPrefix, command }) => {
    const parts = String(text || "").split("|").map(x => x.trim())
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      return m.reply("Format salah.\nContoh: " + usedPrefix + command + " https://contoh.com/foto1.jpg|https://contoh.com/foto2.jpg")
    }
    try {
      await conn.sendMessage(m.chat, { react: { text: "⏳", key: m.key } })
      const image = await renderBeautifulMeme(parts[0], parts[1])
      await conn.sendMessage(m.chat, { image, mimetype: "image/jpeg", caption: "⌜ BEAUTIFUL MEME • LOCAL ⌟\nGambar diunduh dari URL yang kamu kirim, lalu diproses lokal dengan Sharp. Tanpa VXAPI." }, { quoted: m })
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (error) {
      console.error("[BEAUTIFUL MEME LOCAL]", error)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {})
      await m.reply("✕ Gagal membuat Beautiful Meme: " + (error.message || error))
    }
  }
  handler.help = ["beautifulmeme <url_gambar1>|<url_gambar2>"]
  handler.tags = ["maker"]
  handler.command = /^beautifulmeme$/i
  handler.limit = 1
  return handler
})
