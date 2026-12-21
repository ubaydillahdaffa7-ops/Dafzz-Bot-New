// ═══════════════════════════════════════════════════════════
// plugins/group.js • hidetag, tagall, kick, add, promote, demote,
// group open/close, antilink
// ═══════════════════════════════════════════════════════════
import config from '../config.js'
import { button } from '../lib/button.js'
import { getGroup, markDirty } from '../lib/database.js'
import { getTargets, number, invalidateGroup } from '../lib/myfunc.js'

const p = () => config.prefix[0]

const ADD_STATUS = {
  200: 'berhasil ditambahkan',
  403: 'privasi nomor (butuh undangan)',
  408: 'baru saja keluar dari grup',
  409: 'sudah ada di grup',
  401: 'memblokir bot',
  500: 'gagal (server)'
}

async function participantAction(ctx, action, label) {
  const { sock, m, args } = ctx
  const targets = getTargets(m, args)
  if (!targets.length) {
    return m.reply(`◈ *Cara pakai:*\nTag/reply orangnya, atau tulis nomor.\nContoh: \`${p()}${ctx.command} @user\``)
  }
  const botNums = [m.botJid, m.botLid].filter(Boolean).map(number)
  const list = targets.filter((t) => !botNums.includes(number(t)))
  if (!list.length) return m.reply('◈ Tidak bisa dilakukan ke bot sendiri.')

  const result = await sock.groupParticipantsUpdate(m.chat, list, action)
  invalidateGroup(m.chat)

  const lines = result.map((r) => {
    const jid = r.jid || r.content?.attrs?.jid || ''
    const ok = String(r.status) === '200'
    const note = action === 'add' && !ok ? ` (${ADD_STATUS[r.status] || `kode ${r.status}`})` : ''
    return `${ok ? '✓' : '✕'} @${number(jid)}${note}`
  })
  await sock.sendMessage(
    m.chat,
    { text: `> ◈ *${label}*\n\n${lines.join('\n')}`, mentions: result.map((r) => r.jid).filter(Boolean) },
    { quoted: m.raw }
  )
}

