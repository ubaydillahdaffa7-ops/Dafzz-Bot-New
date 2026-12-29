// maker/photoqr — generator QR lokal, tanpa VXAPI / API key.
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": ["photoqr"],
  "category": "maker",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Membuat QR Code dari teks, opsional memakai foto sebagai logo tengah",
  "usage": ".photoqr <teks> (reply foto untuk menjadikannya logo QR)"
}
const __vdir = __dirname.split('\\\\').join('/')
module.exports = __vx.plugin("vxnew/maker/photoqr", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/photoqr.js"
  const QRCode = require("qrcode")
  const sharp = require("sharp")

  const escapeXml = (value) => String(value).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;'
  })[c])

  let handler = async (m, { conn, text, usedPrefix, command }) => {
    const payload = String(text || '').trim()
    if (!payload) {
      return m.reply(
        `*PHOTO QR — GENERATOR LOKAL*\n\n` +
        `Buat QR Code dari teks atau link tanpa API key.\n\n` +
        `• Teks: ${usedPrefix}${command} https://contoh.com\n` +
        `• Dengan foto: reply foto lalu ketik ${usedPrefix}${command} https://contoh.com\n\n` +
        `Foto hanya menjadi logo di tengah QR. Isi yang dibaca pemindai adalah teks/link yang kamu masukkan.`
      )
    }

    const q = m.quoted || m
    const mime = (q.msg || q).mimetype || ''
    const hasImage = mime.startsWith('image/')

    try {
      await conn.sendMessage(m.chat, { react: { text: "⏳", key: m.key } })
      const qrBuffer = await QRCode.toBuffer(payload, {
        type: 'png',
        errorCorrectionLevel: hasImage ? 'H' : 'M',
        margin: 3,
        width: 1000,
        color: { dark: '#111111', light: '#FFFFFF' }
      })

      let output = qrBuffer
      if (hasImage) {
        const media = await q.download()
        if (!media || !media.length) throw new Error('Foto tidak berhasil diunduh.')
        const logoSize = 190
        const logo = await sharp(media)
          .rotate()
          .resize(logoSize, logoSize, { fit: 'cover', position: 'centre' })
          .png()
          .toBuffer()
        const plate = Buffer.from(
          `<svg width="230" height="230" xmlns="http://www.w3.org/2000/svg"><rect x="0" y="0" width="230" height="230" rx="28" fill="#fff"/><rect x="8" y="8" width="214" height="214" rx="23" fill="#fff" stroke="#111" stroke-width="2"/></svg>`
        )
        output = await sharp(qrBuffer)
          .composite([
            { input: plate, left: 385, top: 385 },
            { input: logo, left: 405, top: 405 }
          ])
          .png()
          .toBuffer()
      }

      await conn.sendMessage(m.chat, {
        image: output,
        caption: `*DAFZZ BOT — PHOTO QR*\n\n✧ Mode: ${hasImage ? 'QR + foto di tengah' : 'QR teks'}\n✧ Isi QR: ${payload.length > 180 ? payload.slice(0, 180) + '…' : payload}\n\nScan QR untuk membaca teks atau membuka link.`
      }, { quoted: m })
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (e) {
      console.error('[PHOTOQR LOCAL]', e)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } })
      return m.reply(`Gagal membuat QR: ${e.message || 'kesalahan tidak diketahui'}`)
    }
  }

  handler.help = ['photoqr <teks>']
  handler.tags = ['maker']
  handler.command = /^photoqr$/i
  handler.limit = 1

  const __vxExports = {}
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => handler })
  return __vxExports
})
