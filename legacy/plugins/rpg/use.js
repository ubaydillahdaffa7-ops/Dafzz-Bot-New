// rpg/use — satu file: metadata + kode fitur (gabungan dari engine3/plugins/rpg/use.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "use",
  "command": ["pake"],
  "category": "rpg",
  "desc": "Menggunakan item consumable atau membuka crate",
  "usage": ".use <item>",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 3,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/rpg").split('\\').join('/')
module.exports = __vx.plugin("rpg/use", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/use.js'
  const __vxExports = {};
  const { getDatabase } = require("../../lib/ext/src/lib/dinomd-database.js");
  const pluginConfig = {
    name: "use",
    alias: ["pake", "makan", "open"],
    category: "rpg",
    description: "Menggunakan item consumable atau membuka crate",
    usage: ".use <item>",
    example: ".use potion",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 3,
    energi: 0,
    isEnabled: true,
  };
  
  async function handler(m, { sock }) {
    const db = getDatabase();
    const user = db.getUser(m.sender);
    const args = m.args || [];
    const itemKey = args[0]?.toLowerCase();
  
    if (!itemKey) {
      return m.reply(
        `[pertunjukan] *ᴜsᴇ ɪᴛᴇᴍ*\n\n` +
        `*[doc] *ᴜsᴀɢᴇ:*
  \n` +
        `> > \`.use <nama_item>\`\n` +
        `> > Cek inventory: \`.inventory\`\n` +
        ``,
      );
    }
  
    user.inventory = user.inventory || {};
    user.rpg = user.rpg || {};
    user.rpg.health = user.rpg.health || 100;
    user.rpg.maxHealth = user.rpg.maxHealth || 100;
    user.rpg.mana = user.rpg.mana || 100;
    user.rpg.maxMana = user.rpg.maxMana || 100;
    user.rpg.stamina = user.rpg.stamina || 100;
    user.rpg.maxStamina = user.rpg.maxStamina || 100;
  
    const count = user.inventory[itemKey] || 0;
  
    if (count <= 0) {
      return m.reply(
        `✕ *ɪᴛᴇᴍ ᴛɪᴅᴀᴋ ᴀᴅᴀ*\n\n` +
        `> Kamu tidak memiliki item *${itemKey}*!\n` +
        `> Cek inventory: \`.inventory\``,
      );
    }
  
    let msg = "";
  
    switch (itemKey) {
      case "potion":
        if (user.rpg.health >= user.rpg.maxHealth) {
          return m.reply(`<3 *ʜᴇᴀʟᴛʜ ᴘᴇɴᴜʜ*\n\n> Nyawa kamu sudah penuh!`);
        }
        user.rpg.health = Math.min(user.rpg.health + 50, user.rpg.maxHealth);
        user.inventory[itemKey]--;
        msg = `[minuman] *ɪᴛᴇᴍ ᴅɪɢᴜɴᴀᴋᴀɴ*\n\n> Kamu meminum *Health Potion*.\n> <3 Health sekarang: ${user.rpg.health}/${user.rpg.maxHealth}`;
        break;
  
      case "mpotion":
        if (user.rpg.mana >= user.rpg.maxMana) {
          return m.reply(`[air] *ᴍᴀɴᴀ ᴘᴇɴᴜʜ*\n\n> Mana kamu sudah penuh!`);
        }
        user.rpg.mana = Math.min(user.rpg.mana + 50, user.rpg.maxMana);
        user.inventory[itemKey]--;
        msg = `[lab] *ɪᴛᴇᴍ ᴅɪɢᴜɴᴀᴋᴀɴ*\n\n> Kamu meminum *Mana Potion*.\n> [air] Mana sekarang: ${user.rpg.mana}/${user.rpg.maxMana}`;
        break;
  
      case "stamina":
        if (user.rpg.stamina >= user.rpg.maxStamina) {
          return m.reply(`[cepat] *sᴛᴀᴍɪɴᴀ ᴘᴇɴᴜʜ*\n\n> Stamina kamu sudah penuh!`);
        }
        user.rpg.stamina = Math.min(user.rpg.stamina + 20, user.rpg.maxStamina);
        user.inventory[itemKey]--;
        msg = `[cepat] *ɪᴛᴇᴍ ᴅɪɢᴜɴᴀᴋᴀɴ*\n\n> Kamu meminum *Stamina Potion*.\n> [cepat] Stamina sekarang: ${user.rpg.stamina}/${user.rpg.maxStamina}`;
        break;
  
      case "herb":
        if (user.rpg.health >= user.rpg.maxHealth) {
          return m.reply(`<3 *ʜᴇᴀʟᴛʜ ᴘᴇɴᴜʜ*\n\n> Nyawa kamu sudah penuh!`);
        }
        user.rpg.health = Math.min(user.rpg.health + 20, user.rpg.maxHealth);
        user.inventory[itemKey]--;
        msg = `[daun] *ɪᴛᴇᴍ ᴅɪɢᴜɴᴀᴋᴀɴ*\n\n> Kamu mengunyah *Herba*.\n> <3 Health sekarang: ${user.rpg.health}/${user.rpg.maxHealth}`;
        break;
  
      case "leather":
        user.rpg.attack = (user.rpg.attack || 10) + 3;
        user.inventory[itemKey]--;
        msg = `[objek] *ɪᴛᴇᴍ ᴅɪɢᴜɴᴀᴋᴀɴ*\n\n> Kamu memakai *Kulit* sebagai pelindung.\n> [pedang] Attack bertambah: +3 (sekarang: ${user.rpg.attack})`;
        break;
  
      case "mysterybox": {
        user.inventory[itemKey]--;
        const rewards = [
          { type: "koin", min: 1000, max: 50000, icon: "$" },
          { type: "exp", min: 500, max: 5000, icon: "✦" },
          { type: "potion", qty: [1, 3], icon: "[minuman]" },
          { type: "diamond", qty: [1, 2], icon: "[objek]" },
        ];
        const pick = rewards[Math.floor(Math.random() * rewards.length)];
        let rewardMsg = "";
        if (pick.type === "koin") {
          const amount =
            Math.floor(Math.random() * (pick.max - pick.min)) + pick.min;
          user.koin = (user.koin || 0) + amount;
          rewardMsg = `${pick.icon} Koin: +${amount.toLocaleString("id-ID")}`;
        } else if (pick.type === "exp") {
          const amount =
            Math.floor(Math.random() * (pick.max - pick.min)) + pick.min;
          db.updateExp(m.sender, amount);
          rewardMsg = `${pick.icon} EXP: +${amount.toLocaleString("id-ID")}`;
        } else {
          const qty =
            Math.floor(Math.random() * (pick.qty[1] - pick.qty[0] + 1)) +
            pick.qty[0];
          user.inventory[pick.type] = (user.inventory[pick.type] || 0) + qty;
          rewardMsg = `${pick.icon} ${pick.type}: +${qty}`;
        }
        msg = `[box] *ᴍʏsᴛᴇʀʏ ʙᴏx ᴅɪʙᴜᴋᴀ!*\n\n> Kamu membuka Mystery Box...\n> ${rewardMsg}`;
        break;
      }
  
      case "bowlramen":
        if (user.rpg.health >= user.rpg.maxHealth) {
          return m.reply(`<3 *ʜᴇᴀʟᴛʜ ᴘᴇɴᴜʜ*\n\n> Nyawa kamu sudah penuh, tidak perlu makan ramen lagi!`);
        }
        user.rpg.health = Math.min(user.rpg.health + 40, user.rpg.maxHealth);
        user.inventory[itemKey]--;
        msg = `[mie] *ɪᴛᴇᴍ ᴅɪɢᴜɴᴀᴋᴀɴ*\n\n> Kamu memakan semangkuk *Ramen Hangat*.\n> <3 Health memulih: ${user.rpg.health}/${user.rpg.maxHealth}`;
        break;
  
      case "chakra":
        if (user.rpg.stamina >= user.rpg.maxStamina) {
          return m.reply(`[cepat] *sᴛᴀᴍɪɴᴀ ᴘᴇɴᴜʜ*\n\n> Stamina/Chakra kamu sudah penuh!`);
        }
        user.rpg.stamina = Math.min(user.rpg.stamina + 30, user.rpg.maxStamina);
        user.inventory[itemKey]--;
        msg = `[pusaran] *ɪᴛᴇᴍ ᴅɪɢᴜɴᴀᴋᴀɴ*\n\n> Kamu menyerap *Kepingan Chakra*.\n> [cepat] Stamina bertambah: ${user.rpg.stamina}/${user.rpg.maxStamina}`;
        break;
  
      case "kunai":
      case "shuriken":
        user.rpg.attack = (user.rpg.attack || 10) + 2;
        user.inventory[itemKey]--;
        msg = `[pedang] *ɪᴛᴇᴍ ᴅɪɢᴜɴᴀᴋᴀɴ*\n\n> Kamu melengkapi dirimu dengan *${itemKey.toUpperCase()}*.\n> [pedang] Attack bertambah: +2 (sekarang: ${user.rpg.attack})`;
        break;
  
      case "scroll": {
        user.inventory[itemKey]--;
        const scrollRewards = [
          { type: "koin", min: 2000, max: 10000, icon: "$" },
          { type: "exp", min: 1000, max: 8000, icon: "✦" },
        ];
        const sPick = scrollRewards[Math.floor(Math.random() * scrollRewards.length)];
        let sRewardMsg = "";
        if (sPick.type === "koin") {
          const amount = Math.floor(Math.random() * (sPick.max - sPick.min)) + sPick.min;
          user.koin = (user.koin || 0) + amount;
          sRewardMsg = `${sPick.icon} Ryo (Koin): +${amount.toLocaleString("id-ID")}`;
        } else {
          const amount = Math.floor(Math.random() * (sPick.max - sPick.min)) + sPick.min;
          db.updateExp(m.sender, amount);
          sRewardMsg = `${sPick.icon} EXP Ninja: +${amount.toLocaleString("id-ID")}`;
        }
        msg = `[doc] *sᴄʀᴏʟʟ ᴅɪʙᴀᴄᴀ!*\n\n> Kamu membuka Gulungan Rahasia Ninja...\n> ${sRewardMsg}`;
        break;
      }
  
      case "common":
      case "uncommon":
      case "mythic":
      case "legendary":
        user.inventory[itemKey]--;
        const rewardMoney =
          Math.floor(Math.random() * (itemKey === "legendary" ? 100000 : 10000)) +
          1000;
        const rewardExp =
          Math.floor(Math.random() * (itemKey === "legendary" ? 5000 : 500)) +
          100;
  
        user.koin = (user.koin || 0) + rewardMoney;
        db.updateExp(m.sender, rewardExp);
  
        msg =
          `[gift] *ᴄʀᴀᴛᴇ ᴅɪʙᴜᴋᴀ*\n\n` +
          `> Kamu membuka *${itemKey} Crate*!\n` +
          `> $ Money: +Rp ${rewardMoney.toLocaleString("id-ID")}\n` +
          `> [kereta] Exp: +${rewardExp}`;
        break;
  
      default:
        return m.reply(
          `✕ *ɪᴛᴇᴍ ᴛɪᴅᴀᴋ ᴅᴀᴘᴀᴛ ᴅɪɢᴜɴᴀᴋᴀɴ*\n\n> Item *${itemKey}* tidak bisa digunakan langsung.`,
        );
    }
  
    db.save();
    await m.reply(msg);
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
