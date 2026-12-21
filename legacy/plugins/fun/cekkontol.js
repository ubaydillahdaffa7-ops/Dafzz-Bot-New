// fun/cekkontol — satu file: metadata + kode fitur (gabungan dari engine7/plugins/fun/cekkontol.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "cekkontol",
  "command": ["kontolcheck"],
  "category": "fun",
  "desc": "Cek ukuran random (bercanda doang)",
  "usage": ".cekkontol <nama>",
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
module.exports = __vx.plugin("fun/cekkontol", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/cekkontol.js'
  const __vxExports = {};
  const pluginConfig = {
      name: 'cekkontol',
      alias: ['kontolcheck'],
      category: 'fun',
      description: 'Cek ukuran random (bercanda doang)',
      usage: '.cekkontol <nama>',
      example: '.cekkontol Budi',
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
      const ukuran = Math.floor(Math.random() * 30) + 1
  
      const bentukList = [
          'lurus sempurna 8)',
          'belok ke kiri dikit ;)',
          'condong ke kanan tipis [sedikit]',
          'melengkung elegan x]',
          'unik bentuknya [tutup mulut]',
          'kayak tanda tanya ?',
          'zigzag dikit [patung]',
          'aerodinamis [aktivitas]'
      ]
  
      const roastList = [
          'kecil amat njir [patung]',
          'itu apaan? lidi? :((',
          'ilang kah? gak keliatan :((',
          'versi mini banget [sedikit]',
          'hemat tempat [setuju]',
          'travel size :((',
          'kayak bonus doang x]',
          'fitur tambahan aja ya? [patung]'
      ]
  
      const pujianList = [
          'waduh bahaya ini [populer]',
          'auto bikin pingsan :$',
          'level dewa 8)',
          'gak masuk akal [patung]',
          'overpower banget [tengkorak]',
          'ini sih senjata :(('
      ]
  
      const bentuk = bentukList[Math.floor(Math.random() * bentukList.length)]
  
      // [populer] EMOJI BAR
      const panjangBar = Math.max(1, Math.floor(ukuran / 2))
      const bar = '[makanan]' + '═'.repeat(panjangBar) + '[ciprat]'
  
      let komentar = ''
      if (ukuran <= 7) {
          komentar = roastList[Math.floor(Math.random() * roastList.length)]
      } else if (ukuran >= 20) {
          komentar = pujianList[Math.floor(Math.random() * pujianList.length)]
      } else {
          komentar = 'standar manusia bumi [setuju]'
      }
  
      let txt = `[penggaris] *CEK KONTOL*\n\n`
      txt += `> [user] Nama: *${nama}*\n`
      txt += `> [grafik] Ukuran: *${ukuran} cm*\n`
      txt += `> [segitiga] Bentuk: *${bentuk}*\n`
      txt += `> ${bar}\n\n`
      txt += `> [chat] ${komentar}`
  
      await m.reply(txt)
  }
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
