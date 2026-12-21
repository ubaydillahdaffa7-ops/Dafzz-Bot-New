// rpg/inventory — satu file: metadata + kode fitur (gabungan dari engine3/plugins/rpg/inventory.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "inventory",
  "command": [
    "tas",
    "bag"
  ],
  "category": "rpg",
  "desc": "Melihat isi inventory RPG",
  "usage": ".inventory",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 5,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/rpg").split('\\').join('/')
module.exports = __vx.plugin("rpg/inventory", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/inventory.js'
  const __vxExports = {};
  const { getDatabase } = require("../../lib/ext/src/lib/dinomd-database.js");
  
  const pluginConfig = {
    name: "inventory",
    alias: ["inv", "tas", "bag"],
    category: "rpg",
    description: "Melihat isi inventory RPG",
    usage: ".inventory",
    example: ".inventory",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 0,
    isEnabled: true,
  };
  
  const ITEMS = {
    common: { emote: "[box]", name: "Common Crate" },
    uncommon: { emote: "[belanja]", name: "Uncommon Crate" },
    mythic: { emote: "[gift]", name: "Mythic Crate" },
    legendary: { emote: "[premium]", name: "Legendary Crate" },
  
    rock: { emote: "[batu]", name: "Batu" },
    coal: { emote: "●", name: "Batubara" },
    iron: { emote: "[rantai]", name: "Besi" },
    gold: { emote: "[juara]", name: "Emas" },
    diamond: { emote: "[objek]", name: "Berlian" },
    emerald: { emote: "<3", name: "Emerald" },
  
    trash: { emote: "[hapus]", name: "Sampah" },
    fish: { emote: "[ikan]", name: "Ikan" },
    prawn: { emote: "[udang]", name: "Udang" },
    octopus: { emote: "[gurita]", name: "Gurita" },
    shark: { emote: "[hiu]", name: "Hiu" },
    whale: { emote: "[ikan]", name: "Paus" },
  
    potion: { emote: "[minuman]", name: "Health Potion" },
    mpotion: { emote: "[lab]", name: "Mana Potion" },
    stamina: { emote: "[cepat]", name: "Stamina Potion" },
  
    herb: { emote: "[daun]", name: "Herba" },
    leather: { emote: "[objek]", name: "Kulit" },
    mysterybox: { emote: "[box]", name: "Mystery Box" },
  
    kunai: { emote: "[pedang]", name: "Kunai" },
    shuriken: { emote: "[pedang]", name: "Shuriken" },
    chakra: { emote: "[pusaran]", name: "Chakra" },
    scroll: { emote: "[doc]", name: "Scroll Ninja" },
    bowlramen: { emote: "[mie]", name: "Ramen" },
  };
  
  async function handler(m, { sock }) {
    const db = getDatabase();
    const user = db.getUser(m.sender);
    if (!user.inventory) user.inventory = {};
  
    let invText = `[pertunjukan] *Isi Tas Kamu Nih Kak!* ✦\n\n`;
  
    invText += `<3 HP: *${user.rpg?.health || 100}*\n`;
    invText += `$ Koin: *${(user.koin || 0).toLocaleString("id-ID")}*\n`;
    invText += `[naik] EXP: *${(user.exp || 0).toLocaleString("id-ID")}*\n\n`;
  
    let hasItem = false;
    const categories = {
      "[box] *Koleksi Crates*": ["common", "uncommon", "mythic", "legendary"],
      "[tambang] *Hasil Tambang*": [
        "rock",
        "coal",
        "iron",
        "gold",
        "diamond",
        "emerald",
      ],
      "[memancing] *Hasil Mancing*": [
        "trash",
        "fish",
        "prawn",
        "octopus",
        "shark",
        "whale",
      ],
      "[daun] *Hasil Dungeon*": ["herb", "leather", "mysterybox"],
      "[lab] *Potions & Buffs*": ["potion", "mpotion", "stamina"],
      "[ibadah] *Perlengkapan Shinobi*": ["kunai", "shuriken", "chakra", "scroll", "bowlramen"],
    };
  
    for (const [catName, items] of Object.entries(categories)) {
      let catText = "";
      for (const itemKey of items) {
        const count = user.inventory[itemKey] || 0;
        if (count > 0) {
          const item = ITEMS[itemKey];
          catText += `${item.emote} ${item.name}: *${count}x*\n`;
          hasItem = true;
        }
      }
      if (catText) {
        invText += `${catName}\n`;
        invText += catText;
        invText += `\n`;
      }
    }
  
    if (!hasItem) {
      invText += `Loh, tas kamu masih kosong melompong kak! [jaring]\n`;
      invText += `Yuk main command RPG lain buat dapetin item seru! [cepat]\n`;
    } else {
      invText += `Ketik *.use <nama item>* buat pake barangnya ya! [pertunjukan]<3\n`;
    }
  
    await m.reply(invText);
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