export default [
  {
    name: 'hidetag',
    alias: ['ht', 'h'],
    category: 'group',
    group: true,
    admin: true,
    desc: 'Tag semua member tanpa menampilkan daftar',
    usage: '<pesan>',
    run: async ({ sock, m, text, participants }) => {
      const msg = text || m.quoted?.text || ''
      if (!msg) return m.reply(`◈ *Cara pakai:*\n\`${p()}hidetag <pesan>\` atau reply sebuah pesan.`)
      await sock.sendMessage(m.chat, { text: msg, mentions: participants.map((x) => x.id) }, { quoted: m.raw })
    }
  },
  {
    name: 'tagall',
    alias: ['everyone'],
    category: 'group',
    group: true,
    admin: true,
    desc: 'Mention seluruh member grup',
    usage: '[pesan]',
    run: async ({ sock, m, text, participants, meta }) => {
      const list = participants.map((x) => x.id)
      const body = [
        `> ◈ *ᴛᴀɢ ᴀʟʟ* • ${meta?.subject || ''}`,
        '',
        `◈ ${text || 'Perhatian semuanya!'}`,
        '',
        `╭─「 ◉ *${list.length} ᴍᴇᴍʙᴇʀ* 」`,
        ...list.map((id) => `│ ▸ @${number(id)}`),
        '╰──────────────'
      ].join('\n')
      await sock.sendMessage(m.chat, { text: body, mentions: list }, { quoted: m.raw })
    }
  },
  {
    name: 'kick',
    alias: ['remove'],
    category: 'group',
    group: true,
    admin: true,
    botAdmin: true,
    desc: 'Keluarkan member (tag / reply / nomor)',
    usage: '@user',
    run: (ctx) => participantAction(ctx, 'remove', 'ᴋɪᴄᴋ ᴍᴇᴍʙᴇʀ')
  },
  {
    name: 'add',
    category: 'group',
    group: true,
    admin: true,
    botAdmin: true,
    desc: 'Tambah member lewat nomor',
    usage: '628xxxx',
    run: (ctx) => participantAction(ctx, 'add', 'ᴛᴀᴍʙᴀʜ ᴍᴇᴍʙᴇʀ')
  },
  {
    name: 'promote',
    category: 'group',
    group: true,
    admin: true,
    botAdmin: true,
    desc: 'Jadikan admin',
    usage: '@user',
    run: (ctx) => participantAction(ctx, 'promote', 'ᴘʀᴏᴍᴏᴛᴇ ᴀᴅᴍɪɴ')
  },
  {
    name: 'demote',
    category: 'group',
    group: true,
    admin: true,
    botAdmin: true,
    desc: 'Cabut status admin',
    usage: '@user',
    run: (ctx) => participantAction(ctx, 'demote', 'ᴅᴇᴍᴏᴛᴇ ᴀᴅᴍɪɴ')
  },
  {
    name: 'group',
    alias: ['grup', 'gc'],
    category: 'group',
    group: true,
    admin: true,
    botAdmin: true,
    desc: 'Buka / tutup grup (dengan tombol)',
    usage: 'open|close',
    run: async ({ sock, m, args, meta, sendButtons }) => {
      const a = (args[0] || '').toLowerCase()
      if (!['open', 'close', 'buka', 'tutup'].includes(a)) {
        const closed = !!meta?.announce
        return sendButtons({
          text: `> ◈ *ᴘᴇɴɢᴀᴛᴜʀᴀɴ ɢʀᴜᴘ*\n\n▸ *Grup* : ${meta?.subject || '-'}\n▸ *Status* : ${closed ? '◉ Ditutup (hanya admin)' : '○ Terbuka (semua member)'}\n\n_Pilih tindakan di bawah untuk konfirmasi._`,
          buttons: [button.reply('○ Buka Grup', `${p()}group open`), button.reply('◉ Tutup Grup', `${p()}group close`)]
        })
      }
      const open = a === 'open' || a === 'buka'
      await sock.groupSettingUpdate(m.chat, open ? 'not_announcement' : 'announcement')
      invalidateGroup(m.chat)
      await sendButtons({
        text: open
          ? '○ *ɢʀᴜᴘ ᴅɪʙᴜᴋᴀ*\nSekarang semua member bisa mengirim pesan.'
          : '◉ *ɢʀᴜᴘ ᴅɪᴛᴜᴛᴜᴘ*\nHanya admin yang bisa mengirim pesan.',
        buttons: [button.reply(open ? '◉ Tutup Lagi' : '○ Buka Lagi', `${p()}group ${open ? 'close' : 'open'}`)]
      })
    }
  },
  {
    name: 'antilink',
    category: 'group',
    group: true,
    admin: true,
    botAdmin: true,
    desc: 'Hapus & kick pengirim link grup',
    usage: 'on|off',
    run: async ({ m, args, sendButtons }) => {
      const g = getGroup(m.chat)
      const a = (args[0] || '').toLowerCase()
      if (a === 'on' || a === 'off') {
        g.antilink = a === 'on'
        markDirty()
        return sendButtons({
          text: `◈ *ᴀɴᴛɪʟɪɴᴋ ${g.antilink ? 'ᴀᴋᴛɪꜰ' : 'ɴᴏɴᴀᴋᴛɪꜰ'}*\n\n${
            g.antilink
              ? 'Link grup WhatsApp dari non-admin akan dihapus' + (config.antilinkKick ? ' dan pengirimnya dikeluarkan.' : '.')
              : 'Bot tidak lagi memeriksa link grup.'
          }`,
          buttons: [button.reply(g.antilink ? '✕ Matikan' : '✓ Aktifkan', `${p()}antilink ${g.antilink ? 'off' : 'on'}`)]
        })
      }
      await sendButtons({
        text: `> ◈ *ᴀɴᴛɪʟɪɴᴋ*\n\n▸ *Status* : ${g.antilink ? '✓ Aktif' : '✕ Nonaktif'}\n\n_Pilih di bawah._`,
        buttons: [button.reply('✓ Aktifkan', `${p()}antilink on`), button.reply('✕ Matikan', `${p()}antilink off`)]
      })
    }
  }
]
