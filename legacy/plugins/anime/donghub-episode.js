// DAFZZ BOT — AniList + official Muse Indonesia episode catalog
const __vx = require("../../lib/adapter/e2.js");
const __meta = { command: ["donghub-episode","donghubepisode","donghuaepisode","donghubstream"], category: "anime", owner: false, group: false, admin: false, botAdmin: false, desc: "Info episode anime dari AniList dan kanal resmi Muse", usage: ".donghub-episode <judul>" };
const __vdir = __dirname.split('\\\\').join('/');
module.exports = __vx.plugin("vxnew/donghua/donghub-episode", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/" + "donghub-episode.js";
  const __vxExports = {};
  const axios = require("axios");
  const animeApi = require("../../lib/anime-api.js");
  const MUSE_CHANNEL_ID = "UCxxnxya_32jcKj4yN1_kD7A";
  const MUSE_CHANNEL_URL = "https://www.youtube.com/@MuseIndonesia";
  const decodeXml = (value) => String(value || "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
  const tokens = (value) => String(value || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, " ").trim().split(/\\s+/).filter((x) => x.length > 2);
  const handler = async (m, { conn, text, usedPrefix, command }) => {
    const query = String(text || "").trim();
    if (!query) return m.reply("Masukkan judul anime. Contoh: " + usedPrefix + command + " soul land");
    try {
      const results = await animeApi.searchAnime(query, 5);
      if (!results.length) return m.reply("Judul tidak ditemukan di AniList.");
      const anime = results[0];
      let videos = [];
      try {
        const feed = await axios.get("https://www.youtube.com/feeds/videos.xml", {
          params: { channel_id: MUSE_CHANNEL_ID }, timeout: 10000,
          headers: { "User-Agent": "Mozilla/5.0 DAFZZ-Bot" }
        });
        const xml = String(feed.data || "");
        const entries = xml.match(/<entry>[\\s\\S]*?<\\/entry>/g) || [];
        const wanted = tokens(anime.titleRomaji || anime.title);
        videos = entries.map((entry) => {
          const title = decodeXml((entry.match(/<title>([\\s\\S]*?)<\\/title>/) || [])[1] || "");
          const id = (entry.match(/<yt:videoId>([^<]+)<\\/yt:videoId>/) || [])[1];
          const published = (entry.match(/<published>([^<]+)<\\/published>/) || [])[1] || "";
          const normalized = tokens(title);
          const overlap = wanted.filter((word) => normalized.includes(word)).length;
          return { title, id, published, overlap };
        }).filter((item) => item.id && item.overlap >= Math.min(2, wanted.length))
          .sort((a, b) => b.overlap - a.overlap).slice(0, 5);
      } catch (error) {
        console.warn("[Donghub Episode/Muse RSS]", error.message);
      }
      const airing = anime.nextAiringEpisode;
      const lines = [
        "*INFO EPISODE ANIME*",
        "",
        "*Judul:* " + anime.title,
        "*Format:* " + (anime.format || "-"),
        "*Total episode:* " + (anime.episodes || "?"),
        "*Status:* " + (anime.status || "-"),
        "*Episode berikutnya:* " + (airing && airing.episode ? airing.episode : "Tidak ada jadwal AniList"),
        "*Sumber metadata:* AniList",
        "",
        "*Video dari kanal resmi Muse Indonesia:*",
        videos.length ? videos.map((item, index) => (index + 1) + ". " + item.title + "\\nhttps://youtu.be/" + item.id).join("\\n\\n") : "Belum ditemukan pada unggahan terbaru Muse Indonesia. Cek katalog resmi: " + MUSE_CHANNEL_URL,
        "",
        "Catatan: RSS kanal hanya memuat unggahan terbaru; hasil kosong bukan berarti anime tidak tersedia di platform resmi."
      ];
      await m.reply(lines.join("\\n"));
    } catch (error) {
      console.error("[Donghub Episode]", error);
      await m.reply("Data episode gagal dimuat: " + error.message);
    }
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