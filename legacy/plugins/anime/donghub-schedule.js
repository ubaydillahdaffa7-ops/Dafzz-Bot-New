// DAFZZ BOT — AniList metadata integration
const __vx = require("../../lib/adapter/e2.js");
const __meta = { command: ["donghub-schedule","donghubschedule","donghuaschedule","jadwaldonghua"], category: "anime", owner: false, group: false, admin: false, botAdmin: false, desc: "Jadwal tayang anime/donghua AniList", usage: ".donghub-schedule" };
const __vdir = __dirname.split('\\\\').join('/');
module.exports = __vx.plugin("vxnew/donghua/donghub-schedule", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/" + "donghub-schedule.js";
  const __vxExports = {};
  const animeApi = require("../../lib/anime-api.js");
  const handler = async (m, { conn, text, usedPrefix, command }) => {
    try {
      const now = new Date(), month = now.getUTCMonth();
      const season = month<3?"winter":month<6?"spring":month<9?"summer":"fall";
      const year = now.getUTCFullYear() + (month===11?1:0);
      const result = await animeApi.getSeasonSchedule(season+"-"+year), list = result.data||[];
      await m.reply("*JADWAL TAYANG ANIME — ANILIST*\nMusim: "+season.toUpperCase()+" "+year+"\n\n"+
        list.slice(0,25).map((x,i)=>(i+1)+". *"+x.title+"*\nHari: "+x.day+" | Jam WIB: "+x.time+" | Episode berikutnya: "+(x.episode||"-")+"\n"+(x.url||"")).join("\n\n")+
        "\n\nCatatan: jadwal berdasarkan entri AniList; cakupan donghua bergantung pada data yang tersedia.");
    } catch (error) {
      console.error("[Donghub Schedule/AniList]",error);
      await m.reply("Jadwal AniList belum tersedia: "+error.message);
    }
  };
  handler.help = [".donghub-schedule"];
  handler.tags = ["donghua"];
  handler.command = /^(donghub-schedule|donghubschedule|donghuaschedule|jadwaldonghua)$/i;
  handler.premium = false;
  handler.limit = 1;
  const __vxDefault = handler;
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports;
});
