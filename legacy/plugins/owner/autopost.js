// owner/autopost — satu file: metadata + kode fitur (gabungan dari engine7/plugins/owner/autopost.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "autopost",
  "command": [
    "autopost",
    "apost",
    "autopostchannel"
  ],
  "category": "owner",
  "desc": "Auto post gambar random ke channel/saluran (NEWSLETTER)",
  "usage": ".autopost <on/off/set>",
  "owner": true,
  "group": false,
  "private": false,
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
module.exports = __vx.plugin("owner/autopost", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/autopost.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const fs = __vxDef(require("fs"));
  const path = __vxDef(require("path"));
  const config = __vxDef(require("../../lib/ext/config.e7.js"));
  const { getDatabase } = require("../../lib/ext/src/lib/dinomd-database.e4.js");
  const { getRandomCaption, addCaption, getCaptionCount, getAllCaptions } = require("../../lib/ext/src/lib/dinomdCaption.js");
  const pluginConfig = {
      name: 'autopost',
      alias: ['apost', 'autopostchannel'],
      category: 'owner',
      description: 'Auto post gambar random ke channel/saluran (NEWSLETTER)',
      usage: '.autopost <on/off/set>',
      example: '.autopost on',
      isOwner: true,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      isAdmin: false,
      cooldown: 5,
      energi: 0,
      isEnabled: true
  }
  
  // ========== KONFIGURASI FOLDER ==========
  // Folder gambar lo (sesuai screenshot)
  const IMAGES_FOLDER = path.join(process.cwd(), 'assets', 'foto-dinomd-random')
  
  let intervalId = null
  
  // Fungsi buat dapetin gambar random dari folder
  function getRandomImage() {
      try {
          console.log(`[AUTOPOST] Mencari gambar di: ${IMAGES_FOLDER}`)
          
          if (!fs.existsSync(IMAGES_FOLDER)) {
              console.error(`[AUTOPOST] Folder TIDAK ADA: ${IMAGES_FOLDER}`)
              console.error(`[AUTOPOST] CWD: ${process.cwd()}`)
              return null
          }
          
          const files = fs.readdirSync(IMAGES_FOLDER)
          console.log(`[AUTOPOST] Total file di folder: ${files.length}`)
          
          const imageFiles = files.filter(file => {
              const ext = path.extname(file).toLowerCase()
              return ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp'].includes(ext)
          })
          
          console.log(`[AUTOPOST] Total gambar: ${imageFiles.length}`)
          
          if (imageFiles.length === 0) {
              console.error('[AUTOPOST] TIDAK ADA GAMBAR!')
              return null
          }
          
          const randomIndex = Math.floor(Math.random() * imageFiles.length)
          const imagePath = path.join(IMAGES_FOLDER, imageFiles[randomIndex])
          
          console.log(`[AUTOPOST] Pilih gambar: ${imageFiles[randomIndex]}`)
          
          return {
              path: imagePath,
              filename: imageFiles[randomIndex]
          }
      } catch (err) {
          console.error('[AUTOPOST] Error:', err.message)
          return null
      }
  }
  
  // Fungsi kirim gambar ke channel
  async function sendRandomImage(sock, channelId) {
      try {
          const image = getRandomImage()
          if (!image) {
              console.log('[AUTOPOST] Gagal dapetin gambar')
              return false
          }
          
          const caption = getRandomCaption()
          const imageBuffer = fs.readFileSync(image.path)
          
          await sock.sendMessage(channelId, {
              image: imageBuffer,
              caption: caption,
              mimetype: 'image/jpeg'
          })
          
          console.log(`[AUTOPOST] ✓ BERHASIL!`)
          console.log(`   [online] Channel: ${channelId}`)
          console.log(`   [img] Gambar: ${image.filename}`)
          console.log(`   [chat] Caption: ${caption.substring(0, 50)}...`)
          return true
      } catch (err) {
          console.error('[AUTOPOST] Gagal kirim:', err.message)
          return false
      }
  }
  
  // Fungsi start auto post
  function startAutoPost(sock, db) {
      if (intervalId) {
          clearInterval(intervalId)
          intervalId = null
      }
      
      const channelId = db.data.autopost?.channelId
      const intervalHours = db.data.autopost?.interval || 2
      const intervalMs = intervalHours * 60 * 60 * 1000
      
      if (!channelId) {
          console.log('[AUTOPOST] Channel ID belum diset!')
          return
      }
      
      console.log(`[AUTOPOST] ====================`)
      console.log(`[AUTOPOST] AutoPost Started!`)
      console.log(`[AUTOPOST] [online] Channel: ${channelId}`)
      console.log(`[AUTOPOST] [waktu] Interval: ${intervalHours} jam`)
      console.log(`[AUTOPOST] [dir] Folder: ${IMAGES_FOLDER}`)
      console.log(`[AUTOPOST] ====================`)
      
      // Langsung kirim pertama kali (delay 3 detik)
      setTimeout(() => sendRandomImage(sock, channelId), 3000)
      
      // Set interval
      intervalId = setInterval(() => {
          const isEnabled = db.data.autopost?.enabled
          if (isEnabled) {
              sendRandomImage(sock, channelId)
          }
      }, intervalMs)
  }
  
  // Stop auto post
  function stopAutoPost() {
      if (intervalId) {
          clearInterval(intervalId)
          intervalId = null
          console.log('[AUTOPOST] AutoPost Stopped!')
      }
  }
  
  // Handler command
  async function handler(m, { sock }) {
      const db = getDatabase()
      const args = m.args || []
      const sub = args[0]?.toLowerCase()
      
      // Initialize data
      if (!db.data.autopost) {
          db.data.autopost = {
              enabled: false,
              channelId: '',
              interval: 2
          }
      }
      
      // ========== ON ==========
      if (sub === 'on') {
          if (!db.data.autopost.channelId) {
              return m.reply(
                  `✕ *CHANNEL BELUM DISET*\n\n` +
                  `> Ketik: ${m.prefix}autopost set 120363xxxxxx@newsletter\n\n` +
                  `[pin] *Cara dapat JID Saluran:*\n` +
                  `> 1. Buka saluran lo\n` +
                  `> 2. Ketik ${m.prefix}getjid\n` +
                  `> 3. Copy JID yang muncul (format @newsletter)\n\n` +
                  `[kupu] *DAFZZ BOT:* "Set dulu darling~ [lonceng]"`
              )
          }
          
          // Cek folder dan gambar
          if (!fs.existsSync(IMAGES_FOLDER)) {
              return m.reply(
                  `✕ *FOLDER TIDAK DITEMUKAN*\n\n` +
                  `[dir] Folder: \`${IMAGES_FOLDER}\`\n\n` +
                  `[ide] *Solusi:*\n` +
                  `> 1. Buat folder: \`assets/dinomd-random/\`\n` +
                  `> 2. Masukkan gambar ke dalamnya\n` +
                  `> 3. Coba lagi\n\n` +
                  `[kupu] *DAFZZ BOT:* "Bikin dulu folder nya darling~ [lonceng]"`
              )
          }
          
          const files = fs.readdirSync(IMAGES_FOLDER)
          const imageFiles = files.filter(f => {
              const ext = path.extname(f).toLowerCase()
              return ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp'].includes(ext)
          })
          
          if (imageFiles.length === 0) {
              return m.reply(
                  `✕ *TIDAK ADA GAMBAR*\n\n` +
                  `[dir] Folder: \`${IMAGES_FOLDER}\`\n` +
                  `[grafik] Total file: ${files.length} file\n` +
                  `[img] Gambar: 0 file\n\n` +
                  `[ide] *Masukkan gambar* (jpg/png/gif/webp) ke folder tersebut.\n\n` +
                  `[kupu] *DAFZZ BOT:* "Isi dulu gambarnya darling~ [lonceng]"`
              )
          }
          
          db.data.autopost.enabled = true
          db.save()
          
          startAutoPost(sock, db)
          
          const channelType = db.data.autopost.channelId.includes('@newsletter') ? 'SALURAN (NEWSLETTER)' : 'GRUP'
          
          return m.reply(
              `✓ *AUTOPOST AKTIF*\n\n` +
              `[online] Channel: ${db.data.autopost.channelId}\n` +
              `[pin] Tipe: ${channelType}\n` +
              `[waktu] Interval: ${db.data.autopost.interval} jam sekali\n` +
              `[img] Gambar: ${imageFiles.length} file ditemukan\n` +
              `[dir] Folder: assets/dinomd-random/\n` +
              `[chat] Caption: ${getCaptionCount()} caption tersedia\n\n` +
              `> ${m.prefix}autopost off → matikan\n` +
              `> ${m.prefix}autopost test → kirim manual\n\n` +
              `[kupu] *DAFZZ BOT:* "Siap darling~ Saluran lo bakal rame! [lonceng]"`
          )
      }
      
      // ========== OFF ==========
      if (sub === 'off') {
          db.data.autopost.enabled = false
          db.save()
          
          stopAutoPost()
          
          return m.reply(
              `✕ *AUTOPOST NONAKTIF*\n\n` +
              `> Bot berhenti kirim gambar otomatis.\n` +
              `> Ketik ${m.prefix}autopost on untuk aktifkan lagi.\n\n` +
              `[kupu] *DAFZZ BOT:* "Yaudah darling, lain kali lagi ya~ [lonceng]"`
          )
      }
      
      // ========== SET ==========
      if (sub === 'set') {
          const value = args[1]
          
          // Set channel
          if (value && (value.includes('@g.us') || value.includes('@newsletter'))) {
              db.data.autopost.channelId = value
              db.save()
              
              const channelType = value.includes('@newsletter') ? 'SALURAN (NEWSLETTER)' : 'GRUP'
              
              if (db.data.autopost.enabled) {
                  startAutoPost(sock, db)
              }
              
              return m.reply(
                  `✓ *CHANNEL DISET*\n\n` +
                  `[online] ID: ${value}\n` +
                  `[pin] Tipe: ${channelType}\n` +
                  `> Ketik ${m.prefix}autopost on untuk memulai.\n\n` +
                  `[kupu] *DAFZZ BOT:* "Oke darling, udah siap~ [lonceng]"`
              )
          }
          
          // Set interval
          const interval = parseInt(value)
          if (!isNaN(interval) && interval >= 1 && interval <= 24) {
              db.data.autopost.interval = interval
              db.save()
              
              if (db.data.autopost.enabled) {
                  startAutoPost(sock, db)
              }
              
              return m.reply(
                  `✓ *INTERVAL DIUBAH*\n\n` +
                  `[waktu] Menjadi ${interval} jam sekali\n` +
                  `> Akan kirim gambar setiap ${interval} jam.\n\n` +
                  `[kupu] *DAFZZ BOT:* "Siap darling, gak bakal sepi lagi~ [populer]"`
              )
          }
          
          return m.reply(
              `[!] *CARA SET:*\n\n` +
              `> Set channel: ${m.prefix}autopost set 120363xxxxxx@newsletter\n` +
              `> Set interval: ${m.prefix}autopost set 2 (jam)\n\n` +
              `[kupu] *DAFZZ BOT:* "Gitu darling~ [lonceng]"`
          )
      }
      
      // ========== STATUS ==========
      if (sub === 'status') {
          const enabled = db.data.autopost.enabled
          const channelId = db.data.autopost.channelId || 'Belum diset'
          const interval = db.data.autopost.interval || 2
          const channelType = channelId.includes('@newsletter') ? 'SALURAN' : (channelId.includes('@g.us') ? 'GRUP' : 'BELUM DISET')
          
          // Cek folder
          let folderExists = fs.existsSync(IMAGES_FOLDER)
          let imageCount = 0
          let imageFiles = []
          
          if (folderExists) {
              const files = fs.readdirSync(IMAGES_FOLDER)
              imageFiles = files.filter(f => {
                  const ext = path.extname(f).toLowerCase()
                  return ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp'].includes(ext)
              })
              imageCount = imageFiles.length
          }
          
          const captionCount = getCaptionCount()
          
          let statusText = `[grafik] *STATUS AUTOPOST* [grafik]\n\n`
          statusText += `[online] Status: ${enabled ? '✓ AKTIF' : '✕ NONAKTIF'}\n`
          statusText += `[target] Channel: ${channelId}\n`
          statusText += `[pin] Tipe: ${channelType}\n`
          statusText += `[waktu] Interval: ${interval} jam\n`
          statusText += `[img] Gambar: ${imageCount} file\n`
          statusText += `[chat] Caption: ${captionCount} buah\n`
          statusText += `[dir] Folder: ${IMAGES_FOLDER}\n`
          statusText += `[dir] Folder exist: ${folderExists ? '✓' : '✕'}\n\n`
          
          if (imageCount > 0) {
              statusText += `[doc] *Preview gambar:*\n`
              for (let i = 0; i < Math.min(imageFiles.length, 5); i++) {
                  statusText += `> ${i+1}. ${imageFiles[i]}\n`
              }
              if (imageFiles.length > 5) {
                  statusText += `> ...dan ${imageFiles.length - 5} lainnya\n`
              }
          }
          
          statusText += `\n> ${m.prefix}autopost test → kirim manual\n`
          
          return m.reply(statusText)
      }
      
      // ========== TEST ==========
      if (sub === 'test') {
          const channelId = db.data.autopost.channelId
          if (!channelId) {
              return m.reply(`✕ Channel belum diset! Pakai ${m.prefix}autopost set <jid>`)
          }
          
          await m.reply(`[game] *TESTING...*\n> Mencari gambar di folder: assets/dinomd-random/`)
          
          const success = await sendRandomImage(sock, channelId)
          
          if (success) {
              return m.reply(`✓ *TEST BERHASIL*\n> Cek channel/saluran lo darling~ [kupu]`)
          } else {
              return m.reply(
                  `✕ *TEST GAGAL*\n\n` +
                  `[dir] *Folder:* assets/dinomd-random/\n\n` +
                  `[ide] *Solusi:*\n` +
                  `> 1. Cek apakah folder \`assets/dinomd-random/\` ada\n` +
                  `> 2. Cek apakah ada gambar (jpg/png/gif/webp) di dalamnya\n` +
                  `> 3. Coba upload ulang gambarnya\n\n` +
                  `[kupu] *DAFZZ BOT:* "Coba cek lagi darling~ [lonceng]"`
              )
          }
      }
      
      // ========== CAPTION ADD ==========
      if (sub === 'caption' && args[1] === 'add') {
          const newCaption = args.slice(2).join(' ')
          if (!newCaption) {
              return m.reply(`[!] Masukkan caption: ${m.prefix}autopost caption add "Halo darling~"`)
          }
          
          addCaption(newCaption)
          return m.reply(`✓ *CAPTION DITAMBAHKAN*\n\n> "${newCaption}"\n> Total caption: ${getCaptionCount()} buah [kupu]`)
      }
      
      // ========== CAPTION LIST ==========
      if (sub === 'caption' && args[1] === 'list') {
          const allCaptions = getAllCaptions()
          let text = `[chat] *DAFTAR CAPTION* [chat]\n\n`
          
          for (let i = 0; i < Math.min(allCaptions.length, 20); i++) {
              text += `${i+1}. ${allCaptions[i].substring(0, 60)}${allCaptions[i].length > 60 ? '...' : ''}\n`
          }
          
          if (allCaptions.length > 20) {
              text += `\n> ...dan ${allCaptions.length - 20} caption lainnya`
          }
          
          text += `\n\n[grafik] Total: ${allCaptions.length} caption`
          return m.reply(text)
      }
      
      // ========== MENU DEFAULT ==========
      return m.reply(
          `[kupu] *AUTO POST CHANNEL* [kupu]\n\n` +
          `> ${m.prefix}autopost on → aktifkan\n` +
          `> ${m.prefix}autopost off → nonaktifkan\n` +
          `> ${m.prefix}autopost set <jid> → set channel\n` +
          `> ${m.prefix}autopost set <jam> → ubah interval\n` +
          `> ${m.prefix}autopost status → lihat status\n` +
          `> ${m.prefix}autopost test → kirim manual\n` +
          `> ${m.prefix}autopost caption add "teks" → tambah caption\n` +
          `> ${m.prefix}autopost caption list → lihat caption\n\n` +
          `[dir] *Folder gambar:*\n` +
          `> assets/dinomd-random/\n\n` +
          `✦ *DAFZZ BOT:* "Saluran lo bakal rame darling~ [lonceng]"`
      )
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  Object.defineProperty(__vxExports, "startAutoPost", { enumerable: true, get: () => startAutoPost });
  Object.defineProperty(__vxExports, "stopAutoPost", { enumerable: true, get: () => stopAutoPost });
  return __vxExports
})
