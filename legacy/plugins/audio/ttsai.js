// tts/ttsai — satu file: metadata + kode fitur (gabungan dari engine7/plugins/tts/ttsai.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "ttsvoice",
  "command": [
    "ttsvoice"
  ],
  "category": "audio",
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
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/tts").split('\\').join('/')
module.exports = __vx.plugin("tts/ttsai", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/ttsai.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const FEATURE_CREDIT = "Fitur By: DAFZZ BOT\\nFitur SC Bot DAFZZ BOT [owner]";

  const fetch = __vxDef(require("node-fetch"));

  const pluginConfig = {
    name: "ttsvoice",
    alias: [],
    category: "tts",
    description: "Text-to-speech bahasa Indonesia dengan suara standar",
    usage: ".ttsvoice <teks>",
    example: ".ttsvoice Halo, apa kabar hari ini?",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 3,
    energi: 1,
    isEnabled: true,
  };

  async function handler(m, { sock, text, prefix, command }) {
    const conn = sock || m.conn;
    const usedPrefix = prefix || m.prefix || ".";
    const message = String(text || "").trim();

    if (!message) {
      return m.reply(
        `[mic] *ᴛᴇxᴛ ᴛᴏ sᴘᴇᴇᴄʜ*\\n\\n` +
        `> Gunakan: ${usedPrefix}${command || "ttsvoice"} <teks>\\n\\n` +
        `> Contoh: ${usedPrefix}${command || "ttsvoice"} Halo, apa kabar hari ini?`
      );
    }

    if (message.length > 200) {
      return m.reply("✕ Teks maksimal 200 karakter untuk satu proses TTS.");
    }

    await m.react?.("[wait]");
    try {
      const url = "https://translate.google.com/translate_tts?" +
        new URLSearchParams({
          ie: "UTF-8",
          client: "tw-ob",
          tl: "id",
          q: message
        }).toString();

      const response = await fetch(url, {
        timeout: 30000,
        headers: {
          "User-Agent": "Mozilla/5.0",
          "Referer": "https://translate.google.com/"
        }
      });

      if (!response.ok) {
        throw new Error(`Google TTS HTTP ${response.status}`);
      }

      const contentType = response.headers?.get?.("content-type") || "";
      if (contentType && !contentType.toLowerCase().includes("audio")) {
        throw new Error(`Google TTS mengirim respons non-audio (${contentType}).`);
      }

      const audio = Buffer.from(await response.arrayBuffer());
      if (!audio.length) throw new Error("Google TTS mengirim audio kosong.");

      await conn.sendMessage(m.chat, {
        audio,
        mimetype: "audio/mpeg",
        ptt: false
      }, { quoted: m });

      await m.react?.("✓");
    } catch (error) {
      console.error("[ttsvoice] Error:", error);
      await m.react?.("✕");
      return m.reply(`✕ TTS gagal: ${String(error.message || error).slice(0, 180)}`);
    }
  }

  Object.defineProperty(__vxExports, "FEATURE_CREDIT", { enumerable: true, get: () => FEATURE_CREDIT });
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
