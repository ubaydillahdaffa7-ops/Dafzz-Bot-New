// fun/soulmatch — satu file: metadata + kode fitur (gabungan dari engine3/plugins/fun/soulmatch.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "soulmatch",
  "command": [
    "soulmatch"
  ],
  "category": "fun",
  "desc": "Cek kecocokan jiwa dengan seseorang",
  "usage": ".soulmatch nama1|nama2",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 15,
  "energi": 1,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/fun").split('\\').join('/')
module.exports = __vx.plugin("fun/soulmatch", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/soulmatch.js'
  const __vxExports = {};
  /**
   * Soul Match / Belahan Jiwa - Fun compatibility checker
   * Ported by DAFZZ BOT
   */
  
  const pluginConfig = {
      name: 'soulmatch',
      alias: [],
      category: 'fun',
      description: 'Cek kecocokan jiwa dengan seseorang',
      usage: '.soulmatch nama1|nama2',
      example: '.soulmatch Raiden|Mei',
      isOwner: false,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 15,
      energi: 1,
      isEnabled: true
  }
  
  const ELEMENTS = ['Api [populer]', 'Air [air]', 'Tanah [web]', 'Angin [angin]', 'Petir [cepat]', 'Es [salju]', 'Cahaya ✦', 'Bayangan [bulan]']
  const ZODIAC = ['[zodiak] Aries', '[zodiak] Taurus', '[zodiak] Gemini', '[zodiak] Cancer', '[zodiak] Leo', '[zodiak] Virgo', 
                 '[zodiak] Libra', '[zodiak] Scorpio', '[zodiak] Sagittarius', '[zodiak] Capricorn', '[zodiak] Aquarius', '[zodiak] Pisces']
  const SOUL_TYPES = [
      "Pemimpin Yang Berani", "Penyeimbang Bijaksana", "Kreator Ekspresif", "Pembangun Solid", 
      "Petualang Bebas", "Pelindung Setia", "Pemikir Mistis", "Penakluk Kuat", "Humanitarian Murni"
  ]
  
  function generateSoulData(name, seed) {
      const nameVal = Array.from(name.toLowerCase()).reduce((a, c) => a + c.charCodeAt(0), 0)
      return {
          element: ELEMENTS[(nameVal + seed) % ELEMENTS.length],
          zodiac: ZODIAC[(nameVal + seed * 2) % ZODIAC.length],
          soulType: SOUL_TYPES[(nameVal + seed * 3) % SOUL_TYPES.length]
      }
  }
  
  function getMatchDescription(score) {
      if (score >= 90) return "✦ Takdir Sejati"
      if (score >= 80) return "✦ Harmoni Sempurna"
      if (score >= 70) return "★ Koneksi Kuat"
      if (score >= 60) return "★ Potensi Bagus"
      if (score >= 50) return "[bulan] Perlu Perjuangan"
      return "[bulan] Tantangan Berat"
  }
  
  function getReading(score) {
      if (score >= 80) {
          return "Jiwa kalian memiliki koneksi yang sangat istimewa dan langka. Takdir telah merencanakan pertemuan ini."
      } else if (score >= 60) {
          return "Ada chemistry yang kuat di antara kalian. Perbedaan kalian justru menciptakan harmoni."
      } else if (score >= 40) {
          return "Butuh waktu untuk saling memahami. Setiap tantangan akan memperkuat ikatan kalian."
      }
      return "Perbedaan signifikan dalam energi jiwa. Butuh banyak adaptasi dan pengertian."
  }
  
  async function handler(m, { sock }) {
      const args = m.args || []
      const text = args.join(' ')
      
      if (!text || !text.includes('|')) {
          return m.reply(
              `✦ *sᴏᴜʟ ᴍᴀᴛᴄʜ*\n\n` +
              `> Cek kecocokan jiwa 2 orang!\n\n` +
              `*Format:*\n` +
              `> \`.soulmatch nama1|nama2\`\n\n` +
              `*Contoh:*\n` +
              `> \`.soulmatch Raiden|Mei\``
          )
      }
      
      const [nama1, nama2] = text.split('|').map(n => n.trim())
      
      if (!nama1 || !nama2) {
          return m.reply(`✕ Masukkan 2 nama dengan format: \`${m.prefix}soulmatch nama1|nama2\``)
      }
      
      await m.react('[jam]')
      
      const seed1 = Date.now() % 100
      const seed2 = (Date.now() + 50) % 100
      const soul1 = generateSoulData(nama1, seed1)
      const soul2 = generateSoulData(nama2, seed2)
      const combined = nama1.toLowerCase() + nama2.toLowerCase()
      const baseScore = Array.from(combined).reduce((a, c) => a + c.charCodeAt(0), 0)
      const compatibility = (baseScore % 51) + 50 
      let txt = `╭═══❯ *✦ SOUL MATCH* ❮═══\n`
      txt += `│\n`
      txt += `│ [user] *${nama1}*\n`
      txt += `│ ├ [ramal] Soul: ${soul1.soulType}\n`
      txt += `│ ├ ★ Element: ${soul1.element}\n`
      txt += `│ └ [target] Zodiac: ${soul1.zodiac}\n`
      txt += `│\n`
      txt += `│ [user] *${nama2}*\n`
      txt += `│ ├ [ramal] Soul: ${soul2.soulType}\n`
      txt += `│ ├ ★ Element: ${soul2.element}\n`
      txt += `│ └ [target] Zodiac: ${soul2.zodiac}\n`
      txt += `│\n`
      txt += `│ <3 *COMPATIBILITY*\n`
      txt += `│ ├ [grafik] Score: *${compatibility}%*\n`
      txt += `│ └ [aktivitas] Status: ${getMatchDescription(compatibility)}\n`
      txt += `│\n`
      txt += `│ [ramal] *Reading:*\n`
      txt += `│ ${getReading(compatibility)}\n`
      txt += `│\n`
      txt += `╰════════════════════`
      await m.reply(txt)
      m.react('✓')
  }
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
