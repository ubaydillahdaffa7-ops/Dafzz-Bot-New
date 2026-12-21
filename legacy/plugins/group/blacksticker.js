// DAFZZ BOT
'use strict'
/*
 * Plugin : blstik — blacklist stiker di grup (port dari Lulli Bot / JoooTzyh)
 * Pakai  : .blstik (reply stiker)        -> masukkan ke daftar hitam
 *          .whitesticker (reply stiker)  -> keluarkan dari daftar hitam
 *          .listblstik                   -> lihat daftar
 * Syarat : di grup, pengirim admin grup / owner.
 * Penegakan: handler.js memanggil enforce() untuk setiap stiker masuk di grup;
 *            kalau cocok & bot admin -> pesan stiker dihapus.
 * DB     : database/blacklist_sticker.json (format sama dengan versi asal)
 */
const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

const DB = path.join(__dirname, '..', '..', 'database', 'blacklist_sticker.json')
const REMOVE = new Set(['whitesticker', 'unblstik', 'unblsticker', 'unblackliststiker', 'delblstik', 'unblacksticker'])
const LIST = new Set(['listblstik', 'listblsticker'])

const num = (jid) => String(jid || '').split('@')[0].split(':')[0]
const isAdminRole = (p) => p?.admin === 'admin' || p?.admin === 'superadmin'
const matches = (p, ids) => [p.id, p.lid, p.jid, p.phoneNumber].some((x) => x && ids.has(num(x)))

// sha256 stiker -> base64 (32 byte), menerima Buffer/Uint8Array/array/hex/base64
function normHash(v) {
  if (!v) return null
  try {
    let b
    if (Buffer.isBuffer(v) || v instanceof Uint8Array) b = Buffer.from(v)
    else if (Array.isArray(v)) b = Buffer.from(v)
    else if (typeof v === 'object' && v.type === 'Buffer' && Array.isArray(v.data)) b = Buffer.from(v.data)
    else if (typeof v === 'object' && Object.keys(v).length && Object.values(v).every((x) => typeof x === 'number')) b = Buffer.from(Object.values(v))
    else if (typeof v === 'string') {
      const s = v.trim()
      if (!s) return null
      b = /^[a-f\d]{64}$/i.test(s) ? Buffer.from(s, 'hex') : Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64')
    } else return null
    return b.length === 32 ? b.toString('base64') : null
  } catch { return null }
}

function readDb() {
  if (!fs.existsSync(DB)) return []
  let raw
  try { raw = JSON.parse(fs.readFileSync(DB, 'utf8')) } catch (e) { throw new Error('Database blacklist stiker tidak dapat dibaca: ' + e.message) }
  if (Array.isArray(raw)) return raw
  const hashes = Array.isArray(raw?.sha256) ? raw.sha256 : Array.isArray(raw?.stickers) ? raw.stickers : []
  const visual = Array.isArray(raw?.visual) ? raw.visual : []
  return Array.from({ length: Math.max(hashes.length, visual.length) }, (_, i) => {
    const h = hashes[i]
    return h && typeof h === 'object'
      ? { ...h, sha256: normHash(h.sha256) || h.sha256 || null, visual: h.visual || visual[i] || null }
      : { sha256: normHash(h) || h || null, visual: visual[i] || null, addedBy: 'Admin', date: '' }
  })
}

function writeDb(list) {
  fs.mkdirSync(path.dirname(DB), { recursive: true })
  const out = list.map((e, i) => ({
    id: i + 1, sha256: normHash(e.sha256) || e.sha256 || null, visual: e.visual || null,
    addedBy: e.addedBy || 'Admin', date: e.date || ''
  }))
  fs.writeFileSync(DB + '.tmp', JSON.stringify(out, null, 2))
  fs.renameSync(DB + '.tmp', DB)
}

// sidik visual 16x16 grayscale (tahan terhadap re-encode stiker); null kalau sharp tidak ada
async function visualHash(buf) {
  try {
    const sharp = require('sharp')
    const raw = await sharp(buf, { animated: false, page: 0 }).resize(16, 16, { fit: 'fill' }).grayscale().raw().toBuffer()
    return crypto.createHash('sha256').update(raw).digest('hex')
  } catch { return null }
}

const inList = (list, sha, vis) => list.findIndex((e) =>
  (sha && e?.sha256 && normHash(e.sha256) === sha) || (vis && e?.visual && e.visual === vis))

