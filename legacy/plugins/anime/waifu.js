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

  function formatProfile(char) {
    const anime = char.animeLinks && char.animeLinks.length
      ? char.animeLinks.slice(0, 6).map((item, index) => {
          const label = item.url ? item.title + " (" + item.url + ")" : item.title;
          return (index + 1) + ". " + label;
        }).join("\\n")
      : "Tidak diketahui";
    const aliases = char.alternatives && char.alternatives.length
      ? char.alternatives.slice(0, 5).join(", ")
      : "Tidak diketahui";
    const about = value(char.about).slice(0, 1100);
    return "💖 *DAFZZ BOT — WAIFU PROFILE*\\n" +
      "╭┈┈⬡ *IDENTITAS KARAKTER*\\n" +
      "┃ ✧ *Nama:* " + value(char.name) + "\\n" +
      "┃ ✧ *Nama Jepang:* " + value(char.nameJapanese) + "\\n" +
      "┃ ✧ *Nama lain:* " + aliases + "\\n" +
      "┃ ✧ *Gender:* " + value(char.gender) + "\\n" +
      "┃ ✧ *Umur:* " + value(char.age) + "\\n" +
      "┃ ✧ *Ulang tahun:* " + value(char.birthday) + "\\n" +
      "┃ ✧ *Golongan darah:* " + value(char.bloodType) + "\\n" +
      "┃ ✧ *Favorit AniList:* " + (Number(char.favorites) || 0).toLocaleString("id-ID") + "\\n" +
      "╰┈┈⬡\\n\\n" +
      "╭┈┈⬡ *ANIME / KEMUNCULAN*\\n" + anime + "\\n╰┈┈⬡\\n\\n" +
      "╭┈┈⬡ *DESKRIPSI & FAKTA*\\n" + about + "\\n╰┈┈⬡\\n\\n" +
      "Sumber profil: " + value(char.url);
  }

  async function handler(m, { sock }) {
    const query = String(m.text || "").trim();
    if (!query) {
      return m.reply("╭┈┈⬡ *CARA PAKAI*\\n" +
        "┃ .waifu <nama karakter>\\n" +
        "┃ Contoh: .waifu Sumire Kakei\\n" +
        "╰┈┈⬡\\nCari profil karakter perempuan lengkap dari AniList.");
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
        await sock.sendMessage(m.chat, { image: { url: char.image }, caption }, { quoted: m });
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
