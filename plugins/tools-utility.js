// ═══════════════════════════════════════════════════════════
// DAFZZ BOT • Public utility commands
// Semua fitur tersedia untuk pengguna umum, tanpa API key.
// ═══════════════════════════════════════════════════════════
import config from '../config.js'
import db, { getUser, markDirty, saveDB } from '../lib/database.js'
import { smallCaps } from '../lib/myfunc.js'
import { makeReply } from '../lib/reply.js'

const PREFIX = () => config.prefix?.[0] || '.'

function getCommandInput(ctx) {
  const direct = String(ctx.text ?? '').trim()
  if (direct) return direct
  const args = Array.isArray(ctx.args) ? ctx.args.join(' ').trim() : ''
  if (args) return args

  // Fallback untuk serializer/alias yang tidak mengisi ctx.text.
  const full = String(ctx.m?.text || '').trim()
  const prefix = String(ctx.prefix || PREFIX())
  const command = String(ctx.command || ctx.cmd?.name || '').trim()
  if (!full || !command) return ''
  const head = prefix + command
  if (full.toLowerCase() === head.toLowerCase()) return ''
  return full.toLowerCase().startsWith(head.toLowerCase() + ' ')
    ? full.slice(head.length).trim()
    : ''
}

function cardText(title, lines) {
  return [
    `╭┈┈⬡「 *${smallCaps(title)}* 」`,
    '┃',
    ...lines.map((line) => `┃ ✧ ${line}`),
    '┃',
    '╰┈┈┈┈┈┈┈┈⬡',
    `> ${config.botName}`
  ].join('\n')
}

// Gunakan sistem reply global agar seluruh kartu memakai imgdokumen.jpg,
// thumbnail lokal dan layout dokumen ringkas yang sama dengan tools lain.
async function sendCard(sock, chat, title, lines, options = {}) {
  const caption = cardText(title, lines)
  const reply = makeReply(sock, {
    chat,
    raw: options.quoted,
    sender: options.mentions?.[0] || '',
    number: String(options.mentions?.[0] || '').split('@')[0],
    pushName: ''
  })
  await reply(caption, options.mentions || [])
}

async function sendLongText(sock, chat, text, quoted) {
  await sock.sendMessage(chat, { text }, quoted ? { quoted } : undefined)
}

class UtilityError extends Error {
  constructor(message) {
    super(message)
    this.name = 'UtilityError'
  }
}

async function executeUtility(ctx, title, task) {
  try {
    await task()
  } catch (error) {
    const message = error instanceof UtilityError
      ? error.message
      : 'Terjadi kendala saat memproses permintaan. Periksa format lalu coba lagi.'
    try {
      await sendCard(ctx.sock, ctx.m.chat, `${title} • GAGAL`, [message], { quoted: ctx.m.raw })
    } catch {}
    const reported = new Error(message)
    reported.userNotified = true
    throw reported
  }
}

const UNIT_ALIASES = {
  mm: 'mm', millimeter: 'mm', millimeters: 'mm',
  cm: 'cm', centimeter: 'cm', centimeters: 'cm',
  m: 'm', meter: 'm', meters: 'm',
  km: 'km', kilometer: 'km', kilometers: 'km',
  in: 'in', inch: 'in', inches: 'in',
  ft: 'ft', foot: 'ft', feet: 'ft',
  yd: 'yd', yard: 'yd', yards: 'yd',
  mi: 'mi', mile: 'mi', miles: 'mi',
  mg: 'mg', milligram: 'mg', milligrams: 'mg',
  g: 'g', gram: 'g', grams: 'g',
  kg: 'kg', kilogram: 'kg', kilograms: 'kg',
  t: 't', ton: 't', tonne: 't',
  lb: 'lb', lbs: 'lb', pound: 'lb', pounds: 'lb',
  oz: 'oz', ounce: 'oz', ounces: 'oz',
  ml: 'ml', milliliter: 'ml', milliliters: 'ml',
  l: 'l', liter: 'l', litre: 'l', liters: 'l', litres: 'l',
  m3: 'm3', 'm³': 'm3',
  gal: 'gal', gallon: 'gal', gallons: 'gal',
  'm/s': 'm/s', 'km/h': 'km/h', kph: 'km/h', mph: 'mph',
  b: 'b', byte: 'b', bytes: 'b',
  kb: 'kb', kib: 'kib', mb: 'mb', mib: 'mib',
  gb: 'gb', gib: 'gib', tb: 'tb', tib: 'tib',
  c: 'c', '°c': 'c', celsius: 'c',
  f: 'f', '°f': 'f', fahrenheit: 'f',
  k: 'k', kelvin: 'k'
}

