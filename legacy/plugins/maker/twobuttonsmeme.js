const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["twobuttonsmeme", "meme2tombol"], category: "maker",
  owner: false, group: false, admin: false, botAdmin: false,
  desc: "Meme dua pilihan dengan template vektor lokal.",
  usage: ".twobuttonsmeme <pilihan1>|<pilihan2>|<judul_opsional>"
}
module.exports = __vx.plugin("vxnew/maker/twobuttonsmeme", __meta, async function () {
  const { renderTwoButtonsMeme } = require("../../lib/local-maker.js")
  const handler = async (m, { conn, usedPrefix, command, args }) => {
    const raw = args.join(" ")
    const parts = raw.split("|").map(x => x.trim())
    const left = parts[0], right = parts[1], title = parts[2] || "PILIHAN SULIT"
    if (!left || !right) return m.reply("Harus ada dua pilihan dipisah tanda '|'.\nContoh: " + usedPrefix + command + " Tidur|Begadang")
    if (left.length > 42 || right.length > 42 || title.length > 32) return m.reply("Masing-masing pilihan maksimal 42 karakter dan judul 32 karakter.")
    try {
      await conn.sendMessage(m.chat, { react: { text: "⏳", key: m.key } })
      const image = await renderTwoButtonsMeme(left, right, title)
      await conn.sendMessage(m.chat, { image, mimetype: "image/png", caption: "⌜ TWO BUTTONS MEME • LOCAL ⌟\nTemplate dibuat dan dirender lokal tanpa VXAPI." }, { quoted: m })
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (error) {
      console.error("[TWO BUTTONS MEME LOCAL]", error)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {})
      await m.reply("✕ Gagal membuat meme dua pilihan: " + (error.message || error))
    }
  }
  handler.help = ["twobuttonsmeme <pilihan1>|<pilihan2>|<judul_opsional>"]
  handler.command = ["twobuttonsmeme", "meme2tombol", "meme2"]
  handler.tags = ["maker"]
  handler.limit = 1
  return handler
})
