// ai/dinomd-ai — satu file: metadata + kode fitur (gabungan dari engine3/plugins/ai/dinomd-ai.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "dino-ai",
  "command": [
    "dino-ai",
    "dinomdai",
    "DAFZZ BOT"
  ],
  "category": "ai",
  "desc": "Chat dengan DAFZZ BOT — Asisten bot cerdas",
  "usage": ".dino-ai <pertanyaan>",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 10,
  "energi": 2,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/ai").split('\\').join('/')
module.exports = __vx.plugin("ai/dinomd-ai", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/dinomd-ai.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const { UnlimitedAI } = require("../../lib/ext/src/scraper/unlimitedai.js");
  const te = __vxDef(require("../../lib/ext/src/lib/dinomd-error.js"));
  
  const pluginConfig = {
    name: "dino-ai",
    alias: ["dinoai"],
    category: "ai",
    description: "Chat dengan DAFZZ BOT — Asisten bot cerdas",
    usage: ".dino-ai <pertanyaan>",
    example: ".dino-ai Apa itu Node.js?",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 10,
    energi: 2,
    isEnabled: true,
  };
  
  async function handler(m, { sock }) {
    const text = m.args.join(" ");
    if (!text) {
      return m.reply(
        `[bot] *DAFZZ BOT*\n\n` +
          `> Asisten cerdas siap membantu\n\n` +
          `*PENGGUNAAN:*\n` +
          `> *${m.prefix}dinomd-ai <pertanyaan>*\n\n` +
          `*CONTOH:*\n` +
          `> *${m.prefix}dinomd-ai Apa itu Node.js?*`
      );
    }
  
    await m.react("[jam]");
  
    try {
      const result = await UnlimitedAI(text, "dino-ai");
  
      if (!result.status) {
        await m.react("[nuklir]");
        return m.reply(`✕ *DAFZZ BOT Error*\n\n> ${result.error || "Gagal mendapatkan respons"}`);
      }
  
      await m.react("✓");
      const reply = result.answer;
      await m.reply(reply.length > 4096 ? reply.slice(0, 4096) + "..." : reply);
    } catch (e) { globalThis.__dinomdCatch?.(e);
      console.error(e);
      await m.react("[nuklir]");
      m.reply(te(m.prefix, m.command, m.pushName));
    }
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
