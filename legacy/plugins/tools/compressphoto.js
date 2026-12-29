// DAFZZ BOT — lossless image compression with Sharp (no VXAPI).
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["compressphoto", "compressimg", "tinypng", "kompresfoto"],
  category: "tools",
  owner: false,
  group: false,
  admin: false,
  botAdmin: false,
  desc: "Kompresi lossless gambar lokal tanpa mengubah resolusi.",
  usage: ".compressphoto (reply gambar)"
}
module.exports = __vx.plugin("vxnew/tools/compressphoto", __meta, async function () {
  const sharp = require("sharp")
  const MAX_BYTES = 25 * 1024 * 1024
  const handler = async (m, { conn, usedPrefix, command }) => {
    const q = m.quoted || m
    const info = q.msg || q
    const mime = String(info.mimetype || q.mimetype || "").toLowerCase()
    if (!mime.startsWith("image/")) return m.reply(
      "⌜ COMPRESS PHOTO • LOSSLESS ⌟\n\nReply gambar lalu jalankan " + usedPrefix + command + "\n" +
      "Resolusi tidak diturunkan. PNG/WebP dikompresi tanpa mengubah pixel; JPEG dikemas ke WebP lossless."
    )
    try {
      await conn.sendMessage(m.chat, { react: { text: "◌", key: m.key } })
      const input = await q.download()
      if (!Buffer.isBuffer(input) || !input.length) throw new Error("Gambar tidak berhasil diunduh.")
      if (input.length > MAX_BYTES) throw new Error("Ukuran gambar maksimal 25 MB.")
      const image = sharp(input, { limitInputPixels: 40000000, failOn: "error" }).rotate()
      const meta = await image.metadata()
      if (!meta.width || !meta.height) throw new Error("Format atau dimensi gambar tidak valid.")
      if ((meta.pages || 1) > 1) throw new Error("Gambar animasi tidak diproses agar frame tidak hilang.")
      let output, outputMime, extension
      if (meta.format === "png") {
        output = await image.png({ compressionLevel: 9, adaptiveFiltering: true, palette: false }).toBuffer()
        outputMime = "image/png"; extension = "png"
      } else if (meta.format === "jpeg" || meta.format === "webp") {
        // WebP lossless preserves decoded pixels and alpha; no resize or lossy quality setting.
        output = await image.webp({ lossless: true, effort: 6, nearLossless: false }).toBuffer()
        outputMime = "image/webp"; extension = "webp"
      } else {
        throw new Error("Format " + String(meta.format).toUpperCase() + " belum didukung untuk kompresi lossless. Gunakan .convertimg untuk konversi.")
      }
      const useOriginal = output.length >= input.length
      const finalBuffer = useOriginal ? input : output
      const finalMime = useOriginal ? mime : outputMime
      const finalExt = useOriginal ? (meta.format === "jpeg" ? "jpg" : meta.format) : extension
      const saved = Math.max(0, (1 - finalBuffer.length / input.length) * 100)
      const caption =
        "⌜ KOMPRESI GAMBAR SELESAI ⌟\n\n" +
        "Ukuran awal: " + (input.length / 1024).toFixed(2) + " KB\n" +
        "Ukuran akhir: " + (finalBuffer.length / 1024).toFixed(2) + " KB\n" +
        "Pengurangan: " + saved.toFixed(1) + "%\n" +
        "Dimensi: " + meta.width + " × " + meta.height + " px\n" +
        "Metode: " + (useOriginal ? "File asli dipertahankan (hasil kompresi lebih besar)" : "Lossless • tanpa resize") + "\n" +
        "Engine: Sharp lokal • tanpa API eksternal"
      await conn.sendMessage(m.chat, { image: finalBuffer, mimetype: finalMime, caption, fileName: "dafzz-compressed." + finalExt }, { quoted: m })
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (error) {
      console.error("[COMPRESSPHOTO LOCAL]", error)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {})
      await m.reply("✕ Kompres foto gagal: " + (error?.message || error))
    }
  }
  handler.help = ["compressphoto (reply gambar)", "compressimg (reply gambar)"]
  handler.tags = ["tools"]
  handler.command = /^(compressphoto|compressimg|tinypng|kompresfoto)$/i
  handler.limit = 1
  return handler
})
