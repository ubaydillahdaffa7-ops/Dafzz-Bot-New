const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["jarvismeme", "meme_jarvis"], category: "maker",
  owner: false, group: false, admin: false, botAdmin: false,
  desc: "Meme Jarvis dengan template vektor lokal.",
  usage: ".jarvismeme <teks>"
}
module.exports = __vx.plugin("vxnew/maker/jarvismeme", __meta, async function () {
  const { renderJarvisMeme } = require("../../lib/local-maker.js")
  const handler = async (m, { conn, usedPrefix, command, args }) => {
    const text = args.join(" ").trim()
    if (!text) return m.reply("Masukkan teks meme Jarvis.\nContoh: " + usedPrefix + command + " Jarvis, aktifkan mode hemat baterai.")
    if (text.length > 130) return m.reply("Teks maksimal 130 karakter.")
    try {
      await conn.sendMessage(m.chat, { react: { text: "⏳", key: m.key } })
      const image = await renderJarvisMeme(text)
      await conn.sendMessage(m.chat, { image, mimetype: "image/png", caption: "⌜ JARVIS MEME • LOCAL ⌟\nTemplate dirender secara lokal tanpa VXAPI." }, { quoted: m })
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (error) {
      console.error("[JARVIS MEME LOCAL]", error)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {})
      await m.reply("✕ Gagal membuat meme Jarvis: " + (error.message || error))
    }
  }
  handler.help = ["jarvismeme <teks>"]
  handler.command = ["jarvismeme", "meme_jarvis"]
  handler.tags = ["maker"]
  handler.limit = 1
  return handler
})
