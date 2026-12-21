// DAFZZ BOT
import fs from 'fs'
import path from 'path'
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'

const BADGE_FILE = path.join(process.cwd(), 'database', 'badge.json')

const feature = async ({ rbG, rbLib }) => {
  const readBadgeData = () => {
    const fallback = { autobadge: true, badge: null }
    try {
      if (!fs.existsSync(BADGE_FILE)) return fallback
      const raw = JSON.parse(fs.readFileSync(BADGE_FILE, 'utf8'))
      return {
        autobadge: raw?.autobadge !== false,
        badge: raw?.badge && raw.badge.buffer ? raw.badge : null
      }
    } catch {
      return fallback
    }
  }

  const writeBadgeData = (data) => {
    fs.mkdirSync(path.dirname(BADGE_FILE), { recursive: true })
    fs.writeFileSync(BADGE_FILE, JSON.stringify(data, null, 2))
  }

  // Ambil stiker dari reply stiker, atau dari pesan itu sendiri kalau stiker
  const extractSticker = async (m) => {
    for (const s of [m.quoted, m]) {
      if (!s || s.mtype !== 'stickerMessage' || typeof s.download !== 'function') continue
      const buffer = await s.download().catch(() => null)
      if (Buffer.isBuffer(buffer) && buffer.length) {
        return { buffer, isAnimated: !!(s.isAnimated ?? s.msg?.isAnimated ?? false) }
      }
    }
    return null
  }

  let handler = async (m, { sock, text, prefix, reply }) => {
    const pfx = prefix || '.'
    const react = (e) => sock.sendMessage(m.chat, { react: { text: e, key: m.key } }).catch(() => {})
    const action = String(text || '').trim().split(/\s+/)[0].toLowerCase()

    if (!['on', 'off', 'status'].includes(action)) {
      return reply(
        `✨ *ʙᴀᴅɢᴇ ᴀᴜᴛᴏ ʀᴇᴀᴄᴛ sᴛɪᴋᴇʀ*\n\n` +
        `> \`${pfx}badge on\` — reply stiker buat jadi badge\n` +
        `> \`${pfx}badge off\` — matikan auto react\n` +
        `> \`${pfx}badge status\` — cek status`
      )
    }

    await react('⏱️')
    const data = readBadgeData()

    if (action === 'status') {
      const enabled = data.autobadge !== false
      const hasBadge = !!data.badge?.buffer
      const sizeKb = hasBadge ? (Buffer.from(data.badge.buffer, 'base64').length / 1024).toFixed(1) : 0
      await react('✅')
      return reply(
        `✨ *sᴛᴀᴛᴜs ʙᴀᴅɢᴇ*\n\n` +
        `> Auto React: *${enabled ? 'ON ✅' : 'OFF ❌'}*\n` +
        `> Badge: *${hasBadge ? `ada (${sizeKb} KB${data.badge.isAnimated ? ', animasi' : ''})` : 'belum diset'}*\n` +
        (hasBadge && data.badge.updatedAt ? `> Diperbarui: _${data.badge.updatedAt}_\n` : '') +
        `\n*ᴄᴀʀᴀ ᴘᴀᴋᴀɪ:*\n` +
        `> \`${pfx}badge on\` — reply stiker buat set badge`
      )
    }

    if (action === 'off') {
      data.autobadge = false
      writeBadgeData(data)
      await react('✅')
      return reply(
        `❌ *ᴀᴜᴛᴏ ʀᴇᴀᴄᴛ sᴛɪᴋᴇʀ ᴍᴀᴛɪ*\n\n> Badge tetap tersimpan, kirim \`${pfx}badge on\` buat nyalain lagi.`
      )
    }

    // action === 'on'
    const sticker = await extractSticker(m)
    if (!sticker) {
      if (data.badge?.buffer) {
        data.autobadge = true
        writeBadgeData(data)
        await react('✅')
        return reply(`✅ *ᴀᴜᴛᴏ ʀᴇᴀᴄᴛ sᴛɪᴋᴇʀ ᴏɴ*\n\n> Pakai badge yang sudah tersimpan.`)
      }
      await react('❌')
      return reply(`❌ *sᴛɪᴋᴇʀ ɢᴀᴋ ᴋᴇᴅᴇᴛᴇᴋsɪ*\n\n> Reply sebuah stiker dengan \`${pfx}badge on\`.`)
    }

    try {
      data.badge = {
        buffer: sticker.buffer.toString('base64'),
        isAnimated: sticker.isAnimated,
        updatedAt: new Date().toISOString()
      }
      data.autobadge = true
      writeBadgeData(data)

      await react('✅')
      return reply(
        `✅ *ʙᴀᴅɢᴇ ᴛᴇʀsɪᴍᴘᴀɴ & ᴀᴜᴛᴏ ʀᴇᴀᴄᴛ ᴏɴ*\n\n` +
        `> Ukuran: *${(sticker.buffer.length / 1024).toFixed(1)} KB*\n` +
        `> Tipe: *${sticker.isAnimated ? 'stiker animasi' : 'stiker statis'}*\n` +
        `> Sekarang bot auto react pesan pakai stiker ini.`
      )
    } catch (e) {
      await react('❌')
      return reply(`❌ *ɢᴀɢᴀʟ sɪᴍᴘᴀɴ ʙᴀᴅɢᴇ*\n\n> \`${e.message}\``)
    }
  }

  handler.command = ['badge', 'autobadge', 'badgereact']
  handler.help = ['badge on', 'badge off', 'badge status']
  handler.tags = ['owner']
  handler.owner = true

  handler.native = true
  return handler
}

rbRegister('owner/badge', feature)

let handler = (m, ctx) => rbRun('owner/badge', m, ctx)

handler.command = ['badge', 'autobadge', 'badgereact']
handler.help = ['badge on', 'badge off', 'badge status']
handler.tags = ['owner']
handler.owner = true

export default handler