const UNIT_GROUPS = {
  length: { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344 },
  mass: { mg: 0.000001, g: 0.001, kg: 1, t: 1000, lb: 0.45359237, oz: 0.028349523125 },
  volume: { ml: 0.001, l: 1, m3: 1000, gal: 3.785411784 },
  speed: { 'm/s': 1, 'km/h': 1 / 3.6, mph: 0.44704 },
  data: { b: 1, kb: 1000, mb: 1000000, gb: 1000000000, tb: 1000000000000, kib: 1024, mib: 1048576, gib: 1073741824, tib: 1099511627776 }
}

function convertUnit(value, from, to) {
  const a = UNIT_ALIASES[from.toLowerCase()]
  const b = UNIT_ALIASES[to.toLowerCase()]
  if (!a || !b) throw new UtilityError('Satuan tidak dikenali. Coba km, m, kg, lb, liter, mph, MB, atau °C.')
  if (['c', 'f', 'k'].includes(a) || ['c', 'f', 'k'].includes(b)) {
    if (!['c', 'f', 'k'].includes(a) || !['c', 'f', 'k'].includes(b)) throw new UtilityError('Suhu hanya bisa dikonversi ke °C, °F, atau K.')
    const c = a === 'c' ? value : a === 'f' ? (value - 32) * 5 / 9 : value - 273.15
    const result = b === 'c' ? c : b === 'f' ? c * 9 / 5 + 32 : c + 273.15
    return { result, group: 'Suhu' }
  }
  const group = Object.entries(UNIT_GROUPS).find(([, units]) => Object.hasOwn(units, a) && Object.hasOwn(units, b))
  if (!group) throw new UtilityError('Kedua satuan harus berasal dari kelompok yang sama.')
  return { result: value * group[1][a] / group[1][b], group: group[0] }
}

function fmt(value) {
  return Number(value).toLocaleString('id-ID', { maximumFractionDigits: 8 })
}

function parseDate(input) {
  const s = String(input || '').trim()
  let y, m, d
  let match = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
  if (match) [, y, m, d] = match.map(Number)
  else {
    match = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/)
    if (match) [, d, m, y] = match.map(Number)
  }
  if (!y) throw new UtilityError('Tanggal tidak valid. Gunakan DD-MM-YYYY atau YYYY-MM-DD.')
  const date = new Date(Date.UTC(y, m - 1, d))
  if (y < 1000 || y > 9999 || date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
    throw new UtilityError('Tanggal tidak valid. Periksa tanggal, bulan, dan tahun.')
  }
  return date
}

function formatDate(date) {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'UTC', weekday: 'long', day: '2-digit', month: 'long', year: 'numeric'
  }).format(date)
}

function parseDuration(input) {
  const s = String(input || '').toLowerCase().replace(/\s+/g, '')
  const parts = [...s.matchAll(/(\d+)(s|m|h|d|w)/g)]
  if (!parts.length || parts.map((p) => p[0]).join('') !== s) return 0
  const factors = { s: 1000, m: 60000, h: 3600000, d: 86400000, w: 604800000 }
  return parts.reduce((sum, p) => sum + Number(p[1]) * factors[p[2]], 0)
}

function getUserKey(m) {
  return String(m.number || m.sender || '').split('@')[0].replace(/\D/g, '')
}

function persist() {
  markDirty()
  saveDB()
}

