// DAFZZ BOT — SHARPIFY lokal menggunakan Sharp, tanpa VXAPI/API key.
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["sharpify", "pertajamgambar"],
  category: "ai",
  owner: false, group: false, admin: false, botAdmin: false,
  desc: "Pertajam gambar secara lokal dengan Sharp.",
  usage: ".sharpify (reply gambar) [sigma 0.3-2.5]"
}
module.exports = __vx.plugin("vxnew/ai/sharpify", __meta, async function () {
  const sharp = require("sharp")
  const handler = async (m, { conn, text, usedPrefix, command }) => {
    const q = m.quoted || m
    const info = q.msg || q
    const mime = String(info.mimetype || q.mimetype || "").toLowerCase()
    if (!mime.startsWith("image/")) return m.reply(
      "⌜ SHARPIFY • LOCAL IMAGE ⌟\n\nReply/kirim gambar lalu gunakan " + usedPrefix + command +
      "\nOpsional: sigma 0.3–2.5 (default 1.0).\nContoh: " + usedPrefix + command + " 1.2"
    )
    try {
      await conn.sendMessage(m.chat, { react: { text: "◌", key: m.key } })
      const input = await q.download()
      if (!Buffer.isBuffer(input) || !input.length) throw new Error("Gambar gagal diunduh.")
      if (input.length > 25 * 1024 * 1024) throw new Error("Ukuran gambar maksimal 25 MB.")
      const image = sharp(input, { limitInputPixels: 40000000, failOn: "error" }).rotate()
      const meta = await image.metadata()
      if (!meta.width || !meta.height) throw new Error("Dimensi gambar tidak valid.")
      if ((meta.pages || 1) > 1) throw new Error("Gambar animasi tidak didukung agar frame tidak hilang.")
      const sigma = text && text.trim() ? Number(text.trim()) : 1
      if (!Number.isFinite(sigma) || sigma < 0.3 || sigma > 2.5) throw new Error("Sigma harus antara 0.3 sampai 2.5.")
      let pipeline = image.sharpen(sigma)
      if (meta.format === "jpeg") pipeline = pipeline.jpeg({ quality: 95, mozjpeg: true, chromaSubsampling: "4:4:4" })
      else if (meta.format === "webp") pipeline = pipeline.webp({ quality: 95, effort: 5 })
      else if (meta.format === "png") pipeline = pipeline.png({ compressionLevel: 9 })
      else pipeline = pipeline.png({ compressionLevel: 9 })
      const output = await pipeline.toBuffer()
      const format = meta.format === "jpeg" ? "jpeg" : (meta.format === "webp" ? "webp" : "png")
      const ext = format === "jpeg" ? "jpg" : format
      await conn.sendMessage(m.chat, {
        image: output,
        mimetype: "image/" + format,
        caption: "⌜ SHARPIFY BERHASIL ⌟\n\nDimensi: " + meta.width + " × " + meta.height + " px\nSigma: " + sigma +
          "\nEngine: Sharp lokal • tanpa API eksternal\nCatatan: penajaman lokal, bukan AI super-resolution."
      }, { quoted: m })
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (e) {
      console.error("[SHARPIFY LOCAL]", e)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {})
      await m.reply("✕ Sharpify gagal: " + (e.message || e))
    }
  }
  handler.help = ["sharpify (reply gambar) [sigma]"]
  handler.tags = ["ai"]
  handler.command = ["sharpify", "pertajamgambar"]
  handler.premium = true
  handler.limit = 1
  return handler
})
