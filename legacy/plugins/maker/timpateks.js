const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["timpateks"], category: "maker",
  owner: false, group: false, admin: false, botAdmin: false,
  desc: "Membuat kartu teks secara lokal tanpa API eksternal.",
  usage: ".timpateks Nama|Teks"
}
module.exports = __vx.plugin("vxnew/maker/timpateks", __meta, async function () {
  const { renderTextCard } = require("../../lib/local-maker.js")
  const handler = async (m, { conn, text, usedPrefix, command }) => {
    const input = String(text || "")
    const split = input.indexOf("|")
    if (split < 1 || !input.slice(split + 1).trim()) {
      return m.reply("Format salah.\nContoh: " + usedPrefix + command + " Rin|Katanya jangan menyerah...")
    }
    const name = input.slice(0, split).trim()
    const quote = input.slice(split + 1).trim()
    if (name.length > 40 || quote.length > 180) return m.reply("Nama maksimal 40 karakter dan teks maksimal 180 karakter.")
    try {
      await conn.sendMessage(m.chat, { react: { text: "⏳", key: m.key } })
      const image = await renderTextCard({ title: name.toUpperCase(), text: quote, accent: "#f0abfc", footer: "TIMPA TEKS • DAFZZ BOT LOCAL" })
      await conn.sendMessage(m.chat, { image, mimetype: "image/png", caption: "⌜ TIMPA TEKS • LOCAL ⌟\nDibuat langsung di perangkat bot tanpa VXAPI." }, { quoted: m })
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (error) {
      console.error("[TIMPA TEKS LOCAL]", error)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {})
      await m.reply("✕ Gagal membuat gambar teks: " + (error.message || error))
    }
  }
  handler.help = ["timpateks Nama|Teks"]
  handler.tags = ["maker"]
  handler.command = /^timpateks$/i
  handler.limit = 1
  return handler
})
