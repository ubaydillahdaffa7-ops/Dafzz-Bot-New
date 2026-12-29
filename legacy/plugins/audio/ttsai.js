// tts/ttsai — satu file: metadata + kode fitur (gabungan dari engine7/plugins/tts/ttsai.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "tts",
  "command": [
    "tts"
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
  const FEATURE_CREDIT = "Fitur By: DAFZZ BOT\nFitur SC Bot DAFZZ BOT [owner]";

  const fetch = __vxDef(require("node-fetch"));

  const LANGUAGES = {
    id: { name: "Indonesia", code: "id" },
    ja: { name: "Jepang", code: "ja" },
    en: { name: "Inggris", code: "en" },
    ko: { name: "Korea", code: "ko" },
    "zh-cn": { name: "Mandarin (China)", code: "zh-CN" },
    "zh-tw": { name: "Mandarin (Taiwan)", code: "zh-TW" },
    fr: { name: "Prancis", code: "fr" },
    de: { name: "Jerman", code: "de" },
    es: { name: "Spanyol", code: "es" },
    pt: { name: "Portugis", code: "pt" },
    ru: { name: "Rusia", code: "ru" },
    ar: { name: "Arab", code: "ar" },
    th: { name: "Thailand", code: "th" },
    vi: { name: "Vietnam", code: "vi" },
    it: { name: "Italia", code: "it" }
  };

  const pluginConfig = {
    name: "tts", alias: [], category: "tts",
    description: "Text-to-speech Google dengan pilihan bahasa",
    usage: ".tts [kode_bahasa] <teks>",
    example: ".tts ja Konnichiwa!",
    isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
    cooldown: 3, energi: 1, isEnabled: true
  };

  function getHelp(prefix, command) {
    const cmd = prefix + (command || "tts");
    return (
      "`⌜ ᴛᴇxᴛ ᴛᴏ ꜱᴘᴇᴇᴄʜ — ɢᴏᴏɢʟᴇ ⌟`\n\n" +
      "Ubah teks menjadi audio menggunakan pengucapan bahasa Google TTS.\n" +
      "Jika kode bahasa tidak ditulis, bot otomatis memakai bahasa Indonesia.\n\n" +
      "> `⌜ ᴘᴇɴɢɢᴜɴᴀᴀɴ ⌟`\n" +
      "> " + cmd + " <teks>\n" +
      "> " + cmd + " <kode_bahasa> <teks>\n\n" +
      "> `⌜ ᴄᴏɴᴛᴏʜ ⌟`\n" +
      "> " + cmd + " Halo, apa kabar?\n" +
      "> " + cmd + " ja Konnichiwa, ogenki desu ka?\n" +
      "> " + cmd + " en Hello, how are you?\n" +
      "> " + cmd + " ko Annyeonghaseyo!\n\n" +
      "> `⌜ ᴋᴏᴅᴇ ʙᴀʜᴀꜱᴀ ⌟`\n" +
      "> id = Indonesia\n" +
      "> ja = Jepang\n" +
      "> en = Inggris\n" +
      "> ko = Korea\n" +
      "> zh-cn = Mandarin (China)\n" +
      "> zh-tw = Mandarin (Taiwan)\n" +
      "> fr = Prancis\n" +
      "> de = Jerman\n" +
      "> es = Spanyol\n" +
      "> pt = Portugis\n" +
      "> ru = Rusia\n" +
      "> ar = Arab\n" +
      "> th = Thailand\n" +
      "> vi = Vietnam\n" +
      "> it = Italia\n\n" +
      "> ◦ ᴄᴀᴛᴀᴛᴀɴ : kode bahasa mengubah bahasa dan pengucapan, bukan memilih karakter atau meniru suara orang tertentu."
    );
  }

  async function handler(m, { sock, text, prefix, command }) {
    const conn = sock || m.conn;
    const usedPrefix = prefix || m.prefix || ".";
    const input = String(text || "").trim();
    if (!input) return m.reply(getHelp(usedPrefix, command));

    const firstSpace = input.search(/\s/);
    const firstToken = firstSpace === -1 ? input : input.slice(0, firstSpace);
    const requestedLanguage = LANGUAGES[firstToken.toLowerCase()];
    const language = requestedLanguage || LANGUAGES.id;
    const message = requestedLanguage ? input.slice(firstSpace).trim() : input;
    if (!message) return m.reply(getHelp(usedPrefix, command));
    if (message.length > 200) return m.reply("✕ Teks maksimal 200 karakter untuk satu proses TTS.");

    await m.react?.("[wait]");
    try {
      const url = "https://translate.google.com/translate_tts?" + new URLSearchParams({
        ie: "UTF-8", client: "tw-ob", tl: language.code, q: message
      }).toString();
      const response = await fetch(url, {
        timeout: 30000,
        headers: { "User-Agent": "Mozilla/5.0", "Referer": "https://translate.google.com/" }
      });
      if (!response.ok) throw new Error("Google TTS HTTP " + response.status);
      const contentType = response.headers?.get?.("content-type") || "";
      if (contentType && !contentType.toLowerCase().includes("audio")) {
        throw new Error("Google TTS mengirim respons non-audio (" + contentType + ").");
      }
      const audio = Buffer.from(await response.arrayBuffer());
      if (!audio.length) throw new Error("Google TTS mengirim audio kosong.");
      await conn.sendMessage(m.chat, { audio, mimetype: "audio/mpeg", ptt: false }, { quoted: m });
      await m.react?.("✓");
    } catch (error) {
      console.error("[ttsvoice] Error:", error);
      await m.react?.("✕");
      return m.reply("✕ TTS gagal: " + String(error.message || error).slice(0, 180));
    }
  }

  Object.defineProperty(__vxExports, "FEATURE_CREDIT", { enumerable: true, get: () => FEATURE_CREDIT });
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
