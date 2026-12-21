// lib/uploader.js — uploader file/gambar terpadu (pengganti telegra.ph yang sudah tidak menerima upload).
// Urutan provider: catbox -> uguu -> tmpfiles -> 0x0.st. Yang gagal berulang dimatikan sementara (lib/apichain.js).
//   const { upload } = require('./uploader')
//   const url = await upload(buffer, { filename: 'foto.jpg' })
'use strict'

const axios = require('axios')
const FormData = require('form-data')
const apichain = require('./apichain')

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36'
const isUrl = (u) => typeof u === 'string' && /^https?:\/\/\S+$/i.test(u.trim())

const EXT_BY_MIME = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'video/mp4': 'mp4', 'audio/mpeg': 'mp3', 'audio/ogg': 'ogg', 'application/pdf': 'pdf', 'application/zip': 'zip' }

// kenali tipe dari magic bytes (tanpa dependensi) — dipakai untuk memberi nama file yang benar
function sniff(buf) {
  const b = buf.subarray(0, 12)
  const hex = b.toString('hex')
  if (hex.startsWith('ffd8ff')) return { ext: 'jpg', mime: 'image/jpeg' }
  if (hex.startsWith('89504e47')) return { ext: 'png', mime: 'image/png' }
  if (hex.startsWith('47494638')) return { ext: 'gif', mime: 'image/gif' }
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return { ext: 'webp', mime: 'image/webp' }
  if (b.toString('ascii', 4, 8) === 'ftyp') return { ext: 'mp4', mime: 'video/mp4' }
  if (b.toString('ascii', 0, 4) === 'OggS') return { ext: 'ogg', mime: 'audio/ogg' }
  if (b.toString('ascii', 0, 3) === 'ID3' || hex.startsWith('fffb')) return { ext: 'mp3', mime: 'audio/mpeg' }
  if (b.toString('ascii', 0, 4) === '%PDF') return { ext: 'pdf', mime: 'application/pdf' }
  if (hex.startsWith('504b0304')) return { ext: 'zip', mime: 'application/zip' }
  return { ext: 'bin', mime: 'application/octet-stream' }
}

function prep(buffer, o = {}) {
  if (!Buffer.isBuffer(buffer) || !buffer.length) throw Object.assign(new TypeError('Buffer file kosong / tidak valid'), { user: true })
  const t = sniff(buffer)
  let filename = String(o.filename || '').replace(/[^\w.\-]+/g, '_')
  if (!filename || !/\.[A-Za-z0-9]{2,5}$/.test(filename)) filename = `${filename || 'file'}.${(o.mime && EXT_BY_MIME[o.mime]) || t.ext}`
  return { filename, contentType: o.mime || t.mime }
}

const post = (url, form, timeout = 60000) => axios.post(url, form, { headers: { ...form.getHeaders(), 'User-Agent': UA }, timeout, maxBodyLength: Infinity, maxContentLength: Infinity })

// ---- provider (bentuk respons masing-masing sudah dipakai di kode lama bot ini) ----
const providers = {
  catbox: async (buffer, f) => {
    const form = new FormData()
    form.append('reqtype', 'fileupload')
    form.append('fileToUpload', buffer, f)
    const { data } = await post('https://catbox.moe/user/api.php', form)
    if (!isUrl(String(data))) throw new Error('catbox: respons bukan URL')
    return String(data).trim()
  },
  uguu: async (buffer, f) => {
    const form = new FormData()
    form.append('files[]', buffer, f)
    const { data } = await post('https://uguu.se/upload', form)
    const u = data?.files?.[0]?.url
    if (!isUrl(u)) throw new Error('uguu: tidak ada URL')
    return u
  },
  tmpfiles: async (buffer, f) => {
    const form = new FormData()
    form.append('file', buffer, f)
    const { data } = await post('https://tmpfiles.org/api/v1/upload', form)
    const u = data?.data?.url
    if (data?.status !== 'success' || !isUrl(u)) throw new Error('tmpfiles: upload gagal')
    return u.replace('tmpfiles.org/', 'tmpfiles.org/dl/').replace(/^http:/, 'https:') // link langsung (bukan halaman)
  },
  '0x0': async (buffer, f) => {
    const form = new FormData()
    form.append('file', buffer, f)
    const { data } = await post('https://0x0.st', form)
    if (!isUrl(String(data))) throw new Error('0x0.st: respons bukan URL')
    return String(data).trim()
  }
}
const ORDER = ['catbox', 'uguu', 'tmpfiles', '0x0']

/** Unggah buffer -> URL publik. Urutan & breaker diatur apichain. */
async function upload(buffer, o = {}) {
  const f = prep(buffer, o)
  const names = Array.isArray(o.hosts) && o.hosts.length ? o.hosts.filter((n) => providers[n]) : ORDER
  const { result } = await apichain.runDetailed(
    'upload',
    names.map((name) => ({ name, fn: () => providers[name](buffer, f), timeoutMs: 70000 })),
    { isUserError: (e) => e?.user === true, validate: isUrl }
  )
  return result
}

// Verifikasi tambahan (opsional): pastikan URL benar-benar bisa diunduh sebelum dipakai fitur lain
async function uploadVerified(buffer, o = {}) {
  const { result, provider } = await apichain.runDetailed(
    'upload-verified',
    ORDER.map((name) => ({
      name,
      fn: async () => {
        const url = await providers[name](buffer, prep(buffer, o))
        const head = await axios.get(url, { responseType: 'arraybuffer', timeout: 30000, headers: { 'User-Agent': UA, Range: 'bytes=0-0' }, validateStatus: (s) => s < 400 })
        if (!head.status || head.status >= 400) throw new Error(`${name}: URL tidak bisa dibuka`)
        return url
      },
      timeoutMs: 100000
    })),
    { isUserError: (e) => e?.user === true, validate: isUrl }
  )
  return { url: result, provider }
}

module.exports = { upload, uploadVerified, providers, ORDER, sniff, isUrl }
