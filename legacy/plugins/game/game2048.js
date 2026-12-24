// game/game2048 — HTML game dikirim melalui AIRich seperti game HTML lainnya.
const __vx = require("../../lib/adapter/e4.js")
const __meta = {
  "name": "game2048",
  "command": ["2048"],
  "category": "game",
  "display": [".2048 🔢"],
  "desc": "2048 HTML Puzzle",
  "usage": ".2048",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "cooldown": 5,
  "energi": 0,
  "needs": { "apikeys": [], "scrapers": [], "assets": [] }
}
const __vdir = require("path").join(__dirname, "../../lib/ext/plugins/game").split("\\\\").join("/")
module.exports = __vx.plugin("game/game2048", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/game2048.js"
  const __vxExports = {};
  const { AIRich } = require("../../lib/MessageBuilder.js");
  const fs = require("fs");
  const path = require("path");
  const pluginConfig = {
    name: "game2048",
    alias: [],
    category: "game",
    description: "2048 HTML Puzzle",
    usage: ".2048",
    example: ".2048",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    skipRegistration: true,
    cooldown: 5,
    energi: 0,
    isEnabled: true
  };

  async function handler(m, { sock }) {
    if (!m?.chat || !sock) return;
    try {
      const htmlPath = path.join(process.cwd(), "legacy/source/html/2048.html");
      if (!fs.existsSync(htmlPath)) throw new Error("File HTML tidak ditemukan: " + htmlPath);
      const html = fs.readFileSync(htmlPath, "utf8");
      const aiRich = new AIRich(sock).addSection(
        AIRich.newLayout("Single", {
          __typename: "GenAIaeacdsnwHtmlPrimitive",
          payload: html,
          trusted_sources: []
        })
      );
      await aiRich.send(m.chat, { quoted: m });
      try { await m.react("[game]"); } catch {}
      return { handled: true };
    } catch (error) {
      console.error("[GAME2048] Error:", error);
      try { await m.react("✕"); } catch {}
      return m.reply("✕ *Gagal menjalankan 2048*\n\n> " + error.message);
    }
  }

  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports;
})
