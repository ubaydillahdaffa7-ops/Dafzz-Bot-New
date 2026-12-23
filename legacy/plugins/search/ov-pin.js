// search/pin — pencarian foto melalui Pexafy API
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "pin",
  "command": ["pinsearch", "pinterestsearch", "pins"],
  "category": "search",
  "desc": "Cari gambar dan kirim langsung ke WhatsApp",
  "usage": ".pinsearch <query>",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 10,
  "energi": 1,
  "needs": { "apikeys": [], "scrapers": [], "assets": [] },
  "override": true
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/search").split('\\\\').join('/')
module.exports = __vx.plugin("search/pin", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/pin.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m)
  const __vxExports = {}
  const { generateWAMessage, generateWAMessageFromContent, jidNormalizedUser } = require("../../lib/baileys-compat.mjs")
  const axios = __vxDef(require("axios"))
  const crypto = __vxDef(require("crypto"))
  const te = __vxDef(require("../../lib/ext/src/lib/dinomd-error.js"))

  const pluginConfig = {
    name: "pin",
    alias: ["pinsearch", "pinterestsearch", "pins"],
    category: "search",
    description: "Cari foto dan kirim langsung ke WhatsApp melalui Pexafy",
    usage: ".pinsearch <query>",
    example: ".pinsearch presiden",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 10,
    energi: 1,
    isEnabled: true,
  }

  const SEARCH_URL = "https://api.pexafy.com/api/v1/search/photos"
  const MAX_IMAGES = 10
  const MAX_IMAGE_BYTES = 12 * 1024 * 1024

  async function handler(m, { sock }) {
    const query = m.text?.trim()
    if (!query) {
      return m.reply(
        `[cari] *ᴘʜᴏᴛᴏ sᴇᴀʀᴄʜ*

> Contoh:
\`\${m.prefix}pinsearch presiden\``,
      )
    }

    const apiKey = process.env.PEXAFY_API_KEY?.trim()
    if (!apiKey) {
      return m.reply("✕ API key Pexafy belum diatur. Tambahkan PEXAFY_API_KEY di file .env lalu restart bot.")
    }

    m.react("⌛")
    try {
      const response = await axios.get(SEARCH_URL, {
        params: {
          q: query,
          per_page: MAX_IMAGES,
          fields: "photo_id,urls,source,photographer_full_name,alt_description",
        },
        headers: { "x-api-key": apiKey, Accept: "application/json" },
        timeout: 20000,
      })

      const payload = response.data
      const results = Array.isArray(payload?.data) ? payload.data : []
      if (!payload?.success || results.length === 0) {
        m.react("✕")
        return m.reply(`✕ Tidak ditemukan foto untuk: *${query}*`)
      }

      const mediaList = []
      for (const item of results.slice(0, MAX_IMAGES)) {
        const imageUrl =
          item?.urls?.regular ||
          item?.urls?.large ||
          item?.urls?.full ||
          item?.urls?.small ||
          item?.image_url ||
          item?.source_image_url

        if (typeof imageUrl !== "string" || !/^https:\\/\\//i.test(imageUrl)) continue

        try {
          const imgRes = await axios.get(imageUrl, {
            responseType: "arraybuffer",
            timeout: 20000,
            maxContentLength: MAX_IMAGE_BYTES,
            maxBodyLength: MAX_IMAGE_BYTES,
          })
          const contentType = String(imgRes.headers?.["content-type"] || "").toLowerCase()
          const imgBuffer = Buffer.from(imgRes.data)
          if (
            imgBuffer.length > 1000 &&
            imgBuffer.length <= MAX_IMAGE_BYTES &&
            (!contentType || contentType.startsWith("image/") || contentType.includes("octet-stream"))
          ) {
            mediaList.push({ image: imgBuffer })
          }
        } catch (downloadError) {
          console.warn("[PinSearch] Gagal mengunduh salah satu foto:", downloadError.message)
        }
      }

      if (mediaList.length === 0) {
        m.react("✕")
        return m.reply("✕ Hasil ditemukan, tetapi semua file gambar gagal diunduh. Coba kata kunci lain.")
      }

      try {
        const opener = await generateWAMessageFromContent(
          m.chat,
          {
            messageContextInfo: { messageSecret: crypto.randomBytes(32) },
            albumMessage: {
              expectedImageCount: mediaList.length,
              expectedVideoCount: 0,
            },
          },
          {
            userJid: jidNormalizedUser(sock.user.id),
            quoted: m,
            upload: sock.waUploadToServer,
          },
        )

        await sock.relayMessage(opener.key.remoteJid, opener.message, {
          messageId: opener.key.id,
        })

        for (const content of mediaList) {
          const msg = await generateWAMessage(opener.key.remoteJid, content, {
            upload: sock.waUploadToServer,
          })
          msg.message.messageContextInfo = {
            messageSecret: crypto.randomBytes(32),
            messageAssociation: {
              associationType: 1,
              parentMessageKey: opener.key,
            },
          }
          await sock.relayMessage(msg.key.remoteJid, msg.message, {
            messageId: msg.key.id,
          })
        }
      } catch (albumError) {
        console.warn("[PinSearch] Album gagal, beralih ke kirim satu per satu:", albumError.message)
        for (const content of mediaList) {
          await sock.sendMessage(m.chat, { image: content.image }, { quoted: m })
        }
      }

      m.react("✓")
    } catch (err) {
      const status = err.response?.status
      const apiMessage = err.response?.data?.error?.message || err.response?.data?.detail || err.message
      console.error("[PinSearch] Pexafy error:", status || "-", apiMessage)

      m.react("✕")
      if (status === 401 || status === 403) {
        return m.reply("✕ API key Pexafy ditolak. Periksa API key di .env.")
      }
      if (status === 429) {
        return m.reply("✕ Kuota atau batas request Pexafy sedang tercapai. Coba lagi nanti.")
      }
      return m.reply(`✕ Pencarian gambar gagal. ${status ? `API HTTP ${status}` : "Periksa koneksi internet bot"}.`)
    }
  }

  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig })
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler })
  return __vxExports
})
