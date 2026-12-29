// ai/chatai — fitur tambahan (plugins.zip), disesuaikan untuk DAFZZ BOT
const __vx = require("../../lib/adapter/e2.js")
const openRouterChat = require("../../lib/openrouter.js")
const __meta = {
  "command": [
    "chatai",
    "ai2"
  ],
  "category": "ai",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Chat AI OpenRouter untuk teks dan analisis gambar",
  "usage": ".chatai <teks/gambar>"
}
const __vdir = __dirname.split('\\').join('/')
module.exports = __vx.plugin("vxnew/ai/chatai", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/chatai.js"
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxImp = async (m) => { const r = require(m); return r && r.__esModule ? r : Object.assign({ default: r }, r) };
  const __vxExports = {};

  let handler = async (m, { conn, text, usedPrefix, command }) => {
    try {
      const q = m.quoted ? m.quoted : m;
      const mime = (q.msg || q).mimetype || '';
      const isImage = /image/.test(mime);
  
      if (!text && !isImage) {
        return m.reply(`[!] Masukkan pertanyaan atau kirim/reply gambar dengan caption!\n\nContoh:\n${usedPrefix + command} siapa presiden pertama indonesia?\n(Reply Gambar) ${usedPrefix + command} jelaskan gambar ini`);
      }
  
      await conn.sendMessage(m.chat, { react: { text: "[wait]", key: m.key } });
  
      if (isImage) {
        const imgBuffer = await q.download();
        if (!imgBuffer || !imgBuffer.length) throw new Error("Gagal mengunduh gambar dari pesan.")
        const answer = await openRouterChat(text || "Jelaskan gambar ini secara mendalam", {
          model: process.env.OPENROUTER_VISION_MODEL || process.env.OPENROUTER_MODEL || "openrouter/free",
          imageData: imgBuffer,
          imageMimeType: mime || "image/jpeg",
          systemPrompt: "Kamu adalah asisten AI DAFZZ BOT. Analisis gambar dengan teliti, jawab akurat, jelas, dan gunakan bahasa Indonesia kecuali pengguna meminta bahasa lain."
        });

        await m.reply(String(answer).trim());
        await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } });
      } else {
        const answer = await openRouterChat(text, { systemPrompt: "Kamu adalah asisten AI DAFZZ BOT. Jawab akurat, jelas, dan gunakan bahasa Indonesia kecuali pengguna meminta bahasa lain." });
        
        await m.reply(String(answer).trim());
        await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } });
      }
    } catch (e) {
      console.error(e);
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } });
      m.reply(`✕ Error: ${e.response?.data?.error || e.message || "Terjadi kesalahan internal"}`);
    }
  };
  
  handler.help = ["chatai <teks/gambar>"];
  handler.tags = ["ai"];
  handler.command = ["chatai", "ai2", "simi2"];
  handler.limit = true;
  
  
  
  const __vxDefault = handler

  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  for (const k of ['before', 'all']) { if (typeof __vxExports[k] === 'function' && typeof __vxDefault === 'function' && !__vxDefault[k]) __vxDefault[k] = __vxExports[k] }
  return __vxExports
})
