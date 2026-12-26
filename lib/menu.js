// ═══════════════════════════════════════════════════════════
//  lib/menu.js • MENU DAFZZ BOT (dipindah dari sc lama)
//
//  12 gaya menu (v1..v12) seperti sc lama, diganti owner lewat .setmenu.
//  Gaya bawaan v9: gambar + 2 TOMBOL KESAMPING
//      [ ☰ menu ]  -> membuka daftar kategori
//      [ ⌕ saluran ] -> menuju saluran WhatsApp
//  Tidak ada carousel. Tidak ada emoji.
// ═══════════════════════════════════════════════════════════
import fs from 'fs'
import path from 'path'
import crypto from 'crypto'
import { pathToFileURL } from 'url'
import { generateWAMessageFromContent, prepareWAMessageMedia, proto } from '@whiskeysockets/baileys'
import config from '../config.js'
import log from './logger.js'
import { registry, totalCommandCount } from './plugins.js'
import { getSettings, markDirty, saveDB } from './database.js'
import { runtime, greeting, smallCaps, getBuffer, clockWIB } from './myfunc.js'
import { loadImage, sendButtons, button } from './button.js'
import { sendRichHtml } from './music.js'
import { buildRichMenu } from './richmenu.js'
import { deEmoji } from './icons.js'

const P = () => config.prefix[0]
const READ_MORE = String.fromCharCode(8206).repeat(4001)

// ═══ Gaya menu ══════════════════════════════════════════════
export const MENU_STYLES = [
  { id: 'v1', title: 'V1 Interactive Message', desc: 'Menu interactive message dasar' },
  { id: 'v2', title: 'V2 Video Menu', desc: 'Menu dengan video' },
  { id: 'v3', title: 'V3 Button Menu', desc: 'Menu dengan tombol' },
  { id: 'v4', title: 'V4 Document Menu', desc: 'Menu bergaya dokumen' },
  { id: 'v5', title: 'V5 Simple Text Menu', desc: 'Menu teks sederhana' },
  { id: 'v6', title: 'V6 Product Card Menu', desc: 'Menu bergaya card produk' },
  { id: 'v7', title: 'V7 Simple Button Menu', desc: 'Menu tombol sederhana' },
  { id: 'v8', title: 'V8 ButtonV2 Menu', desc: 'Menu pakai ButtonV2' },
  { id: 'v9', title: 'V9 Orbit Flow Menu', desc: 'Gambar + 2 tombol kesamping (menu & saluran)' },
  { id: 'v10', title: 'V10 Nova Dashboard Menu', desc: 'Dashboard animasi video (GIF) dengan tombol kategori & info' },
  { id: 'v11', title: 'V11 A2UI Blocks Widget', desc: 'Menu blocks widget A2UI dengan card & tombol menu & info' },
  { id: 'v12', title: 'V12 Eclipse Panel Menu', desc: 'Panel info bot & user bergaya blok dengan tombol menu & info' },
  { id: 'v13', title: 'V13 Rich HTML Dino Menu', desc: 'Menu Rich HTML tema biru dengan banner dino' }
]
export const MENU_STYLE_NAMES = Object.fromEntries(MENU_STYLES.map((s) => [s.id, s.title.replace(/^V\d+ /, '')]))

export const resolveMenuStyle = (input) => {
  const v = String(input || '').toLowerCase().trim()
  return MENU_STYLES.find((s) => s.id === v || s.id === 'v' + v)
}
export const getMenuStyle = () => {
  const selected = (resolveMenuStyle(getSettings().menuStyle) || resolveMenuStyle(config.menu.style) || MENU_STYLES[4]).id
  // V9 memakai native-flow interaktif yang tidak didukung semua versi WhatsApp Business.
  // Turunkan ke V5 (gambar + caption) agar perintah .menu tetap terbaca di klien lama.
  return selected === 'v9' ? 'v5' : selected
}
export function setMenuStyle(id) {
  getSettings().menuStyle = id
  markDirty()
  saveDB()
}

export const getMenuImage = () => {
  // Custom image uploaded through .setmenu takes priority over the default URL.
  const img = getSettings().menuImage
  if (img && fs.existsSync(img)) return img
  return config.thumbnail
}
export function setMenuImage(file) {
  getSettings().menuImage = file
  markDirty()
  saveDB()
}

// ═══ Data kategori ══════════════════════════════════════════
export function commandsOf(categoryIds) {
  return registry.list.filter((c) => categoryIds.includes(c.category) && !c.hidden).sort((a, b) => a.name.localeCompare(b.name))
}
export const activeCategories = () => config.menuCategories.filter((c) => commandsOf(c.categories).length)
export const totalFeatures = () => totalCommandCount()

