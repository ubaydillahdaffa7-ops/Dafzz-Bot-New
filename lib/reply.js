// ═══════════════════════════════════════════════════════════
//  lib/reply.js • FAKE REPLY (dipindah dari sc lama)
//
//  3 gaya, diganti owner lewat .setreply :
//    v1  Order Card  : kartu dokumen besar + info saluran (default)
//    v2  Native Flow : interactive + kutipan undangan grup
//    v3  Link Card   : kartu link preview + kontak
//  Semua balasan teks bot (m.reply / Reply) lewat sini.
// ═══════════════════════════════════════════════════════════
import fs from 'fs'
import path from 'path'
import crypto from 'crypto'
import { prepareWAMessageMedia } from '@whiskeysockets/baileys'
import config from '../config.js'
import { getSettings, markDirty, saveDB } from './database.js'
import { deEmoji } from './icons.js'

export const REPLY_STYLES = [
  { id: 'v1', title: 'V1 Order Card (Document)', desc: 'Balasan berupa kartu dokumen besar bergambar (default)' },
  { id: 'v2', title: 'V2 Native Flow', desc: 'Balasan interaktif native flow dengan kutipan undangan grup' },
  { id: 'v3', title: 'V3 Link Card', desc: 'Balasan kartu link preview dengan kontak bot' }
]

export const getReplyStyle = () => {
  const v = String(getSettings().replyStyle || 'v1')
  return REPLY_STYLES.some((s) => s.id === v) ? v : 'v1'
}
export function setReplyStyle(v) {
  getSettings().replyStyle = REPLY_STYLES.some((s) => s.id === v) ? v : 'v1'
  markDirty()
  saveDB()
}

// ── Gambar / thumbnail ──────────────────────────────────────
const CACHE_TTL = 10 * 60 * 1000
const thumbCache = new Map()
const imagePending = new Map()
const asset = (...p) => path.join(config.root, 'legacy', 'source', 'media', 'foto', ...p)

async function loadImage(src, fallback) {
  const target = src || fallback
  const hit = thumbCache.get(target)
  if (hit && Date.now() < hit.exp) return hit.buf
  if (hit) thumbCache.delete(target)
  if (imagePending.has(target)) return imagePending.get(target)

  const task = (async () => {
    try {
      let buf = null
      if (/^https?:\/\//i.test(target)) {
        const res = await fetch(target, { signal: AbortSignal.timeout(12000) })
        if (res.ok) buf = Buffer.from(await res.arrayBuffer())
      } else if (fs.existsSync(target)) buf = fs.readFileSync(target)
      if (buf?.length) {
        thumbCache.set(target, { buf, exp: Date.now() + CACHE_TTL })
        while (thumbCache.size > 12) thumbCache.delete(thumbCache.keys().next().value)
        return buf
      }
    } catch {}
    try {
      if (fallback && fs.existsSync(fallback)) return fs.readFileSync(fallback)
    } catch {}
    return Buffer.alloc(0)
  })()

  imagePending.set(target, task)
  try {
    return await task
  } finally {
    if (imagePending.get(target) === task) imagePending.delete(target)
  }
}

const RESIZE_CACHE_TTL = 30 * 60 * 1000
const resizeCache = new Map()
// Buffer sumber yang sama dipakai ulang untuk ukuran thumbnail berbeda.
// Hash dihitung sekali per objek Buffer, tanpa mengubah kualitas gambar.
const sourceHashCache = new WeakMap()
function sourceHash(buf) {
  let hash = sourceHashCache.get(buf)
  if (!hash) {
    hash = crypto.createHash('sha1').update(buf).digest('hex')
    sourceHashCache.set(buf, hash)
  }
  return hash
}
const resizePending = new Map()

