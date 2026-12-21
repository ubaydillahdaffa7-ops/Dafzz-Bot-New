// DAFZZ BOT
'use strict'
/*
 * Nama Plugins: intro
 * Creator: JoooTzyh
 * Modified for Lulli Bot, di-port ke Reze (CommonJS, store JSON sendiri)
 * Channel: https://whatsapp.com/channel/0029VbCMK1N35fLocOdiz00T
 *
 * Pakai : .setintro <teks>   -> ganti kartu intro grup (admin grup / owner)
 *         .intro             -> tampilkan kartu intro
 * Kartu rich (tombol salin) dicoba lewat AIRich kalau library baileys-nya punya; kalau tidak ada, jatuh ke teks biasa.
 */
const fs = require('fs')
const path = require('path')

const FILE = path.join(__dirname, '..', '..', 'database', 'intro.json')
const DEFAULT_INTRO =
  '┌──── ✿ KARTU INTRO ✿ ────┐\n│ Nama  :\n│ Umur  :\n│ Kelas :\n│ Asal  :\n├──────────────────────────┤\n│   Semoga betah ya! 🐣    │\n└──────────────────────────┘'

function read() {
  try { const o = JSON.parse(fs.readFileSync(FILE, 'utf8')); return o && typeof o === 'object' ? o : {} } catch { return {} }
}
function write(o) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true })
  fs.writeFileSync(FILE, JSON.stringify(o, null, 2))
}

const num = (jid) => String(jid || '').split('@')[0].split(':')[0]
const isAdminRole = (p) => p?.admin === 'admin' || p?.admin === 'superadmin'
const matches = (p, ids) => [p.id, p.lid, p.jid, p.phoneNumber].some((x) => x && ids.has(num(x)))

async function senderIsAdmin(sock, m) {
  const meta = await sock.groupMetadata(m.chat).catch(() => null)
  if (!meta) return false
  const ids = new Set([num(m.sender), ...(m.altIds || []).map(num)].filter(Boolean))
  return !!meta.participants?.some((p) => matches(p, ids) && isAdminRole(p))
}

async function sendRich(sock, m, body) {
  const mod = await import('@whiskeysockets/baileys')
  if (typeof mod.AIRich !== 'function') throw new Error('AIRich tidak tersedia di library baileys ini')
  const rich = new mod.AIRich(sock)
  rich.addSection({
    view_model: {
      __typename: 'GenAIAddonActionLayoutViewModel',
      addon_action_type: 'COPY_TO_CLIPBOARD',
      addon_action_alignment: 'END',
      primitives: [{
        __typename: 'GenAIMarkdownTextUXPrimitive',
        text: `\`\`\`\n${body}\n\`\`\``,
        inline_entities: []
      }]
    }
  })
  await rich.send(m.chat, { quoted: m.msg })
}

module.exports = {
  platform: 'whatsapp',
  name: 'intro',
  alias: ['setintro'],
  category: 'group',
  group: true,
  desc: 'Kartu intro grup (.intro, .setintro <teks>)',

  async run(ctx) {
    const { sock, m, text = '', command, reply, isOwner, prefix = '.' } = ctx
    const data = read()
    const cur = data[m.chat] || {}

    if (command === 'setintro') {
      if (!isOwner && !(await senderIsAdmin(sock, m))) return reply('❌ Hanya Admin grup atau Owner bot yang bisa mengubah intro.')
      const body = String(text).trim()
      if (!body) {
        return reply(`Format salah!\n\nKetik *${prefix}setintro <teks_intro>*\n\nContoh:\n*${prefix}setintro*\nHalo semua, selamat datang di grup!\nJangan lupa baca deskripsi ya.`)
      }
      data[m.chat] = { ...cur, introText: body }
      write(data)
      return reply(`✅ *Intro grup berhasil diperbarui!*\n\nKetik *${prefix}intro* untuk melihat hasilnya.`)
    }

    const body = cur.introText || DEFAULT_INTRO
    try {
      await sendRich(sock, m, body)
    } catch (e) {
      console.warn('[intro] AIRich gagal, pakai fallback teks:', e.message)
      await reply(`📋 *KARTU INTRO*\n\n${body}`)
    }
  }
}
