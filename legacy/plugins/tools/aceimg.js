// DAFZZ BOT — ACEIMG local image processor (Sharp, no upload API)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["aceimg"],
  category: "tools",
  owner: false,
  group: false,
  admin: false,
  botAdmin: false,
  desc: "Optimasi dan konversi gambar secara lokal menggunakan Sharp.",
  usage: ".aceimg (reply gambar) [auto|jpg|png|webp]"
}
const __vdir = __dirname.split("\\").join("/")
module.exports = __vx.plugin("vxnew/tools/aceimg", __meta, async function () {
  const sharp = require("sharp")

  const handler = async (m, { conn, text, usedPrefix, command }) => {
    const q = m.quoted || m
    const info = q.msg || q
    const mime = String(info.mimetype || "").toLowerCase()
    if (!mime.startsWith("image/")) {
      return m.reply(
        "⌜ ACEIMG LOCAL ⌟\n\n" +
        "Reply gambar lalu gunakan:\n" +
        usedPrefix + command + "\n\n" +
        "Format opsional: auto, jpg, png, atau webp.\n" +
        "Contoh: " + usedPrefix + command + " webp"
      )
    }

    try {
      await conn.sendMessage(m.chat, { react: { text: "◌", key: m.key } })
      const input = await q.download()
      if (!input?.length) throw new Error("Gambar tidak berhasil diunduh.")
      if (input.length > 20 * 1024 * 1024) throw new Error("Ukuran gambar maksimal 20 MB.")

      const requested = String(text || "auto").trim().toLowerCase()
      if (!["auto", "jpg", "jpeg", "png", "webp"].includes(requested)) {
        throw new Error("Format tidak dikenal. Pilih auto, jpg, png, atau webp.")
      }

      const image = sharp(input, { limitInputPixels: 40000000, failOn: "error" }).rotate()
      const metadata = await image.metadata()
      const format = requested === "auto"
        ? (metadata.hasAlpha ? "png" : "jpeg")
        : requested === "jpg" ? "jpeg" : requested
      const pipeline = image.resize({
        width: 2560,
        height: 2560,
        fit: "inside",
        withoutEnlargement: true
      })

      let output
      let extension
      let outputMime
      if (format === "png") {
        output = await pipeline.png({ compressionLevel: 8, palette: false }).toBuffer()
        extension = "png"
        outputMime = "image/png"
      } else if (format === "webp") {
        output = await pipeline.webp({ quality: 86, effort: 4 }).toBuffer()
        extension = "webp"
        outputMime = "image/webp"
      } else {
        output = await pipeline.flatten({ background: "#ffffff" }).jpeg({ quality: 86, mozjpeg: true }).toBuffer()
        extension = "jpg"
        outputMime = "image/jpeg"
      }

      const before = (input.length / 1024).toFixed(1)
      const after = (output.length / 1024).toFixed(1)
      const saved = input.length ? Math.max(0, (1 - output.length / input.length) * 100).toFixed(1) : "0.0"

      await conn.sendMessage(m.chat, {
        image: output,
        mimetype: outputMime,
        caption:
          "⌜ ACEIMG • LOCAL PROCESSING ⌟\n\n" +
          "Format: " + extension.toUpperCase() + "\n" +
          "Dimensi asal: " + (metadata.width || "?") + " × " + (metadata.height || "?") + "\n" +
          "Ukuran: " + before + " KB → " + after + " KB\n" +
          "Pengurangan ukuran: " + saved + "%\n" +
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