async function resizeJpeg(buf, size, quality = 80) {
  if (!buf?.length) return buf
  // Cache hasil resize, bukan hanya file sumber. Balasan berulang tidak perlu
  // menjalankan Sharp/Jimp lagi untuk ukuran dan kualitas yang sama.
  const key = `${sourceHash(buf)}:${size}:${quality}`
  const hit = resizeCache.get(key)
  if (hit && Date.now() < hit.exp) return hit.buf
  if (hit) resizeCache.delete(key)
  if (resizePending.has(key)) return resizePending.get(key)

  const task = (async () => {
    let output = buf
    try {
      const sharp = (await import('sharp')).default
      output = await sharp(buf).resize(size, size, { fit: 'cover', position: 'center' }).jpeg({ quality }).toBuffer()
    } catch {
      try {
        const { default: Jimp } = await import('jimp')
        const img = await Jimp.read(buf)
        img.cover(size, size).quality(quality)
        output = await img.getBufferAsync(Jimp.MIME_JPEG)
      } catch {}
    }

    if (output?.length) {
      resizeCache.set(key, { buf: output, exp: Date.now() + RESIZE_CACHE_TTL })
      // Batasi memori cache agar aman untuk perangkat dengan RAM terbatas.
      while (resizeCache.size > 24) resizeCache.delete(resizeCache.keys().next().value)
    }
    return output
  })()

  resizePending.set(key, task)
  try {
    return await task
  } finally {
    resizePending.delete(key)
  }
}

/** Kosongkan cache gambar/thumbnail di RAM tanpa mengganggu proses yang sedang berjalan. */
export function clearReplyCaches() {
  const count = thumbCache.size + resizeCache.size
  thumbCache.clear()
  resizeCache.clear()
  return count
}

export const replyImageSource = () => config.replyImage || asset('imgdokumen.jpg')

// ── Style teks bergaya sc lama ──────────────────────────────
const SC = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' }
const smallCaps = (s) =>
  String(s || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .split('')
    .map((c) => SC[c.toLowerCase()] || c)
    .join('')

function formatBorderRow(content) {
  const i = content.indexOf(':')
  if (i !== -1) {
    const key = content.slice(0, i).trim().replace(/^[*_~]+|[*_~]+$/g, '')
    return `> ◦ ${smallCaps(key)} : ${content.slice(i + 1).trim()}`
  }
  return `> ◦ ${content}`
}

function boxTitle(t) {
  const corner = t.match(/^`?⌜\s*(.*?)\s*⌟`?$/)
  if (corner) return corner[1].replace(/[*_~`]/g, '').trim()
  const star = t.match(/^\*──\s*「\s*(.*?)\s*」\s*──\*$/)
  if (star) return star[1].replace(/[*_~`]/g, '').trim()
  if (/^`?[╭┌╔]/.test(t)) {
    const s = t
      .replace(/^`?[╭┌╔][─┈┄═\-\s❏⬡☉⫹⫺「\[(〔✦◈✧•*]*/, '')
      .replace(/[╮┐╗─┈┄═\-\s❏⬡☉⫹⫺」\])〕✦◈✧•*]*`?$/, '')
      .replace(/[*_~`]/g, '')
      .trim()
    if (s && s.length < 60 && !s.includes(':') && !/^https?:\/\//i.test(s)) return s
  }
  return null
}

const isBoxEnd = (t) => /^`?[╰└╚├╠][─═┈┄\-\s❏⬡☉╮╯┐┘╗╝┤├╣╠⏣_]*`?$/.test(t) || /^[╰└╚⬡\s\-─═┈┄❏╯╮⏣_]+$/.test(t) || t.includes('⌞─────────────────⌟')

