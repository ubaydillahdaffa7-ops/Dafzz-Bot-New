// fun/gachfemboy — satu file: metadata + kode fitur (gabungan dari engine7/plugins/fun/gachfemboy.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "gachafemboy",
  "command": [
    "gachafemboy"
  ],
  "category": "fun",
  "desc": "Gacha femboy anime random",
  "usage": ".gachafemboy",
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
module.exports = __vx.plugin("fun/gachfemboy", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/gachfemboy.js'
  const __vxExports = {};
  const pluginConfig = {
      name: "gachafemboy",
      category: "fun",
      description: "Gacha femboy anime random",
      usage: ".gachafemboy",
      cooldown: 3,
      isEnabled: true
  }
  
  const femboyList = [
  
  "Astolfo",
  "Felix Argyle",
  "Hideri Kanzaki",
  "Ruka Urushibara",
  "Gasper Vladi",
  "Saika Totsuka",
  "Nagisa Shiota",
  "Chihiro Fujisaki",
  "Ritsu Sohma",
  "Kurapika",
  "Haku",
  "DAFZZ BOT Tempest",
  "Hideyoshi Kinoshita",
  "Tetra",
  "Juuzou Suzuya",
  "Armin Arlert",
  "Kalluto Zoldyck",
  "Alluka Zoldyck",
  "Gowther",
  "Mare Bello Fiore",
  "Bridget",
  "Venti",
  "Lyney",
  "Xingqiu",
  "Shun Kaidou",
  "Kazuto Kirigaya (GGO Avatar)",
  "Chihiro Fujisaki",
  "Hideyoshi",
  "Saika Totsuka",
  "Felix Argyle",
  "Astolfo Rider",
  "Gasper Vladi",
  "Haku (Naruto)",
  "Nagisa Shiota",
  "DAFZZ BOT Human Form"
  
  ]
  
  async function handler(m){
  
  const name = m.pushName || "Darling"
  const femboy = femboyList[Math.floor(Math.random()*femboyList.length)]
  const love = Math.floor(Math.random()*101)
  
  const statusList = [
  "<3 Terpesona",
  "<3 Bikin Bingung Gender",
  "<3 Imut Banget",
  "<3 Terlalu Cantik",
  "[populer] Femboy Idaman",
  ":$ Kamu Tertipu"
  ]
  
  const status = statusList[Math.floor(Math.random()*statusList.length)]
  
  const responses = [
  
  `╔═══『 [bunga] *GACHA FEMBOY* 』═══╗
  ┃
  ┃ [user] Player : *${name}*
  ┃ [pita] Femboy : *${femboy}*
  ┃
  ┃ <3 Love Meter : *${love}%*
  ┃ [grafik] Status : *${status}*
  ┃
  ┃ Selamat kamu dapat
  ┃ femboy anime :$
  ┃
  ╚════════════════════╝`,
  
  `┏━━━〔 [pita] *FEMBOY FOUND* 〕━━━┓
  ┃
  ┃ [user] *${name}*
  ┃ <3 *${femboy}*
  ┃
  ┃ <3 Kecocokan : *${love}%*
  ┃ [grafik] Status : *${status}*
  ┃
  ┃ Cantik... eh cowok [patung]
  ┃
  ┗━━━━━━━━━━━━━━━━━━┛`,
  
  `╭────〔 [bunga] *TRAP DETECTED* 〕────╮
  │
  │ [user] Player : *${name}*
  │ [pita] Character : *${femboy}*
  │
  │ [debar] Love Level : *${love}%*
  │ [grafik] Status : *${status}*
  │
  │ Hati-hati...
  │ bisa bikin bingung ;)
  │
  ╰──────────────────────╯`,
  
  `╔═══〔 :? *WARNING* 〕═══╗
  ║
  ║ [user] Player : *${name}*
  ║ [pita] Character : *${femboy}*
  ║
  ║ <3 Love : *${love}%*
  ║
  ║ :? Kamu gak belok
  ║ nanti nya kan?
  ║
  ║ [patung] Semoga masih
  ║ lurus ya bro...
  ║
  ╚════════════════════╝`
  
  ]
  
  const reply = responses[Math.floor(Math.random()*responses.length)]
  
  await m.reply(reply)
  
  }
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
