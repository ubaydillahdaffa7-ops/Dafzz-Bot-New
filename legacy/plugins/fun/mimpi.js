// fun/mimpi — satu file: metadata + kode fitur (gabungan dari engine3/plugins/fun/mimpi.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "mimpi",
  "command": ["dream","dreamworld"],
  "category": "fun",
  "desc": "Jelajahi dunia mimpimu berdasarkan nama",
  "usage": ".mimpi <nama>",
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
module.exports = __vx.plugin("fun/mimpi", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/mimpi.js'
  const __vxExports = {};
  /**
   * Mimpi / Dream World - Fun dream interpretation generator
   * Ported by DAFZZ BOT
   */
  
  const pluginConfig = {
      name: 'mimpi',
      alias: ['dream', 'dreamworld'],
      category: 'fun',
      description: 'Jelajahi dunia mimpimu berdasarkan nama',
      usage: '.mimpi <nama>',
      example: '.mimpi DAFZZ BOT',
      isOwner: false,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 15,
      energi: 1,
      isEnabled: true
  }
  
  const DREAM_LEVELS = ['Lucid ✦', 'Mystic ★', 'Ethereal ✦', 'Divine [bulan]', 'Legendary [kembang api]']
  const DREAM_QUALITIES = ['Peaceful :)', 'Adventure [cepat]', 'Mystical [ramal]', 'Prophecy [buku]', 'Epic [map]']
  
  const ELEMENTS = [
      '[air] Lautan Kristal Bercahaya',
      '[pelangi] Pelangi Mengambang',
      '[bunga] Taman Melayang',
      '★ Konstelasi Hidup',
      '[bulan] Bulan Kembar',
      '[kastil] Kastil Awan',
      '[alam] Gunung Prisma',
      '[aktivitas] Theater Bayangan'
  ]
  
  const EVENTS = [
      '[kupu] Kupu-kupu membawa pesan rahasia',
      '[aktivitas] Topeng menari sendiri',
      '[air] Hujan bintang jatuh ke laut',
      '[aktivitas] Parade makhluk ajaib',
      '[bunga] Bunga bernyanyi lagu kuno',
      '[img] Lukisan menjadi hidup',
      '♪ Musik terlihat sebagai warna',
      '[cepat] Petir membentuk tangga ke langit'
  ]
  
  const ENCOUNTERS = [
      '[naga] Naga Pelangi Bijaksana',
      '[orang] Penyihir Bintang',
      '[rubah] Rubah Spirit Sembilan Ekor',
      '[orang] Peri Pembawa Mimpi',
      '[singa] Singa Kristal',
      '[ikan] Paus Terbang Mistis',
      '[elang] Burung Phoenix Waktu',
      '[kura-kura] Kura-kura Pembawa Dunia',
      '[unicorn] Unicorn Dimensi'
  ]
  
  const POWERS = [
      '✦ Mengendalikan Waktu',
      '[air] Berbicara dengan Elemen',
      '[aktivitas] Shapeshifting',
      '[pelangi] Manipulasi Realitas',
      '[mata] Penglihatan Masa Depan',
      '[aktivitas] Teleportasi Dimensi',
      '[bulan] Penyembuhan Spiritual',
      '[cepat] Energi Kosmik'
  ]
  
  const MESSAGES = [
      'Perjalananmu akan membawa perubahan besar',
      'Rahasia kuno akan terungkap dalam waktu dekat',
      'Kekuatan tersembunyi akan segera bangkit',
      'Takdir baru menanti di horizon',
      'Koneksi spiritual akan menguat',
      'Transformasi besar akan terjadi',
      'Pencerahan akan datang dari arah tak terduga',
      'Misi penting akan segera dimulai'
  ]
  
  function generateDream(seed) {
      const seedNum = Array.from(seed).reduce((acc, char) => acc + char.charCodeAt(0), 0)
      
      const pick = (arr) => arr[seedNum % arr.length]
      const pickMulti = (arr, count) => {
          const shuffled = [...arr].sort(() => Math.random() - 0.5)
          return shuffled.slice(0, count)
      }
      
      return {
          level: pick(DREAM_LEVELS),
          quality: pick(DREAM_QUALITIES),
          elements: pickMulti(ELEMENTS, 3),
          events: pickMulti(EVENTS, 2),
          encounters: pickMulti(ENCOUNTERS, 2),
          powers: pickMulti(POWERS, 2),
          message: pick(MESSAGES)
      }
  }
  
  async function handler(m, { sock }) {
      const args = m.args || []
      let name = args.join(' ') || m.pushName || m.sender.split('@')[0]
      
      await m.react('[bulan]')
      await m.reply('[bulan] *Memasuki alam mimpi...*')
      await new Promise(r => setTimeout(r, 1500))
      
      const dream = generateDream(name)
      
      let txt = `╭═══❯ *[bulan] DREAM WORLD* ❮═══\n`
      txt += `│ [user] *Explorer:* ${name}\n`
      txt += `│ ★ *Level:* ${dream.level}\n`
      txt += `│ ✦ *Quality:* ${dream.quality}\n`
      txt += `│ [pelangi] *Elements:*\n`
      for (const el of dream.elements) {
          txt += `│ ├ ${el}\n`
      }
      txt += `│ [aktivitas] *Events:*\n`
      for (const ev of dream.events) {
          txt += `│ ├ ${ev}\n`
      }
      txt += `│ ★ *Encounters:*\n`
      for (const enc of dream.encounters) {
          txt += `│ ├ ${enc}\n`
      }
      txt += `│ ✦ *Powers:*\n`
      for (const pow of dream.powers) {
          txt += `│ ├ ${pow}\n`
      }
      txt += `│ [ramal] *Message:*\n`
      txt += `│ ${dream.message}\n`
      txt += `╰════════════════════`
      
      await m.reply(txt)
  }
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
