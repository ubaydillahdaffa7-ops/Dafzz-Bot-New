// DAFZZ BOT — ACEIMG local high-quality converter (Sharp, no upload API).
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["aceimg"],
  category: "tools",
  owner: false,
  group: false,
  admin: false,
  botAdmin: false,
  desc: "Konversi gambar lokal dengan kualitas tinggi dan tanpa resize.",
  usage: ".aceimg (reply gambar) [auto|jpg|png|webp]"
}
const __vdir = __dirname.split("\\").join("/")
module.exports = __vx.plugin("vxnew/tools/aceimg", __meta, async function () {
  const sharp = require("sharp")
  const handler = async (m, { conn, text, usedPrefix, command }) => {
    const q = m.quoted || m
    const info = q.msg || q
    const mime = String(info.mimetype || q.mimetype || "").toLowerCase()
    if (!mime.startsWith("image/")) return m.reply(
      "⌜ ACEIMG • HIGH QUALITY ⌟\n\nReply gambar lalu gunakan " + usedPrefix + command +
      "\nFormat: auto, jpg, png, webp. Tidak ada resize otomatis."
    )
    try {
      await conn.sendMessage(m.chat, { react: { text: "◌", key: m.key } })
      const input = await q.download()
      if (!Buffer.isBuffer(input) || !input.length) throw new Error("Gambar tidak berhasil diunduh.")
      if (input.length > 25 * 1024 * 1024) throw new Error("Ukuran gambar maksimal 25 MB.")
      const image = sharp(input, { limitInputPixels: 40000000, failOn: "error" }).rotate()
      const meta = await image.metadata()
      if (!meta.width || !meta.height) throw new Error("Dimensi gambar tidak valid.")
      if ((meta.pages || 1) > 1) throw new Error("Gambar animasi tidak diproses agar animasinya tidak hilang.")
      const requested = String(text || "auto").trim().toLowerCase()
      if (!["auto", "jpg", "jpeg", "png", "webp"].includes(requested)) throw new Error("Pilih auto, jpg, png, atau webp.")
      const sourceFormat = ["jpeg", "png", "webp"].includes(meta.format) ? meta.format : "png"
      const format = requested === "auto" ? sourceFormat : (requested === "jpg" ? "jpeg" : requested)
      let output, outputMime, extension, note = ""
      if (requested === "auto" && format === "jpeg") {
        // Keep the original JPEG bitstream to avoid a second lossy encode.
        output = input
        note = "JPEG asli dipertahankan tanpa re-encode"
      } else if (format === "png") {
        output = await image.png({ compressionLevel: 9, adaptiveFiltering: true, palette: false }).toBuffer()
        note = "PNG lossless"
      } else if (format === "webp") {
        output = await image.webp({ lossless: true, effort: 6, nearLossless: false }).toBuffer()
        note = "WebP lossless"
      } else {
        output = await image.flatten({ background: "#ffffff" }).jpeg({
          quality: 100, mozjpeg: true, chromaSubsampling: "4:4:4"
        }).toBuffer()
        note = "JPEG quality 100 • 4:4:4 (konversi JPEG tetap bersifat lossy)"
      }
      outputMime = format === "jpeg" ? "image/jpeg" : "image/" + format
      extension = format === "jpeg" ? "jpg" : format
      const before = (input.length / 1024).toFixed(1)
      const after = (output.length / 1024).toFixed(1)
      await conn.sendMessage(m.chat, {
        image: output, mimetype: outputMime,
        caption:
          "⌜ ACEIMG • LOCAL PROCESSING ⌟\n\n" +
          "Format: " + extension.toUpperCase() + "\n" +
          "Dimensi: " + meta.width + " × " + meta.height + " px\n" +
          "Ukuran: " + before + " KB → " + after + " KB\n" +
          "Metode: " + note + "\n" +
          "Engine: Sharp • tanpa API eksternal"
      }, { quoted: m })
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (error) {
      console.error("[ACEIMG LOCAL]", error)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {})
      await m.reply("✕ ACEIMG gagal: " + (error?.message || error))
    }
  }
  handler.help = ["aceimg (reply gambar) [auto|jpg|png|webp]"]
  handler.tags = ["tools"]
  handler.command = ["aceimg"]
  handler.limit = 1
  return handler
})
