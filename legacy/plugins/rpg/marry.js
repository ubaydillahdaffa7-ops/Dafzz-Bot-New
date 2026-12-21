// rpg/marry — satu file: metadata + kode fitur (gabungan dari engine3/plugins/rpg/marry.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "marry",
  "command": ["nikah","wedding"],
  "category": "rpg",
  "desc": "Menikahi player lain",
  "usage": ".marry @user",
  "owner": false,
  "group": true,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 60,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/rpg").split('\\').join('/')
module.exports = __vx.plugin("rpg/marry", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/marry.js'
  const __vxExports = {};
  const { getDatabase } = require("../../lib/ext/src/lib/dinomd-database.js");
  
  const pluginConfig = {
    name: "marry",
    alias: ["nikah", "wedding", "propose"],
    category: "rpg",
    description: "Menikahi player lain",
    usage: ".marry @user",
    example: ".marry @user",
    isOwner: false,
    isPremium: false,
    isGroup: true,
    isPrivate: false,
    cooldown: 60,
    energi: 0,
    isEnabled: true,
  };
  
  async function handler(m, { sock }) {
    const db = getDatabase();
    const user = db.getUser(m.sender);
  
    if (!user.rpg) user.rpg = {};
  
    const target = m.mentionedJid?.[0] || m.quoted?.sender;
  
    if (!target) {
      let txt = `[objek] *CATATAN SIPIL RPG* [objek]\n\n`;
      txt += `Mau melamar ayang? Tag orangnya di sini!\n\n`;
      txt += `*Cara Melamar:*\n`;
      txt += `[objek] \`${m.prefix}marry @user\`\n\n`;
      txt += `*Syarat:* \n`;
      txt += `[objek] Biaya Nikah: *Rp 50.000*\n`;
      txt += `(Pastikan doi belum punya pasangan ya!)`;
      return m.reply(txt);
    }
  
    if (target === m.sender) {
      return m.reply(`Aduh kasihan banget jomblo kronis... Masa mau nikah sama diri sendiri? Cari jodoh sana! :((</3`);
    }
  
    const partner = db.getUser(target) || db.setUser(target);
    if (!partner.rpg) partner.rpg = {};
  
    if (user.rpg.spouse) {
      return m.reply(`HEH! Lu kan udah punya pasangan si @${user.rpg.spouse.split("@")[0]}!\nMau poligami? Di server ini nggak boleh! Cerai dulu gih sana pakai \`.divorce\` >:([pisau]`, { mentions: [user.rpg.spouse] });
    }
  
    if (partner.rpg.spouse) {
      return m.reply(`Sakit tak berdarah... [bunga]\n@${target.split("@")[0]} ternyata udah nikah sama orang lain!\nLangkahmu terhenti di *friendzone*...`, { mentions: [target] });
    }
  
    const marriageCost = 50000;
    if ((user.koin || 0) < marriageCost) {
      return m.reply(`Astaga... miskin kok nekat mau nikah? x(\nBiaya KUA dan katering *Rp 50.000*, tapi duit lu cuma *Rp ${(user.koin || 0).toLocaleString("id-ID")}*.\nKerja keras dulu bang!`);
    }
  
    user.koin -= marriageCost;
    user.rpg.spouse = target;
    user.rpg.marriedAt = Date.now();
    partner.rpg.spouse = m.sender;
    partner.rpg.marriedAt = Date.now();
  
    db.save();
  
    await m.react("[objek]");
  
    let txt = `[objek] *PENGUMUMAN PERNIKAHAN!!* [objek]\n\n`;
    txt += `Segenap penghuni server mengucapkan selamat kepada:\n\n`;
    txt += `[orang]/[pengantin] @${m.sender.split("@")[0]}\n`;
    txt += `           <3 dengan <3\n`;
    txt += `[orang]/[pengantin] @${target.split("@")[0]}\n\n`;
    txt += `[pesta] *MEREKA RESMI MENJADI PASANGAN!* [pesta]\n\n`;
    txt += `[objek] Biaya Resepsi: *Rp -${marriageCost.toLocaleString("id-ID")}*\n\n`;
    txt += `> _"Semoga langgeng sampai akhir hayat server ini!" - Pendeta Bot_ :((<3`;
  
    await m.reply(txt, { mentions: [m.sender, target] });
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
