// info/bluearchive-char — satu file: metadata + kode fitur (gabungan dari engine3/plugins/info/bluearchive-char.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "bluearchive-char",
  "command": [
    "bluearchive-char",
    "bachar"
  ],
  "category": "info",
  "desc": "Lihat info character Blue Archive",
  "usage": ".bluearchive-char <nama>",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 10,
  "energi": 1,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/info").split('\\').join('/')
module.exports = __vx.plugin("info/bluearchive-char", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/bluearchive-char.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const axios = __vxDef(require("axios"));
  const config = __vxDef(require("../../lib/ext/config.e3.js"));
  const te = __vxDef(require("../../lib/ext/src/lib/dinomd-error.js"));
  const pluginConfig = {
    name: "bluearchive-char",
    alias: ["bachar"],
    category: "info",
    description: "Lihat info character Blue Archive",
    usage: ".bluearchive-char <nama>",
    example: ".bluearchive-char shiroko",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 10,
    energi: 1,
    isEnabled: true,
  };
  
  class BluArchive {
    findUrl(input, urls) {
      const clean = input.toLowerCase().replace(/\s+/g, "_");
      if (urls.includes(clean)) return clean;
  
      const words = clean.split("_");
      const matches = urls.filter((url) =>
        words.every((word) => url.toLowerCase().includes(word)),
      );
  
      return matches.length > 0 ? matches[0] : null;
    }
  
    async list() {
      const { data } = await axios.get(
        "https://api.dotgg.gg/bluearchive/characters",
      );
      return data.map((item) => ({
        ...item,
        imgSmall: item.imgSmall
          ? "https://images.dotgg.gg/bluearchive/characters/" + item.imgSmall
          : null,
        img: item.img
          ? "https://images.dotgg.gg/bluearchive/characters/" + item.img
          : null,
      }));
    }
  
    async char(name) {
      const listc = await this.list();
      const urls = listc.map((c) => c.url);
      const foundUrl = this.findUrl(name, urls);
  
      if (!foundUrl) {
        const suggestions = urls
          .filter((u) => u.includes(name.toLowerCase().split(" ")[0]))
          .slice(0, 5);
        throw new Error(
          `Character "${name}" tidak ditemukan.\n\n> Mungkin maksud: ${suggestions.join(", ") || "tidak ada"}`,
        );
      }
  
      const { data } = await axios.get(
        `https://api.dotgg.gg/bluearchive/characters/${foundUrl}`,
      );
      return {
        ...data,
        imgSmall: data.imgSmall
          ? "https://images.dotgg.gg/bluearchive/characters/" + data.imgSmall
          : null,
        img: data.img
          ? "https://images.dotgg.gg/bluearchive/characters/" + data.img
          : null,
      };
    }
  }
  
  async function handler(m, { sock }) {
    const name = m.text?.trim();
  
    if (!name) {
      return m.reply(
        `[game] *ʙʟᴜᴇ ᴀʀᴄʜɪᴠᴇ ᴄʜᴀʀᴀᴄᴛᴇʀ*\n\n` +
          `> Lihat info character Blue Archive\n\n` +
          `> *Contoh:*\n` +
          `> ${m.prefix}bluearchive-char shiroko\n` +
          `> ${m.prefix}bachar DAFZZ BOT\n` +
          `> ${m.prefix}ba aru`,
      );
    }
  
    await m.react("[jam]");
  
    try {
      const ba = new BluArchive();
      const char = await ba.char(name);
  
      const saluranId = config.saluran?.id || "120363414637394832@newsletter";
      const saluranName = config.saluran?.name || config.bot?.name || "DAFZZ BOT";
  
      let caption = `[game] *${char.name?.toUpperCase()}*\n\n`;
  
      if (char.bio) {
        caption += `> ${char.bio.substring(0, 200)}${char.bio.length > 200 ? "..." : ""}\n\n`;
      }
  
      caption += `╭┈┈⬡「 [doc] *ᴘʀᴏꜰɪʟᴇ* 」\n`;
      if (char.profile?.familyName)
        caption += `┃ [user] Family: *${char.profile.familyName}*\n`;
      if (char.profile?.age) caption += `┃ [kue ulang tahun] Age: *${char.profile.age}*\n`;
      if (char.profile?.height)
        caption += `┃ [penggaris] Height: *${char.profile.height}*\n`;
      if (char.profile?.school)
        caption += `┃ [sekolah] School: *${char.profile.school}*\n`;
      if (char.profile?.club) caption += `┃ [target] Club: *${char.profile.club}*\n`;
      if (char.profile?.hobby) caption += `┃ ★ Hobby: *${char.profile.hobby}*\n`;
      if (char.profile?.CV) caption += `┃ [mic] CV: *${char.profile.CV}*\n`;
      caption += `╰┈┈┈┈┈┈┈┈⬡\n\n`;
  
      caption += `╭┈┈⬡「 [pedang] *ʙᴀᴛᴛʟᴇ* 」\n`;
      if (char.type) caption += `┃ [label] Type: *${char.type}*\n`;
      if (char.role) caption += `┃ [aktivitas] Role: *${char.role}*\n`;
      if (char.position) caption += `┃ [pin] Position: *${char.position}*\n`;
      if (char.profile?.weaponType)
        caption += `┃ [senjata] Weapon: *${char.profile.weaponType}*\n`;
      if (char.profile?.weaponName)
        caption += `┃ [pedang] Weapon Name: *${char.profile.weaponName}*\n`;
      caption += `╰┈┈┈┈┈┈┈┈⬡\n\n`;
  
      if (char.skills && char.skills.length > 0) {
        caption += `╭┈┈⬡「 ✦ *sᴋɪʟʟs* 」\n`;
        for (const skill of char.skills.slice(0, 4)) {
          caption += `┃ ◆ *${skill.name}* (${skill.type})\n`;
        }
        caption += `╰┈┈┈┈┈┈┈┈⬡`;
      }
  
      if (char.img) {
        await sock.sendMessage(
          m.chat,
          {
            image: { url: char.img },
            caption,
            contextInfo: {
              forwardingScore: 9999,
              isForwarded: true,
              forwardedNewsletterMessageInfo: {
                newsletterJid: saluranId,
                newsletterName: saluranName,
                serverMessageId: 127,
              },
            },
          },
          { quoted: m },
        );
      } else {
        await m.reply(caption);
      }
  
      await m.react("✓");
    } catch (error) {
      await m.react("[nuklir]");
      m.reply(te(m.prefix, m.command, m.pushName));
    }
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
