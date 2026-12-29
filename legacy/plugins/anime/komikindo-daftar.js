// DAFZZ BOT — AniList metadata integration
const __vx = require("../../lib/adapter/e2.js");
const __meta = { command: ["komikindo-daftar","komikindodaftar","daftarkomik"], category: "anime", owner: false, group: false, admin: false, botAdmin: false, desc: "Daftar manga populer AniList", usage: ".komikindo-daftar <halaman>" };
const __vdir = __dirname.split('\\\\').join('/');
module.exports = __vx.plugin("vxnew/komik/komikindo-daftar", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/" + "komikindo-daftar.js";
  const __vxExports = {};
  const animeApi = require("../../lib/anime-api.js");
  const handler = async (m, { conn, text, usedPrefix, command }) => {
    const page = Math.max(1,parseInt(text,10)||1);
    try {
      const list = await animeApi.getTopManga(10,page);
      await m.reply("*MANGA POPULER — ANILIST*\nHalaman: "+page+"\n\n"+
        list.map((x,i)=>(i+1)+". *"+x.title+"* — ★ "+x.score+"\nFormat: "+x.format+" | Status: "+x.status+"\n"+(x.url||"")).join("\n\n"));
    } catch (error) {
      console.error("[Komikindo Daftar/AniList]",error);
      await m.reply("Daftar manga AniList gagal dimuat: "+error.message);
    }
  };
  handler.help = [".komikindo-daftar <halaman>"];
  handler.tags = ["komik"];
  handler.command = /^(komikindo-daftar|komikindodaftar|daftarkomik)$/i;
  handler.premium = false;
  handler.limit = 1;
  const __vxDefault = handler;
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports;
});
