// group/groupsummary — satu file: metadata + kode fitur (gabungan dari engine1/plugins/group/groupsummary.js)
const __vx = require("../../lib/adapter/e1.js")
const __meta = {
  "name": "groupsummary",
  "command": [
    "groupsummary",
    "gsummary",
    "rekapgrup",
    "aktivitasgrup"
  ],
  "category": "group",
  "desc": "Rekap aktivitas grup 24 jam: user paling aktif, command terpopuler, total pesan",
  "usage": ".groupsummary [jam]",
  "owner": false,
  "group": true,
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
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/group").split('\\').join('/')
module.exports = __vx.plugin("group/groupsummary", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/groupsummary.js'
  const module = { exports: {} }; const exports = module.exports;
  const { getSummary } = require("../../lib/ext/src/lib/groupActivity.js")
  
  const pluginConfig = {
      name: 'groupsummary',
      alias: ['gsummary', 'rekapgrup', 'aktivitasgrup'],
      category: 'group',
      description: 'Rekap aktivitas grup 24 jam: user paling aktif, command terpopuler, total pesan',
      usage: '.groupsummary [jam]',
      example: '.groupsummary | .groupsummary 12',
      isOwner: false,
      isPremium: false,
      isGroup: true,
      isPrivate: false,
      cooldown: 10,
      energi: 0,
      isEnabled: true
  }
  
  const handler = async (m) => {
      let hours = parseInt(m.args?.[0]) || 24
      if (hours < 1) hours = 1
      if (hours > 168) hours = 168 // max 7 hari
  
      const summary = getSummary(m.chat, hours)
  
      if (summary.totalMessages === 0 && summary.totalCommands === 0) {
          return m.reply(
              `[grafik] *ɢʀᴏᴜᴘ sᴜᴍᴍᴀʀʏ*\n\n` +
              `> Belum ada aktivitas tercatat dalam ${hours} jam terakhir~ x]\n` +
              `> Coba lagi nanti setelah ada yang chat ya~ [bunga]`
          )
      }
  
      const periodLabel = hours === 24 ? '24 jam' : `${hours} jam`
  
      let txt = `[grafik] *ɢʀᴏᴜᴘ sᴜᴍᴍᴀʀʏ* (${periodLabel} terakhir)\n\n`
  
      // Ringkasan umum
      txt += `╭┈┈⬡「 [naik] *ʀɪɴɢᴋᴀsᴀɴ* 」\n`
      txt += `┃ [chat] Total pesan: *${summary.totalMessages}*\n`
      txt += `┃ [cepat] Total command: *${summary.totalCommands}*\n`
      txt += `┃ [group] User aktif: *${summary.activeUsers.length}*\n`
      txt += `╰┈┈┈┈┈┈┈┈⬡\n\n`
  
      // Top user paling aktif
      const topUsers = summary.activeUsers.slice(0, 5)
      txt += `╭┈┈⬡「 [juara] *ᴛᴏᴘ ᴜsᴇʀ ᴀᴋᴛɪꜰ* 」\n`
      topUsers.forEach((u, i) => {
          const rank = i + 1
          let icon = '◆'
          if (rank === 1) icon = '[owner]'
          else if (rank === 2) icon = '[juara]'
          else if (rank === 3) icon = '[juara]'
  
          const total = u.messages + u.commands
          txt += `┃ ${icon} @${u.jid.split('@')[0]} — *${total}* aktivitas\n`
          txt += `┃    └─ [chat] ${u.messages} pesan, [cepat] ${u.commands} command\n`
      })
      txt += `╰┈┈┈┈┈┈┈┈⬡\n\n`
  
      // Command terpopuler
      if (summary.topCommands.length) {
          const topCmds = summary.topCommands.slice(0, 5)
          txt += `╭┈┈⬡「 [populer] *ᴄᴏᴍᴍᴀɴᴅ ᴛᴇʀᴘᴏᴘᴜʟᴇʀ* 」\n`
          topCmds.forEach((c, i) => {
              txt += `┃ ${i + 1}. \`${c.cmd}\` — ${c.count}x\n`
          })
          txt += `╰┈┈┈┈┈┈┈┈⬡\n\n`
      }
  
      txt += `> ✦ Terus aktif ya~ Ai senang lihat grup ramai! <3`
  
      return m.reply(txt, { mentions: topUsers.map(u => u.jid) })
  }
  
  module.exports = {
      config: pluginConfig,
      handler,
  }
  return module.exports
})
