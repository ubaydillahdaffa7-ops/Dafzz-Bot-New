// ai/dinomdbanana — satu file: metadata + kode fitur (gabungan dari engine3/plugins/ai/dinomdbanana.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "dinobanana",
  "command": [
    "dinobanana",
    "bananaedit"
  ],
  "category": "ai",
  "desc": "Edit gambar dengan AI menggunakan prompt",
  "usage": ".dinobanana <prompt>",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 30,
  "energi": 1,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/ai").split('\\').join('/')
module.exports = __vx.plugin("ai/dinomdbanana", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/dinomdbanana.js'
  const __vxExports = {};
  const { live3d } = require("../../lib/ext/src/scraper/seaart.e3.js");
  const pluginConfig = {
    name: "dinobanana",
    alias: [],
    category: "ai",
    description: "Edit gambar dengan AI menggunakan prompt",
    usage: ".dinobanana <prompt>",
    example: ".dinobanana make it anime style",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 30,
    energi: 1,
    isEnabled: true,
  };
  
  async function handler(m, { sock }) {
    const prompt = m.args.join(" ");
    if (!prompt) {
      return m.reply(
        `[pisang] *DAFZZ BOT BANANA SUPER*\n\n` +
          `> Edit gambar dengan AI\n\n` +
          `\`Contoh: ${m.prefix}dinomdbanana make it anime style\`\n\n` +
          `> Reply atau kirim gambar dengan caption`,
      );
    }
  
    const isImage = m.isImage || (m.quoted && m.quoted.isImage);
    if (!isImage) {
      return m.reply(
        `[pisang] *ɴᴀɴᴏ ʙᴀɴᴀɴᴀ*\n\n> Reply atau kirim gambar dengan caption`,
      );
    }
  
    m.react("[jam]");
  
    try {
      let mediaBuffer;
      if (m.isImage && m.download) {
        mediaBuffer = await m.download();
      } else if (m.quoted && m.quoted.isImage && m.quoted.download) {
        mediaBuffer = await m.quoted.download();
      }
  
      if (!mediaBuffer || !Buffer.isBuffer(mediaBuffer)) {
        m.react("✕");
        return m.reply(`✕ *ɢᴀɢᴀʟ*\n\n> Gagal mengunduh gambar`);
      }
  
      const resultBuffer = await live3d(mediaBuffer, prompt).then(
        (res) => res.image,
      );
  
      m.react("✓");
  
      await sock.sendMedia(m.chat, resultBuffer, null, m, {
        type: "image",
      });
    } catch (error) { globalThis.__dinomdCatch?.(error);
      console.log(error);
      m.react("✕");
      m.reply(`[hoki] *Waduhh, sepertinya ini ada kendala*
  Silahkan coba lagi nanti, dimohon jangan spam`);
    }
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
