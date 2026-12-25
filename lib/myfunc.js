// ═══════════════════════════════════════════════════════════
//  lib/myfunc.js • serialisasi pesan `m` + helper umum
// ═══════════════════════════════════════════════════════════
import fs from 'fs'
import os from 'os'
import path from 'path'
import {
  extractMessageContent,
  getContentType,
  downloadContentFromMessage,
  jidNormalizedUser
} from '@whiskeysockets/baileys'
import config from '../config.js'
import { makeReply } from './reply.js'

// ── Util dasar ──────────────────────────────────────────────
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
export const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)]
export const isUrl = (s) => /^https?:\/\/[^\s]+$/i.test(String(s || '').trim())
export const number = (jid) => String(jid || '').split('@')[0].split(':')[0]
export const toJid = (num) => `${String(num).replace(/\D/g, '')}@s.whatsapp.net`

export function runtime(seconds) {
  seconds = Math.floor(Number(seconds) || 0)
  const d = Math.floor(seconds / 86400)
  const h = Math.floor((seconds % 86400) / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return [d && `${d}h`, (d || h) && `${h}j`, (d || h || m) && `${m}m`, `${s}d`].filter(Boolean).join(' ')
}

export function formatBytes(bytes) {
  bytes = Number(bytes) || 0
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let i = -1
  do {
    bytes /= 1024
    i++
  } while (bytes >= 1024 && i < units.length - 1)
  return `${bytes.toFixed(bytes >= 100 ? 0 : 2)} ${units[i]}`
}

const SMALL_CAPS = 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ'
export function smallCaps(text) {
  return String(text).replace(/[a-z]/gi, (c) => SMALL_CAPS[c.toLowerCase().charCodeAt(0) - 97])
}

const WIB_HOUR_FORMATTER = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Jakarta' })
const WIB_CLOCK_FORMATTER = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  weekday: 'long',
  day: '2-digit',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23'
})

export function wibHour() {
  return Number(WIB_HOUR_FORMATTER.format(new Date()))
}

export function greeting() {
  const h = wibHour()
  if (h >= 4 && h <= 10) return { text: 'Pagi', icon: '☼' }
  if (h >= 11 && h <= 14) return { text: 'Siang', icon: '☼' }
  if (h >= 15 && h <= 17) return { text: 'Sore', icon: '☼' }
  return { text: 'Malam', icon: '☾' }
}

export function clockWIB() {
  return WIB_CLOCK_FORMATTER.format(new Date())
}

export function baileysVersion() {
  try {
    const file = path.join(config.root, 'node_modules', '@whiskeysockets', 'baileys', 'package.json')
    return JSON.parse(fs.readFileSync(file, 'utf8')).version
  } catch {
    return 'unknown'
  }
}

// ── Network ─────────────────────────────────────────────────
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36'

export async function getBuffer(url, { timeout = 30000, headers = {} } = {}) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, ...headers }, signal: AbortSignal.timeout(timeout) })
  if (!res.ok) throw new Error(`HTTP ${res.status} saat mengambil ${url}`)
  return Buffer.from(await res.arrayBuffer())
}

