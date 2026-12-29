// DAFZZ BOT — recolor sederhana lokal dengan Sharp, tanpa VXAPI/API key.
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["recolor"],
  category: "ai",
  owner: false, group: false, admin: false, botAdmin: false,
  desc: "Geser hue/warna gambar secara lokal.",
  usage: ".recolor (reply gambar) [hue 0-360]"
}
module.exports = __vx.plugin("vxnew/ai/recolor", __meta, async function () {
  const sharp = require("sharp")
  const handler = async (m, { conn, text, usedPrefix, command }) => {
    const q = m.quoted || m
    const info = q.msg || q
    const mime = String(info.mimetype || q.mimetype || "").toLowerCase()
    if (!mime.startsWith("image/")) return m.reply(
      "⌜ RECOLOR • SIMPLE LOCAL ⌟\n\nReply gambar lalu gunakan " + usedPrefix + command +
      "\nHue 0–360 (default 180). Contoh: " + usedPrefix + command + " 210"
    )
    try {
      await conn.sendMessage(m.chat, { react: { text: "◌", key: m.key } })
      const input = await q.download()
      if (!Buffer.isBuffer(input) || !input.length) throw new Error("Gambar gagal diunduh.")
      if (input.length > 25 * 1024 * 1024) throw new Error("Ukuran gambar maksimal 25 MB.")
      const source = sharp(input, { limitInputPixels: 40000000, failOn: "error" }).rotate()
      const meta = await source.metadata()
      if (!meta.width || !meta.height) throw new Error("Dimensi gambar tidak valid.")
      if ((meta.pages || 1) > 1) throw new Error("Gambar animasi tidak didukung.")
      const hue = text && text.trim() ? Number(text.trim()) : 180
      if (!Number.isInteger(hue) || hue < 0 || hue > 360) throw new Error("Hue harus bilangan bulat 0–360.")
      let pipeline = source.modulate({ hue: hue, saturation: 1.15 })
      if (meta.format === "jpeg") pipeline = pipeline.jpeg({ quality: 94, mozjpeg: true, chromaSubsampling: "4:4:4" })
      else if (meta.format === "webp") pipeline = pipeline.webp({ quality: 94, effort: 5 })
      else pipeline = pipeline.png({ compressionLevel: 8 })
      const output = await pipeline.toBuffer()
      const format = meta.format === "jpeg" ? "jpeg" : (meta.format === "webp" ? "webp" : "png")
      await conn.sendMessage(m.chat, {
        image: output,
        mimetype: "image/" + format,
        caption: "⌜ RECOLOR BERHASIL ⌟\n\nHue: " + hue + "°\nSaturasi: 1.15x\nMetode: rotasi hue global • Sharp lokal\nCatatan: recolor sederhana, bukan recolor AI selektif per objek."
      }, { quoted: m })
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (e) {
      console.error("[RECOLOR LOCAL]", e)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {})
      await m.reply("✕ Recolor gagal: " + (e.message || e))
    }
  }
  handler.help = ["recolor (reply gambar) [hue 0-360]"]
  handler.tags = ["ai"]
  handler.command = ["recolor"]
  handler.premium = true
  handler.limit = 1
  return handler
})
