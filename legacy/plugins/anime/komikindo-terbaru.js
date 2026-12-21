// anime/komikindo-terbaru — fitur tambahan (plugins.zip), disesuaikan untuk DAFZZ BOT
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": [
    "komikindo-terbaru",
    "komikindoterbaru",
    "komikterbaru"
  ],
  "category": "anime",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Fitur komikindo-terbaru",
  "usage": ".komikindo-terbaru <halaman>"
}
const __vdir = __dirname.split('\\').join('/')
module.exports = __vx.plugin("vxnew/komik/komikindo-terbaru", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/komikindo-terbaru.js"
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxImp = async (m) => { const r = require(m); return r && r.__esModule ? r : Object.assign({ default: r }, r) };
  const __vxExports = {};
  const fetch = __vxDef(require("../../lib/newlib/fetch.js"));
  
  let handler = async (m, { conn, text, usedPrefix, command }) => {
      await conn.sendMessage(m.chat, { react: { text: "[wait]", key: m.key } });
      try {
          let apiKey = global.apikey?.vxapi || global.apiKey;
          let page = text ? parseInt(text.trim()) || 1 : 1;
          let url = `${global.web}/api/komik/komikindo-terbaru?apikey=${apiKey}&page=${page}`;
          
          let res = await fetch(url);
          let json = await res.json();
          
          if (json.status && json.result) {
              let resData = json.result;
              let list = Array.isArray(resData) ? resData : (resData.comics || []);
  
              if (!list || list.length === 0) {
                  await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {});
                  return m.reply(`Komik terbaru halaman ${page} tidak ditemukan.`);
              }
  
              const botName = (global.botname || 'BOT').toUpperCase();
              let txt = `[buku] *${botName} - UPDATE KOMIK TERBARU*\n\n`;
              txt += `[doc] Halaman: *${page}* | Total: *${list.length}* rilis\n\n`;
  
              for (let i = 0; i < Math.min(list.length, 10); i++) {
                  let it = list[i];
                  if (!it || typeof it === 'function') continue;
                  txt += `*${i + 1}. ${it.title || 'Komik'}*\n`;
                  if (it.type) txt += `[label] *Tipe:* ${it.type}\n`;
                  if (it.chapter || it.latestChapter) txt += `[buku] *Chapter Terbaru:* ${it.chapter || it.latestChapter}\n`;
                  if (it.release || it.time) txt += `[waktu] *Update:* ${it.release || it.time}\n`;
                  if (it.slug) txt += `[link] *Slug:* \`${it.slug}\`\n`;
                  txt += `\n`;
              }
  
              txt += `[ide] *Tips:* Ketik *${usedPrefix}komikdetail <slug>* untuk melihat detail & chapter.`;
  
              let coverUrl = list[0]?.thumb || list[0]?.image || list[0]?.thumbnailUrl;
              if (coverUrl && typeof coverUrl === 'string' && coverUrl.startsWith('http')) {
                  try {
                      await conn.sendMessage(m.chat, {
                          image: { url: coverUrl },
                          caption: txt.trim()
                      }, { quoted: m });
                  } catch (errImg) {
                      await m.reply(txt.trim());
                  }
              } else {
                  await m.reply(txt.trim());
              }
  
              await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } });
          } else {
              await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {});
              m.reply(json.error || json.message || 'Gagal memuat update komik terbaru.');
          }
      } catch (e) {
          console.error('[Komikindo Terbaru Error]', e);
          await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {});
          m.reply('Terjadi kesalahan: ' + (e.message || 'Server error.'));
      }
  }
  
  handler.help = ['komikindo-terbaru <halaman>']
  handler.tags = ['komik']
  handler.command = /^(komikindo-terbaru|komikindoterbaru|komikterbaru)$/i
  handler.premium = false
  handler.limit = 1;
  
  
  
  const __vxDefault = handler

  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  for (const k of ['before', 'all']) { if (typeof __vxExports[k] === 'function' && typeof __vxDefault === 'function' && !__vxDefault[k]) __vxDefault[k] = __vxExports[k] }
  return __vxExports
})
