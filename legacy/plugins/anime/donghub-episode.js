// DAFZZ BOT — AniList metadata integration
const __vx = require("../../lib/adapter/e2.js");
const __meta = { command: ["donghub-episode","donghubepisode","donghuaepisode","donghubstream"], category: "anime", owner: false, group: false, admin: false, botAdmin: false, desc: "Keterangan batas data episode AniList", usage: ".donghub-episode <judul>" };
const __vdir = __dirname.split('\\\\').join('/');
module.exports = __vx.plugin("vxnew/donghua/donghub-episode", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/" + "donghub-episode.js";
  const __vxExports = {};
  const animeApi = require("../../lib/anime-api.js");
  const handler = async (m, { conn, text, usedPrefix, command }) => {
    await m.reply("AniList hanya menyediakan metadata anime dan jadwal tayang, bukan video atau tautan streaming episode.\n\nGunakan "+usedPrefix+"donghub-detail <judul> untuk melihat informasi anime.");
  };
  handler.help = [".donghub-episode <judul>"];
  handler.tags = ["donghua"];
  handler.command = /^(donghub-episode|donghubepisode|donghuaepisode|donghubstream)$/i;
  handler.premium = false;
  handler.limit = 1;
  const __vxDefault = handler;
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports;
});
