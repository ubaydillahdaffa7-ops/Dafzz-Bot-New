// ai/gptprompt — satu file: metadata + kode fitur (gabungan dari engine1/plugins/ai/gptprompt.js)
const __vx = require("../../lib/adapter/e1.js")
const __meta = {
  "name": "gpts",
  "command": ["gpts"],
  "category": "ai",
  "desc": "Chat dengan AI menggunakan persona custom (Style Ai DAFZZ BOT ✦)",
  "usage": ".gptprompt prompt | teks",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "cooldown": 5,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/ai").split('\\').join('/')
module.exports = __vx.plugin("ai/gptprompt", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/gptprompt.js'
  const module = { exports: {} }; const exports = module.exports;
  const axios = require('axios');
  
  const pluginConfig = {
      name: ['gptprompt'],
      alias: ['gpts', 'aichat'],
      category: 'ai',
      description: 'Chat dengan AI menggunakan persona custom (Style Ai DAFZZ BOT ✦)',
      usage: '.gptprompt prompt | teks',
      example: '.gptprompt Seolah kamu Ai DAFZZ BOT | Halo~',
      isOwner: false,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 5,
      energi: 0,
      isEnabled: true
  };
  
  async function handler(m, context) {
      const { sock } = context;
      const prefix = m.prefix || '.';
      const command = m.command || 'gptprompt';
  
      let text = m.text || "";
  
      // [bunga] Validasi awal
      if (!text) {
          return m.reply(
  `[bunga] *Ai DAFZZ BOT says~* ✦
  
  "Hmm? Kamu manggil aku tapi nggak kasih pesan? Nakal ya~"
  
  [pin] *Contoh penggunaan:*
  \`${prefix + command} Seolah kamu Ai DAFZZ BOT | Halo~\``
          );
      }
  
      // [bunga] Split prompt & isi
      let [prompt, isi] = text.split('|').map(v => v.trim());
  
      if (!prompt || !isi) {
          return m.reply(
  `[bunga] *Eh eh~ tunggu dulu!* ✦
  
  Formatnya masih kurang lengkap loh!
  
  [pin] *Gunakan seperti ini:*
  \`${prefix + command} prompt | pesan\`
  
  ✦ *Contoh:*
  \`${prefix + command} Jadi idol imut | Halo kamu lagi apa?\``
          );
      }
  
      try {
          m.react('[bunga]');
  
          // [web] API baru
          let api = `https://api-faa.my.id/faa/gpt-promt?prompt=${encodeURIComponent(prompt)}&text=${encodeURIComponent(isi)}`;
          const { data } = await axios.get(api);
  
          if (!data.status) {
              throw new Error('AI lagi capek... coba lagi nanti ya :(');
          }
  
          const result = data.result.trim();
  
          // [bunga] Template pesan Ai DAFZZ BOT
          const finalText =
  `╭━━━『 [bunga] *Ai DAFZZ BOT Chat* [bunga] 』━━━
  │
  │ [chat] *Kamu bilang:*
  │ ${isi}
  │
  │ ✦ *Ai menjawab:*
  │ ${result}
  │
  ╰━━━━━━━━━━━━━━━━━━━
  
  <3 *"Aku akan selalu bersinar hanya untukmu~"* ✦`;
  
          await sock.sendMessage(m.chat, {
              text: finalText,
              contextInfo: {
              }
          }, { quoted: m });
  
          m.react('✦');
  
      } catch (e) {
          console.error(e);
          m.react('✕');
  
          return m.reply(
  `[bunga] *Gomen ne...* :((</3
  
  Sepertinya Ai lagi kehilangan sinarnya...
  
  [pin] *Error:*
  \`${e.message}\`
  
  [ide] Coba lagi ya nanti~ aku pasti kembali bersinar ✦`
          );
      }
  }
  
  module.exports = {
      config: pluginConfig,
      handler
  };
  return module.exports
})
