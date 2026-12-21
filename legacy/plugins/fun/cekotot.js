// fun/cekotot — satu file: metadata + kode fitur (gabungan dari engine7/plugins/fun/cekotot.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "cekotot",
  "command": [
    "cekotot",
    "ototcheck",
    "cekmuscle"
  ],
  "category": "fun",
  "desc": "Cek seberapa berotot kamu (random)",
  "usage": ".cekotot <nama>",
  "owner": false,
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
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/fun").split('\\').join('/')
module.exports = __vx.plugin("fun/cekotot", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/cekotot.js'
  const __vxExports = {};
  const pluginConfig = {
      name: 'cekotot',
      alias: ['ototcheck', 'cekmuscle'],
      category: 'fun',
      description: 'Cek seberapa berotot kamu (random)',
      usage: '.cekotot <nama>',
      example: '.cekotot Budi',
      isOwner: false,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 5,
      energi: 0,
      isEnabled: true
  }
  
  async function handler(m) {
      const nama = m.text?.trim() || m.pushName || 'Kamu'
      const power = Math.floor(Math.random() * 100) + 1
  
      const bentukList = [
          'sixpack samar 8)',
          'berisi dan padat [kuat]',
          'atlet vibes [aktivitas]',
          'bodybuilder mode [populer]',
          'lean tapi kuat [cepat]',
          'dad bod santai :)',
          'tipis tapi effort x]',
          'kenceng kayak batu [patung]'
      ]
  
      const roastList = [
          'ini otot apa bayangan? :((',
          'tipis banget njir [patung]',
          'angin lewat langsung goyang x]',
          'push up 1x udah capek :((',
          'kayak belum unlock fitur [tengkorak]'
      ]
  
      const pujianList = [
          'gila ini sih tank [populer]',
          'sekali pukul KO 8)',
          'body idaman :((',
          'auto jadi sigma [kuat]',
          'monster gym [patung]'
      ]
  
      const bentuk = bentukList[Math.floor(Math.random() * bentukList.length)]
  
      let komentar = ''
      if (power <= 30) {
          komentar = roastList[Math.floor(Math.random() * roastList.length)]
      } else if (power >= 80) {
          komentar = pujianList[Math.floor(Math.random() * pujianList.length)]
      } else {
          komentar = 'lumayan lah masih progress [setuju]'
      }
  
      // [populer] BAR OTOT
      const bar = '[kuat]' + '═'.repeat(Math.floor(power / 5)) + '[populer]'
  
      let txt = `[kuat] *CEK OTOT*\n\n`
      txt += `> [user] Nama: *${nama}*\n`
      txt += `> [grafik] Power: *${power}%*\n`
      txt += `> [aktivitas] Bentuk: *${bentuk}*\n`
      txt += `> ${bar}\n\n`
      txt += `> [chat] ${komentar}`
  
      await m.reply(txt)
  }
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
