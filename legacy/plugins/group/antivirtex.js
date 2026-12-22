// group/antivirtex — satu file: metadata + kode fitur (gabungan dari engine7/plugins/group/antivirtex.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "antivirtex",
  "command": [
    "antivirtex",
    "antivirtexgc",
    "antivtxt",
    "antitxtv"
  ],
  "category": "group",
  "desc": "Hapus otomatis pesan yang mengandung karakter aneh/virtex di grup",
  "usage": ".antivirtex on/off",
  "owner": false,
  "group": true,
  "private": false,
  "premium": false,
  "cooldown": 3,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  },
  "admin": true
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/group").split('\\').join('/')
module.exports = __vx.plugin("group/antivirtex", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/antivirtex.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const FEATURE_CREDIT = "Fitur By: DAFZZ BOT\nFitur SC Bot DAFZZ BOT [owner]";
  
  
  const config = __vxDef(require("../../lib/ext/config.e7.js"));
  const { getDatabase } = require("../../lib/ext/src/lib/dinomd-database.e4.js");
  const pluginConfig = {
      name: 'antivirtex',
      alias: ['antivirtexgc', 'antivtxt', 'antitxtv'],
      category: 'group',
      description: 'Hapus otomatis pesan yang mengandung karakter aneh/virtex di grup',
      usage: '.antivirtex on/off',
      example: '.antivirtex on',
      isAdmin: true,
      isGroup: true,
      cooldown: 3,
      isEnabled: true
  }
  
  function isVirtex(text) {
      if (!text || typeof text !== 'string') return false

      // Unicode normal (termasuk emoji dan huruf non-Latin) tidak otomatis dianggap virtex.
      const suspiciousPatterns = [
          /[\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F\\x7F]/,
          /[\\u200B\\u200C\\u2060\\uFEFF]{3,}/,
          /(.)\\1{40,}/u,
          /.{3000,}/s,
          /\\p{M}{12,}/u
      ]

      return suspiciousPatterns.some(pattern => pattern.test(text))
  }

  async function handler(m, { sock, db }) {
      const args = m.args || []
      const mode = args[0]?.toLowerCase()
      
      const groupData = db.getGroup(m.chat) || {}
      const currentStatus = groupData.antivirtex === true
      
      if (mode === 'on') {
          if (currentStatus) {
              return m.reply(
                  `[!] *ᴀɴᴛɪᴠɪʀᴛᴇx ᴀʟʀᴇᴀᴅʏ ᴀᴄᴛɪᴠᴇ*\n\n` +
                  `> Status: *✓ ON*\n` +
                  `> Anti virtex sudah aktif di grup ini.`
              )
          }
          db.setGroup(m.chat, { antivirtex: true })
          m.react('✓')
          return m.reply(
              `✓ *ᴀɴᴛɪᴠɪʀᴛᴇx ᴀᴋᴛɪꜰ*\n\n` +
              `> Pesan yang mengandung karakter aneh/virtex akan otomatis dihapus.\n` +
              `> Gunakan \`.antivirtex off\` untuk menonaktifkan.`
          )
      }
      
      if (mode === 'off') {
          if (!currentStatus) {
              return m.reply(
                  `[!] *ᴀɴᴛɪᴠɪʀᴛᴇx ᴀʟʀᴇᴀᴅʏ ɪɴᴀᴄᴛɪᴠᴇ*\n\n` +
                  `> Status: *✕ OFF*\n` +
                  `> Anti virtex sudah nonaktif di grup ini.`
              )
          }
          db.setGroup(m.chat, { antivirtex: false })
          m.react('✕')
          return m.reply(
              `✕ *ᴀɴᴛɪᴠɪʀᴛᴇx ɴᴏɴᴀᴋᴛɪꜰ*\n\n` +
              `> Pesan virtex tidak akan dihapus lagi.`
          )
      }
      
      const status = currentStatus ? '✓ AKTIF' : '✕ NONAKTIF'
      
      m.reply(
          `[perisai] *ᴀɴᴛɪᴠɪʀᴛᴇx*\n\n` +
          `╭┈┈⬡「 [doc] *sᴛᴀᴛᴜs* 」\n` +
          `┃ [bell] sᴛᴀᴛᴜs: ${status}\n` +
          `╰┈┈⬡\n\n` +
          `> *Penggunaan:*\n` +
          `> \`${m.prefix}antivirtex on\` - Aktifkan\n` +
          `> \`${m.prefix}antivirtex off\` - Nonaktifkan`
      )
  }
  
  async function antivirtexListener(sock) {
      const db = getDatabase()
      
      sock.ev.on('messages.upsert', async ({ messages, type }) => {
          if (type !== 'notify') return
          
          for (const msg of messages) {
              try {
                  const jid = msg.key?.remoteJid
                  if (!jid || !jid.endsWith('@g.us')) continue
                  
                  const groupData = db.getGroup(jid) || {}
                  if (!groupData.antivirtex) continue
                  
                  let text = ''
                  const message = msg.message
                  
                  if (message?.conversation) text = message.conversation
                  else if (message?.extendedTextMessage?.text) text = message.extendedTextMessage.text
                  else if (message?.imageMessage?.caption) text = message.imageMessage.caption
                  else if (message?.videoMessage?.caption) text = message.videoMessage.caption
                  else if (message?.documentMessage?.caption) text = message.documentMessage.caption
                  
                  if (text && isVirtex(text)) {
                      await sock.sendMessage(jid, { delete: msg.key })
                      
                      const sender = msg.key.participant || msg.participant || msg.key.remoteJid
                      await sock.sendMessage(jid, {
                          text: `✕ *ᴠɪʀᴛᴇx ᴅᴇᴛᴇᴄᴛᴇᴅ*\n\n> Pesan dari @${sender?.split('@')[0]} telah dihapus karena mengandung karakter aneh/virtex!`,
                          mentions: [sender]
                      })
                      
                      console.log(`[AntiVirtex] Pesan virtex dihapus di ${jid} dari ${sender}`)
                  }
              } catch (err) {
                  console.error('[AntiVirtex] Error:', err.message)
              }
          }
      })
      
      console.log('✓ AntiVirtex Listener siap!')
  }
  
  
  
  Object.defineProperty(__vxExports, "FEATURE_CREDIT", { enumerable: true, get: () => FEATURE_CREDIT });
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  Object.defineProperty(__vxExports, "antivirtexListener", { enumerable: true, get: () => antivirtexListener });
  return __vxExports
})
