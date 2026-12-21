// owner/ganti-dinomd-winner — satu file: metadata + kode fitur (gabungan dari engine3/plugins/owner/ganti-dinomd-winner.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "ganti-dinomd-winner.jpg",
  "command": [
    "ganti-dinomd-winner.jpg",
    "gantidinomdwinner",
    "setdinomdwinner",
    "gantidinomdwinner",
    "setdinomdwinner"
  ],
  "category": "owner",
  "desc": "Ganti gambar dinomd-winner.jpg (thumbnail game winner)",
  "usage": ".ganti-dinomd-winner.jpg (reply/kirim gambar)",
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
module.exports = __vx.plugin("owner/ganti-dinomd-winner", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/ganti-dinomd-winner.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const fs = __vxDef(require("fs"));
  const path = __vxDef(require("path"));
  const te = __vxDef(require("../../lib/ext/src/lib/dinomd-error.js"));
  const { updateAssetUrl } = require("../../lib/ext/src/lib/dinomd-uploader.js");
  const pluginConfig = {
      name: 'ganti-dinomd-winner.jpg',
      alias: ['gantidinomdwinner', 'setdinomdwinner'],
      category: 'owner',
      description: 'Ganti gambar dinomd-winner.jpg (thumbnail game winner)',
      usage: '.ganti-dinomd-winner.jpg (reply/kirim gambar)',
      example: '.ganti-dinomd-winner.jpg',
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
          return m.reply(`[juara] *ɢᴀɴᴛɪ DAFZZ BOT-ᴡɪɴɴᴇʀ.ᴊᴘɢ*\n\n> Kirim/reply gambar untuk mengganti\n> File: assets/images/dinomd-winner.jpg`)
      }
      
      try {
          let buffer
          if (m.quoted && m.quoted.isMedia) {
              buffer = await m.quoted.download()
          } else if (m.isMedia) {
              buffer = await m.download()
          }
          
          if (!buffer) {
              return m.reply(`✕ Gagal mendownload gambar`)
          }
          
          await m.reply(`[wait] Sedang mengupload gambar...`)
          try {
              const newUrl = await updateAssetUrl('dinomd-winner', buffer, 'dinomd-winner.jpg')
              m.reply(`✓ *ʙᴇʀʜᴀsɪʟ*\n\n> Gambar dinomd-winner.jpg telah diganti ke URL baru:\n> ${newUrl}\n> Config telah diupdate secara realtime!`)
          } catch (e) {
              m.reply(`✕ Gagal mengupload gambar: ${e.message}`)
          }
      } catch (error) {
          await m.reply(te(m.prefix, m.command, m.pushName))
      }
  }
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
