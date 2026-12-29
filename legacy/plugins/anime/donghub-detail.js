// DAFZZ BOT — AniList metadata integration
const __vx = require("../../lib/adapter/e2.js");
const __meta = { command: ["donghub-detail","donghubdetail","donghuadetail"], category: "anime", owner: false, group: false, admin: false, botAdmin: false, desc: "Detail metadata anime/donghua AniList", usage: ".donghub-detail <judul/ID/URL AniList>" };
const __vdir = __dirname.split('\\\\').join('/');
module.exports = __vx.plugin("vxnew/donghua/donghub-detail", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/" + "donghub-detail.js";
  const __vxExports = {};
  const animeApi = require("../../lib/anime-api.js");
  const handler = async (m, { conn, text, usedPrefix, command }) => {
    if (!text) return m.reply("Masukkan judul, ID, atau URL AniList. Contoh: "+usedPrefix+command+" soul land");
    try {
      const data = await animeApi.getAnimeDetail(text.trim()), d = data.details || {};
      const genres = Array.isArray(data.genres && data.genres.translated) ? data.genres.translated : [];
      const out = "*ANILIST — DETAIL ANIME/DONGHUA*\n\n"+
        "*Judul:* "+(data.title && (data.title.english||data.title.romaji)||"-")+"\n*Romaji:* "+(data.title && data.title.romaji||"-")+"\n*Native:* "+(data.title && data.title.native||"-")+
        "\n*Format:* "+(d.format||"-")+"\n*Episode:* "+(d.episodes||"?")+"\n*Status:* "+(d.status||"-")+"\n*Season:* "+(d.season||"-")+"\n*Score:* "+(d.averageScore??"N/A")+
        "\n*Genre:* "+(genres.join(", ")||"-")+"\n*Studio:* "+((data.studios&&data.studios.translated||[]).join(", ")||"-")+
        "\n\n*Sinopsis:*\n"+(data.description&&data.description.translated||"-")+"\n\nAniList: "+(data.url||"-")+
        "\n\nCatatan: AniList menyediakan metadata, bukan video episode atau tautan streaming.";
      if (data.cover) await conn.sendMessage(m.chat,{image:{url:data.cover},caption:out},{quoted:m}); else await m.reply(out);
    } catch (error) {
      console.error("[Donghub Detail/AniList]",error);
      await m.reply("Detail AniList gagal dimuat: "+error.message);
    }
  };
  handler.help = [".donghub-detail <judul/ID/URL AniList>"];
  handler.tags = ["donghua"];
  handler.command = /^(donghub-detail|donghubdetail|donghuadetail)$/i;
  handler.premium = false;
  handler.limit = 1;
  const __vxDefault = handler;
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports;
});
