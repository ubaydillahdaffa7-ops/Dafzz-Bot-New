// rpg/nulis — satu file: metadata + kode fitur (gabungan dari engine3/plugins/rpg/nulis.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "nulis",
  "command": ["author","wattpad"],
  "category": "rpg",
  "desc": "Nulis cerpen atau artikel untuk dapet royalti",
  "usage": ".nulis",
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
module.exports = __vx.plugin("rpg/nulis", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/nulis.js'
  const __vxExports = {};
  const { getDatabase } = require("../../lib/ext/src/lib/dinomd-database.js");
  const { addExpWithLevelCheck } = require("../../lib/ext/src/lib/dinomd-level.js");
  
  const pluginConfig = {
    name: "nulis",
    alias: ["author", "wattpad"],
    category: "rpg",
    description: "Nulis cerpen atau artikel untuk dapet royalti",
    usage: ".nulis",
    example: ".nulis",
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
      return m.reply(`Ide buntu, writer block menyerang! :x\n\nNulis butuh *${staminaCost} Stamina*, sisa stamina kamu *${user.rpg.stamina}*. Cari inspirasi dulu! [ide]`);
    }
  
    user.rpg.stamina -= staminaCost;
    await m.react("[txt]");
    await m.reply(`Merangkai kata demi kata penuh makna... [tulis]\nSemoga ada penerbit yang ngelirik! [buku]`);
    await new Promise(r => setTimeout(r, 3000));
  
    const gacha = Math.random();
  
    if (gacha < 0.15) {
      await m.react("[sampah]");
      return m.reply(`NASKAH DITOLAK PENERBIT! [sampah]:((\n\nAlasannya: "Ceritanya terlalu klise dan pasaran."\n$ Royalti: 0\n[cepat] Stamina: -${staminaCost}\n\nJangan menyerah, besok nulis lagi! [kuat]`);
    } else if (gacha > 0.9) {
      const viralRoyalti = Math.floor(Math.random() * 60000) + 30000;
      user.koin = (user.koin || 0) + viralRoyalti;
      const expGain = Math.floor(viralRoyalti / 20);
      await addExpWithLevelCheck(sock, m, db, user, expGain);
      
      await m.react("★");
      return m.reply(`CERITAMU VIRAL DAN JADI BEST SELLER! ★[buku]\n\nBanyak yang nangis bombay baca karya kamu, royalti ngalir deres!\n$ Royalti: *+Rp ${viralRoyalti.toLocaleString("id-ID")}*\n[naik] EXP: *+${expGain}*\n[cepat] Stamina: -${staminaCost}\n\nOtw dilirik sutradara buat difilmin! [video]`);
    }
  
    const earning = Math.floor(Math.random() * 15000) + 5000;
    user.koin = (user.koin || 0) + earning;
    const expGain = Math.floor(earning / 20);
    await addExpWithLevelCheck(sock, m, db, user, expGain);
  
    await m.react("✓");
    m.reply(`ROYALTI HASIL NULIS CAIR! [txt]✦\n\n$ Pendapatan: *+Rp ${earning.toLocaleString("id-ID")}*\n[naik] EXP: *+${expGain}*\n[cepat] Stamina: -${staminaCost}\n\nSemangat berkarya para pujangga! [pertunjukan]`);
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
