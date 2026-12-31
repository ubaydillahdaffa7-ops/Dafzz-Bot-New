// anime/autoanimewinbu — satu file: metadata + kode fitur (gabungan dari engine7/plugins/anime/autoanimewinbu.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "autoanimewinbu",
  "command": ["aaw","autoanime"],
  "category": "anime",
  "desc": "Auto upload ongoing anime & donghua dari winbu.net (720p Pixeldrain)",
  "usage": ".autoanimewinbu <start|stop|status|cek|list|reset|addgrup|delgrup>",
  "owner": true,
  "group": false,
  "private": false,
  "premium": false,
  "cooldown": 10,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/anime").split('\\').join('/')
module.exports = __vx.plugin("anime/autoanimewinbu", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/autoanimewinbu.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const { loadSent, saveSent, loadState, saveState, getOngoingAnimeList, startAutoCheck, stopAutoCheck, runCheck, isRunning } = require("../../lib/ext/src/lib/dinomd-auto-anime.js");
  const config = __vxDef(require("../../lib/ext/config.e7.js"));
  const te = __vxDef(require("../../lib/ext/src/lib/dinomd-error.e7.js"));
  const pluginConfig = {
      name: 'autoanimewinbu',
      alias: ['aaw', 'autoanime'],
      category: 'anime',
      description: 'Auto upload ongoing anime & donghua dari winbu.net (720p Pixeldrain)',
      usage: '.autoanimewinbu <start|stop|status|cek|list|reset|addgrup|delgrup>',
      example: '.autoanimewinbu start',
      isOwner: true,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 10,
      energi: 0,
      isEnabled: true
  }
  
  async function handler(m, { sock }) {
      const raw = String(m.text || '').trim()
      const parts = raw ? raw.split(/\s+/) : []
      const sub = String(parts.shift() || '').toLowerCase()
      const rest = parts.join(' ').trim()
      const state = loadState()
  
  
      switch (sub) {
          case 'start': {
              if (isRunning()) {
                  return m.reply(`[!] AutoAnime sudah berjalan!`)
              }
  
              const groups = state.groups || []
              if (groups.length === 0) {
                  return m.reply(
                      `✕ Belum ada grup target!\n\n` +
                      `> Tambahkan grup dulu:\n` +
                      `> \`${m.prefix}autoanimewinbu addgrup\` (di grup target)\n` +
                      `> \`${m.prefix}autoanimewinbu addgrup 120363xxx@g.us\``
                  )
              }
  
              const interval = state.interval || 5
              startAutoCheck(sock, interval)
              saveState({ ...state, enabled: true })
  
              return sock.sendMessage(m.chat, {
                  text: `✓ *ᴀᴜᴛᴏ ᴀɴɪᴍᴇ sᴛᴀʀᴛᴇᴅ*\n\n` +
                      `> [WA] Grup target: *${groups.length}*\n` +
                      `> [waktu] Interval: *${interval} menit*\n` +
                      `> [film] Filter: *Pixeldrain 720p+*\n` +
                      `> [waktu] Max age: *24 jam*\n\n` +
                      `Pengecekan pertama dimulai...`,
                  interactiveButtons: [
                      {
                          name: 'quick_reply',
                          buttonParamsJson: JSON.stringify({
                              display_text: '[grafik] Status',
                              id: `${m.prefix}autoanimewinbu status`
                          })
                      },
                      {
                          name: 'quick_reply',
                          buttonParamsJson: JSON.stringify({
                              display_text: '[stop] Stop',
                              id: `${m.prefix}autoanimewinbu stop`
                          })
                      }
                  ]
              }, { quoted: m })
          }
  
          case 'stop': {
              stopAutoCheck()
              saveState({ ...state, enabled: false })
              return m.reply(`[stop] *AutoAnime dihentikan*`)
          }
  
          case 'status': {
              const sent = loadSent()
              const running = isRunning()
              const groups = state.groups || []
  
              let txt = `[grafik] *ᴀᴜᴛᴏ ᴀɴɪᴍᴇ sᴛᴀᴛᴜs*\n\n`
              txt += `> [ulang] Status: *${running ? '[hijau] ON' : '[merah] OFF'}*\n`
              txt += `> [save] Auto-start: *${state.enabled ? 'Ya' : 'Tidak'}*\n`
              txt += `> [doc] Sudah terkirim: *${sent.size}* episode\n`
              txt += `> [waktu] Interval: *${state.interval || 5} menit*\n`
              txt += `> [WA] Grup target: *${groups.length}*\n`
  
              if (groups.length > 0) {
                  txt += `\n*Grup:*\n`
                  groups.forEach((g, i) => {
                      txt += `> ${i + 1}. \`${g}\`\n`
                  })
              }
  
              return sock.sendMessage(m.chat, { text: txt }, { quoted: m })
          }
  
          case 'cek':
          case 'check': {
              if (!isRunning()) {
                  startAutoCheck(sock, state.interval || 5)
              }
              await m.reply('[cari] Mengecek anime terbaru...')
              try {
                  await runCheck()
                  return m.reply('✓ Pengecekan selesai')
              } catch (e) {
                  m.reply(te(m.prefix, m.command, m.pushName))
              }
          }
  
          case 'list': {
              await m.reply('[TV] Mengambil daftar anime...')
              try {
                  const list = await getOngoingAnimeList()
                  if (list.length === 0) return m.reply('✕ Tidak ada anime ditemukan')
  
                  let txt = `[TV] *ᴅᴀꜰᴛᴀʀ ᴀɴɪᴍᴇ ᴛᴇʀʙᴀʀᴜ*\n\n`
                  txt += `> Total: *${list.length}* anime\n\n`
                  list.slice(0, 15).forEach((a, i) => {
                      txt += `*${i + 1}.* ${a.title}\n`
                  })
                  if (list.length > 15) txt += `\n> ...dan ${list.length - 15} lainnya`
  
                  return sock.sendMessage(m.chat, { text: txt }, { quoted: m })
              } catch (e) {
                  m.reply(te(m.prefix, m.command, m.pushName))
              }
          }
  
          case 'reset': {
              const sent = loadSent()
              const count = sent.size
              saveSent(new Set())
              return m.reply(`✓ Reset! *${count}* episode dihapus dari riwayat.\n> Semua episode bisa terkirim ulang.`)
          }
  
          case 'addgrup':
          case 'addgroup': {
              let grupId = rest
              if (!grupId && m.isGroup) grupId = m.chat
              grupId = String(grupId || '').trim().replace(/:\\d+(?=@g\\.us$)/i, '')

              if (!grupId || !/^\\d{5,20}-\\d+@g\\.us$|^\\d{5,25}@g\\.us$/i.test(grupId)) {
                  return m.reply(
                      `✕ ID grup tidak valid.\\n\\n` +
                      `Jalankan \`.aaw addgrup\` langsung di grup target,\\n` +
                      `atau gunakan \`.aaw addgrup 120363xxx@g.us\`.`
                  )
              }

              const groups = Array.isArray(state.groups) ? [...state.groups] : []
              if (groups.includes(grupId)) return m.reply('Grup tersebut sudah terdaftar sebagai target.')

              groups.push(grupId)
              if (!saveState({ ...state, groups })) {
                  return m.reply('✕ Gagal menyimpan grup target. Periksa izin tulis folder data pada server.')
              }
              return m.reply(`✓ Grup berhasil ditambahkan ke target Auto Anime.\\nID: \`\${grupId}\`\\nTotal grup: *\${groups.length}*`)
          }

          case 'delgrup':
          case 'delgroup': {
              let grupId = rest
              if (!grupId && m.isGroup) grupId = m.chat
              grupId = String(grupId || '').trim().replace(/:\\d+(?=@g\\.us$)/i, '')

              const groups = Array.isArray(state.groups) ? [...state.groups] : []
              const idx = groups.indexOf(grupId)
              if (idx === -1) return m.reply('Grup tidak ditemukan di daftar target.')

              groups.splice(idx, 1)
              if (!saveState({ ...state, groups })) {
                  return m.reply('✕ Gagal menyimpan perubahan daftar grup. Periksa izin tulis folder data.')
              }
              return m.reply(`✓ Grup \`\${grupId}\` dihapus dari target.\\nSisa: *\${groups.length}* grup`)
          }

          case 'interval': {
              const rest = (typeof args === 'string' ? args : '').replace(/^interval\s*/i, '').trim()
              const mins = parseInt(rest)
              if (!mins || mins < 1 || mins > 60) {
                  return m.reply(`✕ Interval harus 1-60 menit\n\n> Contoh: \`${m.prefix}autoanimewinbu interval 10\``)
              }
  
              saveState({ ...state, interval: mins })
  
              if (isRunning()) {
                  stopAutoCheck()
                  startAutoCheck(sock, mins)
              }
  
              return m.reply(`✓ Interval diubah ke *${mins} menit*`)
          }
  
          default: {
              const running = isRunning()
              return sock.sendMessage(m.chat, {
                  text: `[video] *ᴀᴜᴛᴏ ᴀɴɪᴍᴇ ᴡɪɴʙᴜ*\n\n` +
                      `> Status: *${running ? '[hijau] ON' : '[merah] OFF'}*\n\n` +
                      `*ᴄᴏᴍᴍᴀɴᴅs:*\n` +
                      `> \`${m.prefix}aaw start\` — Mulai auto-check\n` +
                      `> \`${m.prefix}aaw stop\` — Hentikan\n` +
                      `> \`${m.prefix}aaw status\` — Lihat status\n` +
                      `> \`${m.prefix}aaw cek\` — Manual check sekarang\n` +
                      `> \`${m.prefix}aaw list\` — Daftar anime terbaru\n` +
                      `> \`${m.prefix}aaw addgrup\` — Tambah grup target\n` +
                      `> \`${m.prefix}aaw delgrup\` — Hapus grup target\n` +
                      `> \`${m.prefix}aaw interval 10\` — Ubah interval\n` +
                      `> \`${m.prefix}aaw reset\` — Reset riwayat terkirim`,
                  interactiveButtons: [
                      {
                          name: 'quick_reply',
                          buttonParamsJson: JSON.stringify({
                              display_text: running ? '[stop] Stop' : '|> Start',
                              id: `${m.prefix}autoanimewinbu ${running ? 'stop' : 'start'}`
                          })
                      },
                      {
                          name: 'quick_reply',
                          buttonParamsJson: JSON.stringify({
                              display_text: '[grafik] Status',
                              id: `${m.prefix}autoanimewinbu status`
                          })
                      }
                  ]
              }, { quoted: m })
          }
      }
  }
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
