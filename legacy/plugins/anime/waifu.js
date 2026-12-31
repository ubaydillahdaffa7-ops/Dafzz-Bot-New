// DAFZZ BOT — waifu character profile via AniList
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "waifu",
  "command": ["waifu"],
  "category": "anime",
  "desc": "Cari profil karakter anime perempuan dari AniList",
  "usage": ".waifu <nama karakter>",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "cooldown": 5,
  "energi": 1,
  "needs": { "apikeys": [], "scrapers": [], "assets": [] }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/anime").split('\\').join('/')
module.exports = __vx.plugin("anime/waifu", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/waifu.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const animeApi = __vxDef(require("../../lib/anime-api.js"));
  const pluginConfig = {
    name: "waifu",
    alias: [],
    category: "anime",
    description: "Cari profil karakter anime perempuan dari AniList",
    usage: ".waifu <nama karakter>",
    example: ".waifu Sumire Kakei",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true
  };

  function value(text) {
    return text && String(text).trim() ? String(text).trim() : "Tidak diketahui";
  }

  function fancy(text) {
    const normal = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    const styled = "𝘼𝘽𝘾𝘿𝙀𝙁𝙂𝙃𝙄𝙅𝙆𝙇𝙈𝙉𝙊𝙋𝙌𝙍𝙎𝙏𝙐𝙑𝙒𝙓𝙔𝙕𝙖𝙗𝙘𝙙𝙚𝙛𝙜𝙝𝙞𝙟𝙠𝙡𝙢𝙣𝙤𝙥𝙦𝙧𝙨𝙩𝙪𝙫𝙬𝙭𝙮𝙯0123456789";
    return String(text).replace(/[A-Za-z0-9]/g, char => {
      const index = normal.indexOf(char);
      return index >= 0 ? Array.from(styled)[index] : char;
    });
  }

  async function prepareCharacterImage(url) {
    try {
      const imported = await import("jimp");
      const Jimp = imported.Jimp || imported.default || imported;
      const source = await Jimp.read(url);
      source.scaleToFit(400, 400);
      const canvas = new Jimp(960, 540, 0x303030ff);
      const x = Math.round((960 - source.bitmap.width) / 2);
      const y = Math.round((540 - source.bitmap.height) / 2);
      canvas.composite(source, x, y);
      return await canvas.getBufferAsync(Jimp.MIME_JPEG);
    } catch (error) {
      console.warn("[CHARACTER-IMAGE] Preview framing failed:", error.message);
      return { url };
    }
  }

  function formatProfile(char) {
    const anime = char.animeLinks && char.animeLinks.length
      ? char.animeLinks.slice(0, 6).map((item, index) =>
          "┃ " + (index + 1) + ". " + fancy(item.title) +
          (item.url ? "\n┃    " + item.url : "")
        ).join("\n")
      : "┃ " + fancy("Tidak diketahui");
    const aliases = char.alternatives && char.alternatives.length
      ? char.alternatives.slice(0, 5).map(fancy).join(", ")
      : fancy("Tidak diketahui");
    const description = value(char.about).slice(0, 1300);
    const about = description.split(/\n{2,}/).map(part =>
      part.split(/\n/).map(line => "┃ " + line.trim()).join("\n")
    ).join("\n┃\n");
    const title = fancy("DAFZZ Bot — Waifu Profile");
    return "⌜ " + title + " ⌟\n\n" +
      "╭┈┈⬡ `⌜ " + fancy("Identitas Karakter") + " ⌟`\n" +
      "┃ ✧ *" + fancy("Nama") + ":* " + fancy(value(char.name)) + "\n" +
      "┃ ✧ *" + fancy("Nama Jepang") + ":* " + value(char.nameJapanese) + "\n" +
      "┃ ✧ *" + fancy("Nama lain") + ":* " + aliases + "\n" +
      "┃ ✧ *" + fancy("Gender") + ":* " + fancy(value(char.gender)) + "\n" +
      "┃ ✧ *" + fancy("Umur") + ":* " + fancy(value(char.age)) + "\n" +
      "┃ ✧ *" + fancy("Ulang tahun") + ":* " + fancy(value(char.birthday)) + "\n" +
      "┃ ✧ *" + fancy("Golongan darah") + ":* " + fancy(value(char.bloodType)) + "\n" +
      "┃ ✧ *" + fancy("Favorit AniList") + ":* " + fancy((Number(char.favorites) || 0).toLocaleString("id-ID")) + "\n" +
      "╰┈┈⬡\n\n" +
      "╭┈┈⬡ `⌜ " + fancy("Anime/Kemunculan") + " ⌟`\n" + anime + "\n╰┈┈⬡\n\n" +
      "╭┈┈⬡ `⌜ " + fancy("Deskripsi & Fakta") + " ⌟`\n" +
      (about || "┃ " + fancy("Tidak diketahui")) + "\n╰┈┈⬡\n\n" +
      "┃ `⌜ " + fancy("Sumber Profil:") + " ⌟`\n" +
      "┃ " + value(char.url);
  }

  async function handler(m, { sock }) {
    const query = String(m.text || "").trim();
    if (!query) {
      return m.reply("╭┈┈⬡ *CARA PAKAI*\n" +
        "┃ .waifu <nama karakter>\n" +
        "┃ Contoh: .waifu Sumire Kakei\n" +
        "╰┈┈⬡\nCari profil karakter perempuan lengkap dari AniList.");
    }
    await m.react("⏳").catch(() => null);
    try {
      const char = await animeApi.searchCharacter(query, "Female");
      if (!char) {
        await m.react("✕").catch(() => null);
        return m.reply("Karakter *" + query + "* tidak ditemukan atau gender-nya tidak sesuai kategori WAIFU. Coba nama lengkap atau ejaan lain.");
      }
      const caption = formatProfile(char);
      if (char.image) {
        const image = await prepareCharacterImage(char.image);
        await sock.sendMessage(m.chat, { image, caption }, { quoted: m });
      } else {
        await m.reply(caption);
      }
      await m.react("✓").catch(() => null);
    } catch (error) {
      console.error("[WAIFU] AniList error:", error);
      await m.react("✕").catch(() => null);
      await m.reply("Gagal mengambil profil karakter dari AniList. Coba lagi beberapa saat.");
    }
  }

  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports;
})
