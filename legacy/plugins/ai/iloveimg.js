// DAFZZ BOT — iloveimg local image compression (Sharp, tanpa VXAPI)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["iloveimg", "compressimage"],
  category: "ai",
  owner: false,
  group: false,
  admin: false,
  botAdmin: false,
  desc: "Kompresi gambar lokal menggunakan Sharp.",
  usage: ".iloveimg (reply gambar)"
}
module.exports = __vx.plugin("vxnew/ai/iloveimg", __meta, async function () {
  const sharp = require("sharp")

  const handler = async (m, { conn, usedPrefix, command }) => {
    const q = m.quoted || m
    const info = q.msg || q
    const mime = String(info.mimetype || "").toLowerCase()
    if (!mime.startsWith("image/")) {
      return m.reply(
        "⌜ ILOVEIMG • LOCAL ⌟\n\n" +
        "Reply gambar lalu jalankan " + usedPrefix + command + "\n" +
        "Fitur ini mengompres gambar secara lokal menggunakan Sharp."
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
      await conn.sendMessage(m.chat, {
        image: output,
        mimetype: "image/webp",
        caption:
          "⌜ ILOVEIMG • LOCAL COMPRESSION ⌟\n\n" +
          "Ukuran awal: " + (input.length / 1024).toFixed(2) + " KB\n" +
          "Ukuran akhir: " + (output.length / 1024).toFixed(2) + " KB\n" +
          "Pengurangan: " + saved.toFixed(1) + "%\n" +
          "Dimensi: " + metadata.width + " × " + metadata.height + "\n" +
          "Engine: Sharp • tanpa VXAPI"
      }, { quoted: m })
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (error) {
      console.error("[ILOVEIMG LOCAL]", error)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {})
      await m.reply("✕ ILOVEIMG gagal: " + (error?.message || error))
    }
  }

  handler.help = ["iloveimg (reply gambar)", "compressimage (reply gambar)"]
  handler.premium = true
  handler.command = ["iloveimg", "compressimage"]
  handler.tags = ["ai"]
  handler.limit = 1
  return handler
})
