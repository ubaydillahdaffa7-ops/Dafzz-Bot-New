// owner/liatgacha — satu file: metadata + kode fitur (gabungan dari engine7/plugins/owner/liatgacha.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "liatgacha",
  "command": [
    "liatgacha",
    "lihat-gacha",
    "listgacha",
    "daftargacha",
    "lg"
  ],
  "category": "owner",
  "desc": "Melihat semua karakter yang tersedia di database gacha",
  "usage": ".liat-gacha",
  "owner": true,
  "group": false,
  "private": false,
  "premium": false,
  "cooldown": 3,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/owner").split('\\').join('/')
module.exports = __vx.plugin("owner/liatgacha", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/liatgacha.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const fs = __vxDef(require("fs"));
  const path = __vxDef(require("path"));
  // plugins/owner/liat-gacha.js
  
  const pluginConfig = {
      name: 'liatgacha',
      alias: ['lihat-gacha', 'listgacha', 'daftargacha', 'lg'],
      category: 'owner',
      description: 'Melihat semua karakter yang tersedia di database gacha',
      usage: '.liat-gacha',
      example: '.liat-gacha',
      isOwner: true,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 3,
      energi: 0,
      isEnabled: true
  }
  
  const DARLING_JSON_PATH = path.join(
      process.cwd(),
      'database',
      'darling.json'
  )
  
  function getDarlingList() {
      try {
          if (!fs.existsSync(DARLING_JSON_PATH)) {
              return []
          }
  
          const data = fs.readFileSync(DARLING_JSON_PATH, 'utf-8')
  
          if (!data || data.trim() === '') {
              return []
          }
  
          const json = JSON.parse(data)
  
          if (!json || !Array.isArray(json.characters)) {
              return []
          }
  
          return json.characters
  
      } catch (err) {
          console.error('[LiatGacha] Error baca JSON:', err)
          return []
      }
  }
  
  function formatDate(dateString) {
      try {
          if (!dateString) return '-'
  
          const date = new Date(dateString)
  
          if (isNaN(date.getTime())) return '-'
  
          return date.toLocaleDateString('id-ID', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
          })
  
      } catch {
          return '-'
      }
  }
  
  async function handler(m, { args = [], prefix = '.' }) {
  
      const characters = getDarlingList()
  
      if (!characters.length) {
          return m.reply(
  `╭━━〔 [pita] *LIST GACHA DARLING* 〕━━⬣
  │
  │ ✕ *Belum ada karakter!*
  │
  │ [ide] *Cara tambah:*
  │    \`${prefix}add-gacha Nama | https://url.mp4\`
  │
  ╰━━━━━━━━━━━━━━━━━⬣`
          )
      }
  
      let totalVideos = 0
  
      for (const char of characters) {
  
          let urls = []
  
          if (Array.isArray(char.urls)) {
              urls = char.urls
          } else if (char.url) {
              urls = [char.url]
          }
  
          totalVideos += urls.length
      }
  
      let text = `╭━━〔 [pita] *LIST GACHA DARLING* 〕━━⬣
  │
  │ [grafik] *STATISTIK*
  │ ├ [group] Total Karakter: *${characters.length}*
  │ └ [video] Total Video: *${totalVideos}*
  │
  ╰━━━━━━━━━━━━━━━━━⬣
  
  `
  
      const isDetail =
          args.includes('--detail') ||
          args.includes('-d')
  
      if (isDetail) {
  
          for (let i = 0; i < characters.length; i++) {
  
              const char = characters[i]
  
              let urls = []
  
              if (Array.isArray(char.urls)) {
                  urls = char.urls
              } else if (char.url) {
                  urls = [char.url]
              }
  
              const totalVideoChar = urls.length
  
              const name = char.name || 'Tanpa Nama'
  
              const addedBy =
                  char.added_by ||
                  char.updated_by ||
                  'System'
  
              const addedAt =
                  char.added_at ||
                  char.updated_at ||
                  null
  
              const status =
                  char.updated_at
                      ? '[ulang] Updated'
                      : '✦ Added'
  
              text += `╭━━〔 ${i + 1}. <3 *${name}* 〕━━⬣
  │
  │ [video] *Jumlah Video:* ${totalVideoChar}
  │ [user] *By:* ${addedBy}
  │ [date] *${status}:* ${formatDate(addedAt)}
  │
  `
  
              if (urls.length) {
  
                  text += `│ [video] *Preview URL:*
  `
  
                  const maxPreview = Math.min(urls.length, 3)
  
                  for (let j = 0; j < maxPreview; j++) {
  
                      let urlPreview = String(urls[j])
  
                      if (urlPreview.length > 45) {
                          urlPreview =
                              urlPreview.slice(0, 42) + '...'
                      }
  
                      text += `│    ${j + 1}. ${urlPreview}
  `
                  }
  
                  if (urls.length > 3) {
                      text += `│    ... dan ${urls.length - 3} video lainnya
  `
                  }
              }
  
              text += `│
  ╰━━━━━━━━━━━━━━━━━⬣
  
  `
          }
  
      } else {
  
          text += `╭━━〔 [doc] *DAFTAR KARAKTER* 〕━━⬣
  │
  `
  
          const emojis = [
              '<3',
              '<3',
              '[bunga]',
              '[pita]',
              '✦',
              '<3',
              '[debar]',
              '<3',
              '★',
              '★'
          ]
  
          for (let i = 0; i < characters.length; i++) {
  
              const char = characters[i]
  
              let urls = []
  
              if (Array.isArray(char.urls)) {
                  urls = char.urls
              } else if (char.url) {
                  urls = [char.url]
              }
  
              const totalVideoChar = urls.length
  
              const addedBy =
                  char.added_by ||
                  char.updated_by ||
                  'System'
  
              const name = char.name || 'Tanpa Nama'
  
              const emoji =
                  emojis[i % emojis.length]
  
              text += `│ ${emoji} *${name}*
  │    ├ [video] ${totalVideoChar} video
  │    └ [user] ${addedBy}
  │
  `
          }
  
          text += `╰━━━━━━━━━━━━━━━━━⬣
  
  [ide] *Ketik* \`${prefix}liat-gacha --detail\` *untuk lihat detail lengkap*
  [ide] *Hapus karakter:* \`${prefix}del-gacha Nama\``
      }
  
      return m.reply(text)
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
