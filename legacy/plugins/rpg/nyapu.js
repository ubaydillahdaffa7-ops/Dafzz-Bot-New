// rpg/nyapu — satu file: metadata + kode fitur (gabungan dari engine3/plugins/rpg/nyapu.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "nyapu",
  "command": ["cleaning","bersih"],
  "category": "rpg",
  "desc": "Nyapu jalan, siapa tau nemu barang jatuh!",
  "usage": ".nyapu",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 120,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/rpg").split('\\').join('/')
module.exports = __vx.plugin("rpg/nyapu", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/nyapu.js'
  const __vxExports = {};
  const { getDatabase } = require("../../lib/ext/src/lib/dinomd-database.js");
  const { addExpWithLevelCheck } = require("../../lib/ext/src/lib/dinomd-level.js");
  
  const pluginConfig = {
    name: "nyapu",
    alias: ["cleaning", "bersih"],
    category: "rpg",
    description: "Nyapu jalan, siapa tau nemu barang jatuh!",
    usage: ".nyapu",
    example: ".nyapu",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 120,
    energi: 0,
    isEnabled: true,
  };
  
  async function handler(m, { sock }) {
    const db = getDatabase();
    const user = db.getUser(m.sender);
  
    if (!user.rpg) user.rpg = {};
    
    const staminaCost = 10;
    user.rpg.stamina = user.rpg.stamina ?? 100;
  
    if (user.rpg.stamina < staminaCost) {
      return m.reply(`Tangan pegel megang sapu terus! >:(\n\nNyapu butuh *${staminaCost} Stamina*, sisa stamina kamu *${user.rpg.stamina}*. Istirahat di bawah pohon dulu! [pohon]`);
    }
  
    user.rpg.stamina -= staminaCost;
    await m.react("[sapu]");
    await m.reply(`Srak sruk srak sruk... [sapu]\nMembersihkan sampah-sampah masyarakat... [hapus]`);
    await new Promise(r => setTimeout(r, 3000));
  
    const gacha = Math.random();
  
    if (gacha < 0.1) {
      const goldFound = Math.floor(Math.random() * 50000) + 15000;
      user.koin = (user.koin || 0) + goldFound;
      await m.react("[objek]");
      return m.reply(`HOKI PARAH! NEMU CINCIN EMAS JATUH! [objek]✦\n\nPas lagi nyapu pinggir trotoar, kamu nemu cincin emas dan langsung dijual!\n$ Pendapatan Kaget: *+Rp ${goldFound.toLocaleString("id-ID")}*\n[cepat] Stamina: -${staminaCost}\n\nRejeki nomplok emang nggak kemana! [pesta]`);
    }
  
    const earning = Math.floor(Math.random() * 8000) + 3000;
    user.koin = (user.koin || 0) + earning;
    const expGain = Math.floor(earning / 20);
    await addExpWithLevelCheck(sock, m, db, user, expGain);
  
    await m.react("✓");
    m.reply(`ALHAMDULILLAH SELESAI BERES-BERES! [sapu]✦\n\n$ Gaji Harian: *+Rp ${earning.toLocaleString("id-ID")}*\n[naik] EXP: *+${expGain}*\n[cepat] Stamina: -${staminaCost}\n\nBumi makin bersih dan asri! [web]`);
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
