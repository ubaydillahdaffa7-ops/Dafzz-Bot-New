// downloader/stickertele — Telegram Bot API (tanpa VXAPI)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["stickertele", "telesticker", "tgsticker"],
  category: "downloader",
  owner: false,
  group: false,
  admin: false,
  botAdmin: false,
  desc: "Ambil sticker pack publik Telegram dan kirim ke WhatsApp",
  usage: ".stickertele <link sticker Telegram>"
}
const __vdir = __dirname.split('\\').join('/')
module.exports = __vx.plugin("vxnew/downloader/stickertele", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/stickertele.js"
  const __vxExports = {}
  const axios = require("axios")

  const botToken = () => String(global.botToken || global.telegramToken || "").trim()
  const api = (token, method) => "https://api.telegram.org/bot" + token + "/" + method

  async function telegramCall(token, method, params) {
    const response = await axios.get(api(token, method), {
      params,
      timeout: 20000,
      maxContentLength: 1024 * 1024
    })
    const data = response.data
    if (!data?.ok) throw new Error(data?.description || ("Telegram API gagal (" + method + ")"))
    return data.result
  }

  async function downloadSticker(token, fileId) {
    const file = await telegramCall(token, "getFile", { file_id: fileId })
    if (!file?.file_path) throw new Error("Lokasi file stiker tidak ditemukan")
    if (/\.tgs$/i.test(file.file_path)) return null
    const url = "https://api.telegram.org/file/bot" + token + "/" + file.file_path
    const response = await axios.get(url, {
      responseType: "arraybuffer",
      timeout: 30000,
      maxContentLength: 20 * 1024 * 1024
    })
    return Buffer.from(response.data)
  }

  const handler = async (m, { conn, text, usedPrefix, command }) => {
    const input = String(text || "").trim()
    if (!input) return m.reply("Format: " + usedPrefix + command + " https://t.me/addstickers/NAMA_PACK")

    const match = input.match(/^(?:https?:\/\/)?(?:www\.)?(?:t\.me|telegram\.me)\/addstickers\/([A-Za-z0-9_]+)(?:[/?#].*)?$/i)
    if (!match) return m.reply("Link tidak valid. Gunakan link pack publik Telegram: https://t.me/addstickers/NAMA_PACK")

    const token = botToken()
    if (!token) return m.reply("✕ TELEGRAM_BOT_TOKEN belum diatur pada environment bot.")
    if (typeof conn.sendStickerPack !== "function") {
      return m.reply("✕ Fitur pengiriman sticker pack belum tersedia pada socket WhatsApp.")
    }

    await m.react("[wait]").catch(() => {})
    try {
      const set = await telegramCall(token, "getStickerSet", { name: match[1] })
      const source = Array.isArray(set?.stickers) ? set.stickers : []
      if (!source.length) throw new Error("Sticker pack kosong atau tidak ditemukan.")

      const buffers = []
      let skipped = 0
      for (const sticker of source.slice(0, 20)) {
        try {
          const buffer = await downloadSticker(token, sticker.file_id)
          if (buffer?.length) buffers.push(buffer)
          else skipped++
        } catch (error) {
          skipped++
          console.warn("[STICKERTELE] Lewati satu stiker:", error?.message || error)
        }
      }
      if (!buffers.length) {
        throw new Error("Tidak ada stiker statis yang bisa diproses. Pack animasi TGS tidak didukung.")
      }

      const packName = String(set.title || "Telegram Sticker").slice(0, 64)
      await conn.sendStickerPack(m.chat, buffers, m, {
        name: packName,
        packname: packName,
        publisher: global.botname || "DAFZZ BOT",
        author: global.botname || "DAFZZ BOT",
        description: "Sticker pack Telegram: " + packName,
        emojis: ["✨"]
      })

      await m.react("✓").catch(() => {})
      return m.reply("✓ *Sticker Telegram berhasil dikirim sebagai sticker pack WhatsApp.*\n\n▸ Pack: " + packName + "\n▸ Berhasil diproses: " + buffers.length + "\n▸ Dilewati: " + skipped + "\n▸ Batas proses: 20 stiker pertama")
    } catch (error) {
      console.error("[STICKERTELE]", error?.message || error)
      await m.react("✕").catch(() => {})
      return m.reply("✕ *Gagal mengambil sticker Telegram:* " + (error?.message || "Terjadi kesalahan."))
    }
  }

  handler.help = ["stickertele <url>", "telesticker <url>", "tgsticker <url>"]
  handler.tags = ["downloader"]
  handler.command = /^(stickertele|telesticker|tgsticker)$/i
  handler.limit = true

  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => handler })
  return __vxExports
})