const badge = (c) => (c.owner ? 'Ⓞ' : c.premium ? 'Ⓟ' : c.admin ? 'Ⓐ' : '')

export function categoryText(cat, prefix = P()) {
  const cmds = commandsOf(cat.categories)
  if (cat.id === 'game') {
    const priority = new Map([['2048', 1], ['guitarhero', 2], ['gamehtml', 3]])
    cmds.sort((a, b) => (priority.get(a.name) || 0) - (priority.get(b.name) || 0) || a.name.localeCompare(b.name))
  }
  if (!cmds.length) return ''
  // Plugin legacy sering mengirim display: [] (array kosong). Array kosong
  // bersifat truthy, jadi fallback command sebelumnya tidak pernah dipakai dan
  // kategori hanya menampilkan garis dekorasi. Gunakan nama command jika display
  // tidak berisi item yang valid.
  const entries = cmds.flatMap((c) => {
    const display = Array.isArray(c.display) && c.display.length
      ? c.display.filter((name) => typeof name === 'string' && name.trim())
      : []
    const names = display.length ? display : [prefix + c.name]
    return names.map((name) => ({ name, marker: badge(c) }))
  })
  // Nama command dibuat rata; simbol akses ditempatkan di ujung kanan.
  const commandWidth = Math.max(...entries.map(({ name }) => name.length))
  const lines = entries.map(({ name, marker }) =>
    `┃ ✧ ${name.padEnd(commandWidth)}${marker ? `  ${marker}` : ''}`
  )
  return [`╭┈┈⬡「 ${cat.icon} *${smallCaps(cat.title)}* 」`, ...lines, '╰┈┈┈┈┈┈┈┈⬡'].join('\n')
}

export const allMenuText = () => activeCategories().map((c) => categoryText(c)).join('\n\n')

/** Indeks kategori berbasis teks; semua pilihan dijalankan dengan mengetik perintah. */
export function categoryIndexText(prefix = P()) {
  const categories = config.menuCategories.map((cat) => [smallCaps(cat.title), cat.id, commandsOf(cat.categories).length])
  const lines = categories.map(([title, id, count]) =>
    `┃ ✧ ${title} — ${prefix}menu ${id} (${count} fitur)`
  )
  return [
    '╭┈┈⬡「 *ᴅᴀꜰᴛᴀʀ ᴋᴀᴛᴇɢᴏʀɪ* 」',
    ...lines,
    '╰┈┈┈┈┈┈┈┈⬡',
    '',
    `> Ketik ${prefix}menu <kategori> untuk membuka kategori.`,
    `> Ketik ${prefix}menu all untuk melihat semua fitur.`
  ].join('\n')
}
let _version = ''
function botVersion() {
  if (_version) return _version
  try {
    _version = JSON.parse(fs.readFileSync(path.join(config.root, 'package.json'), 'utf8')).version || '2.0.0'
  } catch {
    _version = '2.0.0'
  }
  return _version
}

function accessOf({ isOwner, isAdmin, user }) {
  return isOwner ? 'ᴏᴡɴᴇʀ' : user?.premium ? 'ᴘʀᴇᴍɪᴜᴍ' : isAdmin ? 'ᴀᴅᴍɪɴ ɢʀᴜᴘ' : 'ᴜꜱᴇʀ'
}

/**
 * Pecah teks menu berdasarkan baris, tanpa memotong satu baris command.
 * Batas 3.200 karakter memberi ruang aman untuk klien WhatsApp yang lebih lama.
 */
function splitMenuText(value, maxLength = 3200) {
  const text = String(value || '').trim()
  if (!text) return []
  const chunks = []
  let current = ''
  for (const line of text.split('\\n')) {
    // Jaga-jaga bila ada satu deskripsi/command yang sangat panjang.
    if (line.length > maxLength) {
      if (current) chunks.push(current), (current = '')
      for (let i = 0; i < line.length; i += maxLength) chunks.push(line.slice(i, i + maxLength))
      continue
    }
    const next = current ? current + '\\n' + line : line
    if (next.length > maxLength) {
      if (current) chunks.push(current)
      current = line
    } else current = next
  }
  if (current) chunks.push(current)
  return chunks
}

