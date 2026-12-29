// DAFZZ BOT — compressphoto local (Sharp, tanpa VXAPI)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["compressphoto", "compressimg", "tinypng", "kompresfoto"],
  category: "tools",
  owner: false,
  group: false,
  admin: false,
  botAdmin: false,
  desc: "Kompresi gambar lokal menggunakan Sharp.",
  usage: ".compressphoto (reply gambar)"
}
module.exports = __vx.plugin("vxnew/tools/compressphoto", __meta, async function () {
  const sharp = require("sharp")

  const handler = async (m, { conn, usedPrefix, command }) => {
    const q = m.quoted || m
    const info = q.msg || q
    const mime = String(info.mimetype || "").toLowerCase()
    if (!mime.startsWith("image/")) {
      return m.reply(
        "⌜ COMPRESS PHOTO • LOCAL ⌟\n\n" +
        "Reply gambar lalu jalankan " + usedPrefix + command + "\n" +
        "Format keluaran: WebP terkompresi • tanpa VXAPI."
      )
    }

    try {
      await conn.sendMessage(m.chat, { react: { text: "◌", key: m.key } })
      const input = await q.download()
      if (!input?.length) throw new Error("Gambar tidak berhasil diunduh.")
      if (input.length > 20 * 1024 * 1024) throw new Error("Ukuran gambar maksimal 20 MB.")

      const image = sharp(input, { limitInputPixels: 40000000, failOn: "error" }).rotate()
      const metadata = await image.metadata()
      if (!metadata.width || !metadata.height) throw new Error("Format atau dimensi gambar tidak valid.")

      const output = await image
        .resize({ width: 2560, height: 2560, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82, effort: 4, smartSubsample: true })
        .toBuffer()

      const saved = Math.max(0, (1 - output.length / input.length) * 100)
      const caption =
        "⌜ KOMPRESI GAMBAR BERHASIL ⌟\n\n" +
        "Ukuran awal: " + (input.length / 1024).toFixed(2) + " KB\n" +
        "Ukuran akhir: " + (output.length / 1024).toFixed(2) + " KB\n" +
        "Pengurangan: " + saved.toFixed(1) + "%\n" +
        "Dimensi: " + metadata.width + " × " + metadata.height + "\n\n" +
        "Engine: Sharp • lokal • tanpa API eksternal"

      await conn.sendMessage(m.chat, { image: output, mimetype: "image/webp", caption }, { quoted: m })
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
