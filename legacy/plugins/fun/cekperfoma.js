// fun/cekperfoma — satu file: metadata + kode fitur (gabungan dari engine7/plugins/fun/cekperfoma.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "cekperforma",
  "command": [
    "cekperforma",
    "performa",
    "cekperf"
  ],
  "category": "fun",
  "desc": "Cek performa secara random (bercanda)",
  "usage": ".cekperforma <nama>",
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
module.exports = __vx.plugin("fun/cekperfoma", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/cekperfoma.js'
  const __vxExports = {};
  const pluginConfig = {
      name: 'cekperforma',
      alias: ['performa', 'cekperf'],
      category: 'fun',
      description: 'Cek performa secara random (bercanda)',
      usage: '.cekperforma <nama>',
      example: '.cekperforma Budi',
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
  
      const durasi = Math.floor(Math.random() * 30) + 1 // menit
      const stamina = Math.floor(Math.random() * 100) + 1
      const skill = Math.floor(Math.random() * 100) + 1
  
      const efekList = [
          'getar dikit :((',
          'mode santai :)',
          'agresif [populer]',
          'auto aim [patung]',
          'combo cepat [cepat]',
          'delay dikit x]',
          'full fokus 8)',
          'mode barbar [tengkorak]'
      ]
  
      const roastList = [
          'baru mulai udah selesai [patung]',
          'speedrun any% :((',
          'kayak iklan doang bentar x]',
          'loading lama, selesai cepet [patung]',
          'timing nya... ya gitu lah :(('
      ]
  
      const pujianList = [
          'tahan lama boss [populer]',
          'pro player 8)',
          'gak ada lawan [tengkorak]',
          'legendary performa :((',
          'full combo tanpa miss [patung]'
      ]
  
      const efek = efekList[Math.floor(Math.random() * efekList.length)]
  
      let komentar = ''
      if (durasi <= 5) {
          komentar = roastList[Math.floor(Math.random() * roastList.length)]
      } else if (durasi >= 20) {
          komentar = pujianList[Math.floor(Math.random() * pujianList.length)]
      } else {
          komentar = 'standar aman [setuju]'
      }
  
      // [populer] BAR VISUAL
      const bar = '[cepat]' + '═'.repeat(Math.floor(durasi / 2)) + '[populer]'
  
      let txt = `[cepat] *CEK PERFORMA*\n\n`
      txt += `> [user] Nama: *${nama}*\n`
      txt += `> [waktu] Durasi: *${durasi} menit*\n`
      txt += `> [baterai] Stamina: *${stamina}%*\n`
      txt += `> [target] Skill: *${skill}%*\n`
      txt += `> ✦ Efek: *${efek}*\n`
      txt += `> ${bar}\n\n`
      txt += `> [chat] ${komentar}`
  
      await m.reply(txt)
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
