// DAFZZ BOT — AniList metadata integration
const __vx = require("../../lib/adapter/e2.js");
const __meta = { command: ["donghub-home","donghubhome","donghuahome"], category: "anime", owner: false, group: false, admin: false, botAdmin: false, desc: "Beranda anime/donghua dari AniList", usage: ".donghub-home" };
const __vdir = __dirname.split('\\\\').join('/');
module.exports = __vx.plugin("vxnew/donghua/donghub-home", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/" + "donghub-home.js";
  const __vxExports = {};
  const animeApi = require("../../lib/anime-api.js");
  const handler = async (m, { conn, text, usedPrefix, command }) => {
    try {
      const data = await animeApi.getTrendingAnime(8);
      const groups = [["TRENDING", data.trending], ["POPULER", data.populer], ["MUSIM MENDATANG", data.upcoming], ["TOP RATING", data.top]];
      let out = "*DAFZZ BOT — ANILIST ANIME CATALOG*\nKatalog metadata anime/donghua publik.\n\n";
      for (const [label, list] of groups) {
        if (!Array.isArray(list) || !list.length) continue;
        out += "*" + label + "*\n" + list.slice(0,5).map((x,i)=>(i+1)+". *"+x.title+"* — ★ "+x.score+"\n"+(x.url||"")).join("\n") + "\n\n";
      }
      out += "Detail: " + usedPrefix + "donghub-detail <judul/ID/URL AniList>\nSumber: AniList.";
      const cover = data.trending && data.trending[0] && data.trending[0].image;
      if (cover) await conn.sendMessage(m.chat,{image:{url:cover},caption:out.trim()},{quoted:m}); else await m.reply(out.trim());
    } catch (error) {
      console.error("[Donghub Home/AniList]",error);
      await m.reply("Gagal mengambil katalog AniList: "+error.message);
    }
  };
  handler.help = [".donghub-home"];
  handler.tags = ["donghua"];
  handler.command = /^(donghub-home|donghubhome|donghuahome)$/i;
  handler.premium = false;
  handler.limit = 1;
  const __vxDefault = handler;
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports;
});
