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

      let responseData;
      try {
        const apiUrl = new URL("https://api.truescrape.com/v1/tiktok/user-videos");
        apiUrl.searchParams.set("handle", query);
        // Jangan gunakan cache panjang: mediaUrls TikTok berupa signed CDN URL
        // yang dapat kedaluwarsa meskipun metadata video masih valid.
        // Tanpa cache_max_age, TrueScrape mengambil data terbaru.

        const apiResponse = await fetch(apiUrl, {
          headers: { "x-api-key": apiKey },
          signal: AbortSignal.timeout(30000),
        });
        const responseText = await apiResponse.text();
        try {
          responseData = JSON.parse(responseText);
        } catch {
          responseData = { message: responseText.slice(0, 240) };
        }

        if (!apiResponse.ok) {
          const status = apiResponse.status;
          const detail = responseData?.message || responseData?.error || responseData;
          console.error("[asupantiktok] TrueScrape request failed:", {
            status,
            handle: query,
            message: typeof detail === "string" ? detail.slice(0, 240) : JSON.stringify(detail).slice(0, 240),
          });
          m.react("✕");
          if (status === 401 || status === 403) return m.reply("API key TrueScrape ditolak. Periksa key di .env.");
          if (status === 429) return m.reply("Batas penggunaan TrueScrape tercapai. Coba lagi nanti.");
          return m.reply(`TrueScrape membalas HTTP ${status}. Periksa log Termux untuk detail.`);
        }
      } catch (error) {
        console.error("[asupantiktok] TrueScrape request failed:", {
          status: null,
          handle: query,
          code: error.name || error.code || null,
          message: String(error.message || "Unknown error").slice(0, 240),
        });
        m.react("✕");
        return m.reply(`Koneksi ke TrueScrape gagal (${error.name || error.code || "NETWORK_ERROR"}). Periksa koneksi dan log Termux.`);
      }

      const items = responseData?.success === false ? [] : responseData?.data?.items;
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
      const videoLink = typeof video.url === "string" && /^https:\/\/(www\.)?tiktok\.com\//i.test(video.url)
        ? video.url
        : "https://www.tiktok.com/@" + (video.authorHandle || query);
      const buildVideoCaption = (problem = "") => [
        "╭───「 ᴛɪᴋᴛᴏᴋ ᴠɪᴅᴇᴏ 」───╮",
        "│",
        "│  ◈ ᴀᴋᴜɴ ᴛɪᴋᴛᴏᴋ :",
        "│     @" + (video.authorHandle || query),
        "│",
        "│  ◈ ʟɪɴᴋ ᴠɪᴅᴇᴏ :",
        "│     " + videoLink,
        "│",
        "│  ◈ ʙɪᴏ ᴠɪᴅᴇᴏ :",
        "│     " + String(caption).replace(/\s+/g, " ").slice(0, 500),
        ...(problem ? [
          "│",
          "│  ◈ ꜱᴛᴀᴛᴜꜱ :",
          "│     Video ditemukan, tapi gagal dikirim",
          "│     karena TikTok menolak unduhan",
          "│     (HTTP 403).",
          "│",
          "│  ◈ ᴄᴀʀᴀ ᴍᴇɴɢᴜɴᴅᴜʜ :",
          "│     Coba lagi pakai perintah .tiktok",
          "│",
          "│  ◈ ᴄᴏɴᴛᴏʜ :",
          "│     .tiktok " + videoLink,
        ] : []),
        "│",
        "╰──────────────────────╯",
      ].join("\n");

      try {
        // Unduh media dengan batas ukuran agar penggunaan RAM tetap terkendali.
        const maxVideoBytes = 50 * 1024 * 1024;
        const downloadVideo = async (mediaUrl) => {
          const mediaResponse = await fetch(mediaUrl, {
            headers: {
              "user-agent": "Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36",
              "referer": "https://www.tiktok.com/",
              "accept": "video/mp4,video/*;q=0.9,*/*;q=0.8",
            },
            signal: AbortSignal.timeout(60000),
          });
          if (!mediaResponse.ok) throw new Error(`TikTok CDN HTTP ${mediaResponse.status}`);
          const contentLength = Number(mediaResponse.headers.get("content-length") || 0);
          if (contentLength > maxVideoBytes) {
            throw new Error(`Ukuran video terlalu besar (${Math.ceil(contentLength / 1024 / 1024)} MB)`);
          }
          const buffer = Buffer.from(await mediaResponse.arrayBuffer());
          if (!buffer.length) throw new Error("TikTok CDN mengirim video kosong");
          if (buffer.length > maxVideoBytes) {
            throw new Error(`Ukuran video melebihi batas 50 MB (${Math.ceil(buffer.length / 1024 / 1024)} MB)`);
          }
          return buffer;
        };

        let videoBuffer;
        try {
          videoBuffer = await downloadVideo(video.mediaUrls[0]);
        } catch (downloadError) {
          // On 403, ask TrueScrape for fresh metadata for this exact public post.
          // This is one additional API call (normally 1 credit); it does not bypass TikTok access controls.
          const isTikTok403 = /^TikTok CDN HTTP 403$/.test(String(downloadError.message || ""));
          let refreshedMediaUrl = null;
          const postUrl = video.url;
          let validPostUrl = false;
          try {
            const parsedPostUrl = new URL(postUrl);
            validPostUrl = ["www.tiktok.com", "m.tiktok.com", "tiktok.com"].includes(parsedPostUrl.hostname) && parsedPostUrl.pathname.includes("/video/");
          } catch {}

          if (isTikTok403 && validPostUrl) {
            try {
              const detailApiUrl = new URL("https://api.truescrape.com/v1/tiktok/video");
              detailApiUrl.searchParams.set("url", postUrl);
              const detailResponse = await fetch(detailApiUrl, {
                headers: { "x-api-key": apiKey },
                signal: AbortSignal.timeout(30000),
              });
              const detailData = await detailResponse.json().catch(() => null);
              const refreshedUrls = detailData?.success !== false ? detailData?.data?.mediaUrls : null;
              refreshedMediaUrl = Array.isArray(refreshedUrls)
                ? refreshedUrls.find((url) => typeof url === "string" && /^https:\/\//i.test(url))
                : null;
              console.info("[asupantiktok] CDN URL refresh:", {
                status: detailResponse.status,
                hasFreshMediaUrl: Boolean(refreshedMediaUrl),
              });
            } catch (refreshError) {
              console.warn("[asupantiktok] CDN URL refresh failed:", {
                code: refreshError.code || refreshError.name || null,
                message: String(refreshError.message || "Unknown error").slice(0, 120),
              });
            }
          }

          if (refreshedMediaUrl) {
            // Retry once with the newly returned URL; if TikTok still returns 403, use link fallback.
            videoBuffer = await downloadVideo(refreshedMediaUrl);
          } else {
            throw downloadError;
          }
        }

        await sock.sendMessage(m.chat, {
          video: videoBuffer,
          mimetype: "video/mp4",
          caption: buildVideoCaption(),
          contextInfo: saluranCtx(),
        }, { quoted: m });
        m.react("✓");
      } catch (error) {
        const errorMessage = String(error.message || "Unknown error");
        console.error("[asupantiktok] Media download/send failed:", {
          code: error.code || null,
          stage: errorMessage.startsWith("TikTok CDN HTTP ") ? "tiktok-cdn-download" : "whatsapp-send-or-media",
          status: errorMessage.match(/TikTok CDN HTTP (\d{3})/)?.[1] || null,
          message: errorMessage.slice(0, 180),
        });

        // If TikTok rejects direct CDN access, send the public post link instead.
        if (/TikTok CDN HTTP 403/.test(errorMessage) && /^https:\/\/www\.tiktok\.com\//i.test(video.url || "")) {
          try {
            await sock.sendMessage(m.chat, {
              text: buildVideoCaption("HTTP 403"),
              contextInfo: saluranCtx(),
            }, { quoted: m });
            m.react("✓");
            return;
          } catch (fallbackError) {
            console.error("[asupantiktok] TikTok link fallback failed:", {
              code: fallbackError.code || null,
              message: String(fallbackError.message || "Unknown error").slice(0, 180),
            });
          }
        }

        m.react("✕");
        return m.reply("Video ditemukan, tetapi gagal dilampirkan. Coba unduh manual dengan perintah:\n.tiktok " + videoLink);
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
