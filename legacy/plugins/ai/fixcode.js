// ai/fixcode — fitur tambahan (plugins.zip), disesuaikan untuk DAFZZ BOT
const __vx = require("../../lib/adapter/e2.js")
const openRouterChat = require("../../lib/openrouter.js")
const __meta = {
  "command": [
    "fixcode",
    "perbaikikode"
  ],
  "category": "ai",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Perbaiki kode menggunakan OpenRouter",
  "usage": ".fixcode <kode>"
}
const __vdir = __dirname.split('\\').join('/')
module.exports = __vx.plugin("vxnew/ai/fixcode", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/fixcode.js"
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxImp = async (m) => { const r = require(m); return r && r.__esModule ? r : Object.assign({ default: r }, r) };
  const __vxExports = {};
  let handler = async (m, { conn, usedPrefix, command, text }) => {
    try {
      const q = m.quoted ? m.quoted : m;
      const codeText = text || q.text;
      if (!codeText) return m.reply(`[!] Masukkan atau reply kode yang ingin diperbaiki!\nContoh: ${usedPrefix + command} const a = 1; a = 2;`);
      
      await conn.sendMessage(m.chat, { react: { text: "[wait]", key: m.key } });
      
      const resultText = await openRouterChat(codeText, { systemPrompt: "Kamu adalah senior software engineer. Perbaiki kode yang diberikan, pertahankan tujuan dan perilaku aslinya, lalu jelaskan perubahan penting secara singkat. Sajikan kode hasil perbaikan dalam code fence." });
      
      await m.reply(String(resultText).trim());
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } });
    } catch (e) {
      console.error(e);
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } });
      m.reply("✕ Error: " + (e.message || e));
    }
  };
  
  handler.help = ["fixcode <kode>"];
  handler.tags = ["ai", "tools"];
  handler.command = ["fixcode", "perbaikikode"];
  handler.limit = true;
  
  
  
  const __vxDefault = handler

  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  for (const k of ['before', 'all']) { if (typeof __vxExports[k] === 'function' && typeof __vxDefault === 'function' && !__vxDefault[k]) __vxDefault[k] = __vxExports[k] }
  return __vxExports
})
