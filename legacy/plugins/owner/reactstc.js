// DAFZZ BOT
'use strict'
// React stiker yang menempel di chat (messageAssociation tipe 11).
//   .addstc            (owner) reply stiker -> simpan ke database
//   .delstc <jumlah>   (owner) hapus stiker dari urutan paling awal
//   .clearstc          (owner) hapus semua stiker
//   .reactstc <jumlah> (owner) reply chat target -> kirim reaksi stiker berurutan & berputar
const fs = require('fs')
const path = require('path')

const DB = path.join(__dirname, '..', '..', 'database', 'reactstc.json')
const MAX_REACT = 100
const DELAY = 500
const KEYS = ['url', 'fileSha256', 'fileEncSha256', 'mediaKey', 'mimetype', 'directPath', 'fileLength', 'mediaKeyTimestamp', 'isAnimated', 'isAvatar']

const load = () => {
  try {
    if (!fs.existsSync(DB)) { fs.mkdirSync(path.dirname(DB), { recursive: true }); fs.writeFileSync(DB, '[]') }
    const d = JSON.parse(fs.readFileSync(DB, 'utf8'))
    return Array.isArray(d) ? d : []
  } catch { return [] }
}
const save = (l) => fs.writeFileSync(DB, JSON.stringify(l, null, 2))
const idOf = (j) => String(j || '').split('@')[0].split(':')[0]
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const running = new Set()

// Buffer/Uint8Array -> base64 supaya aman disimpan sebagai JSON
const pack = (v) => (v && typeof v === 'object' && (v.type === 'Buffer' || v instanceof Uint8Array || Buffer.isBuffer(v)))
  ? (v.data ? Buffer.from(v.data) : Buffer.from(v)).toString('base64') : v
const unpack = (st) => {
  const o = { ...st }
  for (const k of ['fileSha256', 'fileEncSha256', 'mediaKey']) if (typeof o[k] === 'string') o[k] = Buffer.from(o[k], 'base64')
  return o
}

module.exports = {
  name: 'reactstc',
  command: ['reactstc', 'addstc', 'delstc', 'clearstc'],
  multi: true,
  category: 'owner',
  owner: true,
  desc: 'React stiker menempel di chat (reactstc/addstc/delstc/clearstc)',
  descs: {
    reactstc: 'Reply chat target lalu .reactstc <jumlah> — kirim reaksi stiker',
    addstc: 'Reply stiker untuk disimpan ke database react',
    delstc: 'Hapus stiker dari urutan paling awal: .delstc <jumlah>',
    clearstc: 'Hapus semua stiker react'
  },
  run: async ({ sock, m, command, args, prefix, reply }) => {
    const cmd = String(command).toLowerCase()
    const p = prefix || '.'

    if (cmd === 'addstc') {
      if (!m.quoted) return reply('Reply stiker yang mau ditambahkan')
      const qm = m.quoted.message || {}
      const inner = qm.stickerMessage || qm.ephemeralMessage?.message?.stickerMessage || qm.viewOnceMessage?.message?.stickerMessage
      if (!inner) return reply('Yang kamu reply bukan sticker')
      const st = {}
      for (const k of KEYS) if (inner[k] !== undefined && inner[k] !== null) st[k] = pack(inner[k])
      if (!st.mediaKey || !st.directPath) return reply('Data sticker tidak lengkap, coba sticker lain')
      if (st.fileLength && typeof st.fileLength === 'object') st.fileLength = Number(st.fileLength.low ?? st.fileLength)
      if (st.mediaKeyTimestamp && typeof st.mediaKeyTimestamp === 'object') st.mediaKeyTimestamp = Number(st.mediaKeyTimestamp.low ?? st.mediaKeyTimestamp)
      const list = load()
      if (list.some((s) => s.fileSha256 === st.fileSha256)) return reply('Sticker ini sudah ada di database')
      list.push(st); save(list)
      return reply(`Sticker berhasil ditambahkan! Total sticker: ${list.length}`)
    }

    if (cmd === 'delstc') {
      const list = load()
      if (!list.length) return reply('Database sticker masih kosong')
      const n = parseInt(args[0], 10)
      if (isNaN(n) || n < 1) return reply(`Contoh: ${p}delstc 1`)
      if (n > list.length) return reply(`Total sticker di database cuma ${list.length}`)
      list.splice(0, n); save(list)
      return reply(`Berhasil menghapus ${n} sticker. Sisa sticker: ${list.length}`)
    }

    if (cmd === 'clearstc') {
      const total = load().length
      if (!total) return reply('Database sticker sudah kosong')
      save([])
      return reply(`Berhasil menghapus semua sticker (${total} sticker)`)
    }

    // reactstc
    if (!m.quoted) return reply('Reply chat orang yang mau di-react stiker')
    const stickers = load()
    if (!stickers.length) return reply(`Database sticker masih kosong, tambah dulu pakai ${p}addstc`)
    const asked = parseInt(args[0], 10)
    if (isNaN(asked) || asked < 1) return reply(`Contoh: ${p}reactstc 30`)
    const n = Math.min(asked, MAX_REACT)
    if (running.has(m.chat)) return reply('Reaksi stiker di chat ini masih berjalan, tunggu selesai.')

    const stanzaId = m.quoted.id
    const quotedSender = m.quoted.sender || m.contextInfo?.participant
    if (!stanzaId) return reply('Gagal membaca pesan yang di-reply, coba reply ulang.')
    const mine = [sock.user?.id, sock.user?.lid].filter(Boolean).map(idOf)
    const isMine = mine.includes(idOf(quotedSender))
    const targetKey = { remoteJid: m.chat, fromMe: isMine, id: stanzaId, ...(m.isGroup && !isMine ? { participant: quotedSender } : {}) }

    running.add(m.chat)
    let sent = 0
    try {
      for (let i = 0; i < n; i++) {
        await sock.relayMessage(m.chat, {
          messageContextInfo: { messageAssociation: { associationType: 11, parentMessageKey: targetKey } },
          stickerMessage: unpack(stickers[i % stickers.length])
        }, {})
        sent++
        if (i < n - 1) await sleep(DELAY)
      }
    } catch (e) {
      console.error('[REACTSTC]', e.message)
      return reply(`❌ Berhenti di ${sent}/${n} reaksi: ${e.message}`)
    } finally { running.delete(m.chat) }
    if (asked > MAX_REACT) return reply(`ℹ️ Dibatasi maksimal ${MAX_REACT} reaksi per perintah. Terkirim: ${sent}.`)
  }
}
