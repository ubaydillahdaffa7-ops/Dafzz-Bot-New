// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { wrapPlugin } from '../../lib/dinomd-shim.mjs'
import animeApi from "../../lib/anime-api.js";

const feature = async ({ rbG, rbLib }) => {
  const pluginConfig = {
    name: "topanime",
    alias: [],
    category: "anime",
    description: "Melihat daftar karakter anime / waifu terpopuler",
    usage: ".topanime",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true,
  };

  async function run(m, { sock }) {
    await m.react("🕕");
    try {
      const list = await animeApi.getTopAnime(10);
      if (!Array.isArray(list) || !list.length) {
        await m.react("❌");
        return m.reply("Daftar Top Anime dari AniList belum tersedia.");
      }
      let txt = "🏆 *TOP 10 ANIME — ANILIST* 🏆\n\n";
      txt += "Peringkat berdasarkan popularitas AniList.\n\n";
      for (let i = 0; i < Math.min(list.length, 10); i++) {
        const anime = list[i];
        txt += `*#${i + 1} ${anime.title}*\n`;
        txt += `- Score: ${anime.score ?? "N/A"}\n`;
        txt += `- Tahun: ${anime.year ?? "N/A"}\n`;
        txt += `- Episode: ${anime.episodes ?? "?"}\n`;
        if (anime.url) txt += `- AniList: ${anime.url}\n`;
        txt += "\n";
      }
      await m.react("✅");
      const cover = list[0]?.image;
      if (cover && /^https?:\\/\\//i.test(cover)) {
        await sock.sendMessage(m.chat, { image: { url: cover }, caption: txt }, { quoted: m });
      } else {
        await m.reply(txt);
      }
    } catch (error) {
      console.error("[TOPANIME Plugin Error]", error);
      await m.react("❌");
      await m.reply("Gagal mengambil Top Anime dari AniList. Coba lagi nanti.");
    }
  }

  const handler = wrapPlugin(pluginConfig, (m, ctx) => run(m, { ...ctx, conn: ctx.sock, usedPrefix: ctx.prefix, args: m.args || [] }))

  handler.limit = true

  handler.native = true
  return handler
}

rbRegister("anime/topanime", feature)

let handler = (m, ctx) => rbRun("anime/topanime", m, ctx)

handler.command = ['topanime']
handler.help = ['.topanime']
handler.tags = ['anime']
handler.description = 'Melihat daftar karakter anime / waifu terpopuler'
handler.limit = true

export default handler
