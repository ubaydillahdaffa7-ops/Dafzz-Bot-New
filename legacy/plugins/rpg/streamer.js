// rpg/streamer — satu file: metadata + kode fitur (gabungan dari engine3/plugins/rpg/streamer.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "streamer",
  "command": ["live","vtuber"],
  "category": "rpg",
  "desc": "Live streaming game dapet donasi besar tapi resiko dibanned platform!",
  "usage": ".streamer",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 180,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/rpg").split('\\').join('/')
module.exports = __vx.plugin("rpg/streamer", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/streamer.js'
  const __vxExports = {};
  const { getDatabase } = require("../../lib/ext/src/lib/dinomd-database.js");
  const { addExpWithLevelCheck } = require("../../lib/ext/src/lib/dinomd-level.js");
  
  const pluginConfig = {
    name: "streamer",
    alias: ["live", "vtuber"],
    category: "rpg",
    description: "Live streaming game dapet donasi besar tapi resiko dibanned platform!",
    usage: ".streamer",
    example: ".streamer",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 180,
    energi: 0,
    isEnabled: true,
  };
  
  async function handler(m, { sock, plugin }) {
    const db = getDatabase();
    const user = db.getUser(m.sender);
  
    if (!user.rpg) user.rpg = {};
    
    const staminaCost = 20;
    user.rpg.stamina = user.rpg.stamina ?? 100;
  
    if (user.rpg.stamina < staminaCost) {
      return m.reply(`Mata sepet kebanyakan natap layar! :x\n\nStreaming butuh *${staminaCost} Stamina*, sisa stamina kamu *${user.rpg.stamina}*. Tidur dulu woi! [kasur]`);
    }
  
    user.rpg.stamina -= staminaCost;
    await m.react("[video]");
    await m.reply(`Halo guys, welcome back to my live stream! [game]\nMari kita unjuk skill main game cacing... 8)`);
    await new Promise(r => setTimeout(r, 3500));
  
    const gacha = Math.random();
  
    if (gacha < 0.15) {
      const extraCooldown = 300;
      db.db.data.users[m.sender.split("@")[0]].lastStreamer = Date.now() + (extraCooldown * 1000);
      
      await m.react("✕");
      return m.reply(`AKUN STREAMING KAMU DI-BANNED! ✕:!\n\nAda viewers iseng yang ngereport akun kamu gara-gara afk terlalu lama!\nKamu tidak dapet donasi apa-apa dan **terkena penalti larangan streaming selama 5 menit ekstra**!\n\n[cepat] Stamina tetap berkurang: -${staminaCost}\n\nSabar ya bang, coba ajuin banding... :(`);
    }
  
    const earning = Math.floor(Math.random() * 30000) + 10000;
    let saweranPaus = 0;
  
    if (gacha > 0.85) {
      saweranPaus = Math.floor(Math.random() * 100000) + 50000;
    }
  
    const totalEarning = earning + saweranPaus;
    user.koin = (user.koin || 0) + totalEarning;
    const expGain = Math.floor(totalEarning / 30);
    await addExpWithLevelCheck(sock, m, db, user, expGain);
  
    await m.react("✓");
    let txt = `LIVE STREAMING SELESAI! [video]✦\n\n$ Pendapatan Iklan: *+Rp ${earning.toLocaleString("id-ID")}*\n`;
    if (saweranPaus > 0) txt += `[ikan] SAWERAN SULTAN: *+Rp ${saweranPaus.toLocaleString("id-ID")}*\nWah, ada penonton sultan nyawer paus! [ikan][populer]\n`;
    txt += `[naik] EXP: *+${expGain}*\n[cepat] Stamina: -${staminaCost}\n\nMakasih yang udah nyawer! Lopyu pull! <3`;
    
    m.reply(txt);
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