/** Teks standar: info bot + info user + catatan (+ teks tambahan) */
export function standardText(ctx, extra = '') {
  const mode = getSettings().mode === 'self' ? 'ꜱᴇʟꜰ' : 'ᴘᴜʙʟɪᴄ'
  const name = String(ctx.m.pushName || '').trim() || ctx.m.senderPN?.split('@')[0] || ctx.m.number || 'Pengguna'
  let t = [
    '╭┈┈⬡「 *ɪɴꜰᴏ ʙᴏᴛ* 」',
    `┃ ✧ ɴᴀᴍᴀ     : ${smallCaps(config.botName)}`,
    `┃ ✧ ᴠᴇʀꜱɪ    : v${botVersion()}`,
    `┃ ✧ ꜰɪᴛᴜʀ    : ${totalFeatures()}`,
    `┃ ✧ ᴍᴏᴅᴇ     : ${mode}`,
    `┃ ✧ ᴘʀᴇꜰɪx   : [ ${config.prefix.join(' ')} ]`,
    `┃ ✧ ʀᴜɴᴛɪᴍᴇ  : ${runtime(process.uptime())}`,
    '╰┈┈┈┈┈┈┈┈⬡',
    '',
    '╭┈┈⬡「 *ɪɴꜰᴏ ᴜꜱᴇʀ* 」',
    `┃ ✧ ɴᴀᴍᴀ   : ${name}`,
    `┃ ✧ ᴀᴋꜱᴇꜱ  : ${accessOf(ctx)}`,
    `┃ ✧ ᴡᴀᴋᴛᴜ  : ${clockWIB()} ᴡɪʙ`,
    '╰┈┈┈┈┈┈┈┈⬡',
    '',
    '╭┈┈⬡「 *ᴄᴀᴛᴀᴛᴀɴ* 」',
    '┃ ✧ Ⓟ = ᴋʜᴜsᴜs ᴘʀᴇᴍɪᴜᴍ',
    '┃ ✧ Ⓐ = ᴋʜᴜsᴜs ᴀᴅᴍɪɴ',
    '┃ ✧ Ⓞ = ᴋʜᴜsᴜs ᴏᴡɴᴇʀ',
    '╰┈┈┈┈┈┈┈┈⬡'
  ].join('\n')
  if (extra && String(extra).trim()) t += `\n\n${extra}`
  return t
}

function greetText(ctx) {
  const g = greeting()
  const num = String(ctx.m.sender || '').split('@')[0]
  return `⌥ Halo @${num}, selamat ${g.text.toLowerCase()} di *${config.botName}*, asisten pintar WhatsApp kamu. Siap membantu kapan saja dengan fitur yang cepat, simpel & lengkap.`
}

// ═══ Bagian tombol: kategori & info ═════════════════════════
export function categorySections() {
  const cats = activeCategories()
  const sections = [
    {
      title: 'Menu Utama',
      highlight_label: 'Rekomendasi',
      rows: [
        { title: 'sᴇᴍᴜᴀ ꜰɪᴛᴜʀ', description: `⌥ ${totalFeatures()} fitur`, id: `${P()}allmenu` },
        ...(cats.some((c) => c.id === 'owner') ? [{ title: 'ᴍᴇɴᴜ ᴏᴡɴᴇʀ', description: '⌥ khusus owner', id: `${P()}menu owner` }] : []),
        ...(cats.some((c) => c.id === 'premium') ? [{ title: 'ᴍᴇɴᴜ ᴘʀᴇᴍɪᴜᴍ', description: '⌥ khusus premium', id: `${P()}menu premium` }] : [])
      ]
    },
    {
      title: 'ᴋᴀᴛᴇɢᴏʀɪ ᴍᴇɴᴜ',
      rows: cats.filter((c) => c.id !== 'owner' && c.id !== 'premium').map((c) => ({
        title: smallCaps(c.title),
        description: `⌥ ${commandsOf(c.categories).length} fitur • ${c.desc}`,
        id: `${P()}menu ${c.id}`
      }))
    }
  ]
  return sections.filter((s) => s.rows.length)
}

export function infoSections() {
  const rows = [
    { title: 'ᴘɪɴɢ', description: '⌥ cek kecepatan bot', id: `${P()}ping` },
    { title: 'ʀᴜɴᴛɪᴍᴇ', description: '⌥ lama bot aktif', id: `${P()}runtime` },
    { title: 'ᴏᴡɴᴇʀ', description: '⌥ kontak pemilik bot', id: `${P()}owner` },
    { title: 'ꜱᴄʀɪᴘᴛ', description: '⌥ informasi script', id: `${P()}script` }
  ]
  return [{ title: 'Info Bot', rows }]
}

const urlParams = (text, url) => JSON.stringify({ display_text: text, url, merchant_url: url })

