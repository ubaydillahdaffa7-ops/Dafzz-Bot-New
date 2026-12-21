// owner/ganti-dinomd-large — satu file: metadata + kode fitur (gabungan dari engine3/plugins/owner/ganti-dinomd-large.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "dino-large",
  "command": [
    "dino-large",
    "setdinomdlarge",
    "gantidinomdlarge",
    "setdinomdlarge",
    "gantidinomdlarge"
  ],
  "category": "owner",
  "desc": "Preset: Ganti gambar DAFZZ BOT.jpg, serta dinomd-v7 hingga dinomd-v11.jpg sekaligus",
  "usage": ".dino-large (reply/kirim gambar)",
  "owner": true,
  "group": false,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 5,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/owner").split('\\').join('/')
module.exports = __vx.plugin("owner/ganti-dinomd-large", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/ganti-dinomd-large.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const fs = __vxDef(require("fs"));
  const path = __vxDef(require("path"));
  const te = __vxDef(require("../../lib/ext/src/lib/dinomd-error.js"));
  const pluginConfig = {
      name: 'dino-large',
      alias: ['setdinomdlarge', 'gantidinomdlarge'],
      category: 'owner',
      description: 'Preset: Ganti gambar DAFZZ BOT.jpg, serta dinomd-v7 hingga dinomd-v11.jpg sekaligus',
      usage: '.dino-large (reply/kirim gambar)',
      example: '.dino-large',
      isOwner: true,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 5,
      energi: 0,
      isEnabled: true
  }
  
  async function handler(m, { sock }) {
      const isImage = m.isImage || (m.quoted && m.quoted.type === 'imageMessage')
      
      if (!isImage) {
          return m.reply(`[img] *DAFZZ BOT ʟᴀʀɢᴇ ᴘʀᴇsᴇᴛ*\n\n> Kirim/reply gambar untuk mengganti kumpulan foto besar (DAFZZ BOT.jpg, dinomd-v8.jpg, dinomd-v10.jpg) sekaligus.\n> Pastikan rasio gambar sesuai dengan yang diinginkan.`)
      }
      
      await m.react('[jam]')
      
      try {
          let buffer
          if (m.quoted && m.quoted.isMedia) {
              buffer = await m.quoted.download()
          } else if (m.isMedia) {
              buffer = await m.download()
          }
          
          if (!buffer) {
              await m.react('✕')
              return m.reply(`✕ Gagal mendownload gambar`)
          }
          
          const targetImages = [
              'DAFZZ BOT.jpg',
              'dinomd-v8.jpg',
              'dinomd-v10.jpg'
          ]
          
          const assetsDir = path.join(process.cwd(), 'assets', 'images')
          if (!fs.existsSync(assetsDir)) {
              fs.mkdirSync(assetsDir, { recursive: true })
          }
          
          for (const imgName of targetImages) {
              const targetPath = path.join(assetsDir, imgName)
              fs.writeFileSync(targetPath, buffer)
          }
          
          await m.react('✓')
          m.reply(`✓ *ʙᴇʀʜᴀsɪʟ*\n\n> Gambar bundle *dinomd-large* berhasil diganti secara massal.\n> Mencakup: ${targetImages.join(', ')}\n> Restart bot jika gambar tidak langsung berubah.`)
          
      } catch (error) {
          await m.react('[nuklir]')
          await m.reply(te(m.prefix, m.command, m.pushName))
      }
  }
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
