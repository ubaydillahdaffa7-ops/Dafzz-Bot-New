// owner/addscraper — satu file: metadata + kode fitur (gabungan dari engine7/plugins/owner/addscraper.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "addscraper",
  "command": [
    "addscraper",
    "newscraper",
    "createscraper",
    "tambahscraper"
  ],
  "category": "owner",
  "desc": "Menambahkan scraper baru ke src/scraper/ (Owner only)",
  "usage": ".addscraper <nama>",
  "owner": true,
  "group": false,
  "private": true,
  "premium": false,
  "cooldown": 5,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/owner").split('\\').join('/')
module.exports = __vx.plugin("owner/addscraper", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/addscraper.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const fs = __vxDef(require("fs"));
  const path = __vxDef(require("path"));
  const { downloadContentFromMessage } = require("@whiskeysockets/baileys");
  
  const pluginConfig = {
      name: 'addscraper',
      alias: ['addscraper', 'newscraper', 'createscraper', 'tambahscraper'],
      category: 'owner',
      description: 'Menambahkan scraper baru ke src/scraper/ (Owner only)',
      usage: '.addscraper <nama>',
      example: '.addscraper konchan\n\nReply pesan yang berisi kode scraper',
      isOwner: true,
      isPremium: false,
      isGroup: false,
      isPrivate: true,
      cooldown: 5,
      energi: 0,
      isEnabled: true
  }
  
  function isValidScraperName(name) {
      return /^[a-zA-Z0-9_]+$/.test(name)
  }
  
  function getExistingScrapers(scraperDir) {
      if (!fs.existsSync(scraperDir)) return []
      const files = fs.readdirSync(scraperDir)
      return files.filter(file => file.endsWith('.js') && !file.includes('.backup')).map(file => file.replace('.js', ''))
  }
  
  async function handler(m, { sock }) {
      let code = null
      let name = null
      
      // Ambil nama dari command
      const args = m.text?.split(/\s+/) || []
      if (args.length > 1) {
          name = args[1].toLowerCase()
      }
      
      // [populer] PERBAIKAN: Deteksi reply dengan lebih baik
      let quotedMsg = m.quoted || (m.message?.extendedTextMessage?.contextInfo?.quotedMessage)
      
      if (quotedMsg) {
          console.log('[AddScraper] Ada quoted message detected')
          
          // Cek dari text message
          if (quotedMsg.conversation) {
              code = quotedMsg.conversation.trim()
              console.log('[AddScraper] Dapet dari conversation, length:', code.length)
          }
          // Cek dari extendedTextMessage
          else if (quotedMsg.extendedTextMessage?.text) {
              code = quotedMsg.extendedTextMessage.text.trim()
              console.log('[AddScraper] Dapet dari extendedTextMessage, length:', code.length)
          }
          // Cek dari documentMessage (file)
          else if (quotedMsg.documentMessage) {
              const doc = quotedMsg.documentMessage
              const fileName = doc.fileName || ''
              console.log('[AddScraper] Dapet file:', fileName)
              
              if (!fileName.endsWith('.js')) {
                  return m.reply(`</3 *Error!* File harus berekstensi .js darling~\n\nKamu kirim: ${fileName}`)
              }
              
              try {
                  const stream = await downloadContentFromMessage(doc, 'document')
                  let buffer = Buffer.from([])
                  for await (const chunk of stream) {
                      buffer = Buffer.concat([buffer, chunk])
                  }
                  code = buffer.toString('utf-8')
                  console.log('[AddScraper] File loaded, length:', code.length)
              } catch (err) {
                  console.error('[AddScraper] Gagal download file:', err)
                  return m.reply(`</3 *Gagal download file!*\n\n${err.message}`)
              }
          }
          // Cek dari imageMessage (gambar) -> error
          else if (quotedMsg.imageMessage) {
              return m.reply(`</3 *Error!* Reply harus TEXT atau FILE .js, bukan gambar darling~`)
          }
      } else {
          console.log('[AddScraper] Tidak ada quoted message')
      }
      
      // [populer] PERBAIKAN: Kalo masih ga dapet code, cek dari command langsung
      // Format: .addscraper namascraper // kode disini
      if (!code && args.length > 2) {
          code = args.slice(2).join(' ')
          console.log('[AddScraper] Dapet dari command text, length:', code.length)
      }
      
      // [populer] PERBAIKAN: Kalo masih ga dapet, cek dari m.text setelah command
      if (!code && m.text) {
          const match = m.text.match(/\.addscraper\s+\w+\s+([\s\S]+)/)
          if (match) {
              code = match[1].trim()
              console.log('[AddScraper] Dapet dari regex match, length:', code.length)
          }
      }
      
      // Tampilkan menu kalo kurang
      if (!code || !name) {
          const scraperDir = path.join(process.cwd(), 'src', 'scraper')
          const existingScrapers = getExistingScrapers(scraperDir)
          
          let statusMsg = !code ? '✕ Kode scraper tidak ditemukan!' : '✕ Nama scraper tidak ditemukan!'
          
          return m.reply(
  `<3 *DAFZZ BOT - ADD SCRAPER* <3
  
  ┌────────────────────┐
  │ [!] *${statusMsg}*
  │
  │ [pin] *Cara Pakai (Pilih salah satu):*
  │
  │ 1 *Reply pesan + command:*
  │    [Reply kode scraper]
  │    .addscraper hdvid
  │
  │ 2 *Command langsung + kode:*
  │    .addscraper hdvid
  │    const axios = require('axios')
  │    async function hdvid(url) {
  │        return { data: 'test' }
  │    }
  │    module.exports = { hdvid }
  │
  │ [pin] *Nama Valid:*
  │ huruf, angka, _
  │ Contoh: hdvid, anime_v2
  └────────────────────┘
  
  [dir] *Scraper Aktif:*
  ${existingScrapers.length > 0 ? existingScrapers.slice(0, 15).map(s => `│ • ${s}.js`).join('\n') : '│ • Belum ada'}
  ${existingScrapers.length > 15 ? `│ • ...dan ${existingScrapers.length - 15} lainnya` : ''}
  
  <3 *DAFZZ BOT:* Coba cara ke-2, langsung tulis kodenya setelah command darling~ [kupu]`
          )
      }
      
      // Validasi nama
      if (!isValidScraperName(name)) {
          return m.reply(
  `</3 *INVALID NAME!*
  
  ┌────────────────────┐
  │ Nama hanya boleh:  │
  │ • Huruf a-z        │
  │ • Angka 0-9        │
  │ • Underscore _     │
  └────────────────────┘
  
  ✕ Nama: \`${name}\`
  
  <3 Coba lagi darling~ [kupu]`
          )
      }
      
      // Validasi minimal kode (harus ada isinya)
      if (code.length < 20) {
          return m.reply(
  `</3 *KODE TERLALU PENDEK!*
  
  ┌────────────────────┐
  │ Kode scraper kamu  │
  │ hanya ${code.length} karakter.│
  │ Minimal 20 karakter.│
  │                    │
  │ Pastikan kamu reply│
  │ pesan yang berisi  │
  │ kode scraper ya    │
  └────────────────────┘
  
  <3 Coba lagi darling~ [kupu]`
          )
      }
      
      await m.react('[txt]')
      
      try {
          const scraperDir = path.join(process.cwd(), 'src', 'scraper')
          
          if (!fs.existsSync(scraperDir)) {
              fs.mkdirSync(scraperDir, { recursive: true })
          }
          
          const filePath = path.join(scraperDir, `${name}.js`)
          const exists = fs.existsSync(filePath)
          
          // Backup kalo ada
          if (exists) {
              const backupPath = path.join(scraperDir, `${name}.backup.${Date.now()}.js`)
              fs.copyFileSync(filePath, backupPath)
              console.log(`[AddScraper] Backup created: ${backupPath}`)
          }
          
          // Format kode - pastikan ada module.exports
          let finalCode = code
          if (!code.includes('module.exports') && !code.includes('exports.')) {
              finalCode = `// Scraper: ${name}\n// Dibuat: ${new Date().toLocaleString()}\n\n${code}\n\nmodule.exports = { ${name} }`
          }
          
          // Tulis file
          fs.writeFileSync(filePath, finalCode, 'utf-8')
          
          const lines = finalCode.split('\n').length
          const size = (Buffer.byteLength(finalCode, 'utf-8') / 1024).toFixed(2)
          
          await m.reply(
  `✓ *SCRAPER BERHASIL!*
  
  ┌────────────────────┐
  │ [doc] *Info:*
  │ • Nama: ${name}.js
  │ • Lokasi: src/scraper/
  │ • Baris: ${lines}
  │ • Ukuran: ${size} KB
  │ • Status: ${exists ? 'Updated' : 'New'}
  └────────────────────┘
  
  <3 *DAFZZ BOT:* Scraper ${name} siap dipakai darling~
  
  [kupu] *Jangan lupa restart bot biar langsung aktif!*`
          )
          
          await m.react('✓')
          
      } catch (err) {
          console.error('[AddScraper] Error:', err)
          await m.react('</3')
          await m.reply(
  `</3 *GAGAL MENYIMPAN!*
  
  ┌────────────────────┐
  │ ✕ ${err.message.substring(0, 60)}
  └────────────────────┘
  
  <3 Coba lagi darling~ [kupu]`
          )
      }
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
