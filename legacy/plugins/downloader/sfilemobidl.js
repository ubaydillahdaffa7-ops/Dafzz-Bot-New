// DAFZZ BOT — Sfile Link Info. Tanpa API key dan tanpa mengambil file di luar alur resmi.
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["sfilemobidl", "sfile2"],
  category: "downloader",
  owner: false,
  group: false,
  admin: false,
  botAdmin: false,
  desc: "Pemeriksa format tautan dan pintasan halaman resmi Sfile",
  usage: ".sfile2 <url>"
}
const __vdir = __dirname.split('\\').join('/')
module.exports = __vx.plugin("vxnew/downloader/sfilemobidl", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/sfilemobidl.js"

  const handler = async (m, { conn, text, usedPrefix, command }) => {
    if (!text) return m.reply(
      '*SFILE LINK INFO*\n\n' +
      'Gunakan: ' + usedPrefix + command + ' <url>\n' +
      'Contoh: ' + usedPrefix + command + ' https://sfile.co/xxxx'
    )
    let parsed
    try { parsed = new URL(text.trim()) } catch {
      return m.reply('✕ URL Sfile tidak valid. Masukkan tautan lengkap http/https.')
    }
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '')
    if (!['sfile.co', 'sfile.mobi'].includes(host) ||
        !['http:', 'https:'].includes(parsed.protocol) ||
        parsed.username || parsed.password) {
      return m.reply('✕ Domain tidak dikenali. Gunakan tautan resmi sfile.co atau sfile.mobi.')
    }
    const message = '*SFILE LINK INFO*\n\n' +
      '• Status: Format tautan dikenali\n' +
      '• Domain: ' + host + '\n' +
      '• API key: Tidak diperlukan\n\n' +
      '*Buka halaman resmi untuk melihat informasi file dan mengikuti proses unduhan:*\n' +
      parsed.href + '\n\n' +
      'Bot tidak mengambil file secara otomatis atau melewati halaman unduhan Sfile.'
    await conn.sendMessage(m.chat, { text: message }, { quoted: m })
  }
  handler.help = ['sfile2 <url>', 'sfilemobidl <url>']
  handler.tags = ['downloader']
  handler.command = /^(sfilemobidl|sfile2)$/i
  handler.limit = true
  return handler
})
