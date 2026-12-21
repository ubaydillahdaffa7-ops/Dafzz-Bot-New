// rpg/meditation — satu file: metadata + kode fitur (gabungan dari engine3/plugins/rpg/meditation.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "meditation",
  "command": ["rest","istirahat"],
  "category": "rpg",
  "desc": "Istirahat untuk pulihkan HP dan stamina",
  "usage": ".meditation",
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
module.exports = __vx.plugin("rpg/meditation", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/meditation.js'
  const __vxExports = {};
  const { getDatabase } = require("../../lib/ext/src/lib/dinomd-database.js");
  const pluginConfig = {
    name: "meditation",
    alias: ["rest", "istirahat", "tidur", "sleep"],
    category: "rpg",
    description: "Istirahat untuk pulihkan HP dan stamina",
    usage: ".meditation",
    example: ".meditation",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 600,
    energi: 0,
    isEnabled: true,
  };
  
  async function handler(m) {
    const db = getDatabase();
    const user = db.getUser(m.sender);
  
    if (!user.rpg) user.rpg = {};
  
    const currentStamina = user.rpg.stamina ?? 100;
    const currentHealth = user.rpg.health || 100;
    const currentMana = user.rpg.mana || 50;
  
    const maxStamina = 100;
    const maxHealth = 100 + (user.level || 1) * 5;
    const maxMana = 50 + (user.level || 1) * 3;
  
    if (currentStamina >= maxStamina && currentHealth >= maxHealth && currentMana >= maxMana) {
      return m.reply(
        `zzz *sᴜᴅᴀʜ ꜰᴜʟʟ*\n\n` +
          `> [cepat] Stamina: ${currentStamina}/${maxStamina}\n` +
          `> <3 Health: ${currentHealth}/${maxHealth}\n` +
          `> <3 Mana: ${currentMana}/${maxMana}\n\n` +
          `[ide] Kamu sudah dalam kondisi prima!`,
      );
    }
  
    await m.react("zzz");
    await m.reply(`zzz *ʙᴇʀɪsᴛɪʀᴀʜᴀᴛ...*\n\n> Memulihkan energi...`);
    await new Promise((r) => setTimeout(r, 3000));
  
    const staminaRecovered = Math.min(maxStamina - currentStamina, 40 + Math.floor(Math.random() * 20));
    const healthRecovered = Math.min(maxHealth - currentHealth, 30 + Math.floor(Math.random() * 20));
    const manaRecovered = Math.min(maxMana - currentMana, 25 + Math.floor(Math.random() * 15));
  
    user.rpg.stamina = Math.min(maxStamina, currentStamina + staminaRecovered);
    user.rpg.health = Math.min(maxHealth, currentHealth + healthRecovered);
    user.rpg.mana = Math.min(maxMana, currentMana + manaRecovered);
  
    db.save();
  
    await m.react("✦");
    return m.reply(
      `✦ *ɪsᴛɪʀᴀʜᴀᴛ sᴇʟᴇsᴀɪ!*\n\n` +
        `*<3 *ᴘᴜʟɪʜ:*
  \n` +
        `> [cepat] Stamina: *+${staminaRecovered}* (${user.rpg.stamina}/${maxStamina})\n` +
        `> <3 Health: *+${healthRecovered}* (${user.rpg.health}/${maxHealth})\n` +
        `> <3 Mana: *+${manaRecovered}* (${user.rpg.mana}/${maxMana})\n` +
        `\n\n` +
        `> Kamu merasa lebih segar! ★`,
    );
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
