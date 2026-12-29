// DAFZZ BOT — AniList metadata integration
const __vx = require("../../lib/adapter/e2.js");
const __meta = { command: ["komikindo-search","komikindosearch","komiksearch","carikomik"], category: "anime", owner: false, group: false, admin: false, botAdmin: false, desc: "Cari manga AniList", usage: ".komikindo-search <judul>" };
const __vdir = __dirname.split('\\\\').join('/');
module.exports = __vx.plugin("vxnew/komik/komikindo-search", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/" + "komikindo-search.js";
  const __vxExports = {};
  const animeApi = require("../../lib/anime-api.js");
  const handler = async (m, { conn, text, usedPrefix, command }) => {
    if (!text) return m.reply("Masukkan judul manga. Contoh: "+usedPrefix+command+" solo leveling");
    try {
      const list = await animeApi.searchManga(text.trim(),10,1);
      if (!list.length) return m.reply("Manga tidak ditemukan di AniList.");
      await m.reply("*PENCARIAN MANGA — ANILIST*\nKeyword: "+text.trim()+"\n\n"+
        list.map((x,i)=>(i+1)+". *"+x.title+"* — ★ "+x.score+"\nFormat: "+x.format+" | Status: "+x.status+"\nGenre: "+(x.genres||[]).slice(0,4).join(", ")+"\n"+(x.url||"")).join("\n\n"));
    } catch (error) {
      console.error("[Komikindo Search/AniList]",error);
      await m.reply("Pencarian manga AniList gagal: "+error.message);
    }
  };
  handler.help = [".komikindo-search <judul>"];
  handler.tags = ["komik"];
  handler.command = /^(komikindo-search|komikindosearch|komiksearch|carikomik)$/i;
  handler.premium = false;
  handler.limit = 1;
  const __vxDefault = handler;
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports;
});
