// maker/photoqr — QR teks/link atau QR yang membuka foto melalui URL publik.
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["photoqr"],
  category: "maker",
  owner: false,
  group: false,
  admin: false,
  botAdmin: false,
  desc: "Membuat QR yang dapat dipindai dari teks, link, atau foto",
  usage: ".photoqr <teks/link> atau reply foto dengan .photoqr"
}
const __vdir = __dirname.split('\\\\').join('/')
module.exports = __vx.plugin("vxnew/maker/photoqr", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/photoqr.js"
  const QRCode = require("qrcode")
  const sharp = require("sharp")
  const { upload } = require("../../lib/uploader")

  let handler = async (m, { conn, text, usedPrefix, command }) => {
    const payload = String(text || '').trim()
    const q = m.quoted || m
    const mime = (q.msg || q).mimetype || ''
    const hasImage = mime.startsWith('image/')
    if (!payload && !hasImage) {
      return m.reply(
        `*PHOTO QR — QR SCANNER READY*\n\n` +
        `• Teks/link: ${usedPrefix}${command} https://contoh.com\n` +
        `• Foto: reply foto lalu ketik ${usedPrefix}${command}\n\n` +
        `QR foto akan berisi URL publik foto. Setelah dipindai dengan Google Lens/kamera, foto dapat dibuka.\n` +
        `QR teks berisi teks atau link yang kamu masukkan.`
      )
    }
    try {
      await conn.sendMessage(m.chat, { react: { text: "⏳", key: m.key } })
      let data = payload
      let mode = 'Teks / link'
      if (hasImage) {
        const media = await q.download()
        if (!media || !media.length) throw new Error('Foto tidak berhasil diunduh.')
        const normalized = await sharp(media).rotate().jpeg({ quality: 88, mozjpeg: true }).toBuffer()
        data = await upload(normalized, { filename: 'dafzz-photoqr.jpg', mime: 'image/jpeg' })
        mode = 'Foto (QR berisi URL foto)'
      }
      const output = await QRCode.toBuffer(data, {
        type: 'png', errorCorrectionLevel: 'H', margin: 4, width: 1200,
        color: { dark: '#000000', light: '#FFFFFF' }
      })
      await conn.sendMessage(m.chat, {
        image: output,
        caption: `*DAFZZ BOT — PHOTO QR*\n\n✧ Mode: ${mode}\n✧ Data QR: ${data.length > 220 ? data.slice(0, 220) + '…' : data}\n\nPindai dengan Google Lens atau kamera untuk membuka hasilnya.`
      }, { quoted: m })
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (e) {
      console.error('[PHOTOQR]', e)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } })
      return m.reply(`Gagal membuat QR: ${e.message || 'kesalahan tidak diketahui'}`)
    }
  }
  handler.help = ['photoqr <teks/link>', 'reply foto + .photoqr']
  handler.tags = ['maker']
  handler.command = /^photoqr$/i
  handler.limit = 1
  const __vxExports = {}
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => handler })
  return __vxExports
})
