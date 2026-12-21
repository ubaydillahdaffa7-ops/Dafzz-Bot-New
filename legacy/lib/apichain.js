// lib/apichain.js — rantai fallback API: tiap fitur punya 2-3 provider, provider yang gagal dimatikan sementara.
//
// Cara pakai:
//   const apichain = require('./apichain')
//   const hasil = await apichain.run('tiktok', [
//     { name: 'tikwm',  fn: () => tikwm(url) },
//     { name: 'snaptik', fn: () => snaptik(url) },
//     { name: 'mobile', fn: () => mobile(url) }
//   ])
//
// Aturan circuit breaker (per "fitur:provider"):
//   • gagal berturut-turut >= failThreshold (default 2)  -> provider DIMATIKAN sementara (cooldown)
//   • cooldown naik dua kali lipat tiap kali kambuh (10 mnt -> 20 -> 40 -> ... maks 2 jam)
//   • cooldown habis -> provider otomatis dicoba lagi sesuai urutan semula ("half-open"); sekali sukses langsung normal
//   • kalau SEMUA provider sedang mati, provider yang paling cepat pulih tetap dicoba (fitur tidak pernah mati total)
//   • error yang disebabkan input pengguna (opts.isUserError) tidak menghukum provider
// State disimpan di database/apichain.json supaya tetap ingat setelah bot restart.
'use strict'

const fs = require('fs')
const path = require('path')

const FILE = process.env.VX_APICHAIN_FILE || path.join(__dirname, '..', 'database', 'apichain.json')
const DEFAULTS = { failThreshold: 2, cooldownMs: 10 * 60 * 1000, maxCooldownMs: 2 * 60 * 60 * 1000, timeoutMs: 30 * 1000 }

let state = null // { "fitur:provider": { fails, trips, until, lastError, lastOk, ok, bad } }
let timer = null

function load() {
  if (state) return state
  try { state = JSON.parse(fs.readFileSync(FILE, 'utf8')) } catch { state = {} }
  if (!state || typeof state !== 'object' || Array.isArray(state)) state = {}
  return state
}
function save() {
  clearTimeout(timer)
  timer = setTimeout(flush, 1500)
  if (timer.unref) timer.unref()
}
function flush() {
  clearTimeout(timer)
  if (!state) return
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true })
    fs.writeFileSync(FILE, JSON.stringify(state, null, 2))
  } catch {}
}
process.once('exit', flush)

const keyOf = (feature, name) => `${feature}:${name}`
const get = (feature, name) => (load()[keyOf(feature, name)] ||= { fails: 0, trips: 0, until: 0, lastError: '', lastOk: 0, ok: 0, bad: 0 })

const ZERO = Object.freeze({ fails: 0, trips: 0, until: 0, lastError: '', lastOk: 0, ok: 0, bad: 0 })
const peek = (feature, name) => load()[keyOf(feature, name)] || ZERO // baca tanpa membuat entri baru
const isOff = (s, now = Date.now()) => s.until > now

function markOk(feature, name) {
  const s = get(feature, name)
  s.fails = 0
  s.until = 0
  s.trips = Math.max(0, s.trips - 1) // pulih pelan-pelan: cooldown berikutnya tidak langsung kembali panjang
  s.ok++
  s.lastOk = Date.now()
  save()
}

function markFail(feature, name, err, o = {}) {
  const s = get(feature, name)
  const opt = { ...DEFAULTS, ...o }
  s.fails++
  s.bad++
  s.lastError = String(err?.message || err || 'gagal').slice(0, 160)
  if (s.fails >= opt.failThreshold) {
    s.trips++
    s.until = Date.now() + Math.min(opt.cooldownMs * 2 ** (s.trips - 1), opt.maxCooldownMs)
    s.fails = 0
  }
  save()
}

function withTimeout(promise, ms, label) {
  let t
  const timeout = new Promise((_, rej) => { t = setTimeout(() => rej(new Error(`${label}: timeout ${Math.round(ms / 1000)} dtk`)), ms) })
  return Promise.race([promise, timeout]).finally(() => clearTimeout(t))
}

// Urutan percobaan: provider aktif (sesuai urutan yang ditulis) -> provider yang masa matinya hampir habis.
function plan(feature, providers) {
  const now = Date.now()
  const live = []
  const off = []
  for (const p of providers) (isOff(peek(feature, p.name), now) ? off : live).push(p)
  off.sort((a, b) => peek(feature, a.name).until - peek(feature, b.name).until)
  return { live, off }
}