/** Ubah frame kotak jadi gaya "⌜ JUDUL ⌟" + "> ◦ kunci : nilai" */
export function stripBoxChars(text) {
  if (!text) return ''
  const raw = String(text)
  if (raw.includes('```') && !raw.includes('`⌜')) return raw
  const out = []
  for (const line of raw.split('\n')) {
    const t = line.trim()
    if (isBoxEnd(t) || /^[┃│┊║]$/.test(t)) continue
    const title = boxTitle(t)
    if (title) {
      if (out.length && out[out.length - 1] !== '') out.push('')
      out.push('`⌜ ' + smallCaps(title) + ' ⌟`')
      continue
    }
    if (/^>\s*◦\s*(?:➢\s*)?/.test(t)) {
      const c = t.replace(/^>\s*◦\s*(?:➢\s*)?/, '').trim()
      if (c) out.push(formatBorderRow(c))
      continue
    }
    if (/^[┃│┊║]/.test(t)) {
      const c = t.replace(/^[┃│┊║]\s*[▣◈✧◦•\-■□▶▸➤❯➔◇◆▪▫*]*\s*/, '').trim()
      if (c) out.push(formatBorderRow(c))
      continue
    }
    const kvm = t.match(/^[▸▹]\s*\*?([^*:]{1,40}?)\*?\s*:\s*(.+)$/)
    if (kvm) {
      out.push(formatBorderRow(`${kvm[1]} : ${kvm[2]}`))
      continue
    }
    out.push(line.replace(/\s+$/, ''))
  }
  const tidy = []
  for (let i = 0; i < out.length; i++) {
    if (out[i] === '') {
      const prev = tidy[tidy.length - 1] || ''
      const next = out[i + 1] || ''
      if (!prev || (prev.startsWith('`⌜') && /^>\s*◦/.test(next.trim()))) continue
    }
    tidy.push(out[i])
  }
  return tidy.join('\n').trim()
}

function splitFooter(text) {
  const lines = String(text || '').split('\n')
  let i = lines.length - 1
  while (i >= 0 && lines[i].replace(/[╭╰┃│┊┈┄⬡「」⌜⌟\s]/g, '').length === 0) i--
  if (i < 0) return { body: text, footer: null }
  const c = lines[i].trim()
  return /^©/.test(c) ? { body: lines.slice(0, i).join('\n'), footer: c } : { body: text, footer: null }
}

const genId = () => 'DZ' + crypto.randomBytes(8).toString('hex').toUpperCase()

function channelInfo() {
  return {
    newsletterName: config.channel.name,
    newsletterJid: config.channel.id,
    serverMessageId: 100
  }
}
const ownerJid = () => `${config.owner[0]}@s.whatsapp.net`

/**
 * Buat fungsi Reply(teks, mentions) untuk satu pesan.
 * @param sock  socket Baileys
 * @param m     pesan terserialisasi (lib/myfunc.js)
 */
