// rpg/ngojek — satu file: metadata + kode fitur (gabungan dari engine3/plugins/rpg/ngojek.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "ngojek",
  "command": ["ojek","gojek","ojol"],
  "category": "rpg",
  "desc": "Ngojek untuk mendapat uang",
  "usage": ".ngojek",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 120,
  "energi": 1,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/rpg").split('\\').join('/')
module.exports = __vx.plugin("rpg/ngojek", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/ngojek.js'
  const __vxExports = {};
  const { getDatabase } = require("../../lib/ext/src/lib/dinomd-database.js");
  const { addExpWithLevelCheck } = require("../../lib/ext/src/lib/dinomd-level.js");
  
  const pluginConfig = {
    name: "ngojek",
    alias: ["ojek", "gojek", "ojol"],
    category: "rpg",
    description: "Ngojek untuk mendapat uang",
    usage: ".ngojek",
    example: ".ngojek",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 120,
    energi: 1,
    isEnabled: true,
  };
  
  async function handler(m, { sock }) {
    const db = getDatabase();
    const user = db.getUser(m.sender);
  
    if (!user.rpg) user.rpg = {};
  
    const staminaCost = 15;
    user.rpg.stamina = user.rpg.stamina ?? 100;
  
    if (user.rpg.stamina < staminaCost) {
      return m.reply(`Mesin motornya udah panas banget kak, mending istirahat dulu! :$[motor]>>\n\nNgojek butuh *${staminaCost} Stamina*, sisa stamina kamu *${user.rpg.stamina}* doang. Ngopi dulu gih! [kopi]`);
    }
  
    user.rpg.stamina -= staminaCost;
  
    await m.react("[motor]");
  
    const orders = [
      { type: "[burger] GoFood", distance: "2km", min: 5000, max: 15000 },
      { type: "[user] GoRide", distance: "5km", min: 10000, max: 25000 },
      { type: "[box] GoSend", distance: "3km", min: 8000, max: 20000 },
      { type: "[keranjang] GoMart", distance: "4km", min: 12000, max: 30000 },
      { type: "[group] GoRide Plus", distance: "10km", min: 20000, max: 50000 },
    ];
  
    const order = orders[Math.floor(Math.random() * orders.length)];
    const earning = Math.floor(Math.random() * (order.max - order.min + 1)) + order.min;
    const tips = Math.random() > 0.7 ? Math.floor(Math.random() * 5000) + 1000 : 0;
    const totalEarning = earning + tips;
  
    await m.reply(`Nyalain motor, tarik gas! Mencari penumpang... [motor]>>\nAda orderan *${order.type}* sejauh *${order.distance}* nih, Gasss! [map]`);
    await new Promise((r) => setTimeout(r, 3000));
  
    user.koin = (user.koin || 0) + totalEarning;
  
    const expGain = Math.floor(totalEarning / 20);
    const levelResult = await addExpWithLevelCheck(sock, m, db, user, expGain);
  
    db.save();
  
    await m.react("✓");
  
    let txt = `ALHAMDULILLAH ORDERAN KELAR! [motor]✦\n\n`;
    txt += `Rincian narik ojol hari ini:\n`;
    txt += `[WA] Tipe: *${order.type}*\n`;
    txt += `$ Tarif: *+Rp ${earning.toLocaleString("id-ID")}*\n`;
    if (tips > 0) {
      txt += `[gift] Tips Customer: *+Rp ${tips.toLocaleString("id-ID")}*\n`;
    }
    txt += `[naik] EXP: *+${expGain}*\n`;
    txt += `[cepat] Stamina: *-${staminaCost}*\n\n`;
    txt += `Lumayan buat nambah-nambahin jajan kak! Semangat narik lagi nanti! [populer][kuat]`;
  
    m.reply(txt);
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
