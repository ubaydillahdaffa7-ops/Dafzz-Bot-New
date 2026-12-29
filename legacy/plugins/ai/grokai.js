// ai/grokai — fitur tambahan (plugins.zip), disesuaikan untuk DAFZZ BOT
const __vx = require("../../lib/adapter/e2.js")
const openRouterChat = require("../../lib/openrouter.js")
const __meta = {
  "command": [
    "grok",
    "grokai"
  ],
  "category": "ai",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Chat AI menggunakan OpenRouter",
  "usage": ".grok <teks>"
}
const __vdir = __dirname.split('\\').join('/')
module.exports = __vx.plugin("vxnew/ai/grokai", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/grokai.js"
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxImp = async (m) => { const r = require(m); return r && r.__esModule ? r : Object.assign({ default: r }, r) };
  const __vxExports = {};
  let handler = async (m, { conn, usedPrefix, command, text }) => {
    try {
      if (!text) return m.reply(`[!] Masukkan pertanyaan untuk Grok AI!\nContoh: ${usedPrefix + command} jelaskan tentang quantum computing`);
      await conn.sendMessage(m.chat, { react: { text: "[wait]", key: m.key } });
  
      const resultText = await openRouterChat(text, { systemPrompt: "Kamu adalah asisten AI DAFZZ BOT. Jawab akurat, jelas, dan gunakan bahasa Indonesia kecuali pengguna meminta bahasa lain." });
      
      await m.reply(String(resultText).trim());
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } });
    } catch (e) {
      console.error(e);
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } });
      m.reply("✕ Error: " + (e.message || e));
    }
  };
  
  handler.help = ["grok <teks>"];
  handler.tags = ["ai"];
  handler.command = ["grok", "grokai"];
  handler.limit = true;
  
  
  
  const __vxDefault = handler

  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  for (const k of ['before', 'all']) { if (typeof __vxExports[k] === 'function' && typeof __vxDefault === 'function' && !__vxDefault[k]) __vxDefault[k] = __vxExports[k] }
  return __vxExports
})