export function makeReply(sock, m) {
  return async (input, mentions) => {
    const teks = deEmoji(String(input ?? ''))
    const safe = Array.isArray(mentions) ? mentions.filter((j) => typeof j === 'string') : m?.sender ? [m.sender] : []
    const style = getReplyStyle()
    const botName = config.botName
    const quoted = m?.raw

    try {
      if (style === 'v2') {
        const { body, footer } = splitFooter(teks)
        const bodyText = stripBoxChars(body)
        const content = {
          interactiveMessage: {
            header: { title: '', subtitle: '', hasMediaAttachment: false },
            body: { text: footer ? `${bodyText}\n\n\n${footer}` : bodyText },
            footer: { text: config.ownerName },
            nativeFlowMessage: { buttons: [{ name: 'inapp_signup', buttonParamsJson: '{}' }], messageParamsJson: '{}' },
            contextInfo: {
              mentionedJid: safe,
              isForwarded: true,
              forwardingScore: 9999,
              businessMessageForwardInfo: { businessOwnerJid: ownerJid() },
              forwardedNewsletterMessageInfo: channelInfo(),
              participant: '13135550002@s.whatsapp.net',
              quotedMessage: { groupInviteMessage: { groupJid: '0@g.us', inviteCode: 'abdinr', caption: botName } },
              remoteJid: 'status@broadcast',
              expiration: 0,
              quotedType: 'EXPLICIT'
            }
          }
        }
        const id = genId()
        await sock.relayMessage(m.chat, content, { messageId: id })
        return { key: { remoteJid: m.chat, fromMe: true, id }, message: content }
      }

      if (style === 'v3') {
        const { body, footer } = splitFooter(teks)
        const bodyText = stripBoxChars(body)
        const caption = footer ? `${bodyText}\n\n${footer}` : bodyText
        const previewUrl = config.links.channel || config.links.group || 'https://whatsapp.com'
        const finalText = caption.startsWith(previewUrl) ? caption : `${previewUrl}\n\n${caption}`
        const pushName = String(m?.pushName || '').trim() || 'User'
        const num = String(m?.number || config.owner[0]).replace(/\D/g, '') || config.owner[0]
        const vcard = `BEGIN:VCARD\nVERSION:3.0\nFN:${botName}\nTEL;type=CELL;type=VOICE;waid=${num}:+${num}\nEND:VCARD`
        const src = await loadImage(replyImageSource(), asset('imgdokumen.jpg'))
        const t256 = await resizeJpeg(src, 256, 80)
        const t512 = await resizeJpeg(src, 512, 85)
        let favicon = null
        try {
          if (t512?.length && typeof sock.waUploadToServer === 'function') {
            const { imageMessage } = await prepareWAMessageMedia({ image: t512 }, { upload: sock.waUploadToServer, mediaTypeOverride: 'thumbnail-link' })
            if (imageMessage?.directPath) {
              favicon = {
                thumbnailDirectPath: imageMessage.directPath,
                thumbnailSha256: imageMessage.fileSha256,
                thumbnailEncSha256: imageMessage.fileEncSha256,
                mediaKey: imageMessage.mediaKey,
                mediaKeyTimestamp: imageMessage.mediaKeyTimestamp,
                thumbnailHeight: imageMessage.height || 512,
                thumbnailWidth: imageMessage.width || 512
              }
            }
          }
        } catch {}
        const content = {
          extendedTextMessage: {
            text: finalText,
            matchedText: previewUrl,
            title: botName,
            description: `Halo ${pushName}`,
            previewType: 1,
            ...(t256?.length ? { jpegThumbnail: t256 } : {}),
            ...(favicon ? { faviconMMSMetadata: favicon } : {}),
            contextInfo: {
              mentionedJid: safe,
              isForwarded: true,
              forwardingScore: 999,
              businessMessageForwardInfo: { businessOwnerJid: ownerJid() },
              forwardedNewsletterMessageInfo: channelInfo(),
              participant: '0@s.whatsapp.net',
              remoteJid: 'status@broadcast',
              quotedMessage: { contactMessage: { displayName: botName, vcard } }
            }
          }
        }
        const id = genId()
        await sock.relayMessage(m.chat, content, { messageId: id })
        return { key: { remoteJid: m.chat, fromMe: true, id }, message: content }
      }

      // ── v1 : Order Card (dokumen) ────────────────────────
      const { body, footer } = splitFooter(teks)
      const bodyText = stripBoxChars(body)
      const caption = footer ? `${bodyText}\n\n\n${footer}` : bodyText
      const src = await loadImage(replyImageSource(), asset('imgdokumen.jpg'))
      const doc = await resizeJpeg(src, 300, 80)
      const small = await resizeJpeg(src, 120, 60)
      return await sock.sendMessage(
        m.chat,
        {
          document: doc,
          fileName: `╼ ׅ ֹ𔖰᷼𔖮 ${botName}`,
          mimetype: 'image/jpeg',
          fileLength: 999000000000,
          pageCount: 100,
          headerType: 1,
          viewOnce: true,
          jpegThumbnail: small,
          thumbnailWidth: 120,
          thumbnailHeight: 120,
          caption,
          mentions: safe,
          contextInfo: {
            mentionedJid: safe,
            isForwarded: true,
            forwardingScore: 9999,
            businessMessageForwardInfo: { businessOwnerJid: ownerJid() },
            forwardedNewsletterMessageInfo: channelInfo()
          }
        },
        { quoted }
      )
    } catch (e) {
      try {
        return await sock.sendMessage(
          m.chat,
          {
            text: stripBoxChars(teks),
            mentions: safe,
            contextInfo: {
              mentionedJid: safe,
              isForwarded: true,
              forwardingScore: 9999,
              businessMessageForwardInfo: { businessOwnerJid: ownerJid() },
              forwardedNewsletterMessageInfo: channelInfo()
            }
          },
          { quoted }
        )
      } catch {
        return sock.sendMessage(m.chat, { text: teks }, { quoted }).catch(() => {})
      }
    }
  }
}

export { smallCaps as toSmallCaps }
