// DAFZZ BOT — AniList + official Indonesian publisher catalog
const __vx = require("../../lib/adapter/e2.js");
const __meta = { command: ["komikindo-stream","komikindostream","komikstream","bacakomik"], category: "anime", owner: false, group: false, admin: false, botAdmin: false, desc: "Info manga AniList dan katalog resmi penerbit", usage: ".komikindo-stream <judul>" };
const __vdir = __dirname.split('\\\\').join('/');
module.exports = __vx.plugin("vxnew/komik/komikindo-stream", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/" + "komikindo-stream.js";
  const __vxExports = {};
  const animeApi = require("../../lib/anime-api.js");
  const handler = async (m, { conn, text, usedPrefix, command }) => {
    const query = String(text || "").trim();
    if (!query) return m.reply("Masukkan judul manga. Contoh: " + usedPrefix + command + " one piece");
    try {
      const results = await animeApi.searchManga(query, 5);
      if (!results.length) return m.reply("Manga tidak ditemukan di AniList.");
      const manga = results[0];
      const out = [
        "*INFO MANGA & KATALOG PENERBIT RESMI*",
        "",
        "*Judul:* " + manga.title,
        "*Romaji:* " + (manga.titleRomaji || "-"),
        "*Format:* " + (manga.format || "-"),
        "*Status:* " + (manga.status || "-"),
        "*Chapter terdaftar:* " + (manga.chapters || "?"),
        "*Volume:* " + (manga.volumes || "?"),
        "*Score:* " + (manga.score || "N/A"),
        "*Genre:* " + ((manga.genres || []).join(", ") || "-"),
        "",
        "*Sinopsis:*",
        manga.synopsis || "-",
        "",
        "*Metadata AniList:* " + (manga.url || "-"),
        "*Katalog komik Elex Media:* https://www.elexmedia.id/catalogs",
        "",
        "Catatan: Katalog penerbit menampilkan edisi/volume resmi yang diterbitkan Elex. AniList tidak menyediakan urutan chapter, jumlah halaman, atau gambar halaman. Bot tidak mengarang tautan chapter yang tidak tersedia."
      ].join("\\n");
      if (manga.image) await conn.sendMessage(m.chat, { image: { url: manga.image }, caption: out }, { quoted: m });
      else await m.reply(out);
    } catch (error) {
      console.error("[Komikindo Stream]", error);
      await m.reply("Data manga gagal dimuat: " + error.message);
    }
  };
  handler.help = [".komikindo-stream <judul>"];
  handler.tags = ["komik"];
  handler.command = /^(komikindo-stream|komikindostream|komikstream|bacakomik)$/i;
  handler.premium = false;
  handler.limit = 1;
  const __vxDefault = handler;
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports;
});