// stalker/npmstalk — satu file: metadata + kode fitur (gabungan dari engine3/plugins/stalker/npmstalk.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "npmstalk",
  "command": [
    "npmstalk",
    "stalknpm",
    "npms"
  ],
  "category": "stalker",
  "desc": "Stalk akun NPM (Node Package Manager)",
  "usage": ".npmstalk <username>",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 10,
  "energi": 1,
  "needs": {
    "apikeys": [
      "firefly"
    ],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/stalker").split('\\').join('/')
module.exports = __vx.plugin("stalker/npmstalk", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/npmstalk.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const axios = __vxDef(require("axios"));
  const te = __vxDef(require("../../lib/ext/src/lib/dinomd-error.js"));
  const config = __vxDef(require("../../lib/ext/config.e3.js"));
  
  const pluginConfig = {
      name: 'npmstalk',
      alias: ['stalknpm', 'npms'],
      category: 'stalker',
      description: 'Stalk akun NPM (Node Package Manager)',
      usage: '.npmstalk <username>',
      example: '.npmstalk hanya_dinomd',
      isOwner: false,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 10,
      energi: 1,
      isEnabled: true
  }
  
  function shortNum(num) {
      if (!num) return '0'
      num = parseInt(num)
      if (num >= 1_000_000_000) return (num / 1_000_000_000).toFixed(1).replace('.0', '') + 'B'
      if (num >= 1_000_000) return (num / 1_000_000).toFixed(1).replace('.0', '') + 'M'
      if (num >= 1_000) return (num / 1_000).toFixed(1).replace('.0', '') + 'K'
      return num.toString()
  }
  
  async function handler(m, { sock }) {
      const username = m.args[0]
      
      if (!username) {
          return m.reply(`[box] *ɴᴘᴍ sᴛᴀʟᴋ*\n\n> Masukkan username NPM\n\n\`Contoh: ${m.prefix}npmstalk hanya_dinomd\``)
      }
      
      m.react('[cari]')
      
      try {
          const res = await axios.get(`https://firefly.maiku.my.id/api/stalk-npm?apikey=${config.APIkey.firefly}&username=${encodeURIComponent(username)}`, {
              timeout: 30000
          })
          
          if (!res.data?.status || !res.data?.data) {
              m.react('✕')
              return m.reply(`✕ Username *${username}* tidak ditemukan`)
          }
          
          const d = res.data.data
          const s = d.stats || {}
          
          let caption = `[box] *ɴᴘᴍ sᴛᴀʟᴋ*\n\n` +
              `[user] *Username:* ${d.username}\n` +
              `[label] *Nama:* ${d.name || '-'}\n` +
              `[mail] *Email:* ${d.email || '-'}\n\n` +
              `[box] *Total Packages:* ${s.total_packages || 0}\n` +
              `[turun] *Monthly Downloads:* ${shortNum(s.total_monthly_downloads)}\n\n` +
              `[link] ${d.profile}\n\n`
              
          if (d.packages && d.packages.length > 0) {
              caption += `*Daftar Package:*\n`
              d.packages.slice(0, 5).forEach((pkg, i) => {
                  caption += `> [box] *${pkg.name}* (v${pkg.version})\n`
                  caption += `> [turun] ${shortNum(pkg.downloads_monthly)} dl/month\n`
                  caption += `> [txt] ${pkg.description}\n\n`
              })
          }
          
          m.react('✓')
          
          await sock.sendMessage(m.chat, {
              image: { url: d.avatar },
              caption
          }, { quoted: m })
          
      } catch (error) { globalThis.__dinomdCatch?.(error);
          m.react('[nuklir]')
          m.reply(te(m.prefix, m.command, m.pushName))
      }
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