// Dipanggil handler untuk tiap stiker masuk di grup. Hapus kalau ada di daftar hitam & bot admin.
async function enforce(sock, m) {
  let list
  try { list = readDb() } catch { return false }
  if (!list.length) return false
  const content = m.msg?.message
  const st = content?.stickerMessage || content?.ephemeralMessage?.message?.stickerMessage || content?.viewOnceMessage?.message?.stickerMessage
  let sha = normHash(st?.fileSha256)
  let hit = sha && inList(list, sha, null) !== -1
  if (!hit && list.some((e) => e.visual)) {
    const buf = await m.download().catch(() => null)
    if (Buffer.isBuffer(buf) && buf.length) hit = inList(list, null, await visualHash(buf)) !== -1
  }
  if (!hit) return false
  const meta = await sock.groupMetadata(m.chat).catch(() => null)
  if (!meta) return false
  const botIds = new Set([num(sock.user?.id), num(sock.user?.lid)].filter(Boolean))
  if (!meta.participants?.some((p) => matches(p, botIds) && isAdminRole(p))) return false
  const senderIds = new Set([num(m.sender), ...(m.altIds || []).map(num)].filter(Boolean))
  if (meta.participants?.some((p) => matches(p, senderIds) && isAdminRole(p))) return false // admin dibiarkan
  await sock.sendMessage(m.chat, { delete: m.key }).catch(() => {})
  return true
}

module.exports = {
  platform: 'whatsapp',
  name: 'blstik',
  alias: ['blackliststiker', 'blsticker', 'listblstik', 'listblsticker', ...REMOVE],
  category: 'group',
  group: true,
  desc: 'Blacklist stiker di grup (reply stiker) — .blstik / .whitesticker / .listblstik',
  enforce,

  async run(ctx) {
    const { sock, m, command, reply, isOwner } = ctx
    const cmd = String(command || '').toLowerCase()
    const react = (e) => sock.sendMessage(m.chat, { react: { text: e, key: m.key } }).catch(() => {})

    const meta = await sock.groupMetadata(m.chat).catch(() => null)
    if (!meta) return reply('Gagal mengambil metadata grup.')
    const senderIds = new Set([num(m.sender), ...(m.altIds || []).map(num)].filter(Boolean))
    if (!isOwner && !meta.participants?.some((p) => matches(p, senderIds) && isAdminRole(p))) return reply('Khusus admin grup / owner.')

    let list
    try { list = readDb() } catch (e) { return reply('❌ ' + e.message) }

    if (LIST.has(cmd)) {
      if (!list.length) return reply('📂 Daftar blacklist stiker masih kosong.')
      const rows = list.map((e, i) => `*#${i + 1}* • Oleh: ${num(e.addedBy || 'Admin')}${e.date ? ` (${e.date})` : ''}`)
      return reply(`*📋 DAFTAR BLACKLIST STIKER (${list.length})*\n\n${rows.join('\n')}`)
    }

    const remove = REMOVE.has(cmd)
    const q = m.quoted
    const st = q?.message && (q.message.stickerMessage || q.message.audioStickerMessage?.message?.stickerMessage)
    if (!q || (q.type !== 'stickerMessage' && !st)) return reply(`⚠️ Balas (reply) stiker dengan perintah *${remove ? 'whitesticker' : 'blstik'}*!`)

    await react('🕒')
    let sha = normHash(st?.fileSha256)
    let vis = null
    const buf = await q.download().catch(() => null)
    if (Buffer.isBuffer(buf) && buf.length) {
      if (!sha) sha = crypto.createHash('sha256').update(buf).digest('base64')
      vis = await visualHash(buf)
    }
    if (!sha && !vis) {
      await react('❌')
      return reply(`⚠️ Gagal membaca data stiker. Pastikan membalas stiker yang valid dengan perintah *${remove ? 'whitesticker' : 'blstik'}*!`)
    }

    const idx = inList(list, sha, vis)
    if (remove) {
      if (idx === -1) { await react('❌'); return reply('⚠️ Stiker ini tidak ada di dalam daftar hitam.') }
      list.splice(idx, 1); writeDb(list)
      await react('✅')
      return reply('✅ Stiker berhasil dihapus dari daftar hitam!')
    }
    if (idx !== -1) { await react('⚠️'); return reply('⚠️ Stiker ini sudah terdaftar di dalam daftar hitam!') }
    list.push({ sha256: sha, visual: vis, addedBy: m.sender || 'Admin', date: new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) })
    writeDb(list)
    await react('✅')
    return reply('✅ *Stiker berhasil dimasukkan ke daftar hitam!*\nBot perlu jadi admin supaya stiker ini otomatis dihapus.')
  }
}
