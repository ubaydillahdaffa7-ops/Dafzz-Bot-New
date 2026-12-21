// ═══════════════════════════════════════════════════════════
// lib/button.js • helper button interaktif (interactiveMessage / nativeFlow)
//
// Contoh pakai di plugin:
// await sendButtons({
// text: 'Halo!',
// image: config.thumbnail, // opsional (URL / path lokal)
// buttons: [
// button.reply('☰ Menu', '.menu'), // quick_reply → id = command yang dijalankan
// button.url('◎ Web', 'https://example.com'), // cta_url
// button.copy('☰ Salin', 'KODE123'), // cta_copy
// button.list('Pilih', [section('Judul', [row('Item', '.ping', 'deskripsi')])]) // single_select
// ]
// })
// Tap pada quick_reply / list akan dikirim balik sebagai pesan berisi `id`,
// sehingga id cukup diisi command lengkap, misalnya '.menu all'.
// ═══════════════════════════════════════════════════════════
import fs from 'fs'
import { generateWAMessageFromContent, prepareWAMessageMedia, proto } from '@whiskeysockets/baileys'
import { deEmoji, deEmojiContent } from './icons.js'
import crypto from 'crypto'
import config from '../config.js'
import log from './logger.js'
import { getBuffer, trackSent } from './myfunc.js'

const json = (o) => JSON.stringify(o)

// ── Pembuat tombol ──────────────────────────────────────────
export const button = {
  reply: (text, id) => ({ name: 'quick_reply', buttonParamsJson: json({ display_text: text, id }) }),
  url: (text, url) => ({ name: 'cta_url', buttonParamsJson: json({ display_text: text, url, merchant_url: url }) }),
  copy: (text, code) => ({ name: 'cta_copy', buttonParamsJson: json({ display_text: text, id: String(code), copy_code: String(code) }) }),
  call: (text, phone) => ({ name: 'cta_call', buttonParamsJson: json({ display_text: text, phone_number: String(phone) }) }),
  list: (title, sections) => ({ name: 'single_select', buttonParamsJson: json({ title, sections }) })
}

export const section = (title, rows, highlight) => ({ title, ...(highlight ? { highlight_label: highlight } : {}), rows })
export const row = (title, id, description = '', header = '') => ({ header, title, description, id })

// ── Cache gambar header (hemat bandwidth & RAM) ─────────────
const imageCache = new Map()
const imageFail = new Map()

export async function loadImage(src) {
  if (!src) return null
  if (imageCache.has(src)) return imageCache.get(src)
  if (imageFail.get(src) > Date.now()) return null
  try {
    const buf = /^https?:\/\//i.test(src) ? await getBuffer(src, { timeout: 15000 }) : fs.readFileSync(src)
    imageCache.set(src, buf)
    if (imageCache.size > 4) imageCache.delete(imageCache.keys().next().value)
    return buf
  } catch (e) {
    imageFail.set(src, Date.now() + 10 * 60 * 1000) // jangan coba lagi 10 menit
    log.warn(`Gambar header gagal dimuat (${src}): ${e.message}`)
    return null
  }
}

// ── Node biz agar interactive tampil di semua WhatsApp ──────
const BIZ_NODES = [
  {
    tag: 'biz',
    attrs: {},
    content: [{ tag: 'interactive', attrs: { type: 'native_flow', v: '1' }, content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }] }]
  }
]

// ── Fallback teks bila button gagal dikirim ─────────────────
function toPlainText({ text, footer, buttons = [] }) {
  const lines = [text || '']
  for (const b of buttons) {
    let p = {}
    try {
      p = JSON.parse(b.buttonParamsJson)
    } catch {}
    if (b.name === 'quick_reply') lines.push(`▸ ${p.display_text} → \`${p.id}\``)
    else if (b.name === 'cta_url') lines.push(`▸ ${p.display_text}: ${p.url}`)
    else if (b.name === 'cta_copy') lines.push(`▸ ${p.display_text}: ${p.copy_code}`)
    else if (b.name === 'cta_call') lines.push(`▸ ${p.display_text}: ${p.phone_number}`)
    else if (b.name === 'single_select') {
      for (const s of p.sections || []) {
        lines.push('', `*${s.title}*`)
        for (const r of s.rows || []) lines.push(`▸ ${r.title} → \`${r.id}\``)
      }
    }
  }
  if (footer) lines.push('', `_${footer}_`)
  return lines.join('\n')
}

// ── Kirim interactive message ───────────────────────────────
// Struktur sama dengan menu sc lama (interactiveMessage + nativeFlow, tanpa
// pembungkus viewOnce) supaya tampil di semua WhatsApp, grup maupun chat pribadi.
export async function sendButtons(sock, jid, opts = {}, quoted) {
  const o = deEmojiContent(opts)
  const { text = '', title = '', subtitle = '', image, buttons = [], mentions = [] } = o
  const footer = deEmoji(o.footer ?? config.footer)
  const q = quoted?.raw || quoted

  try {
    const IM = proto.Message.InteractiveMessage
    let header = IM.Header.create({ title, subtitle, hasMediaAttachment: false })

    const img = await loadImage(image)
    if (img) {
      const media = await prepareWAMessageMedia({ image: img }, { upload: sock.waUploadToServer })
      header = IM.Header.create({ title, subtitle, hasMediaAttachment: true, ...media })
    }

    const contextInfo = {}
    if (mentions.length) contextInfo.mentionedJid = mentions

    const msg = generateWAMessageFromContent(
      jid,
      {
        messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2, messageSecret: crypto.randomBytes(32) },
        interactiveMessage: IM.create({
          header,
          body: IM.Body.create({ text }),
          footer: IM.Footer.create({ text: footer }),
          nativeFlowMessage: IM.NativeFlowMessage.create({ buttons, messageParamsJson: '' }),
          contextInfo
        })
      },
      { userJid: sock.user.id, ...(q?.key && q?.message ? { quoted: q } : {}) }
    )
    await sock.relayMessage(jid, msg.message, { messageId: msg.key.id, additionalNodes: BIZ_NODES })
    trackSent(msg.key.id, msg.message)
    return msg
  } catch (e) {
    log.err('sendButtons gagal, kirim teks biasa', e)
    return sock.sendMessage(jid, { text: toPlainText({ text, footer, buttons }), mentions }, { quoted: q })
  }
}

