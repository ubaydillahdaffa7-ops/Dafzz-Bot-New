// asupan/asupantiktok — satu file: metadata + kode fitur (gabungan dari engine3/plugins/asupan/asupantiktok.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "asupantiktok",
  "command": [
    "asupantiktok",
    "tiktokasupan",
    "ttasupan"
  ],
  "category": "asupan",
  "desc": "Video TikTok dari username random atau spesifik",
  "usage": ".asupantiktok [username]",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 15,
  "energi": 2,
  "needs": {
    "apikeys": ["truescrape"],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/asupan").split('\\').join('/')
module.exports = __vx.plugin("asupan/asupantiktok", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/asupantiktok.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const axios = __vxDef(require("axios"));
  const { saluranCtx } = require("../../lib/ext/src/lib/dinomd-context.js");
  const pluginConfig = {
    name: "asupantiktok",
    alias: ["tiktokasupan", "ttasupan"],
    category: "asupan",
    description: "Video TikTok dari username random atau spesifik",
    usage: ".asupantiktok [username]",
    example: ".asupantiktok natajadeh",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 15,
    energi: 2,
    isEnabled: true,
  };
  
  const usernames = [
    "natajadeh",
    "aletaanovianda",
    "faisafch",
    "0rbby",
    "cindyanastt",
    "awaa.an",
    "nadineabgail",
    "ciloqciliq",
    "carluskiey",
    "wuxiaturuxia",
    "joomblo",
    "hxszys",
    "indomeysleramu",
    "anindthrc",
    "m1cel",
    "chrislin.chrislin",
    "brocolee__",
    "dxzdaa",
    "toodlesprunky",
    "wasawho",
    "paphricia",
    "queenzlyjlita",
    "apol1yon",
    "eliceannabella",
    "aintyrbaby",
    "christychriselle",
    "natalienovita",
    "glennvmi",
    "_rgtaaa",
    "felicialrnz",
    "zahraazzhri",
    "mdy.li",
    "jeyiiiii_",
    "bbytiffs",
    "irenefennn",
    "mellyllyyy",
    "xsta_xstar",
    "n0_0ella",
    "kutubuku6690",
    "cesiann",
    "gaby.rosse",
    "charrvm_",
    "bilacml04",
    "whosyoraa",
    "ishaangelica",
    "heresthekei",
    "gemoy.douyin",
    "nathasyaest",
    "jasmine.mat",
    "akuallyaa",
    "meycoco22",
    "baby_sya66",
    "knzymyln__",
    "rin.channn",
    "audicamy",
    "franzeskaedelyn",
    "shiraishi.ito",
    "itsceceh",
    "senpai_cj7",
  ];
  
  async function handler(m, { sock, args = [], text = "" }) {
    const rawQuery = (Array.isArray(args) ? args.join(" ") : String(text || "")).trim();
    const rawHandle = rawQuery || usernames[Math.floor(Math.random() * usernames.length)];
    const query = rawHandle
      .replace(/^@/, "")
      .split("tiktok.com/@").pop()
      .split(/[/?\s]/)[0];

    if (!query) return m.reply("Masukkan username TikTok yang valid.");
    m.react("[jam]");

    try {
      const apiKey = process.env.TRUESCRAPE_API_KEY;
      if (!apiKey) {
        m.react("✕");
        return m.reply("API key TrueScrape belum dikonfigurasi. Isi TRUESCRAPE_API_KEY di file .env lalu restart bot.");
      }

      let response;
      try {
        response = await axios.get("https://api.truescrape.com/v1/tiktok/user-videos", {
          params: { handle: query, cache_max_age: "7d" },
          headers: { "x-api-key": apiKey },
          timeout: 30000,
        });
      } catch (error) {
        const status = error.response?.status;
        const apiMessage = error.response?.data?.message || error.response?.data?.error;
        console.error("[asupantiktok] TrueScrape request failed:", {
          status: status || null,
          code: error.code || null,
          message: String(apiMessage || error.message || "Unknown error").slice(0, 240),
        });
        m.react("✕");
        if (status === 401 || status === 403) return m.reply("API key TrueScrape ditolak. Periksa key di .env.");
        if (status === 429) return m.reply("Batas penggunaan TrueScrape tercapai. Coba lagi nanti.");
        if (status) return m.reply(`TrueScrape membalas HTTP ${status}. Periksa log Termux untuk detail.`);
        return m.reply(`Koneksi ke TrueScrape gagal (${error.code || "NETWORK_ERROR"}). Periksa koneksi dan log Termux.`);
      }

      const items = response.data?.success === false ? [] : response.data?.data?.items;
      const videos = Array.isArray(items)
        ? items.filter((item) =>
            item?.type === "video" &&
            Array.isArray(item.mediaUrls) &&
            typeof item.mediaUrls[0] === "string" &&
            /^https?:\/\//i.test(item.mediaUrls[0].trim())
          )
        : [];

      if (!videos.length) {
        m.react("✕");
        return m.reply(`[bendera] *Video Tidak Ditemukan*\n\n> Username: @${query}\n> Akun mungkin tidak memiliki video publik.`);
      }

      const video = videos[Math.floor(Math.random() * videos.length)];
      const caption = video.text || video.title || `Video TikTok @${video.authorHandle || query}`;

      try {
        await sock.sendMedia(m.chat, video.mediaUrls[0], caption, m, {
          type: "video",
          contextInfo: saluranCtx(),
        });
        m.react("✓");
      } catch (error) {
        console.error("[asupantiktok] WhatsApp media send failed:", {
          code: error.code || null,
          message: String(error.message || "Unknown error").slice(0, 240),
        });
        m.react("✕");
        return m.reply("Video berhasil ditemukan dari TrueScrape, tetapi gagal dikirim oleh WhatsApp. Periksa log Termux.");
      }
    } catch (error) {
      console.error("[asupantiktok] unexpected handler error:", {
        code: error.code || null,
        message: String(error.message || "Unknown error").slice(0, 240),
      });
      m.react("✕");
      return m.reply("Terjadi error internal pada fitur asupan TikTok. Periksa log Termux.");
    }
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
