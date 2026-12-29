// DAFZZ BOT — AniList metadata integration
const __vx = require("../../lib/adapter/e2.js");
const __meta = { command: ["komikindo-terbaru","komikindoterbaru","komikterbaru"], category: "anime", owner: false, group: false, admin: false, botAdmin: false, desc: "Katalog manga terbaru yang tercatat di AniList", usage: ".komikindo-terbaru <halaman>" };
const __vdir = __dirname.split('\\\\').join('/');
module.exports = __vx.plugin("vxnew/komik/komikindo-terbaru", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/" + "komikindo-terbaru.js";
  const __vxExports = {};
  const animeApi = require("../../lib/anime-api.js");
  const handler = async (m, { conn, text, usedPrefix, command }) => {
    const page = Math.max(1,parseInt(text,10)||1);
    try {
      const list = await animeApi.getLatestManga(10,page);
      await m.reply("*MANGA TERBARU DI KATALOG ANILIST*\nHalaman: "+page+"\nUrutan berdasarkan ID katalog, bukan update chapter.\n\n"+
        list.map((x,i)=>(i+1)+". *"+x.title+"* — ★ "+x.score+"\nFormat: "+x.format+" | Status: "+x.status+"\n"+(x.url||"")).join("\n\n"));
    } catch (error) {
      console.error("[Komikindo Terbaru/AniList]",error);
      await m.reply("Katalog manga AniList gagal dimuat: "+error.message);
    }
  };
  handler.help = [".komikindo-terbaru <halaman>"];
  handler.tags = ["komik"];
  handler.command = /^(komikindo-terbaru|komikindoterbaru|komikterbaru)$/i;
  handler.premium = false;
  handler.limit = 1;
  const __vxDefault = handler;
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports;
});
