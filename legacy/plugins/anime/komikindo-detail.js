// DAFZZ BOT — AniList metadata integration
const __vx = require("../../lib/adapter/e2.js");
const __meta = { command: ["komikindo-detail","komikindodetail","komikdetail"], category: "anime", owner: false, group: false, admin: false, botAdmin: false, desc: "Detail metadata manga AniList", usage: ".komikindo-detail <judul/ID/URL AniList>" };
const __vdir = __dirname.split('\\\\').join('/');
module.exports = __vx.plugin("vxnew/komik/komikindo-detail", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/" + "komikindo-detail.js";
  const __vxExports = {};
  const animeApi = require("../../lib/anime-api.js");
  const handler = async (m, { conn, text, usedPrefix, command }) => {
    if (!text) return m.reply("Masukkan judul, ID, atau URL AniList. Contoh: "+usedPrefix+command+" solo leveling");
    try {
      const x = await animeApi.getMangaDetail(text.trim());
      const out = "*DETAIL MANGA — ANILIST*\n\n*Judul:* "+x.title+"\n*Romaji:* "+(x.titleRomaji||"-")+"\n*Native:* "+(x.titleNative||"-")+
        "\n*Format:* "+x.format+"\n*Status:* "+x.status+"\n*Chapter terdaftar:* "+x.chapters+"\n*Volume:* "+x.volumes+
        "\n*Score:* "+x.score+"\n*Genre:* "+(x.genres||[]).join(", ")+"\n\n*Sinopsis:*\n"+(x.synopsis||"-")+
        "\n\nAniList: "+(x.url||"-")+"\n\nCatatan: AniList menyediakan metadata, bukan gambar halaman chapter.";
      if (x.image) await conn.sendMessage(m.chat,{image:{url:x.image},caption:out},{quoted:m}); else await m.reply(out);
    } catch (error) {
      console.error("[Komikindo Detail/AniList]",error);
      await m.reply("Detail manga AniList gagal dimuat: "+error.message);
    }
  };
  handler.help = [".komikindo-detail <judul/ID/URL AniList>"];
  handler.tags = ["komik"];
  handler.command = /^(komikindo-detail|komikindodetail|komikdetail)$/i;
  handler.premium = false;
  handler.limit = 1;
  const __vxDefault = handler;
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports;
});
