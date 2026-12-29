// DAFZZ BOT — AniList metadata integration
const __vx = require("../../lib/adapter/e2.js");
const __meta = { command: ["komikindo-stream","komikindostream","komikstream","bacakomik"], category: "anime", owner: false, group: false, admin: false, botAdmin: false, desc: "Keterangan batas data chapter AniList", usage: ".komikindo-stream <judul>" };
const __vdir = __dirname.split('\\\\').join('/');
module.exports = __vx.plugin("vxnew/komik/komikindo-stream", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/" + "komikindo-stream.js";
  const __vxExports = {};
  const animeApi = require("../../lib/anime-api.js");
  const handler = async (m, { conn, text, usedPrefix, command }) => {
    await m.reply("AniList menyediakan metadata manga, tetapi tidak menyediakan gambar halaman atau isi chapter.\n\nGunakan "+usedPrefix+"komikindo-detail <judul> untuk melihat metadata manga.");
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
