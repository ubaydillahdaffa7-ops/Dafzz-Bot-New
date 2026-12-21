// tools/proxy — satu file: metadata + kode fitur (gabungan dari engine7/plugins/tools/proxy.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "proxy",
  "command": [
    "proxy"
  ],
  "category": "tools",
  "desc": "Imported from DAFZZ BOT V4.6",
  "usage": "",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "cooldown": 3,
  "energi": 1,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/tools").split('\\').join('/')
module.exports = __vx.plugin("tools/proxy", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/proxy.js'
  const __vxExports = {};
  const FEATURE_CREDIT = "Fitur By: DAFZZ BOT\nFitur SC Bot DAFZZ BOT [owner]";
  
  
  /**
   ╔══════════════════════
        ⧉  [proxy] — [tools]
  ╚══════════════════════
  
    ✺ Type     : Plugin ESM
    ✺ Creator  : DAFZZ BOT
    ✺ API     : https://zelapioffciall.koyeb.app
  */
  
  const pluginConfig = {
    name: "proxy",
    alias: [],
    category: "tools",
    description: "Imported from DAFZZ BOT V4.6",
    usage: "",
    example: "",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 3,
    energi: 1,
    isEnabled: true,
  };
  
  async function handler(m, { sock, prefix, command }) {
      const conn = sock;
      const usedPrefix = prefix || m.prefix || "."; 
      try {
          await conn.sendMessage(m.chat, { react: { text: '[wait]', key: m.key } });
          
          const response = await fetch('https://zelapioffciall.koyeb.app/random/proxy');
          if (!response.ok) {
              throw new Error(`[daun] *HTTP Error!* Status: ${response.status}`);
          }
          
          const data = await response.json();
          
          if (!data.status || !data.proxy) {
              throw new Error('[daun] *Respons API tidak valid!* Format data tidak sesuai');
          }
          
          const proxy = data.proxy;
          const message = `
  ✓ *PROXY BERHASIL DITEMUKAN!*
  
  [pin] *IP Address:* ${proxy.ip}
  [pintu] *Port:* ${proxy.port}
  [web] *Country:* ${proxy.country}
  [aktivitas] *Organization:* ${proxy.org}
  [cepat] *Latency:* ${proxy.latency} ms
  [detektif] *Anonymity:* ${proxy.anonymity}
  [link] *Full Address:* ${proxy.full}
          `.trim();
          
          await conn.reply(m.chat, message, m);
          
      } catch (error) {
          await conn.reply(m.chat, `[daun] *Gagal mengambil proxy!*\nError: ${error.message}`, m);
      } finally {
          await conn.sendMessage(m.chat, { react: { text: '', key: m.key } });
      }
  };
  
  handler.register = false; // true kan jika ada fitur register atau daftar di bot mu.
  
  
  
  Object.defineProperty(__vxExports, "FEATURE_CREDIT", { enumerable: true, get: () => FEATURE_CREDIT });
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
