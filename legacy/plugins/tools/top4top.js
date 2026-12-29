// top4top.js — unggah langsung ke layanan publik tanpa VXAPI/API key.
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["top4top"],
  category: "tools",
  owner: false,
  group: false,
  admin: false,
  botAdmin: false,
  desc: "Unggah media melalui Catbox (Top4Top alias).",
  usage: ".top4top (reply media)"
}
const __vdir = __dirname.split('\\\\').join('/')
module.exports = __vx.plugin("vxnew/tools/top4top", __meta, async function () {
  const uploadPublicFile = require("../../lib/public-upload.js").uploadPublicFile

  const handler = async (m, { conn, usedPrefix, command }) => {
    const q = m.quoted || m
    const mime = (q.msg || q).mimetype || ""
    if (!mime) return m.reply("Balas media/file yang ingin diunggah.\\nContoh: " + usedPrefix + command + " (reply media)")

    try {
      await conn.sendMessage(m.chat, { react: { text: "◌", key: m.key } })
      const media = await q.download()
      if (!media?.length) throw new Error("Gagal mengunduh media.")
      const ext = (mime.split("/")[1] || "bin").replace(/[^a-z0-9.+-]/gi, "")
      const filename = "dafzz_" + Date.now() + "." + ext
      const url = await uploadPublicFile(media, filename, mime, false)
      const size = media.length < 1024 * 1024
        ? (media.length / 1024).toFixed(2) + " KB"
        : (media.length / (1024 * 1024)).toFixed(2) + " MB"
      const expiry = false ? "\\nMasa simpan: 1 jam" : ""
      await m.reply("⌜ UPLOAD BERHASIL ⌟\\n\\nURL: " + url + "\\nUkuran: " + size + "\\nTipe: " + mime + expiry + "\\nServer: Catbox\\n\\nTanpa VXAPI / API key.")
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (error) {
      console.error("[TOP4TOP]", error)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {})
      await m.reply("✕ Gagal upload: " + (error?.message || error))
    }
  }

  handler.help = ["top4top (reply media)"]
  handler.tags = ["tools"]
  handler.command = ["top4top"]
  handler.limit = 1
  return handler
})
