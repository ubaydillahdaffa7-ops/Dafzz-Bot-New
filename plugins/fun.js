// ═══════════════════════════════════════════════════════════
// plugins/fun.js • qc, brat (stiker teks) + game kecil
// ═══════════════════════════════════════════════════════════
import sharp from 'sharp'
import config from '../config.js'
import { createSticker } from '../lib/sticker.js'
import { getBuffer, pickRandom } from '../lib/myfunc.js'
import log from '../lib/logger.js'

const p = () => config.prefix[0]

// ── Brat: coba API dulu, fallback render lokal ──────────────
function escapeXml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function wrapText(text, maxChars) {
  const lines = []
  let line = ''
  for (const word of text.split(/\s+/)) {
    if ((line + ' ' + word).trim().length > maxChars && line) {
      lines.push(line)
      line = word
    } else line = (line + ' ' + word).trim()
  }
  if (line) lines.push(line)
  return lines
}

async function bratLocal(text) {
  const size = 512
  const pad = 28
  let font = 140
  let lines = []
  for (; font >= 28; font -= 6) {
    const maxChars = Math.floor((size - pad * 2) / (font * 0.5))
    lines = wrapText(text, Math.max(maxChars, 1))
    const longest = Math.max(...lines.map((l) => l.length))
    if (lines.length * font * 1.1 <= size - pad * 2 && longest * font * 0.52 <= size - pad * 2) break
  }
  const tspans = lines
    .map((l, i) => `<text x="${pad}" y="${pad + font * 0.9 + i * font * 1.1}">${escapeXml(l)}</text>`)
    .join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
    <rect width="100%" height="100%" fill="#8ACF00"/>
    <g font-family="Arial Narrow, Arial, 'Liberation Sans', 'DejaVu Sans', sans-serif" font-size="${font}" fill="#000">${tspans}</g>
  </svg>`
  return sharp(Buffer.from(svg)).blur(1.2).png().toBuffer()
}

async function makeBrat(text) {
  const t = encodeURIComponent(text)
  for (const base of config.apis.brat) {
    try {
      const buf = await getBuffer(base + t, { timeout: 20000 })
      await sharp(buf).metadata() // pastikan benar-benar gambar
      return buf
    } catch (e) {
      log.warn(`API brat gagal (${base}): ${e.message}`)
    }
  }
  return bratLocal(text)
}

// ── Quote chat (qc) ─────────────────────────────────────────
async function makeQuote({ name, text, avatar }) {
  const res = await fetch(config.apis.quote, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(30000),
    body: JSON.stringify({
      type: 'quote',
      format: 'png',
      backgroundColor: '#1b1429',
      width: 512,
      height: 768,
      scale: 2,
      messages: [
        {
          entities: [],
          avatar: true,
          from: { id: 1, name, photo: avatar ? { url: avatar } : undefined },
          text,
          replyMessage: {}
        }
      ]
    })
  })
  if (!res.ok) throw new Error(`API quote HTTP ${res.status}`)
  const json = await res.json()
  const b64 = json?.result?.image
  if (!b64) throw new Error('API quote tidak mengembalikan gambar')
  return Buffer.from(b64, 'base64')
}

const BALL = [
  'Ya, pasti! ✓', 'Kemungkinan besar iya.', 'Tanpa keraguan.', 'Sepertinya iya.',
  'Tanya lagi nanti ya.', 'Belum bisa dipastikan.', 'Jangan terlalu berharap.',
  'Jawabannya tidak. ✕', 'Sangat meragukan.', 'Hmm, kayaknya nggak deh.'
]

export default [
  {
    name: 'brat',
    category: 'fun',
    desc: 'Stiker teks gaya brat (hijau)',
    usage: '<teks>',
    needsText: true,
    run: async ({ sock, m, text }) => {
      const msg = (text || m.quoted?.text || '').slice(0, 200)
      await m.react('◌')
      const image = await makeBrat(msg.toLowerCase())
      const sticker = await createSticker(image, 'image', { packname: config.packname, author: config.author })
      await sock.sendMessage(m.chat, { sticker }, { quoted: m.raw })
      await m.react('✓')
    }
  },
  {
    name: 'qc',
    alias: ['quotely'],
    category: 'fun',
    desc: 'Stiker kutipan chat estetik',
    usage: '<teks> (atau reply pesan)',
    needsText: true,
    run: async ({ sock, m, text }) => {
      const target = !text && m.quoted ? m.quoted : null
      const msg = (text || m.quoted?.text || '').slice(0, 300)
      const jid = target?.sender || m.sender
      const name = target ? `+${String(jid).split('@')[0]}` : m.pushName || `+${m.number}`

      await m.react('◌')
      let avatar
      try {
        avatar = await sock.profilePictureUrl(jid, 'image')
      } catch {}
      const image = await makeQuote({ name, text: msg, avatar })
      const sticker = await createSticker(image, 'image', { packname: config.packname, author: config.author })
      await sock.sendMessage(m.chat, { sticker }, { quoted: m.raw })
      await m.react('✓')
    }
  },
  {
    name: 'dice',
    alias: ['dadu'],
    category: 'fun',
    desc: 'Lempar dadu',
    run: ({ m }) => m.reply(`◈ *ᴅᴀᴅᴜ*\n\nHasil: *${1 + Math.floor(Math.random() * 6)}*`)
  },
  {
    name: 'coin',
    alias: ['koin'],
    category: 'fun',
    desc: 'Lempar koin',
    run: ({ m }) => m.reply(` *ᴋᴏɪɴ*\n\nHasil: *${pickRandom(['Angka', 'Gambar'])}*`)
  },
  {
    name: '8ball',
    alias: ['tanya'],
    category: 'fun',
    desc: 'Ramalan bola ajaib',
    usage: '<pertanyaan>',
    needsText: true,
    run: ({ m, text }) => m.reply(` *ʙᴏʟᴀ ᴀᴊᴀɪʙ*\n\n? ${text}\n◈ ${pickRandom(BALL)}`)
  },
  {
    name: 'rate',
    category: 'fun',
    desc: 'Beri nilai random 0-100',
    usage: '<hal>',
    needsText: true,
    run: ({ m, text }) => m.reply(` *ʀᴀᴛᴇ*\n\n▸ ${text}\n▸ Nilai : *${Math.floor(Math.random() * 101)}%*`)
  }
]