let reminderBusy = false
async function processDueReminders() {
  if (reminderBusy) return
  const sock = globalThis.__dafzzActiveSocket
  if (!sock?.sendMessage) return
  reminderBusy = true
  try {
    const now = Date.now()
    for (const [userKey, user] of Object.entries(db.data.users || {})) {
      const reminders = Array.isArray(user.reminders) ? user.reminders : []
      for (const item of [...reminders]) {
        if (!item?.dueAt || item.dueAt > now || item.retryAt > now) continue
        try {
          await sendCard(sock, item.chat, 'PENGINGAT SELESAI', [
            item.text,
            `Dibuat oleh: @${item.number}`,
            `ID: ${item.id}`
          ], { mentions: item.sender ? [item.sender] : [] })
          user.reminders = user.reminders.filter((x) => x.id !== item.id)
          persist()
        } catch {
          item.retryAt = now + 60000
          persist()
        }
      }
      if (user.reminders && !user.reminders.length) delete user.reminders
    }
  } finally {
    reminderBusy = false
  }
}
const reminderTicker = setInterval(() => { void processDueReminders() }, 5000)
reminderTicker.unref?.()

const timers = new Map()
function timerId() {
  return Math.random().toString(36).slice(2, 7).toUpperCase()
}

const timezoneAliases = {
  jakarta: 'Asia/Jakarta', wib: 'Asia/Jakarta',
  makassar: 'Asia/Makassar', wita: 'Asia/Makassar',
  jayapura: 'Asia/Jayapura', wit: 'Asia/Jayapura',
  tokyo: 'Asia/Tokyo', japan: 'Asia/Tokyo',
  seoul: 'Asia/Seoul', korea: 'Asia/Seoul',
  singapore: 'Asia/Singapore',
  london: 'Europe/London', uk: 'Europe/London',
  paris: 'Europe/Paris', berlin: 'Europe/Berlin',
  'new york': 'America/New_York', nyc: 'America/New_York',
  'los angeles': 'America/Los_Angeles', la: 'America/Los_Angeles',
  dubai: 'Asia/Dubai', sydney: 'Australia/Sydney',
  utc: 'UTC', gmt: 'UTC'
}

function resolveTimezone(value) {
  const key = value.trim().toLowerCase()
  return timezoneAliases[key] || value.trim()
}

