// fun/ramalan — satu file: metadata + kode fitur (gabungan dari engine7/plugins/fun/ramalan.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "ramal",
  "command": [
    "ramal"
  ],
  "category": "fun",
  "desc": "Imported from DAFZZ BOT V4.6",
  "usage": "",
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
module.exports = __vx.plugin("fun/ramalan", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/ramalan.js'
  const __vxExports = {};
  const FEATURE_CREDIT = "Fitur By: DAFZZ BOT\nFitur SC Bot DAFZZ BOT [owner]";
  
  
  const pluginConfig = {
    name: "ramal",
    alias: [],
    category: "fun",
    description: "Imported from DAFZZ BOT V4.6",
    usage: "",
    example: "",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 3,
    energi: 0,
    isEnabled: true,
  };
  
  async function handler(m, { text }) {
    const nama = text || m.pushName || 'Kamu'
  
    const ramalan = [
      '$ Akan jadi sultan dadakan dari giveaway yang gak sengaja diikutin.',
      '</3 Akan ditikung sahabat sendiri, tapi tetap ikhlas karena jodoh gak ke mana.',
      '[kasur] Kamu akan tidur 14 jam dan bangun tetap capek.',
      '[WA] HP kamu akan jatuh tapi nggak lecet. Cuma mental kamu yang retak.',
      '[pertunjukan] Kamu akan lulus... dari hubungan tanpa kejelasan.',
      '[turun] Akan investasi kripto, tapi malah beli token tipu-tipu.',
      '[belanja] Kamu akan belanja banyak, tapi lupa bayar listrik.',
      '[alien] Alien bakal culik kamu karena mengira kamu spesies langka.',
      '<3 Akan jatuh cinta sama orang yang ngira kamu bot.',
      'xD Kamu akan ketawa hari ini gara-gara baca pesan ini.'
    ]
  
    const hasil = ramalan[Math.floor(Math.random() * ramalan.length)]
    m.reply(`[ramal] *Ramalan Masa Depan*\n\n${nama}, ${hasil}`)
  }
  
  
  
  Object.defineProperty(__vxExports, "FEATURE_CREDIT", { enumerable: true, get: () => FEATURE_CREDIT });
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
