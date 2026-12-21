// owner/delmedia — satu file: metadata + kode fitur (gabungan dari engine1/plugins/owner/delmedia.js)
const __vx = require("../../lib/adapter/e1.js")
const __meta = {
  "name": "delmedia",
  "command": [
    "delmedia",
    "hapusmedia",
    "deletemedia",
    "delasset"
  ],
  "category": "owner",
  "desc": "Hapus override URL aset (balik ke URL di config.js)",
  "usage": ".delmedia <grup> <nama-aset>",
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
module.exports = __vx.plugin("owner/delmedia", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/delmedia.js'
  const module = { exports: {} }; const exports = module.exports;
  const hsAsset = require("../../lib/ext/src/lib/assets.js")
  
  const pluginConfig = {
      name: 'delmedia',
      alias: ['hapusmedia', 'deletemedia', 'delasset'],
      category: 'owner',
      description: 'Hapus override URL aset (balik ke URL di config.js)',
      usage: '.delmedia <grup> <nama-aset>',
      example: '.delmedia images vx-newpose',
      isOwner: true,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 5,
      energi: 0,
      isEnabled: true
  }
  
  const AI = {
      warn: (msg) => `[bunga] *Hmm~ Perhatiin dulu ya!*\n\n> ${msg}`,
  }
  
  function getGroups() {
      return hsAsset.groups().filter(g => g !== 'shuffle')
  }
  
  async function handler(m, { sock }) {
      const groups = getGroups()
      const [groupArg, nameArg] = m.args
      const group = groupArg ? groupArg.toLowerCase() : null
  
      if (!group) {
          return m.reply(
              `[dir] *ᴅᴇʟ ᴍᴇᴅɪᴀ*\n\n` +
              `Format: \`${m.prefix}delmedia <grup> <nama-aset>\`\n\n` +
              `*Grup tersedia:*\n${groups.map(c => `> \`${c}\``).join('\n')}\n\n` +
              `> _Ketik \`${m.prefix}delmedia <grup>\` aja buat liat daftar aset-nya~ [bunga]_`
          )
      }
  
      if (!groups.includes(group)) {
          return m.reply(AI.warn(`Grup \`${group}\` nggak ada nih~\n\nGrup tersedia:\n${groups.map(c => `> \`${c}\``).join('\n')}`))
      }
  
      const entries = hsAsset.list(group).map(e => ({ name: e.key.slice(group.length + 1), key: e.key, url: e.url }))
  
      if (!nameArg) {
          if (!entries.length) return m.reply(AI.warn(`Grup \`${group}\` masih kosong nih~`))
          const listText = entries.map(e => `┃ ${e.url ? '✓' : '□'} \`${e.name}\``).join('\n')
          return m.reply(
              `[dir] *ɪsɪ config.assets.${group}* (${entries.length} key)\n\n` +
              `╭┈┈⬡\n${listText}\n╰┈┈⬡\n\n` +
              `> _Pilih salah satu lalu \`${m.prefix}delmedia ${group} <nama-aset>\` ya~ [bunga]_`
          )
      }
  
      const name = nameArg.replace(/\.[a-zA-Z0-9]{2,5}$/, '')
      const key = `${group}/${name}`
      const overrides = hsAsset.list(group).find(e => e.key === key)
      if (!overrides) {
          return m.reply(AI.warn(`Aset \`${key}\` nggak ketemu~ Cek lagi namanya ya`))
      }
  
      try {
          const before = overrides.url
          hsAsset.setUrl(key, '')
          const after = hsAsset.url(key)
  
          m.react('[hapus]')
          await m.reply(
              `✓ *ᴏᴠᴇʀʀɪᴅᴇ ᴅɪʜᴀᴘᴜs* [bunga]\n\n` +
              `╭┈┈⬡「 [doc] *ᴅᴇᴛᴀɪʟ* 」\n` +
              `┃ [txt] ᴋᴇʏ: \`${key}\`\n` +
              `┃ [link] ᴜʀʟ ʟᴀᴍᴀ: ${before || '-'}\n` +
              `┃ [link] ᴜʀʟ sᴇᴋᴀʀᴀɴɢ: ${after || '(kosong)'}\n` +
              `╰┈┈⬡\n\n` +
              (after
                  ? `> _Balik pakai URL dari config.js ya~ <3_`
                  : `> _Kalau mau dikosongin permanen, hapus juga URL-nya di config.js → assets.${group}~ <3_`)
          )
      } catch (error) {
          m.reply(`✕ *Gomen ne~* ✦\n\n> ${error.message}\n\n_Ai udah coba yang terbaik tapi gagal juga... coba lagi nanti ya~ [bunga]_`)
      }
  }
  
  module.exports = {
      config: pluginConfig,
      handler
  }
  
  return module.exports
})
