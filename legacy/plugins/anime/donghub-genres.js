// DAFZZ BOT — AniList metadata integration
const __vx = require("../../lib/adapter/e2.js");
const __meta = { command: ["donghub-genres","donghubgenres","donghuagenres","listgenredonghua"], category: "anime", owner: false, group: false, admin: false, botAdmin: false, desc: "Daftar genre anime AniList", usage: ".donghub-genres" };
const __vdir = __dirname.split('\\\\').join('/');
module.exports = __vx.plugin("vxnew/donghua/donghub-genres", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/" + "donghub-genres.js";
  const __vxExports = {};
  const animeApi = require("../../lib/anime-api.js");
  const handler = async (m, { conn, text, usedPrefix, command }) => {
    try {
      const genres = await animeApi.getGenres();
      await m.reply("*GENRE ANIME — ANILIST*\n\n"+genres.map((g,i)=>(i+1)+". "+g).join("\n")+"\n\nGunakan: "+usedPrefix+"donghub-genre <genre>");
    } catch (error) {
      console.error("[Donghub Genres/AniList]",error);
      await m.reply("Gagal memuat genre AniList: "+error.message);
    }
  };
  handler.help = [".donghub-genres"];
  handler.tags = ["donghua"];
  handler.command = /^(donghub-genres|donghubgenres|donghuagenres|listgenredonghua)$/i;
  handler.premium = false;
  handler.limit = 1;
  const __vxDefault = handler;
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports;
});
