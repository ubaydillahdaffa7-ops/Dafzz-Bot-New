// rpg/heal — satu file: metadata + kode fitur (gabungan dari engine3/plugins/rpg/heal.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "heal",
  "command": [
    "sembuh",
    "recover"
  ],
  "category": "rpg",
  "desc": "Pulihkan health dengan istirahat (gratis tapi lama)",
  "usage": ".heal",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 600,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/rpg").split('\\').join('/')
module.exports = __vx.plugin("rpg/heal", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/heal.js'
  const __vxExports = {};
  const { getDatabase } = require("../../lib/ext/src/lib/dinomd-database.js");
  
  const pluginConfig = {
    name: "heal",
    alias: ["sembuh", "recover"],
    category: "rpg",
    description: "Pulihkan health dengan istirahat (gratis tapi lama)",
    usage: ".heal",
    example: ".heal",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 600,
    energi: 0,
    isEnabled: true,
  };
  
  async function handler(m, { sock }) {
    const db = getDatabase();
    const user = db.getUser(m.sender);
  
    if (!user.rpg) user.rpg = {};
    user.rpg.health = user.rpg.health || 100;
    user.rpg.maxHealth = user.rpg.maxHealth || 100;
    user.rpg.stamina = user.rpg.stamina || 100;
    user.rpg.maxStamina = user.rpg.maxStamina || 100;
  
    if (user.rpg.health >= user.rpg.maxHealth && user.rpg.stamina >= user.rpg.maxStamina) {
      return m.reply(`Eits, badan kamu masih seger bugar kak! [aktivitas]✦\nNggak usah istirahat dulu, mending lanjut petualang aja! [cepat]`);
    }
  
    await m.react("[kasur]");
    await m.reply("Tidur dulu ah... Zzz... [kasur]zzz");
    await new Promise((r) => setTimeout(r, 3000));
  
    const healthRecover = 30;
    const staminaRecover = 50;
  
    const oldHealth = user.rpg.health;
    const oldStamina = user.rpg.stamina;
  
    user.rpg.health = Math.min(user.rpg.health + healthRecover, user.rpg.maxHealth);
    user.rpg.stamina = Math.min(user.rpg.stamina + staminaRecover, user.rpg.maxStamina);
  
    let txt = `Hooammm... seger banget abis tidur! :O[cerah]\n\n`;
    txt += `Status kamu udah pulih nih:\n`;
    txt += `<3 Health: ${oldHealth} [naik] *${user.rpg.health}*\n`;
    txt += `[cepat] Stamina: ${oldStamina} [naik] *${user.rpg.stamina}*\n\n`;
    txt += `Kalo males nunggu istirahat, kamu bisa beli potion di \`.shop\` dan ketik \`.use potion\` buat heal instant ya! [minuman]<3`;
  
    db.save();
    await m.reply(txt);
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
