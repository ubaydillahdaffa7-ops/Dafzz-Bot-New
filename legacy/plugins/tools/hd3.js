// DAFZZ BOT — HD3 local upscaler using Sharp/Lanczos3; no VXAPI/API key.
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["hd3", "remini3", "superhd", "hdv3"],
  category: "tools",
  owner: false, group: false, admin: false, botAdmin: false,
  desc: "Perbesar resolusi gambar secara lokal dengan Lanczos3 dan sharpening.",
  usage: ".hd3 (reply gambar) [2|4]"
}
module.exports = __vx.plugin("vxnew/tools/hd3", __meta, async function () {
  const sharp = require("sharp")
  const MAX_PIXELS = 40000000
  const handler = async (m, { conn, text, usedPrefix, command }) => {
    const q = m.quoted || m
    const info = q.msg || q
    const mime = String(info.mimetype || q.mimetype || "").toLowerCase()
    if (!mime.startsWith("image/")) return m.reply(
      "⌜ HD3 • LOCAL UPSCALE ⌟\n\nReply gambar lalu gunakan " + usedPrefix + command +
      "\nSkala: 2 atau 4 (default 2).\nContoh: " + usedPrefix + command + " 2"
    )
    try {
      await conn.sendMessage(m.chat, { react: { text: "◌", key: m.key } })
      const input = await q.download()
      if (!Buffer.isBuffer(input) || !input.length) throw new Error("Gambar gagal diunduh.")
      if (input.length > 25 * 1024 * 1024) throw new Error("Ukuran gambar maksimal 25 MB.")
      const source = sharp(input, { limitInputPixels: MAX_PIXELS, failOn: "error" }).rotate()
      const meta = await source.metadata()
      if (!meta.width || !meta.height) throw new Error("Dimensi gambar tidak valid.")
      if ((meta.pages || 1) > 1) throw new Error("Gambar animasi tidak didukung.")
      const scale = text && text.trim() ? Number(text.trim()) : 2
      if (![2, 4].includes(scale)) throw new Error("Skala hanya 2 atau 4.")
      const width = meta.width * scale
      const height = meta.height * scale
      if (width * height > MAX_PIXELS || width > 12000 || height > 12000) {
        throw new Error("Hasil melebihi batas aman 40 megapixel / 12000 px. Gunakan skala 2.")
      }
      let pipeline = source.resize({ width, height, fit: "fill", kernel: sharp.kernel.lanczos3 }).sharpen(0.8)
      let format = meta.format
      if (format === "jpeg") pipeline = pipeline.jpeg({ quality: 94, mozjpeg: true, chromaSubsampling: "4:4:4" })
      else if (format === "webp") pipeline = pipeline.webp({ quality: 94, effort: 5 })
      else pipeline = pipeline.png({ compressionLevel: 8 })
      const output = await pipeline.toBuffer()
      const outFormat = format === "jpeg" ? "jpeg" : (format === "webp" ? "webp" : "png")
      await conn.sendMessage(m.chat, {
        image: output,
        mimetype: "image/" + outFormat,
        caption: "⌜ HD3 • UPSCALE LOKAL ⌟\n\nResolusi: " + meta.width + " × " + meta.height + " → " + width + " × " + height +
          " px\nSkala: " + scale + "x\nMetode: Lanczos3 + sharpening • Sharp\nCatatan: memperbesar pixel, bukan AI detail reconstruction."
      }, { quoted: m })
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (e) {
      console.error("[HD3 LOCAL]", e)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {})
      await m.reply("✕ HD3 gagal: " + (e.message || e))
    }
  }
  handler.help = ["hd3 (reply gambar) [2|4]", "remini3 (reply gambar) [2|4]", "superhd (reply gambar) [2|4]"]
  handler.tags = ["tools"]
  handler.command = /^(hd3|remini3|superhd|hdv3)$/i
  handler.limit = 1
  return handler
})
