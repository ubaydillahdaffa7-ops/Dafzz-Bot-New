// fun/respon — satu file: metadata + kode fitur (gabungan dari engine7/plugins/fun/respon.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "autodino",
  "command": [
    "autodino"
  ],
  "category": "fun",
  "desc": "Auto respon jika ada yang menyebut DAFZZ BOT",
  "usage": ".autodino on/off",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "cooldown": 3,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/fun").split('\\').join('/')
module.exports = __vx.plugin("fun/respon", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/respon.js'
  const __vxExports = {};
  const pluginConfig = {
      name: "autodino",
      alias: [],
      category: "fun",
      description: "Auto respon jika ada yang menyebut DAFZZ BOT",
      usage: ".autodino on/off",
      example: ".autodino on",
      cooldown: 3
  }
  
  // global agar tidak reset saat hot reload
  if (!global.autodino) global.autodino = false
  
  async function handler(m) {
  
      const text = (m.text || "").toLowerCase()
      const args = text.split(" ")[1]
  
      if (!args) {
          return m.reply(
  `╭─〔 <3 DAFZZ BOT AUTO RESPON 〕
  │
  │ [pin] Perintah:
  │ • .autodino on
  │ • .autodino off
  │
  │ DAFZZ BOT akan otomatis
  │ merespon jika namanya disebut.
  │
  ╰────────────`
          )
      }
  
      if (args === "on") {
          global.autodino = true
  
          return m.reply(
  `╭─〔 <3 DAFZZ BOT 〕
  │
  │ Ara ara~
  │ Auto respon sekarang *AKTIF*
  │
  │ Panggil aku kapan saja
  │ Darling~
  │
  ╰────────────`
          )
      }
  
      if (args === "off") {
          global.autodino = false
  
          return m.reply(
  `╭─〔 DAFZZ BOT 〕
  │
  │ Hmph!
  │ Auto respon dimatikan.
  │
  │ Sampai jumpa Darling~
  │
  ╰────────────`
          )
      }
  
  }
  
  async function before(m, { sock }) {
  
      if (!global.autodino) return
  
      const text = (m.text || "").toLowerCase()
  
      const trigger = [
  
          "DAFZZ BOT",
          "DAFZZ BOT",
          "02",
          "DAFZZ BOT",
          "zero2",
          "DAFZZ BOT ai",
          "DAFZZ BOT ai",
          "bot DAFZZ BOT",
          "DAFZZ BOT bot",
          "02 ai",
          "darling DAFZZ BOT",
          "dinomdoo",
          "DAFZZ BOToo",
          "02 darling",
          "DAFZZ BOT chan",
          "dinomd-chan"
  
      ]
  
      if (!trigger.some(v => text.includes(v))) return
  
      const name = m.pushName || "Darling"
  
      const respon = [
  
  `╭─〔 <3 DAFZZ BOT 〕
  │
  │ Ara ara~
  │ ${name} memanggilku?
  │
  │ Ada yang bisa
  │ DAFZZ BOT bantu?
  │
  ╰────────────`,
  
  `╭─〔 DAFZZ BOT 〕
  │
  │ Fufu~
  │ Aku mendengar
  │ namaku disebut.
  │
  │ Halo ${name}.
  │
  ╰────────────`,
  
  `╭─〔 DAFZZ BOT 〕
  │
  │ Eh?
  │ ${name} kangen aku ya?
  │
  │ Darling lucu~
  │
  ╰────────────`,
  
  `╭─〔 DAFZZ BOT 〕
  │
  │ Ara ara~
  │ Jangan panggil aku
  │ sembarangan.
  │
  │ ...tapi kalau kamu
  │ boleh ${name}.
  │
  ╰────────────`,
  
  `╭─〔 DAFZZ BOT 〕
  │
  │ Hmph!
  │ Siapa yang memanggil
  │ DAFZZ BOT?
  │
  │ Oh ternyata kamu~
  │
  ╰────────────`,
  
  `╭─〔 DAFZZ BOT 〕
  │
  │ Darling ${name}~
  │ Kamu memanggilku?
  │
  │ Aku datang <3
  │
  ╰────────────`,
  
  `╭─〔 DAFZZ BOT 〕
  │
  │ Fufu~
  │ Aku merasa
  │ seseorang menyebutku.
  │
  │ Hai ${name}.
  │
  ╰────────────`,
  
  `╭─〔 DAFZZ BOT 〕
  │
  │ Eh ${name}!
  │ Kamu memanggil
  │ DAFZZ BOT?
  │
  │ Aku disini~
  │
  ╰────────────`
  
  ]
  
      const random = respon[Math.floor(Math.random() * respon.length)]
  
      await sock.sendMessage(m.chat, { text: random }, { quoted: m })
  
  }
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  Object.defineProperty(__vxExports, "before", { enumerable: true, get: () => before });
  return __vxExports
})