/**
 * Jalankan provider berurutan sampai ada yang berhasil.
 * @param {string} feature  nama fitur (kunci breaker), mis. 'tiktok'
 * @param {{name:string, fn:Function, timeoutMs?:number}[]} providers
 * @param {object} [opts]   { failThreshold, cooldownMs, maxCooldownMs, timeoutMs, isUserError(err), validate(result) }
 * @returns {Promise<*>} hasil provider pertama yang berhasil (properti non-enumerable `__provider` tidak ditambahkan; pakai runDetailed untuk nama)
 */
async function run(feature, providers, opts = {}) {
  return (await runDetailed(feature, providers, opts)).result
}

async function runDetailed(feature, providers, opts = {}) {
  const list = (providers || []).filter((p) => p && typeof p.fn === 'function' && p.name)
  if (!list.length) throw new Error(`apichain(${feature}): tidak ada provider`)
  const opt = { ...DEFAULTS, ...opts }
  const { live, off } = plan(feature, list)
  // semua mati -> coba yang paling cepat pulih saja (1 provider), supaya tidak menghujani API yang sedang down
  const order = live.length ? [...live, ...off.slice(0, 1)] : off.slice(0, Math.min(2, off.length))
  const errors = []
  for (const p of order) {
    try {
      const result = await withTimeout(Promise.resolve().then(() => p.fn()), p.timeoutMs || opt.timeoutMs, p.name)
      if (result === undefined || result === null || (typeof opt.validate === 'function' && !opt.validate(result))) {
        throw new Error('respons kosong/tidak valid')
      }
      markOk(feature, p.name)
      return { result, provider: p.name, errors, skipped: off.filter((x) => !order.includes(x)).map((x) => x.name) }
    } catch (err) {
      if (typeof opt.isUserError === 'function' && opt.isUserError(err)) throw err // salah input pengguna, bukan salah provider
      markFail(feature, p.name, err, opt)
      errors.push(`${p.name}: ${String(err?.message || err).slice(0, 100)}`)
    }
  }
  const skipped = list.length - order.length
  const e = new Error(`Semua provider ${feature} gagal${skipped ? ` (${skipped} sedang dimatikan sementara)` : ''}: ${errors.join(' | ')}`)
  e.errors = errors
  e.apichain = true
  throw e
}

// Versi "balapan": semua provider aktif jalan bersamaan, yang pertama sukses menang (untuk fitur yang butuh cepat).
async function race(feature, providers, opts = {}) {
  const list = (providers || []).filter((p) => p && typeof p.fn === 'function' && p.name)
  if (!list.length) throw new Error(`apichain(${feature}): tidak ada provider`)
  const opt = { ...DEFAULTS, ...opts }
  const { live, off } = plan(feature, list)
  const order = live.length ? live : off.slice(0, 1)
  const errors = []
  return new Promise((resolve, reject) => {
    let pending = order.length
    let done = false
    for (const p of order) {
      withTimeout(Promise.resolve().then(() => p.fn()), p.timeoutMs || opt.timeoutMs, p.name).then(
        (result) => {
          if (result === undefined || result === null || (typeof opt.validate === 'function' && !opt.validate(result))) throw new Error('respons kosong/tidak valid')
          markOk(feature, p.name)
          if (!done) { done = true; resolve({ result, provider: p.name, errors }) }
        }
      ).catch((err) => {
        markFail(feature, p.name, err, opt)
        errors.push(`${p.name}: ${String(err?.message || err).slice(0, 100)}`)
      }).finally(() => {
        if (--pending === 0 && !done) reject(Object.assign(new Error(`Semua provider ${feature} gagal: ${errors.join(' | ')}`), { errors, apichain: true }))
      })
    }
  })
}

// Pembungkus 1 provider: berguna kalau urutan/rantai sudah ditulis di tempat lain (mis. loop for di mediadl.js)
function guard(feature, name) {
  return {
    off: () => isOff(peek(feature, name)),
    ok: () => markOk(feature, name),
    fail: (err, o) => markFail(feature, name, err, o)
  }
}

function status() {
  const now = Date.now()
  return Object.entries(load()).map(([key, s]) => ({
    key,
    feature: key.split(':')[0],
    provider: key.split(':').slice(1).join(':'),
    off: isOff(s, now),
    offMinutes: isOff(s, now) ? Math.ceil((s.until - now) / 60000) : 0,
    ok: s.ok,
    bad: s.bad,
    trips: s.trips,
    lastError: s.lastError
  })).sort((a, b) => (b.off - a.off) || (b.bad - a.bad))
}

function reset(feature, name) {
  const st = load()
  let n = 0
  for (const k of Object.keys(st)) {
    if (!feature || k === keyOf(feature, name) || (name === undefined && k.startsWith(`${feature}:`))) { delete st[k]; n++ }
  }
  flush()
  return n
}

module.exports = { run, runDetailed, race, guard, status, reset, flush, DEFAULTS, _state: () => load() }
