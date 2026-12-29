// DAFZZ BOT — IQC Dark
// Mengikuti alur generator dan pengiriman gambar yang sudah terbukti bekerja pada .iqc.
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": ["iqcdark"],
  "category": "maker",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Membuat iOS Quote Chat.",
  "usage": ".iqcdark <teks> atau reply pesan"
}
const __vdir = __dirname.split('\\\\').join('/')
module.exports = __vx.plugin("vxnew/maker/iqcdark", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/iqcdark.js"
  const __vxExports = {}

  const handler = async (m, { conn, text, usedPrefix, command }) => {
    try {
      const targetText = String(text || (m.quoted && m.quoted.text ? m.quoted.text : "")).trim()

      if (!targetText) {
        return m.reply(
          "*FITUR IQC DARK*\\n\\n" +
          "Ketik: " + (usedPrefix || ".") + command + " <teks>\\n" +
          "Atau reply pesan teks lalu ketik " + (usedPrefix || ".") + command
        )
      }

      await conn.sendMessage(m.chat, { react: { text: "⏳", key: m.key } })

      // Gunakan pola API dan pengiriman gambar yang sama dengan .iqc.
      const apiUrl = `https://my.izuka-api.xyz/api/canvas/iqc?text=${encodeURIComponent(targetText)}`
      await conn.sendMessage(m.chat, { image: { url: apiUrl } }, { quoted: m })

      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (error) {
      console.error("[IQCDARK ERROR]", error)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => null)
      return m.reply("Gagal membuat quote. Silakan coba lagi.")
    }
  }

  handler.help = ["iqcdark <teks>"]
  handler.tags = ["maker"]
  handler.command = /^iqcdark$/i
  handler.limit = true
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => handler })
  return __vxExports
})
