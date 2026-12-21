// premium/kasedaiki — satu file: metadata + kode fitur (gabungan dari engine7/plugins/premium/kasedaiki.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "kasedaiki",
  "command": [
    "kasedaiki",
    "kasedai",
    "aiki"
  ],
  "category": "Premium",
  "desc": "Kirim gambar random kasedaiki",
  "usage": ".kasedaiki",
  "owner": false,
  "group": false,
  "private": false,
  "premium": true,
  "cooldown": 5,
  "energi": 1,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/premium").split('\\').join('/')
module.exports = __vx.plugin("premium/kasedaiki", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/kasedaiki.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const axios = __vxDef(require("axios"));
  const pluginConfig = {
    name: "kasedaiki",
    alias: ["kasedai", "aiki"],
    category: "Premium",
    description: "Kirim gambar random kasedaiki",
    usage: ".kasedaiki",
    example: ".kasedaiki",
    isOwner: false,
    isPremium: true,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true,
  };
  
  async function handler(m, { sock }) {
    await m.react("<3");
  
    try {
      const response = await axios.get("https://api.ourin.my.id/api/kasedaiki", {
        responseType: "arraybuffer",
        timeout: 30000,
        headers: {
          'User-Agent': 'DAFZZ BOT-Bot/2.0'
        }
      });
  
      const buffer = Buffer.from(response.data);
  
      await sock.sendMessage(m.chat, {
        image: buffer,
        caption: `<3 *ᴋᴀsᴇᴅᴀɪᴋɪ*\n\n> Random image dari api.dinomd.my.id\n> Enjoy darling~ <3`
      }, { quoted: m });
  
      await m.react("✓");
    } catch (err) {
      console.error('[Kasedaiki] Error:', err.message);
      await m.react("[nuklir]");
      await m.reply(`[nuklir] *Error Darling!*\n\n> ${err.message}\n\nCoba lagi nanti ya~ <3`);
    }
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