// ═══ Helper media / quote ═══════════════════════════════════
let _mb
async function mbuilder() {
  if (!_mb) _mb = await import(pathToFileURL(path.join(config.root, 'legacy/library/baileys-mbuilder/index.js')).href)
  return _mb
}

const menuThumbCache = new Map()
const menuThumbPending = new Map()

async function menuThumb(size = 0, w = 1280, h = 720) {
  const source = getMenuImage()
  const key = `${source}:${size}:${w}:${h}`
  const hit = menuThumbCache.get(key)
  if (hit) return hit
  if (menuThumbPending.has(key)) return menuThumbPending.get(key)

  const pending = (async () => {
    const buf = await loadImage(source)
    if (!buf) return null
    let result = buf
    try {
      const sharp = (await import('sharp')).default
      result = size
        ? await sharp(buf).resize(size, size, { fit: 'cover', position: 'center' }).jpeg({ quality: 80 }).toBuffer()
        : await sharp(buf).resize(w, h, { fit: 'cover', position: 'center' }).jpeg({ quality: 90 }).toBuffer()
    } catch {}
    if (result) {
      menuThumbCache.set(key, result)
      if (menuThumbCache.size > 6) menuThumbCache.delete(menuThumbCache.keys().next().value)
    }
    return result
  })().finally(() => menuThumbPending.delete(key))

  menuThumbPending.set(key, pending)
  return pending
}

const avatarCache = new Map()
async function userAvatar(sock, jid) {
  const hit = avatarCache.get(jid)
  if (hit && Date.now() < hit.exp) return hit.buf
  let buf = null
  try {
    const url = await sock.profilePictureUrl(jid, 'image')
    buf = await getBuffer(url, { timeout: 8000 })
  } catch {}
  if (!buf) buf = await menuThumb(300)
  avatarCache.set(jid, { buf, exp: Date.now() + 10 * 60 * 1000 })
  if (avatarCache.size > 100) avatarCache.delete(avatarCache.keys().next().value)
  return buf
}

const ownerJid = () => `${config.owner[0]}@s.whatsapp.net`
const forwardInfo = () => ({
  isForwarded: true,
  forwardingScore: 9999,
  businessMessageForwardInfo: { businessOwnerJid: ownerJid() },
  forwardedNewsletterMessageInfo: { newsletterName: config.channel.name, newsletterJid: config.channel.id, serverMessageId: 100 }
})

/** Kutipan lokasi "verified business" (fake quote sc lama) */
async function verifiedQuote(ctx) {
  const { sock, m } = ctx
  const thumb = await userAvatar(sock, m.sender)
  const id = 'DZ' + crypto.randomBytes(8).toString('hex').toUpperCase()
  const loc = { locationMessage: { name: `${m.pushName || 'User'} • ${config.botName}`, address: 'Verified Business Account ✓', jpegThumbnail: thumb || Buffer.alloc(0) } }
  return {
    quotedLocation: { key: { id, fromMe: false, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast' }, message: loc },
    contextInfo: { stanzaId: id, ...forwardInfo(), participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast', quotedMessage: loc, mentionedJid: [m.sender] }
  }
}

/** Kutipan kontak (fake quote qkontak sc lama) */
function contactQuote() {
  const id = 'DZ' + crypto.randomBytes(6).toString('hex').toUpperCase()
  const num = config.owner[0]
  const name = config.botName
  const message = { contactMessage: { displayName: name, vcard: `BEGIN:VCARD\nVERSION:3.0\nN:${name};;;;\nFN:${name}\nORG:${name};\nTEL;type=CELL;type=VOICE;waid=${num}:+${num}\nEND:VCARD`, sendEphemeral: true } }
  return { id, message, key: { participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast', fromMe: false, id } }
}

const BIZ_NODES = [{ tag: 'biz', attrs: {}, content: [{ tag: 'interactive', attrs: { type: 'native_flow', v: '1' }, content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }] }] }]

async function relayInteractive(sock, jid, interactiveMessage, quoted) {
  const msg = generateWAMessageFromContent(
    jid,
    { messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2, messageSecret: crypto.randomBytes(32) }, interactiveMessage },
    { userJid: sock.user?.id, ...(quoted ? { quoted } : {}) }
  )
  await sock.relayMessage(jid, msg.message, { messageId: msg.key.id, additionalNodes: BIZ_NODES })
  return msg
}

const nativeFlowMenu = () => ({
  // Quick-reply lebih kompatibel di WhatsApp Android/Business dibanding
  // single_select yang tampil tetapi tidak selalu bisa dibuka pada klien Android.
  messageParamsJson: '{}',
  buttons: [
    {
      name: 'quick_reply',
      buttonParamsJson: JSON.stringify({ display_text: smallCaps('menu'), id: `${P()}menulist` })
    },
    {
      name: 'quick_reply',
      buttonParamsJson: JSON.stringify({ display_text: smallCaps('info'), id: `${P()}script` })
    }
  ],
  messageVersion: 1
})

const footerLine = () => `◈ ${config.botName} • Multi-Device v${botVersion()}`

// ═══ Renderer tiap gaya ═════════════════════════════════════
async function sendV1(c) {
  const { sock, m, text } = c
  const vq = await verifiedQuote(c)
  const buf = await menuThumb()
  let header = { title: config.botName, hasMediaAttachment: false }
  if (buf) {
    const media = await prepareWAMessageMedia({ image: buf }, { upload: sock.waUploadToServer })
    if (media?.imageMessage) header = { hasMediaAttachment: true, imageMessage: media.imageMessage }
  }
  const buttons = [
    { name: 'single_select', buttonParamsJson: JSON.stringify({ title: 'ᴘɪʟɪʜ ᴍᴇɴᴜ', sections: categorySections() }) },
    { name: 'cta_url', buttonParamsJson: urlParams('ꜱᴀʟᴜʀᴀɴ', config.channel.link) },
    { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: 'ᴏᴡɴᴇʀ', id: `${P()}owner` }) }
  ]
  await relayInteractive(
    sock,
    m.chat,
    proto.Message.InteractiveMessage.create({
      body: { text },
      footer: { text: footerLine() },
      header: proto.Message.InteractiveMessage.Header.create(header),
      nativeFlowMessage: { buttons, messageParamsJson: '{}' },
      contextInfo: { ...vq.contextInfo, mentionedJid: [m.sender] }
    }),
    vq.quotedLocation
  )
}

