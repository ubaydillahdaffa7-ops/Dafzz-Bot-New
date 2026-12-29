// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { wrapPlugin } from '../../lib/dinomd-shim.mjs'


import animeApi from '../../lib/anime-api.js';

const feature = async ({ rbG, rbLib }) => {
  async function populer() {
    return animeApi.getTrendingAnime(10);
  }

  async function search(query) {
    return animeApi.searchAnime(query, 10);
  }

  async function detail(input) {
    return animeApi.getAnimeDetail(input);
  }
  const pluginConfig = {
    name: "anilist",
    alias: [],
    category: "anime",
    usage: "",
    example: "",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 3,
    energi: 0,
    isEnabled: true,
  };

  const run = async (m, { conn, usedPrefix, command, args }) => {
    try {
      if (command === 'anilist') {
        if (!args[0]) {
          return m.reply(`Contoh penggunaan: ${usedPrefix}anilist search <query>`);
        }

        const subCommand = args[0].toLowerCase();
        const query = args.slice(1).join(' ');

        switch (subCommand) {
          case 'search':
            if (!query) return m.reply('Masukkan query pencarian!');
            const searchResults = await search(query);
            if (!searchResults || searchResults.length === 0) {
              return m.reply('Tidak ada hasil ditemukan.');
            }
            const searchMessage = searchResults
              .map((result, index) => `${index + 1}. ${result.title}\nLink: ${result.link}`)
              .join('\n\n');
            if (searchResults[0].imageUrl) {
              await conn.sendMessage(m.chat, { image: { url: searchResults[0].imageUrl }, caption: `Hasil pencarian:\n\n${searchMessage}` }, { quoted: m });
            } else {
              await m.reply(`Hasil pencarian:\n\n${searchMessage}`);
            }
            break;

          case 'detail':
            if (!query) return m.reply('Masukkan URL anime!');
            const detailResults = await detail(query);
            if (detailResults.error) {
              return m.reply('Gagal mengambil detail anime.');
            }
            const detailMessage = `
📌 *Judul:*
- Romaji: ${detailResults.title.romaji}
- English: ${detailResults.title.english}
- Native: ${detailResults.title.native}

📝 *Deskripsi:*
${detailResults.description.translated}

🎬 *Detail:*
- Format: ${detailResults.details.format}
- Episodes: ${detailResults.details.episodes}
- Status: ${detailResults.details.status}
- Season: ${detailResults.details.season}
- Score: ${detailResults.details.averageScore}
- Popularity: ${detailResults.details.popularity}

🎭 *Genres:*
${detailResults.genres.translated.join(', ')}

🎥 *Studios:*
${detailResults.studios.translated.join(', ')}
`;
            await conn.sendMessage(
              m.chat,
              {
                image: { url: detailResults.cover },
                caption: detailMessage,
              },
              { quoted: m }
            );
            break;

          case 'populer':
            const populerResults = await populer();
            if (!populerResults) {
              return m.reply('Gagal mengambil data anime populer.');
            }
            const populerMessage = `
🎉 *Trending Anime:*
${populerResults.trending.map((anime, index) => `${index + 1}. ${anime.title}`).join('\n')}

🔥 *Populer Anime:*
${populerResults.populer.map((anime, index) => `${index + 1}. ${anime.title}`).join('\n')}

🚀 *Upcoming Anime:*
${populerResults.upcoming.map((anime, index) => `${index + 1}. ${anime.title}`).join('\n')}

🏆 *Top Anime:*
${populerResults.top.map((anime, index) => `${index + 1}. ${anime.title} (Rank: ${anime.rank})`).join('\n')}
`;
            if (populerResults.trending[0]?.image) {
              await conn.sendMessage(m.chat, { image: { url: populerResults.trending[0].image }, caption: populerMessage }, { quoted: m });
            } else {
              await m.reply(populerMessage);
            }
            break;

          default:
            return m.reply(`Subcommand tidak valid. Gunakan ${usedPrefix}anilist search, detail, atau populer.`);
        }
      }
    } catch (error) {
      console.error('Error:', error);
      m.reply('Terjadi kesalahan saat memproses permintaan.');
    }
  };

  const handler = wrapPlugin(pluginConfig, (m, ctx) => run(m, { ...ctx, conn: ctx.sock, usedPrefix: ctx.prefix, args: m.args || [] }))

  handler.limit = true

  handler.native = true
  return handler
}

rbRegister("anime/anilist", feature)

let handler = (m, ctx) => rbRun("anime/anilist", m, ctx)

handler.command = ['anilist']
handler.help = ['anilist']
handler.tags = ['anime']
handler.example = ''
handler.limit = true

export default handler
