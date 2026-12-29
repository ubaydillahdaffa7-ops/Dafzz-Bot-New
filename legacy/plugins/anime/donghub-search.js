// DAFZZ BOT — AniList metadata integration
const __vx = require("../../lib/adapter/e2.js");
const __meta = { command: ["donghub-search","donghubsearch","donghuasearch","searchdonghua"], category: "anime", owner: false, group: false, admin: false, botAdmin: false, desc: "Cari anime/donghua melalui AniList", usage: ".donghub-search <judul>|<halaman>" };
const __vdir = __dirname.split('\\\\').join('/');
module.exports = __vx.plugin("vxnew/donghua/donghub-search", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/" + "donghub-search.js";
  const __vxExports = {};
  const animeApi = require("../../lib/anime-api.js");
  const handler = async (m, { conn, text, usedPrefix, command }) => {
    if (!text) return m.reply("Masukkan judul. Contoh: "+usedPrefix+command+" soul land|1");
    try {
      const [query,pageText] = text.split("|"), page = Math.max(1,parseInt(pageText,10)||1);
      const list = await animeApi.searchAnime(query.trim(),10,page);
      if (!list.length) return m.reply("Judul tidak ditemukan di AniList.");
      await m.reply("*HASIL PENCARIAN ANILIST*\nKeyword: "+query.trim()+" | Halaman: "+page+"\n\n"+
        list.map((x,i)=>(i+1)+". *"+x.title+"* — ★ "+x.score+"\nTahun: "+x.year+" | Episode: "+x.episodes+"\nStatus: "+x.status+"\n"+(x.url||"")).join("\n\n"));
    } catch (error) {
      console.error("[Donghub Search/AniList]",error);
      await m.reply("Pencarian AniList gagal: "+error.message);
    }
  };
  handler.help = [".donghub-search <judul>|<halaman>"];
  handler.tags = ["donghua"];
  handler.command = /^(donghub-search|donghubsearch|donghuasearch|searchdonghua)$/i;
  handler.premium = false;
  handler.limit = 1;
  const __vxDefault = handler;
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports;
});
