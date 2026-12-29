// DAFZZ BOT — AniList metadata integration
const __vx = require("../../lib/adapter/e2.js");
const __meta = { command: ["donghub-genre","donghubgenre","donghuagenre"], category: "anime", owner: false, group: false, admin: false, botAdmin: false, desc: "Filter anime/donghua berdasarkan genre AniList", usage: ".donghub-genre <genre>|<halaman>" };
const __vdir = __dirname.split('\\\\').join('/');
module.exports = __vx.plugin("vxnew/donghua/donghub-genre", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/" + "donghub-genre.js";
  const __vxExports = {};
  const animeApi = require("../../lib/anime-api.js");
  const handler = async (m, { conn, text, usedPrefix, command }) => {
    if (!text) return m.reply("Masukkan genre. Contoh: "+usedPrefix+command+" action|1");
    try {
      const [genre,pageText] = text.split("|"), page = Math.max(1,parseInt(pageText,10)||1);
      const list = await animeApi.getAnimeByGenre(genre.trim(),10,page);
      if (!list.length) return m.reply("Tidak ada hasil AniList untuk genre: "+genre.trim());
      await m.reply("*ANIME BERDASARKAN GENRE — ANILIST*\nGenre: "+genre.trim()+" | Halaman: "+page+"\n\n"+
        list.map((x,i)=>(i+1)+". *"+x.title+"* — ★ "+x.score+"\nTahun: "+x.year+" | Episode: "+x.episodes+"\n"+(x.url||"")).join("\n\n"));
    } catch (error) {
      console.error("[Donghub Genre/AniList]",error);
      await m.reply("Filter genre AniList gagal: "+error.message);
    }
  };
  handler.help = [".donghub-genre <genre>|<halaman>"];
  handler.tags = ["donghua"];
  handler.command = /^(donghub-genre|donghubgenre|donghuagenre)$/i;
  handler.premium = false;
  handler.limit = 1;
  const __vxDefault = handler;
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports;
});
