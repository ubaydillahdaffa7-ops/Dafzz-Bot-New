// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { wrapClassic, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const _twitter = (() => {

  let handler = async (m, { conn, text, usedPrefix, command }) => {
      try {
          if (!text) {
              return m.reply(`🐦 *TWITTER / X*\n\nDownload video dari Twitter/X.\n\n*COMMAND:*\n- \`${usedPrefix}twitter\` — Download video dari Twitter/X.\n\n*PENGGUNAAN:*\n\`${usedPrefix}twitter <link>\``);
          }

          await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });

          const body = new URLSearchParams({
              q: text,
              lang: 'id',
              cftoken: ''
          });

          const res = await fetch('https://savetwitter.net/api/ajaxSearch', {
              method: 'POST',
              headers: {
                  'User-Agent': 'Mozilla/5.0',
                  'Content-Type': 'application/x-www-form-urlencoded',
                  'X-Requested-With': 'XMLHttpRequest',
                  'Origin': 'https://savetwitter.net',
                  'Referer': 'https://savetwitter.net/id3'
              },
              body
          });

          const json = await res.json();
          const html = json?.data;

          if (!html) {
              return m.reply('*Gagal mengambil data video 🍂*');
          }

          const title = html.match(/<h3>(.*?)<\/h3>/)?.[1]?.trim() || 'Twitter Video';
          const duration = html.match(/<p>(\d+:\d+)<\/p>/)?.[1] || '-';
          const thumbnail = html.match(/<img src="([^"]+)"/)?.[1];

          const mp4 = [...html.matchAll(/href="(https:\/\/dl\.snapcdn\.app\/get\?token=[^"]+)".*?MP4\s*\(([^)]+)\)/g)]
              .map(v => ({
                  quality: v[2],
                  url: v[1]
              }));

          if (!mp4.length) {
              return m.reply('*Video tidak ditemukan 🍂*');
          }

          const best = mp4[0];

          let caption = `*🐦 Twitter Downloader*\n\n`;
          caption += `*📌 Judul:* ${title}\n`;
          caption += `*⏱️ Durasi:* ${duration}\n`;
          caption += `*🎞️ Kualitas:* ${best.quality}\n`;

          const vres = await fetch(best.url, {
              headers: { 'User-Agent': 'Mozilla/5.0', 'Referer': 'https://savetwitter.net/' }
          });
          if (!vres.ok) throw new Error(`Gagal unduh video (HTTP ${vres.status})`);
          const videoBuffer = Buffer.from(await vres.arrayBuffer());
          if (!videoBuffer.length) throw new Error('File video kosong');

          let thumb
          try {
              if (thumbnail) {
                  const tres = await fetch(thumbnail)
                  if (tres.ok) thumb = Buffer.from(await tres.arrayBuffer())
              }
          } catch {}

          const content = { video: videoBuffer, mimetype: 'video/mp4', caption }
          if (thumb) content.jpegThumbnail = thumb

          await conn.sendMessage(m.chat, content, { quoted: m });
      } catch (e) {
          await m.reply(`*Terjadi kesalahan saat memproses video 🍂*\n\n${e.message}`);
      } finally {
          await conn.sendMessage(m.chat, { react: { text: '', key: m.key } });
      }
  };

  handler.help = ['twitter'];
  handler.tags = ['download']
  handler.command = ['twitter']
  handler.limit = true;
  handler.register = false;

  const __plugin = wrapClassic(handler)

    return __plugin
  })()

  _twitter.tags = ['download']


  const rbPlugin = oneCommand(_twitter, 'twitter')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("download/twitter", feature)

let handler = (m, ctx) => rbRun("download/twitter", m, ctx)

handler.command = ['twitter']
handler.help = ['twitter']
handler.tags = ['download']

export default handler