async function sendV2(c) {
  const { sock, m, text } = c
  const video = config.menu.video
  if (!video || !fs.existsSync(video)) throw new Error('video menu tidak ditemukan')
  await sock.sendMessage(
    m.chat,
    { video: fs.readFileSync(video), caption: text, gifPlayback: true, contextInfo: { mentionedJid: [m.sender, ownerJid()], ...forwardInfo(), isForwarded: false } },
    { quoted: m.raw }
  )
}

async function sendV3(c) {
  const { sock, m, text } = c
  const q = contactQuote()
  const buf = await menuThumb()
  await sock.sendMessage(
    m.chat,
    {
      buttons: [{ buttonId: 'action', buttonText: { displayText: 'Lihat Menu' }, type: 4, nativeFlowInfo: { name: 'single_select', paramsJson: JSON.stringify({ title: 'Select menu', sections: categorySections() }) } }],
      headerType: 4,
      viewOnce: true,
      image: buf || { url: getMenuImage() },
      caption: text,
      contextInfo: { stanzaId: q.id, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast', quotedMessage: q.message, mentionedJid: [m.sender], ...forwardInfo() }
    },
    { quoted: q }
  )
}

async function sendV4(c) {
  const { sock, m, text } = c
  const buf = await menuThumb(300)
  await sock.sendMessage(
    m.chat,
    {
      footer: '',
      buttons: [{ buttonId: 'action', buttonText: { displayText: 'Lihat Menu' }, type: 4, nativeFlowInfo: { name: 'single_select', paramsJson: JSON.stringify({ title: `Menu ${config.botName}`, sections: categorySections() }) } }],
      headerType: 1,
      viewOnce: true,
      document: fs.readFileSync(path.join(config.root, 'package.json')),
      fileName: 'ㅤ',
      mimetype: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      fileLength: 0,
      caption: text,
      contextInfo: {
        mentionedJid: [m.sender],
        isForwarded: false,
        forwardedNewsletterMessageInfo: { newsletterJid: config.channel.id, newsletterName: config.botName, serverId: 200 },
        externalAdReply: { title: clockWIB(), body: config.botName, thumbnail: buf || undefined, sourceUrl: config.channel.link, mediaType: 1, renderLargerThumbnail: true }
      }
    },
    { quoted: m.raw }
  )
}

async function sendV5(c) {
  const { sock, m, text } = c

  // Satukan gambar, informasi dekoratif, footer, dan tombol dalam satu pesan.
  // Ini mencegah menu terpecah menjadi dua bubble terpisah.
  await sendButtons(
    sock,
    m.chat,
    {
      image: getMenuImage(),
      text,
      footer: footerLine(),
      buttons: [button.list('☰ Lihat Menu', categorySections())],
      mentions: [m.sender]
    },
    m.raw
  )
}

async function sendV6(c) {
  const { sock, m, text } = c
  const buf = await menuThumb()
  const productImage = await prepareWAMessageMedia({ image: buf }, { upload: sock.waUploadToServer })
  const msg = {
    interactiveMessage: {
      body: { text },
      header: {
        hasMediaAttachment: true,
        productMessage: {
          product: { productImage: productImage.imageMessage || productImage, productId: `MENU-${Date.now()}`, title: config.botName, description: clockWIB(), url: config.channel.link, productImageCount: 1, retailerId: config.botName, reviewStatus: 'NO_REVIEW' },
          businessOwnerJid: '0@s.whatsapp.net'
        }
      },
      nativeFlowMessage: { buttons: [{ name: 'single_select', buttonParamsJson: JSON.stringify({ title: 'Select Menu', sections: categorySections() }) }] },
      contextInfo: {
        forwardingScore: 999,
        isForwarded: false,
        forwardedNewsletterMessageInfo: { newsletterJid: config.channel.id, serverMessageId: 1, newsletterName: config.channel.name },
        mentionedJid: [m.sender],
        externalAdReply: { title: config.botName, body: clockWIB(), thumbnail: buf || undefined, sourceUrl: config.channel.link, mediaType: 1, renderLargerThumbnail: true }
      }
    }
  }
  await sock.relayMessage(m.chat, msg, { messageId: 'DZ' + crypto.randomBytes(8).toString('hex').toUpperCase() })
}

async function sendV7(c) {
  const { sock, m, text } = c
  const buf = await menuThumb()
  const media = await prepareWAMessageMedia({ image: buf }, { upload: sock.waUploadToServer })
  const msg = generateWAMessageFromContent(
    m.chat,
    {
      viewOnceMessage: {
        message: {
          interactiveMessage: proto.Message.InteractiveMessage.create({
            contextInfo: { mentionedJid: [m.sender] },
            body: proto.Message.InteractiveMessage.Body.create({ text: c.greet }),
            footer: proto.Message.InteractiveMessage.Footer.create({ text }),
            header: proto.Message.InteractiveMessage.Header.create({ hasMediaAttachment: true, imageMessage: media.imageMessage }),
            nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.create({
              buttons: [{ name: 'single_select', buttonParamsJson: JSON.stringify({ title: '𝕃𝕚𝕤𝕥 𝕄𝕖𝕟𝕦', sections: categorySections() }) }]
            })
          })
        }
      }
    },
    { quoted: m.raw, userJid: sock.user?.id }
  )
  await sock.relayMessage(m.chat, msg.message, { messageId: msg.key.id })
}

async function sendV8(c) {
  const { sock, m, text } = c
  const { ButtonV2 } = await mbuilder()
  const btn = new ButtonV2(sock)
  btn.setContextInfo({ mentionedJid: [m.sender] })
  btn
    .setBody(c.greet)
    .setFooter(text)
    .setThumbnail(await menuThumb(300))
    .addRawButton({
      buttonText: { displayText: '❖ ʟɪsᴛ ᴍᴇɴᴜ' },
      buttonId: 'menu_list',
      type: 1,
      nativeFlowInfo: { name: 'single_select', paramsJson: JSON.stringify({ title: '❖ ʟɪsᴛ ᴍᴇɴᴜ', sections: categorySections() }) }
    })
  await btn.send(m.chat)
}

/** V9: pertahankan ButtonV2 yang sebelumnya membuat tombol Menu berfungsi. */
async function sendV9(c) {
  const { sock, m, text } = c
  const { ButtonV2 } = await mbuilder()
  const btn = new ButtonV2(sock)
  const thumbnail = await menuThumb(300)

  btn
    .setContextInfo({ mentionedJid: [m.sender] })
    .setBody(c.greet)
    .setFooter(text)
    .setThumbnail(thumbnail)
    // Format Menu dipertahankan seperti versi lama yang sudah terbukti berfungsi.
    .addRawButton({
      buttonText: { displayText: '☰ menu' },
      buttonId: 'menu_list',
      type: 1,
      nativeFlowInfo: {
        name: 'single_select',
        paramsJson: JSON.stringify({ title: 'Pilih Menu', sections: categorySections() })
      }
    })
    // CTA URL dipisahkan sebagai tombol URL, bukan list/menu action.
    .addRawButton({
      buttonText: { displayText: '⌕ saluran' },
      buttonId: 'open_channel',
      type: 4,
      nativeFlowInfo: {
        name: 'cta_url',
        paramsJson: JSON.stringify({
          display_text: '⌕ saluran',
          url: config.channel.link,
          merchant_url: config.channel.link
        })
      }
    })

  await btn.send(m.chat)
}

async function sendV10(c) {
  const { sock, m, text } = c
  const video = config.menu.video
  if (!video || !fs.existsSync(video)) throw new Error('video menu tidak ditemukan')
  const q = contactQuote()
  const media = await prepareWAMessageMedia({ video: fs.readFileSync(video), gifPlayback: true }, { upload: sock.waUploadToServer })
  if (!media?.videoMessage) throw new Error('gagal menyiapkan video header')
  await sock.relayMessage(
    m.chat,
    {
      interactiveMessage: {
        header: { hasMediaAttachment: true, videoMessage: media.videoMessage },
        body: { text: `${c.greet}\n\n${text}` },
        footer: { text: `© ${config.botName}` },
        contextInfo: { forwardingScore: 0, isForwarded: false, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast', quotedMessage: q.message, mentionedJid: [m.sender] },
        nativeFlowMessage: nativeFlowMenu()
      }
    },
    { messageId: 'DZ' + crypto.randomBytes(8).toString('hex').toUpperCase(), additionalNodes: BIZ_NODES }
  )
}

async function sendV11(c) {
  const { sock, m, text } = c
  const widgetUuid = crypto.randomUUID()
  const card = (id, body) => [
    { id: `card_${id}`, component: 'Card', child: `${id}_text` },
    { id: `${id}_text`, component: 'Text', text: body, variant: 'body' }
  ]
  const blocks = text.split('\n\n')
  const components = [
    { id: 'root', component: 'Column', children: blocks.map((_, i) => `card_b${i}`) },
    ...blocks.flatMap((b, i) => card(`b${i}`, b))
  ]
  const buf = await menuThumb()
  let imageMessage = null
  if (buf) imageMessage = (await prepareWAMessageMedia({ image: buf }, { upload: sock.waUploadToServer }))?.imageMessage || null
  const vq = await verifiedQuote(c)
  await relayInteractive(
    sock,
    m.chat,
    {
      header: { hasMediaAttachment: !!imageMessage, ...(imageMessage ? { imageMessage } : {}) },
      nativeFlowMessage: nativeFlowMenu(),
      bloksWidget: {
        uuid: widgetUuid,
        data: JSON.stringify({ version: 'v0.9', createSurface: { surfaceId: `dinomd-widget=${widgetUuid}`, catalogId: 'https://a2ui.org/specification/v0_9/catalogs/basic/catalog.json', components } }),
        type: 'im_a2ui',
        fallback: text
      },
      contextInfo: { expiration: 7776000, ...vq.contextInfo }
    },
    vq.quotedLocation
  )
}

async function sendV12(c) {
  const { sock, m, text } = c
  const vq = await verifiedQuote(c)
  const buf = await menuThumb()
  let imageMessage
  if (buf) imageMessage = (await prepareWAMessageMedia({ image: buf }, { upload: sock.waUploadToServer }))?.imageMessage
  await sock.relayMessage(
    m.chat,
    {
      interactiveMessage: {
        header: { hasMediaAttachment: !!imageMessage, ...(imageMessage ? { imageMessage } : {}) },
        body: { text },
        footer: { text: footerLine() },
        contextInfo: vq.contextInfo,
        nativeFlowMessage: nativeFlowMenu()
      }
    },
    { messageId: 'DZ' + crypto.randomBytes(8).toString('hex').toUpperCase(), additionalNodes: BIZ_NODES }
  )
}

async function sendV13({ sock, m, args, prefix }) {
  const pre = prefix || P()
  const cats = activeCategories().map((c) => ({ id: c.id, title: c.title, cmds: commandsOf(c.categories).flatMap((x) => x.display || [pre + x.name]) }))
  const info = [
    ['Nama', m.pushName || 'User'],
    ['Versi', 'v' + botVersion()],
    ['Fitur', totalFeatures()],
    ['Mode', getSettings().mode === 'self' ? 'Self' : 'Public'],
    ['Prefix', config.prefix.join(' ')],
    ['Runtime', runtime(process.uptime())],
    ['Waktu', clockWIB() + ' WIB']
  ]
  const html = buildRichMenu({ botName: config.botName, info, cats, open: String(args?.[0] || '').toLowerCase() })
  await sendRichHtml(sock, m.chat, html, config.botName)
}

const RENDERERS = { v13: sendV13, v1: sendV1, v2: sendV2, v3: sendV3, v4: sendV4, v5: sendV5, v6: sendV6, v7: sendV7, v8: sendV8, v9: sendV9, v10: sendV10, v11: sendV11, v12: sendV12 }

// ═══ Audio menu (opsional, config.menu.audio) ═══════════════
export async function sendMenuAudio(sock, jid) {
  const src = getSettings().menuAudio || config.menu.audio
  if (!src) return
  try {
    const buf = /^https?:\/\//i.test(src) ? await getBuffer(src, { timeout: 20000 }) : fs.readFileSync(src)
    const ptt = /\.(opus|ogg)$/i.test(src)
    await sock.sendMessage(jid, { audio: buf, mimetype: ptt ? 'audio/ogg; codecs=opus' : 'audio/mpeg', ptt, contextInfo: forwardInfo() })
  } catch (e) {
    log.warn(`Audio menu gagal: ${e.message}`)
  }
}

// ═══ Titik masuk ════════════════════════════════════════════
/**
 * Kirim menu native-flow langsung melalui relayMessage Baileys.
 * Kartu pertama (gambar + caption) tetap satu pesan; daftar kategori
 * sebagai pesan kedua sengaja ditahan selama eksperimen tombol.
 */
export async function sendMenu(ctx, extra = '') {
  const text = deEmoji(standardText(ctx))
  const image = getMenuImage()
  const isDefaultMenu = !extra || extra === categoryIndexText()

  // Variasi .menu all dan .menu <kategori> tetap memakai alur teks sebelumnya.
  if (!isDefaultMenu) {
    let imageSent = false
    if (image) {
      try {
        const buf = await menuThumb()
        await ctx.sock.sendMessage(
          ctx.m.chat,
          { image: buf || { url: image }, caption: text, contextInfo: { mentionedJid: [ctx.m.sender] } },
          { quoted: ctx.m.raw }
        )
        imageSent = true
      } catch (error) {
        log.warn(`Gambar menu gagal dikirim: ${error.message}`)
      }
    }
    if (!imageSent) {
      await ctx.sock.sendMessage(
        ctx.m.chat,
        { text, contextInfo: { mentionedJid: [ctx.m.sender] } },
        { quoted: ctx.m.raw }
      )
    }
    // Kirim daftar menu dalam beberapa pesan agar kategori besar dan .allmenu
    // tidak terpotong oleh batas panjang pesan/renderer WhatsApp.
    const chunks = splitMenuText(deEmoji(extra), 3200)
    for (const chunk of chunks) {
      await ctx.sock.sendMessage(ctx.m.chat, { text: chunk }, { quoted: ctx.m.raw })
    }
    return
  }

  try {
    // Single-select membuka lembar pilihan kategori seperti menu native WhatsApp.
    // Setiap row memakai ID command; smsg() mengekstrak ID dan handler menjalankannya.
    await sendButtons(
      ctx.sock,
      ctx.m.chat,
      {
        image,
        text,
        footer: footerLine(),
        mentions: [ctx.m.sender],
        buttons: [
          button.list('☰ ᴍᴇɴᴜ', categorySections()),
          button.reply('⌕ ɪɴꜰᴏ', `${P()}script`)
        ]
      },
      ctx.m.raw
    )
    return
  } catch (error) {
    log.warn(`Native-flow menu gagal dikirim: ${error.message}`)
    // Fallback: kartu gambar + caption tetap dikirim tanpa tombol.
    if (image) {
      try {
        const buf = await menuThumb()
        await ctx.sock.sendMessage(
          ctx.m.chat,
          { image: buf || { url: image }, caption: text, contextInfo: { mentionedJid: [ctx.m.sender] } },
          { quoted: ctx.m.raw }
        )
        return
      } catch (fallbackError) {
        log.warn(`Fallback gambar menu gagal: ${fallbackError.message}`)
      }
    }
    await ctx.sock.sendMessage(
      ctx.m.chat,
      { text, contextInfo: { mentionedJid: [ctx.m.sender] } },
      { quoted: ctx.m.raw }
    )
  }
}

/** `.menu`, `.menu <kategori>`, `.menu all` */
export async function renderMenu(ctx) {
  const arg = String(ctx.args?.[0] || '').toLowerCase()
  if (arg === 'all') return sendMenu(ctx, allMenuText())
  const cat = config.menuCategories.find((c) => c.id === arg)
  if (cat) return sendMenu(ctx, categoryText(cat) || '╭┈┈⬡「 *ᴋᴏꜱᴏɴɢ* 」\n┃ ✧ Belum ada fitur di kategori ini\n╰┈┈┈┈┈┈┈┈⬡')
  return sendMenu(ctx, categoryIndexText())
}