export default [
  {
    name: 'unit',
    alias: ['konversisatuan'],
    category: 'tools',
    desc: 'Konversi panjang, berat, suhu, volume, kecepatan, dan data',
    usage: '<angka> <satuan_asal> to <satuan_tujuan>',
    run: (ctx) => executeUtility(ctx, 'KONVERTER SATUAN', async () => {
      const match = getCommandInput(ctx).match(/^(-?\d+(?:[.,]\d+)?)\s+(\S+)\s+(?:to|ke)\s+(\S+)$/i)
      if (!match) throw new UtilityError(`Format: ${PREFIX()}unit 100 km to mile\nContoh lain: ${PREFIX()}unit 25 c to f`)
      const value = Number(match[1].replace(',', '.'))
      if (!Number.isFinite(value)) throw new UtilityError('Angka tidak valid.')
      const { result, group } = convertUnit(value, match[2], match[3])
      await sendCard(ctx.sock, ctx.m.chat, 'KONVERSI SATUAN', [
        `Kategori: ${smallCaps(group)}`,
        `Nilai awal: ${fmt(value)} ${match[2]}`,
        `Hasil: ${fmt(result)} ${match[3]}`
      ], { quoted: ctx.m.raw })
    })
  },
  {
    name: 'remind',
    alias: ['remindme', 'pengingat'],
    category: 'tools',
    desc: 'Buat, lihat, dan batalkan pengingat pribadi',
    usage: '<durasi> <pesan> | list | cancel <id>',
    run: (ctx) => executeUtility(ctx, 'PENGINGAT', async () => {
      const raw = getCommandInput(ctx)
      const userKey = getUserKey(ctx.m)
      if (!userKey) throw new UtilityError('Identitas pengguna tidak terbaca.')
      const user = getUser(userKey)
      user.reminders ||= []
      if (/^list$/i.test(raw)) {
        if (!user.reminders.length) return sendCard(ctx.sock, ctx.m.chat, 'DAFTAR PENGINGAT', ['Belum ada pengingat aktif.'], { quoted: ctx.m.raw })
        return sendCard(ctx.sock, ctx.m.chat, 'DAFTAR PENGINGAT', user.reminders.map((r) => `#${r.id} • ${r.text} • ${new Date(r.dueAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB`), { quoted: ctx.m.raw })
      }
      const cancel = raw.match(/^cancel\s+([a-z0-9-]+)$/i)
      if (cancel) {
        const before = user.reminders.length
        user.reminders = user.reminders.filter((r) => r.id.toLowerCase() !== cancel[1].toLowerCase())
        if (before === user.reminders.length) throw new UtilityError('ID pengingat tidak ditemukan.')
        persist()
        return sendCard(ctx.sock, ctx.m.chat, 'PENGINGAT DIBATALKAN', [`ID #${cancel[1]} berhasil dibatalkan.`], { quoted: ctx.m.raw })
      }
      const match = raw.match(/^(\S+)\s+([\s\S]+)$/)
      if (!match) throw new UtilityError(`Format: ${PREFIX()}remind 30m Kerjakan tugas\nLihat: ${PREFIX()}remind list\nBatalkan: ${PREFIX()}remind cancel <id>`)
      const delay = parseDuration(match[1])
      if (!delay || delay < 10000 || delay > 30 * 86400000) throw new UtilityError('Durasi minimal 10 detik dan maksimal 30 hari. Gunakan s, m, h, d, atau w.')
      if (user.reminders.length >= 20) throw new UtilityError('Maksimal 20 pengingat aktif per pengguna.')
      const id = timerId()
      const item = {
        id, text: match[2].trim().slice(0, 500),
        dueAt: Date.now() + delay,
        chat: ctx.m.chat,
        sender: ctx.m.sender,
        number: userKey
      }
      user.reminders.push(item)
      persist()
      await sendCard(ctx.sock, ctx.m.chat, 'PENGINGAT DIBUAT', [
        item.text,
        `Waktu: ${new Date(item.dueAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB`,
        `ID: #${id}`,
        `Kelola: ${PREFIX()}remind list • ${PREFIX()}remind cancel ${id}`
      ], { quoted: ctx.m.raw })
    })
  },
  {
    name: 'datecalc',
    alias: ['hitungtanggal'],
    category: 'tools',
    desc: 'Hitung selisih tanggal atau tanggal setelah sejumlah hari',
    usage: '<tanggal> + <jumlah_hari> | <tanggal_awal> | <tanggal_akhir>',
    run: (ctx) => executeUtility(ctx, 'KALKULATOR TANGGAL', async () => {
      const raw = getCommandInput(ctx)
      const shift = raw.match(/^(.+?)\s+([+-])\s+(\d+)\s*d$/i)
      if (shift) {
        const date = parseDate(shift[1])
        const days = Number(shift[3]) * (shift[2] === '-' ? -1 : 1)
        date.setUTCDate(date.getUTCDate() + days)
        return sendCard(ctx.sock, ctx.m.chat, 'KALKULATOR TANGGAL', [
          `Tanggal awal: ${formatDate(parseDate(shift[1]))}`,
          `Perubahan: ${days > 0 ? '+' : ''}${days} hari`,
          `Hasil: ${formatDate(date)}`
        ], { quoted: ctx.m.raw })
      }
      const parts = raw.split('|').map((s) => s.trim())
      if (parts.length !== 2 || !parts[0] || !parts[1]) throw new UtilityError(`Format: ${PREFIX()}datecalc 25-12-2026 + 30d\nSelisih: ${PREFIX()}datecalc 25-12-2026 | 01-01-2027`)
      const a = parseDate(parts[0]), b = parseDate(parts[1])
      const days = Math.round((b - a) / 86400000)
      return sendCard(ctx.sock, ctx.m.chat, 'SELISIH TANGGAL', [
        `Dari: ${formatDate(a)}`,
        `Sampai: ${formatDate(b)}`,
        `Selisih: ${Math.abs(days).toLocaleString('id-ID')} hari ${days < 0 ? '(tanggal akhir lebih awal)' : ''}`
      ], { quoted: ctx.m.raw })
    })
  },
  {
    name: 'timezone',
    alias: ['zonawaktu', 'waktudunia'],
    category: 'tools',
    desc: 'Cek waktu lokal berbagai kota dan zona waktu dunia',
    usage: '<kota/zona_asal> | <kota/zona_tujuan>',
    run: (ctx) => executeUtility(ctx, 'ZONA WAKTU', async () => {
      const raw = getCommandInput(ctx)
      if (!raw) throw new UtilityError(`Format: ${PREFIX()}timezone Jakarta | Tokyo\nZona IANA juga didukung, contoh Asia/Jakarta | Europe/London.`)
      const parts = raw.split('|').map((s) => s.trim()).filter(Boolean)
      if (parts.length < 2) {
        const zone = resolveTimezone(raw)
        const time = new Intl.DateTimeFormat('id-ID', { timeZone: zone, dateStyle: 'full', timeStyle: 'medium' }).format(new Date())
        return sendCard(ctx.sock, ctx.m.chat, 'ZONA WAKTU', [`${zone}: ${time}`], { quoted: ctx.m.raw })
      }
      const zones = parts.slice(0, 4).map(resolveTimezone)
      const lines = zones.map((zone) => {
        const time = new Intl.DateTimeFormat('id-ID', { timeZone: zone, dateStyle: 'full', timeStyle: 'medium' }).format(new Date())
        return `${zone}: ${time}`
      })
      return sendCard(ctx.sock, ctx.m.chat, 'PERBANDINGAN WAKTU', lines, { quoted: ctx.m.raw })
    })
  },
  {
    name: 'textstats',
    alias: ['hitungteks', 'wordcount'],
    category: 'tools',
    desc: 'Hitung kata, karakter, baris, paragraf, dan estimasi waktu baca',
    usage: '<teks>',
    run: (ctx) => executeUtility(ctx, 'ANALISIS TEKS', async () => {
      const text = getCommandInput(ctx) || String(ctx.m.quoted?.text || '')
      if (!text.trim()) throw new UtilityError(`Format: ${PREFIX()}textstats Tulis teks yang ingin dihitung\nAtau balas pesan dengan ${PREFIX()}textstats.`)
      const words = text.trim().match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) || []
      const chars = [...text].length
      const lines = text.split(/\r\n|\r|\n/).length
      const paragraphs = text.trim().split(/\n\s*\n/).filter(Boolean).length
      const minutes = Math.max(1, Math.ceil(words.length / 200))
      await sendCard(ctx.sock, ctx.m.chat, 'ANALISIS TEKS', [
        `Kata: ${words.length.toLocaleString('id-ID')}`,
        `Karakter: ${chars.toLocaleString('id-ID')}`,
        `Baris: ${lines.toLocaleString('id-ID')}`,
        `Paragraf: ${paragraphs.toLocaleString('id-ID')}`,
        `Estimasi baca: ${minutes} menit`
      ], { quoted: ctx.m.raw })
    })
  },
  {
    name: 'jsonformat',
    alias: ['jsonfmt', 'formatjson'],
    category: 'tools',
    desc: 'Validasi dan rapikan JSON menjadi pretty atau minified',
    usage: '[pretty|minify] <json>',
    run: (ctx) => executeUtility(ctx, 'JSON FORMATTER', async () => {
      let raw = getCommandInput(ctx) || String(ctx.m.quoted?.text || '').trim()
      let mode = 'pretty'
      const modeMatch = raw.match(/^(pretty|minify)\s+([\s\S]+)$/i)
      if (modeMatch) { mode = modeMatch[1].toLowerCase(); raw = modeMatch[2] }
      if (!raw) throw new UtilityError(`Format: ${PREFIX()}jsonformat <json>\nMinify: ${PREFIX()}jsonformat minify <json>\nBisa juga dengan membalas pesan JSON.`)
      if (raw.length > 12000) throw new UtilityError('Maksimal input JSON 12.000 karakter.')
      let parsed
      try { parsed = JSON.parse(raw) } catch (error) {
        throw new UtilityError(`JSON tidak valid: ${String(error.message).slice(0, 180)}`)
      }
      const output = mode === 'minify' ? JSON.stringify(parsed) : JSON.stringify(parsed, null, 2)
      await sendCard(ctx.sock, ctx.m.chat, 'JSON VALID', [
        `Mode: ${mode === 'minify' ? 'Minified' : 'Pretty'}`,
        `Ukuran hasil: ${output.length.toLocaleString('id-ID')} karakter`,
        'Hasil JSON dikirim pada pesan berikutnya.'
      ], { quoted: ctx.m.raw })
      await sendLongText(ctx.sock, ctx.m.chat, '```json\n' + output + '\n```', ctx.m.raw)
    })
  },
  {
    name: 'timer',
    alias: ['countdown'],
    category: 'tools',
    desc: 'Buat hitung mundur, lihat, dan batalkan timer',
    usage: '<durasi> [pesan] | list | cancel <id>',
    run: (ctx) => executeUtility(ctx, 'TIMER', async () => {
      const raw = getCommandInput(ctx)
      const userKey = getUserKey(ctx.m)
      if (/^list$/i.test(raw)) {
        const own = [...timers.values()].filter((t) => t.userKey === userKey)
        return sendCard(ctx.sock, ctx.m.chat, 'DAFTAR TIMER', own.length
          ? own.map((t) => `#${t.id} • ${t.label} • sisa ${Math.max(0, Math.ceil((t.dueAt - Date.now()) / 1000))} detik`)
          : ['Tidak ada timer aktif.'], { quoted: ctx.m.raw })
      }
      const cancel = raw.match(/^cancel\s+([a-z0-9-]+)$/i)
      if (cancel) {
        const item = timers.get(cancel[1].toUpperCase())
        if (!item || item.userKey !== userKey) throw new UtilityError('ID timer tidak ditemukan.')
        clearTimeout(item.timeout)
        timers.delete(item.id)
        return sendCard(ctx.sock, ctx.m.chat, 'TIMER DIBATALKAN', [`Timer #${item.id} dibatalkan.`], { quoted: ctx.m.raw })
      }
      const match = raw.match(/^(\S+)(?:\s+([\s\S]+))?$/)
      if (!match) throw new UtilityError(`Format: ${PREFIX()}timer 30s Istirahat\nLihat: ${PREFIX()}timer list\nBatalkan: ${PREFIX()}timer cancel <id>`)
      const delay = parseDuration(match[1])
      if (!delay || delay < 1000 || delay > 24 * 3600000) throw new UtilityError('Durasi timer minimal 1 detik dan maksimal 24 jam.')
      if (timers.size >= 100) throw new UtilityError('Timer sedang penuh. Coba lagi nanti.')
      const id = timerId()
      const label = (match[2] || 'Waktu selesai!').slice(0, 300)
      const item = { id, userKey, chat: ctx.m.chat, sender: ctx.m.sender, label, dueAt: Date.now() + delay }
      item.timeout = setTimeout(async () => {
        try {
          await sendCard(ctx.sock, item.chat, 'TIMER SELESAI', [
            item.label,
            item.sender ? `Pengingat untuk: @${item.userKey}` : 'Hitung mundur selesai.'
          ], { mentions: item.sender ? [item.sender] : [] })
        } catch {}
        timers.delete(id)
      }, delay)
      item.timeout.unref?.()
      timers.set(id, item)
      await sendCard(ctx.sock, ctx.m.chat, 'TIMER DIMULAI', [
        `Durasi: ${match[1]}`,
        `Pesan: ${label}`,
        `ID: #${id}`,
        `Kelola: ${PREFIX()}timer list • ${PREFIX()}timer cancel ${id}`
      ], { quoted: ctx.m.raw })
    })
  }
]