export async function fetchJson(url, options = {}) {
  const { timeout = 30000, ...rest } = options
  const res = await fetch(url, {
    ...rest,
    headers: { 'User-Agent': UA, ...(rest.headers || {}) },
    signal: AbortSignal.timeout(timeout)
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

// ── File sementara ──────────────────────────────────────────
export function tmpPath(ext = 'tmp') {
  fs.mkdirSync(config.tmpDir, { recursive: true })
  return path.resolve(config.tmpDir, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`)
}

export function removeFile(...files) {
  for (const f of files) {
    try {
      if (f) fs.rmSync(f, { force: true })
    } catch {}
  }
}

// ── Cache ringan (anti kebocoran RAM) ───────────────────────
export const sentIds = new Set()
export const msgCache = new Map()

// Salinan semua pesan masuk (maks 1500) supaya pesan sekali-lihat bisa diambil lagi lewat .rvo
export const incomingStore = new Map()
export function rememberIncoming(msg) {
  const id = msg?.key?.id
  if (!id || !msg.message) return
  incomingStore.delete(id)
  incomingStore.set(id, { message: msg.message, jids: [msg.key.remoteJid, msg.key.remoteJidAlt].filter(Boolean) })
  while (incomingStore.size > 1500) incomingStore.delete(incomingStore.keys().next().value)
}
export function getStoredMessage(key) {
  const e = key?.id ? incomingStore.get(key.id) : null
  if (!e) return undefined
  const want = [key.remoteJid, key.remoteJidAlt].filter(Boolean)
  if (want.length && e.jids.length && !want.some((j) => e.jids.includes(j))) return undefined
  return e.message
}

export function trackSent(id, message) {
  if (!id) return
  sentIds.add(id)
  if (sentIds.size > 600) sentIds.delete(sentIds.values().next().value)
  if (message) {
    msgCache.set(id, message)
    if (msgCache.size > 300) msgCache.delete(msgCache.keys().next().value)
  }
}

const groupCache = new Map() // jid -> { meta, at }
const groupPending = new Map() // jid -> Promise<meta>
const GROUP_TTL = 5 * 60 * 1000

export async function getGroupMeta(sock, jid, force = false) {
  const hit = groupCache.get(jid)
  if (!force && hit && Date.now() - hit.at < GROUP_TTL) return hit.meta

  // Gabungkan permintaan metadata yang datang bersamaan untuk grup yang sama.
  // Ini mencegah banyak groupMetadata request saat pesan grup masuk beruntun.
  const pending = groupPending.get(jid)
  if (pending) return pending

  const task = (async () => {
    const meta = await sock.groupMetadata(jid)
    // Jangan menyimpan hasil lama jika cache grup sudah di-invalidate saat request berjalan.
    if (groupPending.get(jid) === task) {
      groupCache.set(jid, { meta, at: Date.now() })
      if (groupCache.size > 200) groupCache.delete(groupCache.keys().next().value)
    }
    return meta
  })()

  groupPending.set(jid, task)
  try {
    return await task
  } finally {
    if (groupPending.get(jid) === task) groupPending.delete(jid)
  }
}

export const cachedGroupMeta = (jid) => groupCache.get(jid)?.meta
export const invalidateGroup = (jid) => {
  groupCache.delete(jid)
  groupPending.delete(jid)
}
export const clearGroupCache = () => {
  groupCache.clear()
  groupPending.clear()
}

// ── Info admin (kompatibel LID & nomor biasa) ───────────────
export function getAdminInfo(meta, m) {
  const admins = new Set()
  for (const p of meta?.participants || []) {
    if (!p.admin) continue
    for (const id of [p.id, p.lid, p.phoneNumber]) if (id) admins.add(number(id))
  }
  const senderNums = m.senderIds.map(number)
  const botNums = [m.botJid, m.botLid].filter(Boolean).map(number)
  return {
    isAdmin: senderNums.some((n) => admins.has(n)),
    isBotAdmin: botNums.some((n) => admins.has(n))
  }
}

// ── Target user (mention / reply / nomor) ───────────────────
export function getTargets(m, args = []) {
  const out = new Set(m.mentionedJid || [])
  if (m.quoted?.sender) out.add(m.quoted.sender)
  for (const a of args) {
    const d = String(a).replace(/\D/g, '')
    if (d.length >= 8 && d.length <= 15 && !a.startsWith('@')) out.add(toJid(d))
  }
  return [...out]
}

// ── Download media ──────────────────────────────────────────
async function streamToBuffer(stream) {
  const chunks = []
  for await (const chunk of stream) chunks.push(chunk)
  return Buffer.concat(chunks)
}

export async function downloadMedia(content, type) {
  const kindMap = { ptvMessage: 'video' }
  const kind = kindMap[type] || type.replace('Message', '')
  const stream = await downloadContentFromMessage(content[type], kind)
  return streamToBuffer(stream)
}

// ── Ekstrak teks ────────────────────────────────────────────
function extractText(content, type) {
  const c = content?.[type]
  if (!c) return ''
  switch (type) {
    case 'conversation':
      return String(c)
    case 'extendedTextMessage':
      return c.text || ''
    case 'imageMessage':
    case 'videoMessage':
    case 'documentMessage':
      return c.caption || ''
    case 'buttonsResponseMessage':
      return c.selectedButtonId || ''
    case 'listResponseMessage':
      return c.singleSelectReply?.selectedRowId || ''
    case 'templateButtonReplyMessage':
      return c.selectedId || ''
    case 'interactiveResponseMessage': {
      try {
        const p = JSON.parse(c.nativeFlowResponseMessage?.paramsJson || '{}')
        return p.id || c.body?.text || ''
      } catch {
        return c.body?.text || ''
      }
    }
    default:
      return ''
  }
}

const MEDIA_TYPES = new Set(['imageMessage', 'videoMessage', 'audioMessage', 'stickerMessage', 'documentMessage', 'ptvMessage'])

async function resolvePN(sock, lid) {
  try {
    const pn = await sock.signalRepository?.lidMapping?.getPNForLID?.(lid)
    return pn ? jidNormalizedUser(pn) : null
  } catch {
    return null
  }
}

// ── Serializer utama ────────────────────────────────────────
export async function smsg(sock, raw) {
  if (!raw?.message || !raw.key) return null

  const key = raw.key
  const ts = raw.messageTimestamp
  const m = {
    raw,
    key,
    id: key.id,
    chat: key.remoteJid,
    fromMe: !!key.fromMe,
    pushName: raw.pushName || '',
    timestamp: Number(typeof ts === 'object' && ts ? ts.toNumber?.() ?? ts.low : ts) || Math.floor(Date.now() / 1000)
  }
  m.isGroup = m.chat.endsWith('@g.us')

  // Identitas bot
  m.botJid = jidNormalizedUser(sock.user?.id || '')
  m.botLid = sock.user?.lid ? jidNormalizedUser(sock.user.lid) : ''

  // Pengirim (LID / nomor)
  let sender = m.fromMe ? m.botJid : m.isGroup ? key.participant : key.remoteJid
  sender = sender ? jidNormalizedUser(sender) : ''
  let alt = m.isGroup ? key.participantAlt : key.remoteJidAlt
  alt = alt ? jidNormalizedUser(alt) : ''
  let pn = sender.endsWith('@s.whatsapp.net') ? sender : alt.endsWith('@s.whatsapp.net') ? alt : ''
  if (!pn && sender.endsWith('@lid')) pn = (await resolvePN(sock, sender)) || ''

  m.sender = sender
  m.senderPN = pn
  m.senderIds = [...new Set([sender, alt, pn].filter(Boolean))]
  m.number = number(pn || sender)

  // Konten pesan
  const content = extractMessageContent(raw.message)
  const type = getContentType(content) || ''
  const node = content?.[type]
  m.content = content
  m.type = type
  m.text = String(extractText(content, type) || '')
  m.isButtonReply = ['buttonsResponseMessage', 'listResponseMessage', 'templateButtonReplyMessage', 'interactiveResponseMessage'].includes(type)
  m.isMedia = MEDIA_TYPES.has(type)
  m.mimetype = node?.mimetype || ''
  m.isViewOnce = !!node?.viewOnce
  m.mentionedJid = node?.contextInfo?.mentionedJid || []
  m.download = () => downloadMedia(content, type)

  // Pesan yang di-reply
  const ci = node?.contextInfo
  if (ci?.quotedMessage) {
    const qc = extractMessageContent(ci.quotedMessage)
    const qt = getContentType(qc)
    if (qc && qt) {
      const qSender = ci.participant ? jidNormalizedUser(ci.participant) : m.isGroup ? '' : m.chat
      const qn = number(qSender)
      m.quoted = {
        id: ci.stanzaId,
        sender: qSender,
        fromMe: [number(m.botJid), number(m.botLid)].includes(qn),
        key: { remoteJid: m.chat, fromMe: [number(m.botJid), number(m.botLid)].includes(qn), id: ci.stanzaId, participant: m.isGroup ? qSender : undefined },
        content: qc,
        type: qt,
        text: extractText(qc, qt),
        mimetype: qc[qt]?.mimetype || '',
        isMedia: MEDIA_TYPES.has(qt),
        isViewOnce: !!qc[qt]?.viewOnce,
        mentionedJid: qc[qt]?.contextInfo?.mentionedJid || [],
        download: () => downloadMedia(qc, qt)
      }
    }
  }

  // Alias kompatibilitas untuk plugin maker/legacy yang memakai bentuk pesan Baileys lama.
  // Field ini diturunkan dari serializer resmi di atas; tidak mengubah raw message.
  m.mtype = type
  m.msg = node
  m.message = raw.message
  m.isImage = type === 'imageMessage'
  m.isVideo = type === 'videoMessage' || type === 'ptvMessage'
  m.isAudio = type === 'audioMessage'
  m.isSticker = type === 'stickerMessage'
  m.isDocument = type === 'documentMessage'
  m.isQuoted = !!m.quoted
  m.hasQuotedMedia = !!(m.quoted && m.quoted.isMedia)
  if (m.quoted) {
    const quotedNode = m.quoted.content?.[m.quoted.type]
    Object.assign(m.quoted, {
      mtype: m.quoted.type,
      msg: quotedNode,
      message: m.quoted.content,
      body: m.quoted.text || '',
      caption: m.quoted.text || '',
      isImage: m.quoted.type === 'imageMessage',
      isVideo: m.quoted.type === 'videoMessage' || m.quoted.type === 'ptvMessage',
      isAudio: m.quoted.type === 'audioMessage',
      isSticker: m.quoted.type === 'stickerMessage',
      isDocument: m.quoted.type === 'documentMessage'
    })
  }

  // Shortcut
  const fake = makeReply(sock, m)
  m.reply = (text, options = {}) =>
    typeof text === 'string' && !Object.keys(options || {}).filter((k) => k !== 'mentions').length
      ? fake(text, options?.mentions)
      : sock.sendMessage(m.chat, { text, ...options }, { quoted: raw })
  m.fakeReply = fake
  m.send = (payload, options = {}) => sock.sendMessage(m.chat, payload, { quoted: raw, ...options })
  m.react = async () => {} // reaksi emoji dimatikan (DAFZZ BOT tanpa emoji)
  m.delete = () => sock.sendMessage(m.chat, { delete: key })

  return m
}

// ── Resource panel (RAM / CPU / disk) ───────────────────────
function readNum(file) {
  try {
    const v = fs.readFileSync(file, 'utf8').trim()
    if (!v || v === 'max') return 0
    const n = Number(v)
    return Number.isFinite(n) ? n : 0
  } catch {
    return 0
  }
}

export function getResources() {
  const mem = process.memoryUsage()
  let limit = readNum('/sys/fs/cgroup/memory.max') || readNum('/sys/fs/cgroup/memory/memory.limit_in_bytes')
  if (limit >= os.totalmem()) limit = 0 // dianggap tak terbatas
  const used = readNum('/sys/fs/cgroup/memory.current') || readNum('/sys/fs/cgroup/memory/memory.usage_in_bytes')

  let disk = null
  try {
    const s = fs.statfsSync(process.cwd())
    disk = { total: s.blocks * s.bsize, free: s.bavail * s.bsize }
  } catch {}

  const cpus = os.cpus() || []
  return {
    rss: mem.rss,
    heapUsed: mem.heapUsed,
    heapTotal: mem.heapTotal,
    limit,
    containerUsed: used,
    hostTotal: os.totalmem(),
    hostFree: os.freemem(),
    cpuModel: cpus[0]?.model?.trim() || 'Unknown',
    cpuCores: cpus.length,
    load: os.loadavg(),
    disk
  }
}

export async function botCpuPercent(sampleMs = 400) {
  const start = process.cpuUsage()
  await sleep(sampleMs)
  const d = process.cpuUsage(start)
  return ((d.user + d.system) / 1000 / sampleMs) * 100
}
