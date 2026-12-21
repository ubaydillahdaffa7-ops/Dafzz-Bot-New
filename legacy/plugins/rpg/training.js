// rpg/training — satu file: metadata + kode fitur (gabungan dari engine3/plugins/rpg/training.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "training",
  "command": ["train","latihan","workout"],
  "category": "rpg",
  "desc": "Latihan untuk meningkatkan stats",
  "usage": ".training <attack/defense/health>",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 180,
  "energi": 1,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/rpg").split('\\').join('/')
module.exports = __vx.plugin("rpg/training", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/training.js'
  const __vxExports = {};
  const { getDatabase } = require("../../lib/ext/src/lib/dinomd-database.js");
  const { addExpWithLevelCheck } = require("../../lib/ext/src/lib/dinomd-level.js");
  const pluginConfig = {
    name: "training",
    alias: ["train", "latihan", "workout"],
    category: "rpg",
    description: "Latihan untuk meningkatkan stats",
    usage: ".training <attack/defense/health>",
    example: ".training attack",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 180,
    energi: 1,
    isEnabled: true,
  };
  
  const TRAINING_TYPES = {
    attack: { name: "[pedang] Attack Training", stat: "attack", bonus: [1, 3], exp: 80, staminaCost: 20 },
    defense: { name: "[perisai] Defense Training", stat: "defense", bonus: [1, 2], exp: 70, staminaCost: 15 },
    health: { name: "<3 Health Training", stat: "health", bonus: [5, 15], exp: 90, staminaCost: 25 },
    speed: { name: ">> Speed Training", stat: "speed", bonus: [1, 2], exp: 75, staminaCost: 18 },
    luck: { name: "[hoki] Luck Training", stat: "luck", bonus: [1, 2], exp: 85, staminaCost: 22 },
  };
  
  async function handler(m, { sock }) {
    const db = getDatabase();
    const user = db.getUser(m.sender);
  
    if (!user.rpg) user.rpg = {};
  
    const args = m.args || [];
    const trainType = args[0]?.toLowerCase();
  
    if (!trainType) {
      let txt = `[aktivitas] *ᴛʀᴀɪɴɪɴɢ sʏsᴛᴇᴍ*\n\n`;
      txt += `> Latihan untuk meningkatkan stats!\n\n`;
      txt += `*[grafik] *sᴛᴀᴛs ᴋᴀᴍᴜ:*
  \n`;
      txt += `> [pedang] Attack: *${user.rpg.attack || 10}*\n`;
      txt += `> [perisai] Defense: *${user.rpg.defense || 5}*\n`;
      txt += `> <3 Health: *${user.rpg.health || 100}*\n`;
      txt += `> >> Speed: *${user.rpg.speed || 10}*\n`;
      txt += `> [hoki] Luck: *${user.rpg.luck || 5}*\n`;
      txt += `> [cepat] Stamina: *${user.rpg.stamina ?? 100}*\n`;
      txt += `\n\n`;
      txt += `*[aktivitas] *ᴛʀᴀɪɴɪɴɢ:*
  \n`;
      for (const [key, train] of Object.entries(TRAINING_TYPES)) {
        txt += `> ${train.name}\n`;
        txt += `> [cepat] Stamina: ${train.staminaCost}\n`;
        txt += `> → \`${m.prefix}training ${key}\`\n> \n`;
      }
      txt += ``;
      return m.reply(txt);
    }
  
    const training = TRAINING_TYPES[trainType];
    if (!training) {
      return m.reply(`✕ Training tidak ditemukan!\n\n> Ketik \`${m.prefix}training\` untuk melihat daftar.`);
    }
  
    user.rpg.stamina = user.rpg.stamina ?? 100;
  
    if (user.rpg.stamina < training.staminaCost) {
      return m.reply(`[cepat] *sᴛᴀᴍɪɴᴀ ᴋᴜʀᴀɴɢ*\n\n` + `> Butuh: ${training.staminaCost}\n` + `> Punya: ${user.rpg.stamina}\n\n` + `[ide] Gunakan \`${m.prefix}rest\` atau makan makanan`);
    }
  
    user.rpg.stamina -= training.staminaCost;
  
    await m.react("[aktivitas]");
    await m.reply(`[aktivitas] *ʟᴀᴛɪʜᴀɴ ${training.name.toUpperCase()}...*`);
    await new Promise((r) => setTimeout(r, 2500));
  
    const statBonus = Math.floor(Math.random() * (training.bonus[1] - training.bonus[0] + 1)) + training.bonus[0];
    const currentStat = user.rpg[training.stat] || (training.stat === "health" ? 100 : training.stat === "attack" ? 10 : 5);
    user.rpg[training.stat] = currentStat + statBonus;
  
    await addExpWithLevelCheck(sock, m, db, user, training.exp);
    db.save();
  
    await m.react("[kuat]");
    return m.reply(
      `[kuat] *ᴛʀᴀɪɴɪɴɢ sᴇʟᴇsᴀɪ!*\n\n` +
        `*[grafik] *ʀᴇsᴜʟᴛ:*
  \n` +
        `> [aktivitas] Training: *${training.name}*\n` +
        `> [naik] ${training.stat}: *${currentStat} → ${currentStat + statBonus}* (+${statBonus})\n` +
        `> [cepat] Stamina: *-${training.staminaCost}*\n` +
        `> ✦ EXP: *+${training.exp}*\n` +
        ``,
    );
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
