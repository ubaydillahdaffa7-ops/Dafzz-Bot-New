// sticker/animebrat — satu file: metadata + kode fitur (gabungan dari engine3/plugins/sticker/animebrat.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "bratanime",
  "command": ["animebrat"],
  "category": "sticker",
  "desc": "Membuat sticker brat",
  "usage": ".animebrat <text>",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 10,
  "energi": 1,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/sticker").split('\\').join('/')
module.exports = __vx.plugin("sticker/animebrat", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/animebrat.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const axios = __vxDef(require("axios"));
  const config = __vxDef(require("../../lib/ext/config.e3.js"));
  const { f } = require("../../lib/ext/src/lib/dinomd-http.js");
  const te = __vxDef(require("../../lib/ext/src/lib/dinomd-error.js"));
  const pluginConfig = {
      name: 'bratanime',
      alias: ['animebrat'],
      category: 'sticker',
      description: 'Membuat sticker brat',
      usage: '.animebrat <text>',
      example: '.animebrat Hai semua',
      isOwner: false,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 10,
      energi: 1,
      isEnabled: true
  }
  
  async function handler(m, { sock }) {
      const text = m.args.join(' ')
      if (!text) {
          return m.reply(`[img] *ʙʀᴀᴛ ᴀɴɪᴍᴇ sᴛɪᴄᴋᴇʀ*\n\n> Masukkan teks\n\n\`Contoh: ${m.prefix}animebrat Hai semua\``)
      }
      
      m.react('[jam]')
      
      try {
          const encodedText = encodeURIComponent(text)
          const endpoints = [
              {
                  name: 'NexRay',
                  url: `https://api.nexray.web.id/maker/bratanime?text=${encodedText}`
              },
              {
                  name: 'TheresaV',
                  url: `https://api.theresav.biz.id/maker/bratanime?text=${encodedText}&apikey=JpLZ3`
              }
          ]

          let stickerBuffer = null
          const endpointErrors = []

          for (const endpoint of endpoints) {
              try {
                  const response = await axios.get(endpoint.url, {
                      responseType: 'arraybuffer',
                      timeout: 20000,
                      maxContentLength: 15 * 1024 * 1024,
                      validateStatus: (status) => status >= 200 && status < 300
                  })
                  const contentType = String(response.headers?.['content-type'] || '').toLowerCase()
                  const buffer = Buffer.from(response.data || [])
                  if (!buffer.length || (contentType && !contentType.includes('image'))) {
                      throw new Error(`Respons bukan gambar (content-type: ${contentType || 'tidak diketahui'})`)
                  }
                  stickerBuffer = buffer
                  break
              } catch (endpointError) {
                  endpointErrors.push(`${endpoint.name}: ${endpointError.response?.status || endpointError.code || endpointError.message}`)
                  console.warn('[animebrat] Endpoint gagal:', endpointErrors[endpointErrors.length - 1])
              }
          }

          if (!stickerBuffer) {
              throw new Error(`Semua layanan Brat Anime gagal. ${endpointErrors.join(' | ')}`)
          }

          await sock.sendImageAsSticker(m.chat, stickerBuffer, m, {
              packname: config.sticker.packname,
              author: config.sticker.author
          })
          m.react('✓')
      } catch (error) { globalThis.__dinomdCatch?.(error);
          console.error('[animebrat] Gagal membuat stiker:', error)
          m.react('[nuklir]')
          return m.reply(`Gagal membuat stiker Anime Brat. ${String(error.message || 'Layanan tidak merespons').slice(0, 220)}`)
      }
  }
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
