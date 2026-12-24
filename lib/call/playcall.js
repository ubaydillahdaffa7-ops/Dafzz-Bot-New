// plugins/tools/playcall.js  (ESM)  -- ZAPO MURNI, tanpa worker, tanpa sesi/pairing terpisah
// Memutar lagu di panggilan WhatsApp memakai client zapo-js BOT UTAMA (voipPlugin dipasang di
// vendor/zapo-baileys/index.js lewat @zapo-js/voip). Tidak ada nomor khusus call: bot utama yang masuk call.
//
// Perintah:
//   .menuplay             tampilkan semua fitur playcall
//   .joincall [id call]   (grup) bot gabung ke call grup yang berjalan / sedang me-ring bot
//   .playcall <judul|link>  putar / tambah ke antrean
//   .playlist             lagu yang diputar + antrean
//   .durasi               lama bot di call chat ini
//   .skipcall             lewati lagu (yang request / admin / owner)
//   .stopcall <kode>      (admin grup / owner) bot keluar dari call, kode default 171728 / env CALL_STOP_CODE
//   .libsync              (owner) sinkron playlist bawaan (data/playcall/default_playlist.txt)
//   .setvolume [10-100|up|down|reset]  (admin grup / owner) atur volume lagu di chat ini, pakai tombol
//   .searchcall <judul>   cari lagu, hasilnya jadi pilihan (list/tombol), pilih dengan .pickcall <no>
//   .historycall          10 lagu terakhir yang diputar di chat ini
//   .addlib <judul|link>  (owner) tambah lagu ke playlist bawaan langsung dari chat
//   .dellib [no|judul]    (owner) lihat / hapus lagu dari playlist bawaan
//   .dailycall [sync|next] (owner) status / paksa unduh / pindah ke daftar harian berikutnya
//
// PLAYLIST HARIAN: isi data/playcall/master_playlist.txt dengan daftar BESAR (mis. 10.000 baris, 1 baris = 1 judul / link,
// '#' = komentar). Itu cuma daftar, tidak diunduh semua. Tiap ganti hari (WIB) bot mengambil 50 baris berikutnya, mengunduhnya,
// lalu menghapus file hari sebelumnya. Daftar habis -> kembali ke awal. Kemajuan tersimpan di data/playcall/daily.json.
// Lagu harian ikut diputar otomatis bersama playlist bawaan (kosongkan default_playlist.txt kalau mau harian saja).
//
// PLAYLIST BAWAAN: isi data/playcall/default_playlist.txt (1 baris = 1 judul / link audio, maks 50, '#' = komentar).
// Lagu diunduh sekali & disimpan permanen di data/playcall/library/. Begitu call aktif dan tidak ada lagu,
// bot memutar acak dari playlist bawaan. Request .playcall diputar setelah lagu playlist yang sedang jalan selesai.
//
// Dependensi: npm i zapo-js @zapo-js/voip ffmpeg-static ws   (sudah ada di package.json)
//
// ENV (opsional):
//   CALL_STOP_CODE, CALL_API_KEY, CALL_API_BASE, CALL_API_SEARCH, CALL_API_LIST, CALL_API_AUDIO (lihat bagian API musik),
//   CALL_AUTO_JOIN ('0' = matikan auto-join saat di-ring dari call grup), CALL_AUTO_JOIN_GROUPS (jid dipisah koma),
//   CALL_AUTO_PLAYLIST ('0' = matikan auto play playlist bawaan),
//   CALL_RING_MODE ('none' = EKSPERIMEN), CALL_KEEP_FILES ('1'), CALL_DEBUG_EVENTS ('1'),
//   CALL_AUTH_DIR (folder cache sqlite playcall, default ./data/playcall), ZAPO_VOIP ('0' = matikan voip di shim),
//   CALL_CLEAN_MIN (jeda pembersih otomatis, menit, default 5), CALL_TMP_MAX_MIN (umur maks file audio sementara, default 15),
//   CALL_HISTORY_HOURS (umur riwayat lagu, jam, default 6),
//   CALL_DAILY ('0' = matikan playlist harian), CALL_DAILY_SIZE (jumlah lagu per hari, default 50)
//
// PEMBERSIH OTOMATIS: semua data sementara (file audio di tmp, riwayat, hasil pencarian, cooldown, call yang nyangkut,
// file playlist yatim/parsial) dibersihkan berkala tanpa restart. Playlist bawaan yang valid TIDAK dihapus.

import { createHash } from 'node:crypto'
import { AsyncLocalStorage } from 'node:async_hooks'
import { mkdir, unlink, stat, readdir, readFile, open, writeFile } from 'node:fs/promises'
import { createWriteStream, mkdirSync, existsSync, rmSync, chmodSync, readFileSync } from 'node:fs'
import { Readable, Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'
import { tmpdir } from 'node:os'
import { join, dirname, delimiter } from 'node:path'
import { spawn, spawnSync } from 'node:child_process'
import { readSetting, ENV } from './cfg.js'
import { ytSearch, resolveTrack } from '../music.js'
import { downloadYouTubeAudioFile, extractYouTubeVideoId } from '../voipPlayer.js'

// ===== IZIN & LIMIT (sisi bot) =====
const PRIVATE_PREMIUM_ONLY = true // private chat: khusus premium
const GROUP_PREMIUM_ONLY = false // grup: true kalau mau khusus premium juga
const COOLDOWN_MS = 15_000 // jeda .playcall per pengguna
const MAX_PER_USER = 2 // maks lagu per pengguna yang sedang diputar/antre di satu chat
const MAX_QUEUE = 10 // maks total lagu (diputar + antre) di satu chat
const SKIP_OWNER_BYPASS = false // true: owner bot boleh skip lagu siapa saja

const COMMANDS = ['playcall', 'joincall', 'durasi', 'skipcall', 'stopcall', 'playlist', 'libsync', 'setvolume', 'searchcall', 'pickcall', 'historycall', 'addlib', 'dellib', 'dailycall', 'menuplay']
const STOP_CODE = String(readSetting('callStopCode') || ENV.CALL_STOP_CODE || '171728')
const cooldown = new Map()
const searchCool = new Map() // jeda .searchcall per pengguna
const inflight = new Set() // "chat|sender" yang requestnya masih diproses (cegah request paralel)

// ===== SETELAN WORKER (diport dari worker.mjs) =====
const AUTH_DIR = String(ENV.CALL_AUTH_DIR || './database/call/playcall').replace(/[\\/]+$/, '')
const OWNER_ID = String(ENV.CALL_OWNER_ID || 'bot').replace(/[^a-zA-Z0-9_-]/g, '') || 'bot'
const RING_MAX = 31
const RING_NONE = (ENV.CALL_RING_MODE || '').toLowerCase() === 'none'
const AUTO_JOIN = (ENV.CALL_AUTO_JOIN ?? '1') !== '0'
const AUTO_JOIN_GROUPS = new Set((ENV.CALL_AUTO_JOIN_GROUPS || '').split(',').map((s) => s.trim()).filter(Boolean))
const LEGACY_SESSION = (ENV.CALL_LEGACY ?? '1') !== '0'
const KEEP_FILES = ENV.CALL_KEEP_FILES === '1'
const DEBUG_EVENTS = ENV.CALL_DEBUG_EVENTS === '1'
const LATE_AUDIO = (ENV.CALL_LATE_AUDIO ?? '1') !== '0'
const CALL_WAIT_MS = 60_000 // batas tunggu ada yang join
const DOWNLOAD_TIMEOUT_MS = 180_000
const MAX_AUDIO_SEC = 1800
const MAX_AUDIO_BYTES = 40 * 1024 * 1024
const MAX_QUEUE_PER_CALL = 10
const MAX_ACCOUNTS = 5 // maks akun dinamis (tiap akun = 1 koneksi WhatsApp, makan RAM)
const MAX_CALLS = 20
const MAX_PREPARE = 2 // maks unduh+transcode bersamaan
const PAIR_TTL_MS = 2 * 60_000 // akun yang tidak selesai pairing dihapus otomatis
const MAX_PENDING = 5
const PAIR_TRIES_PER_HOUR = 6
const ACC_COOLDOWN_MS = 120_000 // jeda per akun setelah semua percobaan ring ditolak
const LOOKUP_BATCH = 15
const LID_TTL = 7 * 24 * 3_600_000
const META_TTL = 10 * 60_000
const TRACK_MAX_AGE = 6 * 60 * 60_000
const TRACK_MAX = 100
const ORPHAN_SESSION_AGE_MS = 10 * 60_000 // file sesi yatim baru dihapus kalau sudah selama ini tidak disentuh

// ===== PLAYLIST BAWAAN =====
const LIB_DIR = AUTH_DIR + '/library'
const LIB_LIST = AUTH_DIR + '/default_playlist.txt'
const LIB_INDEX = LIB_DIR + '/index.json'
const AUTO_PLAYLIST = (ENV.CALL_AUTO_PLAYLIST ?? '1') !== '0'
const LIB_MAX = 50
const DAILY_ON = (ENV.CALL_DAILY ?? '1') !== '0'
const DAILY_SIZE = Math.max(1, Math.min(200, Math.floor(Number(ENV.CALL_DAILY_SIZE || 50)) || 50))
const DAILY_LIST = AUTH_DIR + '/master_playlist.txt'
const DAILY_STATE = AUTH_DIR + '/daily.json'
const ymdWib = (t = Date.now()) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' }) // YYYY-MM-DD

// API musik (hanya untuk cari lagu dari judul)
const MUSIC_BASE = (readSetting('callApiBase') || ENV.CALL_API_BASE || 'https://asura.biz.id').replace(/\/+$/, '')
// API key: settings.js (global.callApiKey) -> ENV CALL_API_KEY -> file call/api_key.txt
const MUSIC_KEY = (() => {
    const st = readSetting('callApiKey')
    if (st) return st
    const env = String(ENV.CALL_API_KEY || '').trim()
    if (env) return env
    try { const f = readFileSync('./api_key.txt', 'utf8').trim(); if (f) return f } catch {}
    return ''
})()
const MUSIC_SEARCH = ENV.CALL_API_SEARCH || '/api/music/play?q={q}&apikey={key}'
const MUSIC_LIST = ENV.CALL_API_LIST || MUSIC_SEARCH // endpoint pencarian yang mengembalikan banyak hasil (default sama dengan MUSIC_SEARCH)
const MUSIC_AUDIO = ENV.CALL_API_AUDIO === undefined ? '/api/music/audio?url={url}&apikey={key}' : ENV.CALL_API_AUDIO
const MUSIC_ORIGIN = (() => { try { return new URL(MUSIC_BASE).origin } catch { return '' } })()
const musicHeaders = () => (MUSIC_KEY ? { 'x-api-key': MUSIC_KEY } : {})

// ===== SETELAN SUARA =====
const AUDIO_GAIN = 0.6 // turunkan (0.5, 0.4) kalau masih pecah/serak
const AUDIO_LIMIT = 0.9 // batas puncak limiter
const AUDIO_CH = 1 // 1 = mono, 2 = stereo
const AUDIO_RATE = Number(ENV.CALL_AUDIO_RATE) || 16000 // 16000 = sama dengan codec call (paling ringan & jernih); 24000/48000 bisa bikin suara robot di CPU lemah
const AUDIO_NORMALIZE = false // true = ratakan volume antar lagu (dynaudnorm)
const audioFilter = (gain = AUDIO_GAIN) => [
    AUDIO_NORMALIZE ? 'dynaudnorm=f=250:g=15:p=0.9' : null,
    `volume=${gain}`,
    `alimiter=limit=${AUDIO_LIMIT}`
].filter(Boolean).join(',')

// volume per chat (persen). Berlaku untuk lagu yang di-transcode SETELAH volume diubah.
const VOL_MIN = 10
const VOL_MAX = 100
const VOL_STEP = 10

// pencarian & riwayat
const SEARCH_TTL = 5 * 60_000 // hasil .searchcall bisa dipilih selama ini
const SEARCH_COOLDOWN = 5_000
const SEARCH_MAX = 5
const HISTORY_MAX = 20

// ===== STATE (di globalThis supaya hot-reload plugin tidak membuat client/sesi ganda) =====
class Sem {
    constructor(n) { this.n = n; this.q = [] }
    async run(fn) {
        if (this.n > 0) this.n--
        else await new Promise((r) => this.q.push(r))
        try { return await fn() } finally {
            const next = this.q.shift()
            if (next) next()
            else this.n++
        }
    }
}
const S = (globalThis.__playcallState ??= {
    accounts: new Map(), // name -> akun
    calls: new Map(), // groupJid -> { acc, callId, current, queue[], playing, timer, poll, active, startedAt }
    starting: new Set(), // chat yang call-nya sedang dibuat (cegah double start)
    endedCalls: new Map(), // callId -> waktu berakhir
    trackers: new WeakMap(), // client -> Map(groupJid -> info call terakhir)
    clientRes: new WeakMap(), // client -> { store, backend }
    db: null, q: {}, lib: null, logger: null, ffmpeg: 'ffmpeg',
    ready: null, booted: false, timers: null, voipListed: false, prepSem: new Sem(MAX_PREPARE)
})
S.vols ??= new Map() // chat -> volume (persen)
S.daily ??= { state: null, running: false, fails: new Map() } // playlist harian
S.searches ??= new Map() // "chat|sender" -> { items, at }
S.history ??= new Map() // chat -> [{ title, requester, auto, at }] terbaru di depan
S.libr ??= { index: {}, syncing: false } // indeks playlist bawaan (aman untuk state lama saat hot-reload)
const { accounts, calls, starting, endedCalls, trackers, clientRes } = S
S.gown ??= new Map() // groupJid -> owner akun call yang terakhir join (untuk auto-rejoin)

// ===== MULTI AKUN: tiap request membawa 'owner' (nomor jadibot Exclusive). '' = akun utama ('bot') =====
const reqCtx = new AsyncLocalStorage()
const reqOwner = () => reqCtx.getStore()?.owner || ''
const scopeOk = (a) => a.owner === (reqOwner() || '*')
const runAs = (owner, fn) => reqCtx.run({ owner: owner && owner !== '*' ? String(owner) : '' }, fn)

// ===== AUTO REJOIN =====
// Bot yang tersingkir dari call grup yang tadinya di-JOIN (call berakhir tiba-tiba, relay putus, koneksi WA putus,
// bot di-restart) akan mencoba masuk lagi dengan jeda bertahap, lalu terus mencoba tiap 5 menit sampai
// CALL_REJOIN_HOURS (default 6 jam). Berhenti kalau berhasil, kalau .stopcall dipakai, atau CALL_AUTO_REJOIN=0.
const AUTO_REJOIN = (ENV.CALL_AUTO_REJOIN ?? '1') !== '0'
const REJOIN_MAX_MS = Math.max(0.1, Number(ENV.CALL_REJOIN_HOURS || 6)) * 3_600_000
const REJOIN_DELAYS = [5, 15, 30, 60, 120, 300].map((x) => x * 1000) // setelah itu tetap tiap 5 menit
S.manualStops ??= new Set() // grup yang dihentikan manual lewat .stopcall (jangan auto-rejoin)
S.rejoining ??= new Set() // grup yang sedang dalam proses rejoin
const { manualStops, rejoining } = S

const sleepMs = (ms) => new Promise((r) => setTimeout(r, ms))
const userOf = (jid) => String(jid || '').split('@')[0].split(':')[0]
// nama akun dinamis = hash (TIDAK memuat nomor), sama dengan worker
const accName = (owner, number) => 'u' + createHash('sha1').update(owner + ':' + number).digest('hex').slice(0, 12)

// Bungkus handler event: error di dalamnya hanya dicatat, tidak menjatuhkan bot.
const safe = (label, fn) => (...args) => {
    try {
        const r = fn(...args)
        if (r && typeof r.catch === 'function') r.catch((e) => console.error(`[${label}] error:`, e?.stack || e))
    } catch (e) {
        console.error(`[${label}] error:`, e?.stack || e)
    }
}

function markEnded(callId) {
    const now = Date.now()
    endedCalls.set(callId, now)
    for (const [id, t] of endedCalls) if (now - t > 10 * 60_000) endedCalls.delete(id)
}

// ===== SQLite registry (skema sama dengan worker) =====
async function openRegistry() {
    let Engine = null
    try { ({ DatabaseSync: Engine } = await import('node:sqlite')) } catch { try { Engine = (await import('better-sqlite3')).default } catch {} }
    try {
        if (!Engine) throw new Error('tidak ada engine SQLite (butuh Node 22.5+ atau better-sqlite3)')
        const db = new Engine(AUTH_DIR + '/registry.sqlite')
        db.exec(`
            PRAGMA journal_mode = WAL;
            PRAGMA synchronous = NORMAL;
            PRAGMA busy_timeout = 3000;
            PRAGMA cache_size = -1024;
            PRAGMA mmap_size = 0;
            PRAGMA wal_autocheckpoint = 100;
            PRAGMA journal_size_limit = 1048576;
            CREATE TABLE IF NOT EXISTS accounts (name TEXT PRIMARY KEY, owner TEXT NOT NULL, pair TEXT NOT NULL, paired_at INTEGER NOT NULL);
            CREATE TABLE IF NOT EXISTS pair_log (owner TEXT NOT NULL, at INTEGER NOT NULL);
            CREATE INDEX IF NOT EXISTS pair_log_owner ON pair_log(owner, at);
            CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL, exp INTEGER NOT NULL);
            CREATE INDEX IF NOT EXISTS kv_exp ON kv(exp);
        `)
        S.q = {
            accList: db.prepare('SELECT name, owner, pair FROM accounts'),
            accSave: db.prepare('INSERT INTO accounts (name, owner, pair, paired_at) VALUES (?, ?, ?, ?) ON CONFLICT(name) DO UPDATE SET owner = excluded.owner, pair = excluded.pair'),
            accDel: db.prepare('DELETE FROM accounts WHERE name = ?'),
            logAdd: db.prepare('INSERT INTO pair_log (owner, at) VALUES (?, ?)'),
            logCount: db.prepare('SELECT COUNT(*) AS n FROM pair_log WHERE owner = ? AND at > ?'),
            logSweep: db.prepare('DELETE FROM pair_log WHERE at < ?'),
            kvGet: db.prepare('SELECT v FROM kv WHERE k = ? AND exp > ?'),
            kvSet: db.prepare('INSERT INTO kv (k, v, exp) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, exp = excluded.exp'),
            kvSweep: db.prepare('DELETE FROM kv WHERE exp <= ?')
        }
        S.db = db
        console.log('[playcall] registry aktif:', AUTH_DIR + '/registry.sqlite')
    } catch (e) {
        console.error('[playcall] registry TIDAK aktif (akun dinamis tidak bertahan setelah restart, cache mati):', e?.message || e)
        S.db = null
    }
}
const dbRun = (fn) => {
    if (!S.db) return null
    try { return fn() } catch (e) { console.error('[playcall] sqlite:', e?.message || e); return null }
}
const kvGet = (k) => dbRun(() => S.q.kvGet.get(k, Date.now())?.v ?? null)
const kvSet = (k, v, ttlMs) => dbRun(() => S.q.kvSet.run(k, v, Date.now() + ttlMs))
const persistAcc = (a) => { if (a.owner !== '*' && a.everPaired) dbRun(() => S.q.accSave.run(a.name, a.owner, a.pair, Date.now())) }
function dbMaintain(deep = false) {
    dbRun(() => {
        S.q.kvSweep.run(Date.now())
        S.q.logSweep.run(Date.now() - 86_400_000)
        S.db.exec(deep ? 'PRAGMA wal_checkpoint(TRUNCATE)' : 'PRAGMA wal_checkpoint(PASSIVE)')
        S.db.exec('PRAGMA shrink_memory')
        if (deep) S.db.exec('PRAGMA optimize')
    })
}

// ===== AKUN: hanya satu = client zapo bot utama =====
const isReady = (a) => !!a.client && a.open && !a.needPair
const NO_ACC_MSG = 'voip belum aktif atau bot belum terhubung. Pastikan @zapo-js/voip terpasang (npm install) lalu restart bot.'

// ---------- pasang ke client zapo bot utama ----------
const attached = new WeakSet()

function dropCallsOf(acc) {
    for (const [key, st] of [...calls]) if (st.acc === acc) cleanup(key, st.callId, 'koneksi WhatsApp putus / client diganti')
}

function attachClient(c) {
    if (!c || attached.has(c)) return
    if (!c.voip) {
        console.warn('[playcall] client zapo belum punya .voip (voipPlugin tidak terpasang: cek @zapo-js/voip dan ZAPO_VOIP)')
        return
    }
    attached.add(c)
    const accName = c.__accName || 'bot'
    let acc = accounts.get(accName)
    if (!acc) {
        acc = { name: accName, label: '[' + accName + ']', owner: c.__accOwner || '*', pair: '', client: null, open: false, needPair: false, cooldownUntil: 0, me: null, retry: 0, removed: false }
        accounts.set(accName, acc)
    }
    if (acc.client && acc.client !== c) dropCallsOf(acc) // client lama (sebelum reconnect) sudah mati
    acc.client = c
    acc.open = true
    try { const cr = c.getCredentials?.(); acc.me = cr?.meLid || cr?.meJid || acc.me } catch {}
    const L = acc.label
    const live = () => acc.client === c

    if (DEBUG_EVENTS && typeof c.emit === 'function') {
        const origEmit = c.emit.bind(c)
        c.emit = (ev, ...args) => {
            if (typeof ev === 'string' && ev.startsWith('voip')) {
                let s = ''
                try { s = JSON.stringify(args[0], (k, v) => (typeof v === 'bigint' ? String(v) : v)) } catch { s = String(args[0]) }
                console.log(L, '[evt]', ev, (s || '').slice(0, 400))
            }
            return origEmit(ev, ...args)
        }
    }

    c.on('connection', safe(L + ' connection', (e) => {
        if (!live()) return
        if (e.status === 'open') {
            acc.open = true
            try { const cr = c.getCredentials?.(); acc.me = cr?.meLid || cr?.meJid || acc.me } catch {}
        }
        if (e.status === 'close') {
            acc.open = false
            dropCallsOf(acc) // koneksi putus = call ikut mati
        }
    }))

    // Lagu selesai -> lanjut antrean (request), lalu playlist bawaan, atau tetap di call kalau tidak ada.
    c.on('voip_call_outbound_audio_finished', safe(L + ' audio_finished', (call) => {
        const { CallState } = S.lib
        const st = [...calls.values()].find((v) => v.callId === call.callId)
        if (st?.advancing) return // sedang pindah / ganti lagu, bukan lagu habis
        const info = c.voip.getCall(call.callId)
        const isActive = info?.stateData?.state === CallState.Active || st?.active
        const ranMs = st ? Date.now() - st.startedAt : 0
        console.log(L, `[audio] selesai. active=${!!isActive} setelah ${Math.round(ranMs / 1000)} dtk`)
        if (!isActive) {
            console.warn(L, '[audio] lagu selesai padahal belum ada yang join -> kemungkinan audio gagal diputar / habis saat ring')
            return
        }
        if (st && st.queue.length) {
            console.log(L, '[queue] lagu selesai, lanjut ke berikutnya (sisa', st.queue.length, ')')
            playNext(st).then((ok) => {
                if (ok === false) {
                    st.playing = false // null = sedang berpindah lagu oleh proses lain, biarkan
                    playAuto(st).catch((e) => console.warn(L, '[auto] gagal:', e?.message || e))
                }
            })
            return
        }
        // antrean kosong: putar playlist bawaan kalau ada, kalau tidak TETAP di call (keluar manual pakai .stopcall)
        if (st) {
            st.playing = false
            removeFiles(st.current?.files)
            st.current = null
            playAuto(st).then((ok) => {
                if (!ok) console.log(L, '[queue] lagu selesai & antrean kosong -> bot tetap di call, menunggu lagu berikutnya')
            }).catch((e) => console.warn(L, '[auto] gagal:', e?.message || e))
        }
    }))
    c.on('voip_call_ended', safe(L + ' call_ended', (call) => {
        try { console.log(L, '[call] voip_call_ended:', JSON.stringify(call, (k, v) => (typeof v === 'bigint' ? String(v) : v))?.slice(0, 300)) } catch {}
        const why = String(call.stateData?.endReason ?? '?')
        console.log(L, '[call] alasan berakhir:', why, '| grup:', call.groupJid || '-')
        markEnded(call.callId)
        cleanup(call.groupJid, call.callId, 'call berakhir: ' + why)
    }))
    c.on('voip_call_error', (err) => console.error(L, 'voip error:', err?.message || err))

    // Auto-join: di-ring dari call grup -> langsung masuk (siap .playcall, .skipcall, .playlist)
    c.on('voip_call_incoming', safe(L + ' auto_join', (call) => {
        if (!AUTO_JOIN || !call.isGroupCall || !call.canAccept) return
        const g = groupJidOf(call)
        if (!g || (AUTO_JOIN_GROUPS.size && !AUTO_JOIN_GROUPS.has(g))) return
        setTimeout(() => {
            runAs(acc.owner, () => joinCall(g))
                .then((r) => console.log(L, '[auto-join]', g, r.mode, r.callId))
                .catch((e) => console.warn(L, '[auto-join] gagal:', e?.message || e))
        }, 500)
    }))

    bindGroupCallTracker(c)
    console.log(L, 'voip terpasang di client zapo bot utama')

    // setelah bot restart: coba masuk lagi ke grup yang tadinya sedang di-join (kalau call-nya masih berjalan)
    if (AUTO_REJOIN && !S.restored) {
        S.restored = true
        setTimeout(() => {
            try {
                const was = JSON.parse(kvGet(WASIN_KEY) || '{}')
                for (const g of Object.keys(was)) if (!calls.has(g)) scheduleRejoin(g, 'bot restart')
            } catch {}
        }, 20_000)
    }

    if (!S.voipListed) {
        S.voipListed = true
        try {
            const names = new Set()
            for (let o = c.voip; o && o !== Object.prototype; o = Object.getPrototypeOf(o)) {
                for (const n of Object.getOwnPropertyNames(o)) if (n !== 'constructor') names.add(n)
            }
            console.log('[playcall] voip method/properti tersedia:', [...names].join(', '))
        } catch (e) {
            console.log('[playcall] gagal list method voip:', e.message)
        }
    }
}

async function removeFiles(files = []) {
    if (KEEP_FILES) return
    for (const f of files || []) unlink(f).catch(() => {})
}

// ---------- tracker + join call grup ----------
const groupJidOf = (info) => {
    const j = String(info?.groupJid || info?.peerJid || '')
    return j.endsWith('@g.us') ? j : null
}

function rememberGroupCall(map, info) {
    if (!info?.isGroupCall) return
    const g = groupJidOf(info)
    if (!g || !info.callId) return
    const createdAt = info.createdAt instanceof Date ? info.createdAt.getTime() : Date.now()
    const prev = map.get(g)
    if (prev && prev.callId === info.callId && prev.createdAt > createdAt) return
    const parts = info.groupComposition?.participants
    map.set(g, {
        callId: info.callId, createdAt, seenAt: Date.now(),
        state: String(info.stateData?.state || '').toLowerCase(),
        endReason: info.stateData?.endReason || null,
        joinable: info.joinable !== false,
        participantCount: Array.isArray(parts) ? parts.length : 0
    })
    for (const [k, v] of map) if (Date.now() - v.seenAt > TRACK_MAX_AGE) map.delete(k)
    while (map.size > TRACK_MAX) map.delete(map.keys().next().value)
}

function bindGroupCallTracker(c) {
    if (!c?.on || trackers.has(c)) return
    const map = new Map()
    trackers.set(c, map)
    c.on('voip_call_incoming', (i) => { try { rememberGroupCall(map, i) } catch {} })
    c.on('voip_call_state', (i) => { try { rememberGroupCall(map, i) } catch {} })
    c.on('voip_call_ended', (i) => { try { rememberGroupCall(map, i) } catch {} })
}

function recentGroupCall(c, groupJid) {
    const map = trackers.get(c)
    const e = map?.get(groupJid)
    if (!e) return null
    if (Date.now() - e.seenAt > TRACK_MAX_AGE) { map.delete(groupJid); return null }
    return e
}

function findLiveGroupCall(c, groupJid) {
    for (const call of c?.voip?.getCalls?.() || []) {
        if (!call?.isGroupCall || groupJidOf(call) !== groupJid) continue
        const st = String(call.stateData?.state || '').toLowerCase()
        if (call.isEnded || st === 'ended') continue
        return call
    }
    return null
}

// Normalisasi jid chat: grup (@g.us) atau private (@s.whatsapp.net / @lid). Suffix device ":NN" dibuang.
function normChat(jid) {
    if (typeof jid !== 'string') return null
    const m = jid.trim().match(/^([^@:]+)(?::\d+)?@(g\.us|s\.whatsapp\.net|lid)$/)
    return m ? `${m[1]}@${m[2]}` : null
}
const isGroupJid = (jid) => String(jid).endsWith('@g.us')

// ---- volume per chat (disimpan di memori + sqlite kv supaya bertahan setelah restart) ----
const clampVol = (p) => Math.min(VOL_MAX, Math.max(VOL_MIN, Math.round(p)))
function volPct(chat) {
    const k = normChat(chat) || String(chat)
    if (S.vols.has(k)) return S.vols.get(k)
    const saved = Number(kvGet('vol:' + k))
    const p = Number.isFinite(saved) && saved > 0 ? clampVol(saved) : clampVol(AUDIO_GAIN * 100)
    S.vols.set(k, p)
    return p
}
const volOf = (chat) => volPct(chat) / 100

// ---- riwayat lagu per chat (memori; hilang kalau bot restart) ----
function pushHistory(st, song) {
    if (!st?.chat || !song || song.voice) return
    const arr = S.history.get(st.chat) || []
    arr.unshift({ title: song.title || '(tanpa judul)', requester: song.requester || null, auto: !!song.auto, at: Date.now() })
    if (arr.length > HISTORY_MAX) arr.length = HISTORY_MAX
    S.history.set(st.chat, arr)
    while (S.history.size > 200) S.history.delete(S.history.keys().next().value)
}
function setVolPct(chat, p) {
    const k = normChat(chat) || String(chat)
    const v = clampVol(p)
    S.vols.set(k, v)
    kvSet('vol:' + k, String(v), 365 * 24 * 3_600_000)
    return v
}

// Gabung ke call grup yang sudah berjalan (atau terima ring), lalu daftarkan ke `calls`.
async function joinCall(groupJid, callIdArg) {
    const { CallState } = S.lib
    groupJid = normChat(groupJid)
    if (!groupJid || !isGroupJid(groupJid)) throw new Error('join hanya untuk grup (@g.us)')
    const wantId = callIdArg ? String(callIdArg).trim().toUpperCase() : null
    if (wantId && !/^[0-9A-F]{16,64}$/.test(wantId)) throw new Error('ID call tidak valid (harus heksadesimal, contoh 8A1FE4A2EB238F6D5099B38E011DDE14)')
    if (wantId && [...calls.entries()].some(([g, v]) => v.callId === wantId && g !== groupJid)) throw new Error('call dengan ID itu sedang dipakai di chat lain')
    if (calls.get(groupJid)) {
        const ex = calls.get(groupJid)
        if (ex.acc.owner !== (reqOwner() || '*')) throw new Error('grup ini sedang dipakai akun call lain')
        return { callId: ex.callId, account: ex.acc.name, mode: 'already' }
    }
    if (starting.has(groupJid)) throw new Error('call sedang dibuat/di-join, tunggu sebentar')
    if (calls.size + starting.size >= MAX_CALLS) throw new Error('call sedang penuh, coba lagi beberapa menit')
    const all = [...accounts.values()].filter(scopeOk)
    if (!all.length) throw new Error(reqOwner() ? 'nomor kamu belum dipasang untuk call. Kirim .paircall dulu' : NO_ACC_MSG)
    const ready = all.filter(isReady)
    if (!ready.length) throw new Error('akun call belum siap / belum terhubung')

    starting.add(groupJid)
    try {
        // prioritas: akun yang melihat call hidup di grup ini, lalu yang punya catatan call terakhir
        let acc = null, callId = null, mode = 'join', participantCount = 0, live = null, recent = null
        if (wantId) {
            for (const cand of ready) {
                let i = null
                try { i = cand.client.voip.getCall(wantId) } catch {}
                if (i && !i.isEnded && String(i.stateData?.state || '').toLowerCase() !== 'ended') { live = i; acc = cand; break }
            }
            if (!acc) {
                for (const cand of ready) {
                    const m = trackers.get(cand.client)
                    if (m && [...m.values()].some((e) => e.callId === wantId)) { acc = cand; break }
                }
            }
            if (!acc) acc = ready[0]
        } else {
            for (const cand of ready) {
                live = findLiveGroupCall(cand.client, groupJid)
                if (live) { acc = cand; break }
            }
            if (!acc) {
                for (const cand of ready) {
                    recent = recentGroupCall(cand.client, groupJid)
                    if (recent) { acc = cand; break }
                }
            }
        }
        if (!acc) throw new Error('Undangan group call untuk akun Play Call tidak terdeteksi di grup ini. Jika panggilan dimulai dari nomor WhatsApp DAFZZ yang sama, perangkat tertaut Play Call tidak bisa menjadi peserta kedua dari akun yang sama. Minta anggota grup lain memulai panggilan dan menyertakan nomor DAFZZ sebagai peserta, lalu kirim .joincall saat undangan masuk. Akun Play Call hanya bisa join call yang offer-nya benar-benar diterima oleh perangkat tersebut.')

        const v = acc.client.voip
        if (live) {
            callId = live.callId
            participantCount = Array.isArray(live.groupComposition?.participants) ? live.groupComposition.participants.length : 0
            const st = String(live.stateData?.state || '').toLowerCase()
            if (st === 'incoming_ringing') {
                try {
                    if (typeof v.acceptCall !== 'function') throw new Error('acceptCall tidak tersedia')
                    await v.acceptCall(callId)
                    mode = 'accept'
                } catch (e) {
                    if (typeof v.joinCall !== 'function') throw e
                    await v.joinCall(callId)
                    mode = 'join'
                }
            } else {
                mode = 'adopt' // sudah terhubung di call itu
            }
        } else {
            if (typeof v.joinCall !== 'function') throw new Error('voip.joinCall tidak tersedia di versi zapo-js ini')
            if (wantId) {
                callId = wantId
            } else {
                if (recent.joinable === false) throw new Error('call itu tidak bisa di-join ulang oleh akun call. Mulai call grup dulu lalu kirim .joincall')
                callId = recent.callId
                participantCount = recent.participantCount || 0
            }
            try {
                await v.joinCall(callId)
            } catch (e) {
                const msg = e?.message || String(e)
                if (!wantId && recent && /no joinable call/i.test(msg)) {
                    const umur = Math.round((Date.now() - (recent.seenAt || Date.now())) / 60000)
                    const info = `${callId.slice(0, 8)}…, terakhir terlihat ${umur} menit lalu, state=${recent.state || '?'}, alasan=${recent.endReason || '-'}`
                    if (recent.endReason === 'accepted_elsewhere') {
                        throw new Error(`call terakhir di grup ini (${info}) sudah diangkat di perangkat LAIN dengan nomor yang sama lalu berakhir, jadi tidak bisa di-join akun call. Cek apakah nomor call ini juga dipakai bot lain. Mulai call grup BARU dan kirim .joincall saat akun call sedang di-ring.`)
                    }
                    throw new Error(`call terakhir di grup ini (${info}) tidak bisa di-join: kemungkinan sudah berakhir. Mulai call grup BARU dan kirim .joincall saat call masih berjalan / akun call sedang di-ring.`)
                }
                if (wantId && /no joinable call/i.test(msg)) {
                    throw new Error(`call ${callId} tidak bisa di-join oleh akun call (${acc.name}). Library hanya mengizinkan join ke call yang pernah me-ring akun INI lalu ditolak / tidak diangkat / ditinggalkan. ID dari bot lain tidak berlaku karena ring-nya masuk ke nomor bot itu. Pastikan nomor call anggota grup, tunggu ada yang memulai call, lalu kirim .joincall tanpa ID.`)
                }
                throw new Error(wantId ? `gagal join call ${callId}: ${msg}` : msg)
            }
            mode = 'join'
        }
        trackers.get(acc.client)?.delete(groupJid)

        const entry = { chat: groupJid, acc, callId, current: null, queue: [], playing: false, advancing: false, timer: null, poll: null, active: false, startedAt: Date.now(), joined: true }
        let lastState = null
        entry.poll = setInterval(() => {
            try {
                const info = acc.client?.voip.getCall(callId)
                if (!info || info.isEnded) { clearInterval(entry.poll); cleanup(groupJid, callId, 'call hilang / berakhir (poll)'); return }
                const cur = info.stateData?.state
                if (cur !== lastState) { lastState = cur; console.log(`[${acc.name}] [join] state -> ${String(cur)}`) }
                if (cur === CallState.Active && !entry.active) {
                    entry.active = true; entry.activeAt = Date.now()
                    Promise.resolve().then(() => acc.client.voip.setMute(callId, false)).catch(() => {})
                    // mulai playlist bawaan kalau belum ada lagu
                    if (!entry.current) setTimeout(() => playAuto(entry).catch(() => {}), 2000)
                }
            } catch (e) { console.error(`[${acc.name}] [join] poll error:`, e?.message || e) }
        }, 1000)
        calls.set(groupJid, entry)
        // call yang di-adopt sudah terhubung -> langsung dianggap aktif
        if (mode === 'adopt') {
            entry.active = true; entry.activeAt = Date.now()
            Promise.resolve().then(() => acc.client.voip.setMute(callId, false)).catch(() => {})
            setTimeout(() => playAuto(entry).catch(() => {}), 2000)
        }
        wasInSet(groupJid, true)
        S.gown.set(groupJid, acc.owner)
        if (S.gown.size > 500) S.gown.delete(S.gown.keys().next().value)
        console.log(`[${acc.name}] [join] ${mode} callId ${callId} | grup ${groupJid} | peserta ${participantCount}`)
        return { callId, account: acc.name, mode, participants: participantCount }
    } finally {
        starting.delete(groupJid)
    }
}

// Catat grup yang botnya sedang JOIN di call (bertahan lewat restart bot, kedaluwarsa 12 jam sejak terakhir terlihat)
const WASIN_KEY = 'wasin'
function wasInSet(groupJid, on) {
    try {
        const cur = JSON.parse(kvGet(WASIN_KEY) || '{}')
        if (on) cur[groupJid] = Date.now(); else delete cur[groupJid]
        kvSet(WASIN_KEY, JSON.stringify(cur), 12 * 3_600_000)
    } catch {}
}

function scheduleRejoin(groupJid, why = '') {
    if (!AUTO_REJOIN || rejoining.has(groupJid) || manualStops.has(groupJid)) return
    rejoining.add(groupJid)
    const t0 = Date.now()
    console.log('[playcall] [rejoin] dijadwalkan untuk', groupJid, why ? '(' + why + ')' : '')
    ;(async () => {
        try {
            for (let i = 0; Date.now() - t0 < REJOIN_MAX_MS; i++) {
                await sleepMs(REJOIN_DELAYS[Math.min(i, REJOIN_DELAYS.length - 1)])
                if (manualStops.has(groupJid) || calls.has(groupJid)) return
                try {
                    const r = await runAs(S.gown.get(groupJid), () => joinCall(groupJid))
                    console.log('[playcall] [rejoin] berhasil masuk lagi:', r.mode, r.callId, `(percobaan ${i + 1})`)
                    return
                } catch (e) {
                    if (i < 4 || i % 6 === 0) console.warn(`[playcall] [rejoin] percobaan ${i + 1} gagal:`, e?.message || e)
                }
            }
            console.warn('[playcall] [rejoin] menyerah untuk', groupJid, '- kirim .joincall lagi saat ada call berjalan')
        } finally {
            rejoining.delete(groupJid)
        }
    })().catch((e) => { rejoining.delete(groupJid); console.error('[playcall] [rejoin] error:', e?.message || e) })
}

async function cleanup(groupJid, callId, why = '') {
    const key = groupJid && calls.get(groupJid)?.callId === callId
        ? groupJid
        : [...calls.entries()].find(([, v]) => v.callId === callId)?.[0]
    const st = key ? calls.get(key) : null
    if (!st) return
    clearTimeout(st.timer)
    clearInterval(st.poll)
    calls.delete(key)
    removeFiles([...(st.current?.files || []), ...st.queue.flatMap((x) => x.files)])
    // call grup yang di-JOIN bot lalu hilang bukan karena .stopcall -> coba masuk lagi
    if (st.joined && String(key).endsWith('@g.us')) {
        if (manualStops.has(key)) wasInSet(key, false)
        else scheduleRejoin(key, why)
    }
}

// ---------- audio: unduh -> validasi -> transcode WAV ----------
// Cek magic bytes: mp3 (ID3 / frame sync), wav, ogg, mp4/m4a, flac, webm
function looksLikeAudio(buf) {
    if (buf.length < 12) return false
    const h4 = buf.subarray(0, 4).toString('latin1')
    if (h4.startsWith('ID3')) return true
    if (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0) return true
    if (h4 === 'RIFF' || h4 === 'OggS' || h4 === 'fLaC') return true
    if (buf.subarray(4, 8).toString('latin1') === 'ftyp') return true
    if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return true
    return false
}

function runFfmpeg(args, timeoutMs = 120_000) {
    return new Promise((resolve, reject) => {
        const p = spawn(S.ffmpeg, args, { stdio: ['ignore', 'ignore', 'pipe'] })
        let err = ''
        p.stderr.on('data', (d) => { err += d; if (err.length > 20_000) err = err.slice(-10_000) })
        const t = setTimeout(() => { p.kill('SIGKILL'); reject(new Error('ffmpeg timeout')) }, timeoutMs)
        p.on('error', (e) => { clearTimeout(t); reject(new Error('ffmpeg tidak bisa dijalankan: ' + e.message)) })
        p.on('close', (code) => {
            clearTimeout(t)
            if (code === 0) resolve()
            else reject(new Error('ffmpeg gagal decode audio: ' + err.trim().split('\n').slice(-3).join(' | ')))
        })
    })
}

// Tulis body langsung ke file sambil membatasi ukuran (tidak jadi Buffer besar di heap)
async function downloadToFile(res, file, maxBytes) {
    const len = Number(res.headers.get('content-length'))
    if (Number.isFinite(len) && len > maxBytes) throw new Error('audio terlalu besar')
    if (!res.body) throw new Error('respons kosong')
    let total = 0
    const cap = new Transform({
        transform(chunk, _enc, cb) {
            total += chunk.length
            if (total > maxBytes) cb(new Error('audio terlalu besar'))
            else cb(null, chunk)
        }
    })
    await pipeline(Readable.fromWeb(res.body), cap, createWriteStream(file))
    return total
}
async function readHead(file, n = 512) {
    const fh = await open(file, 'r')
    try {
        const b = Buffer.alloc(n)
        const { bytesRead } = await fh.read(b, 0, n, 0)
        return b.subarray(0, bytesRead)
    } finally { await fh.close() }
}

// ---- pengaman SSRF: pengguna bot boleh memberi link, jangan sampai bot diarahkan ke jaringan internal ----
function isPrivateIp(ip) {
    const l = String(ip).toLowerCase()
    if (l.startsWith('::ffff:')) {
        const rest = l.slice(7)
        return rest.includes(':') ? true : isPrivateIp(rest)
    }
    if (isIP(l) === 4) {
        const [a, b] = l.split('.').map(Number)
        return a === 0 || a === 10 || a === 127 || a >= 224 ||
            (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
            (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127)
    }
    return l === '::' || l === '::1' || /^f[cd]/.test(l) || /^fe[89ab]/.test(l)
}
async function assertPublicHost(u) {
    if (MUSIC_ORIGIN && u.origin === MUSIC_ORIGIN) return // API musik sendiri boleh
    const host = u.hostname.replace(/^\[|\]$/g, '')
    if (/^localhost$|\.local$|\.internal$/i.test(host)) throw new Error('alamat internal tidak diizinkan')
    const ips = isIP(host) ? [host] : (await lookup(host, { all: true })).map((r) => r.address)
    if (!ips.length || ips.some(isPrivateIp)) throw new Error('alamat internal tidak diizinkan')
}
// fetch dengan redirect manual: tiap lompatan dicek lagi, header (mis. apikey) tidak ikut ke host lain
async function fetchGuarded(u, opts) {
    let cur = u
    let o = opts
    for (let i = 0; i <= 4; i++) {
        await assertPublicHost(cur)
        const res = await fetch(cur, { ...o, redirect: 'manual' })
        const loc = res.status >= 300 && res.status < 400 ? res.headers.get('location') : null
        if (!loc) return res
        const next = new URL(loc, cur)
        if (next.protocol !== 'http:' && next.protocol !== 'https:') throw new Error('redirect ke protokol tidak didukung')
        if (next.origin !== cur.origin) o = { ...o, headers: {} }
        cur = next
    }
    throw new Error('terlalu banyak redirect')
}

// unduh+transcode dibatasi MAX_PREPARE yang jalan bersamaan (ffmpeg berat di CPU)
// url berawalan "local:" = file dari playlist bawaan (sudah ada di disk, tinggal transcode)
const prepareAudio = (url, headers, gain = AUDIO_GAIN) => String(url).startsWith('local:')
    ? prepareLocal(String(url).slice(6), gain)
    : String(url).startsWith('yt:')
        ? prepareYouTube(String(url).slice(3), gain)
        : S.prepSem.run(() => prepareAudioRaw(url, headers, gain))

// YouTube (id video) -> unduh audio -> WAV siap putar
async function prepareYouTube(videoId, gain = AUDIO_GAIN) {
    const info = await downloadYouTubeAudioFile('https://www.youtube.com/watch?v=' + videoId)
    try {
        return await prepareLocal(info.filePath, gain)
    } finally {
        unlink(info.filePath).catch(() => {})
    }
}

async function prepareAudioRaw(url, headers = {}, gain = AUDIO_GAIN) {
    let u
    try { u = new URL(url) } catch { throw new Error('url audio tidak valid') }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new Error('url audio harus http/https')
    if (!headers || typeof headers !== 'object' || Array.isArray(headers)) headers = {}
    if (MUSIC_KEY && url.startsWith(MUSIC_BASE + '/')) headers = { ...musicHeaders(), ...headers }

    const dir = join(tmpdir(), 'zapo-call')
    await mkdir(dir, { recursive: true })
    const id = Date.now() + '-' + Math.random().toString(36).slice(2)
    const raw = join(dir, id + '.src')
    const wav = join(dir, id + '.wav')

    const t0 = Date.now()
    let res, size, head
    try {
        res = await fetchGuarded(u, { headers, signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) })
        if (!res.ok) {
            const errBody = await res.text().catch(() => '')
            throw new Error('HTTP ' + res.status + (errBody ? ': ' + errBody.slice(0, 200).replace(/\s+/g, ' ') : ''))
        }
        size = await downloadToFile(res, raw, MAX_AUDIO_BYTES)
        head = await readHead(raw)
    } catch (e) {
        unlink(raw).catch(() => {})
        const sec = Math.round((Date.now() - t0) / 1000)
        throw new Error(`gagal unduh audio (${e.name === 'TimeoutError' ? 'timeout setelah ' + sec + ' dtk' : e.message})`)
    }
    const ctype = res.headers.get('content-type')
    console.log(`[playcall] [audio] terunduh ${Math.round(size / 1024)} KB dalam ${Math.round((Date.now() - t0) / 1000)} dtk | content-type: ${ctype}`)

    if (size < 2048) {
        unlink(raw).catch(() => {})
        throw new Error('respons terlalu kecil, bukan audio: ' + head.toString('utf8').slice(0, 150))
    }
    if (!looksLikeAudio(head)) {
        unlink(raw).catch(() => {})
        throw new Error('respons bukan file audio (content-type ' + ctype + '): ' + head.subarray(0, 150).toString('utf8').replace(/\s+/g, ' '))
    }

    try {
        // Turunkan gain + limiter supaya tidak clipping saat di-encode ulang ke Opus.
        // -t membatasi durasi supaya file WAV tidak membengkak memenuhi disk.
        await runFfmpeg([
            '-y', '-hide_banner', '-loglevel', 'error', '-i', raw, '-vn',
            '-af', audioFilter(gain),
            '-ac', String(AUDIO_CH), '-ar', String(AUDIO_RATE), '-c:a', 'pcm_s16le', '-t', String(MAX_AUDIO_SEC), wav
        ])
        const wsize = (await stat(wav)).size
        console.log(`[playcall] [audio] transcode OK -> ${wav} (${Math.round(wsize / 1024)} KB)`)
        if (wsize < 10_000) throw new Error('hasil decode kosong / terlalu pendek')
    } catch (e) {
        unlink(raw).catch(() => {})
        removeFiles([wav])
        throw e
    }
    unlink(raw).catch(() => {})
    return { file: wav, files: [wav], gain }
}

// ---------- PLAYLIST BAWAAN: simpan permanen, putar otomatis ----------
const normTitle = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
const libKey = (s) => createHash('sha1').update(normTitle(s) || String(s)).digest('hex').slice(0, 16)
const shuffle = (a) => {
    a = [...a]
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
    return a
}

async function loadLibIndex() {
    try { S.libr.index = JSON.parse(await readFile(LIB_INDEX, 'utf8')) } catch { S.libr.index = {} }
}
const saveLibIndex = () => (S.libr.saving = (S.libr.saving || Promise.resolve()).then(() => writeFile(LIB_INDEX, JSON.stringify(S.libr.index))).catch(() => {}))

// cari lagu playlist bawaan yang cocok dengan request (judul persis / mengandung)
function findLib(query) {
    const n = normTitle(query)
    if (!n || /^https?:\/\//i.test(String(query).trim())) return null
    for (const e of Object.values(S.libr.index)) {
        if (!existsSync(e.file)) continue
        if (e.norm.includes(n) || (n.length >= 6 && e.norm.some((x) => x && x.includes(n)))) return e
    }
    return null
}

// unduh file asli ke disk (tanpa transcode) -> permanen
async function downloadRawTo(url, dest) {
    if (String(url).startsWith('yt:')) {
        const info = await downloadYouTubeAudioFile('https://www.youtube.com/watch?v=' + String(url).slice(3))
        try {
            const buf = await readFile(info.filePath)
            await writeFile(dest, buf)
            return buf.length
        } finally { unlink(info.filePath).catch(() => {}) }
    }
    const u = new URL(url)
    const headers = MUSIC_KEY && url.startsWith(MUSIC_BASE + '/') ? musicHeaders() : {}
    const res = await fetchGuarded(u, { headers, signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) })
    if (!res.ok) throw new Error('HTTP ' + res.status)
    let size
    try { size = await downloadToFile(res, dest, MAX_AUDIO_BYTES) } catch (e) { await unlink(dest).catch(() => {}); throw e }
    const head = await readHead(dest)
    if (size < 2048 || !looksLikeAudio(head)) { await unlink(dest).catch(() => {}); throw new Error('bukan file audio') }
    return size
}

// sinkron playlist: hanya unduh yang belum ada; berurutan + jeda supaya API tidak kena limit
async function syncLibrary() {
    const R = S.libr
    if (R.syncing) return { added: 0, total: Object.keys(R.index).length, busy: true }
    R.syncing = true
    let added = 0
    try {
        await mkdir(LIB_DIR, { recursive: true })
        let lines = []
        try { lines = (await readFile(LIB_LIST, 'utf8')).split('\n').map((s) => s.trim()).filter((s) => s && !s.startsWith('#')) } catch {}
        for (const q of lines.slice(0, LIB_MAX)) {
            const key = libKey(q)
            if (R.index[key] && existsSync(R.index[key].file)) { delete R.index[key].daily; continue }
            try {
                const song = await resolveSong(q)
                const file = join(LIB_DIR, key + '.audio')
                await downloadRawTo(song.url, file)
                R.index[key] = { title: song.title || q, file, norm: [normTitle(q), normTitle(song.title)] }
                await saveLibIndex()
                added++
                console.log(`[playcall] [lib] tersimpan: ${song.title || q}`)
            } catch (e) {
                console.warn(`[playcall] [lib] gagal "${q}":`, e?.message || e)
            }
            await sleepMs(3000)
        }
    } finally { R.syncing = false }
    return { added, total: Object.keys(R.index).length }
}

const libEntries = (raw) => String(raw).split('\n').map((x) => x.trim()).filter((x) => x && !x.startsWith('#'))

// daftar playlist bawaan sesuai urutan di file (nomor untuk .dellib)
async function libList() {
    const raw = await readFile(LIB_LIST, 'utf8').catch(() => '')
    return libEntries(raw).map((entry) => {
        const key = libKey(entry)
        const e = S.libr.index[key]
        return { entry, key, title: e?.title || entry, ok: !!(e && existsSync(e.file)) }
    })
}

// tambah 1 lagu: unduh dulu, baru dicatat ke default_playlist.txt (yang gagal tidak mengotori daftar)
async function addLib(input) {
    const R = S.libr
    const q = String(input || '').replace(/\s+/g, ' ').trim()
    if (!q) throw new Error('judul / link kosong')
    if (R.adding) throw new Error('masih menambah lagu lain, tunggu sebentar')
    R.adding = true
    try {
        await mkdir(LIB_DIR, { recursive: true })
        const raw = await readFile(LIB_LIST, 'utf8').catch(() => '')
        const entries = libEntries(raw)
        const key = libKey(q)
        const listed = entries.some((e) => libKey(e) === key)
        if (!listed && entries.length >= LIB_MAX) throw new Error(`playlist bawaan penuh (maks ${LIB_MAX} lagu), hapus dulu dengan .dellib`)
        let ent = R.index[key]
        if (!(ent && existsSync(ent.file))) {
            const song = await resolveSong(q)
            const file = join(LIB_DIR, key + '.audio')
            await downloadRawTo(song.url, file)
            ent = R.index[key] = { title: song.title || q, file, norm: [normTitle(q), normTitle(song.title)] }
            await saveLibIndex()
        } else if (ent.daily) {
            delete ent.daily // jadi permanen, jangan ikut dihapus pergantian hari
            await saveLibIndex()
        }
        if (!listed) await writeFile(LIB_LIST, raw + (raw && !raw.endsWith('\n') ? '\n' : '') + q + '\n')
        console.log(`[playcall] [lib] ditambah lewat chat: ${ent.title}`)
        return { title: ent.title, existed: listed, total: entries.length + (listed ? 0 : 1) }
    } finally { R.adding = false }
}

async function delLib(item) {
    const raw = await readFile(LIB_LIST, 'utf8').catch(() => '')
    const lines = raw.split('\n')
    const i = lines.findIndex((l) => l.trim() === item.entry)
    if (i >= 0) lines.splice(i, 1)
    await writeFile(LIB_LIST, lines.join('\n'))
    const e = S.libr.index[item.key]
    if (e) {
        delete S.libr.index[item.key]
        await saveLibIndex()
        await unlink(e.file).catch(() => {})
    }
    console.log(`[playcall] [lib] dihapus lewat chat: ${item.title}`)
}

// ---------- PLAYLIST HARIAN ----------
async function loadDailyState() {
    if (S.daily.state) return S.daily.state
    try { S.daily.state = JSON.parse(await readFile(DAILY_STATE, 'utf8')) } catch { S.daily.state = null }
    return S.daily.state
}
const saveDailyState = () => writeFile(DAILY_STATE, JSON.stringify(S.daily.state)).catch(() => {})
const readMaster = async () => { try { return libEntries(await readFile(DAILY_LIST, 'utf8')) } catch { return [] } }
// ambil DAILY_SIZE baris mulai dari offset (berputar ke awal kalau daftar habis)
const sliceAt = (all, offset) => Array.from({ length: Math.min(DAILY_SIZE, all.length) }, (_, i) => all[(offset + i) % all.length])
const dailyHave = (q) => { const e = S.libr.index[libKey(q)]; return !!(e && existsSync(e.file)) }

// Cek ganti hari -> ambil daftar 50 berikutnya -> unduh yang belum ada -> hapus file hari-hari sebelumnya.
// Aman dipanggil berkali-kali (idempoten): dipakai timer, saat bot start, dan .dailycall.
async function dailySync({ forceNext = false } = {}) {
    const D = S.daily
    const res = { rotated: false, added: 0, failed: 0, purged: 0, empty: false, skipped: false }
    if (!DAILY_ON || D.running) return { ...res, skipped: true }
    D.running = true
    try {
        await ensureReady()
        const all = await readMaster()
        if (!all.length) return { ...res, empty: true }
        const today = ymdWib()
        let st = await loadDailyState()
        const valid = !!(st && Array.isArray(st.titles) && Number.isFinite(st.offset))
        if (!valid || forceNext || st.day !== today) {
            const offset = valid ? (st.offset + DAILY_SIZE) % all.length : 0
            st = D.state = { day: today, offset, titles: sliceAt(all, offset) }
            D.fails.clear()
            await saveDailyState()
            res.rotated = true
            console.log(`[playcall] [daily] ${today}: daftar ke-${Math.floor(offset / DAILY_SIZE) + 1} (baris ${offset + 1}+, ${st.titles.length} lagu) dari ${all.length} baris`)
        }

        await mkdir(LIB_DIR, { recursive: true })
        let dirty = false
        for (const q of st.titles) {
            const key = libKey(q)
            const ex = S.libr.index[key]
            if (ex && existsSync(ex.file)) {
                if (ex.daily && ex.daily !== st.day) { ex.daily = st.day; dirty = true } // judul sama dengan kemarin: pakai ulang
                continue
            }
            const f = D.fails.get(key)
            if (f && (f.n >= 6 || Date.now() - f.at < 20 * 60_000)) continue // gagal: coba lagi 20 menit kemudian, maks 6x
            try {
                const song = await resolveSong(q)
                const file = join(LIB_DIR, key + '.audio')
                await downloadRawTo(song.url, file)
                S.libr.index[key] = { title: song.title || q, file, norm: [normTitle(q), normTitle(song.title)], daily: st.day }
                await saveLibIndex()
                D.fails.delete(key)
                res.added++
                console.log(`[playcall] [daily] tersimpan: ${song.title || q}`)
            } catch (e) {
                D.fails.set(key, { n: (f?.n || 0) + 1, at: Date.now() })
                res.failed++
                console.warn(`[playcall] [daily] gagal "${q}":`, e?.message || e)
            }
            await sleepMs(3000)
        }

        // hapus file hari-hari sebelumnya, tapi hanya kalau lagu hari ini sudah ada yang berhasil (jangan sampai kosong)
        if (st.titles.some(dailyHave)) {
            const permanent = new Set(libEntries(await readFile(LIB_LIST, 'utf8').catch(() => '')).map(libKey))
            const stale = Object.entries(S.libr.index).filter(([k, e]) => e.daily && e.daily !== st.day && !permanent.has(k))
            for (const [k, e] of stale) {
                delete S.libr.index[k]
                await unlink(e.file).catch(() => {})
                res.purged++
            }
            if (stale.length || dirty) await saveLibIndex()
            if (res.purged) console.log(`[playcall] [daily] ${res.purged} file hari sebelumnya dihapus`)
        } else if (dirty) {
            await saveLibIndex()
        }
        return res
    } finally { D.running = false }
}
S.dailyTick = () => dailySync().catch((e) => console.warn('[playcall] [daily] gagal:', e?.message || e))

async function dailyStatus() {
    const all = await readMaster()
    const st = await loadDailyState()
    const titles = st?.titles || []
    return {
        on: DAILY_ON, total: all.length, st, size: titles.length, ok: titles.filter(dailyHave).length,
        days: Math.ceil(all.length / DAILY_SIZE), running: S.daily.running
    }
}
// ---------- /PLAYLIST HARIAN ----------

// transcode file lokal -> WAV sementara (filter suara sama dengan prepareAudio)
function prepareLocal(srcFile, gain = AUDIO_GAIN) {
    return S.prepSem.run(async () => {
        const dir = join(tmpdir(), 'zapo-call')
        await mkdir(dir, { recursive: true })
        const wav = join(dir, Date.now() + '-' + Math.random().toString(36).slice(2) + '.wav')
        try {
            await runFfmpeg(['-y', '-hide_banner', '-loglevel', 'error', '-i', srcFile, '-vn', '-af', audioFilter(gain),
                '-ac', String(AUDIO_CH), '-ar', String(AUDIO_RATE), '-c:a', 'pcm_s16le', '-t', String(MAX_AUDIO_SEC), wav])
        } catch (e) { removeFiles([wav]); throw e }
        return { file: wav, files: [wav], gain }
    })
}

// putar lagu acak dari playlist bawaan (hanya kalau tidak ada lagu jalan & antrean kosong)
async function playAuto(st) {
    if (!AUTO_PLAYLIST || st.autoOff || st.advancing || st.playing || st.queue.length) return false
    if (![...calls.values()].includes(st)) return false
    const ready = Object.values(S.libr.index).filter((e) => existsSync(e.file))
    if (!ready.length) return false
    st.advancing = true
    try {
        for (let t = 0; t < ready.length; t++) {
            if (!st.autoOrder?.length) st.autoOrder = shuffle(ready.map((e) => e.file))
            const f = st.autoOrder.shift()
            const e = ready.find((x) => x.file === f)
            if (!e) continue
            try {
                const song = await prepareLocal(e.file, volOf(st.chat))
                if (![...calls.values()].includes(st)) { removeFiles(song.files); return false } // call bubar saat transcode
                await st.acc.client.voip.loadAudio(st.callId, song.file)
                const prev = st.current
                st.current = { ...song, title: e.title, requester: null, auto: true }
                st.playing = true
                st.songAt = Date.now()
                pushHistory(st, st.current)
                removeFiles(prev?.files)
                console.log('[playcall] [auto] memutar:', e.title)
                return true
            } catch (err) {
                console.warn('[playcall] [auto] gagal putar, lanjut lagu lain:', err?.message || err)
            }
        }
        return false
    } finally { st.advancing = false }
}

// ---------- peserta ring (grup) & target private ----------
const lidGet = (phone) => kvGet('lid:' + phone)
const lidSet = (phone, lid) => kvSet('lid:' + phone, lid, LID_TTL)
// simpan hanya field yang dipakai buildParticipants (id/lid/jid + flag admin), bukan seluruh objek metadata
const slimParticipant = (p) => Object.fromEntries(Object.entries(p || {}).filter(([k, v]) => (typeof v === 'string' && v.includes('@')) || k === 'isAdmin' || k === 'isSuperAdmin'))

async function getMeta(acc, groupJid) {
    const key = `meta:${acc.name}:${groupJid}`
    const hit = kvGet(key)
    if (hit) { try { return JSON.parse(hit) } catch {} }
    const t = Date.now()
    const full = await acc.client.group.queryGroupMetadata(groupJid)
    console.log(`${acc.label} [meta] ${full.participants.length} peserta (${Date.now() - t} ms)`)
    const slim = { participants: (full.participants || []).map(slimParticipant) }
    kvSet(key, JSON.stringify(slim), META_TTL)
    return slim
}

async function buildParticipants(acc, groupJid) {
    const { isLidJid } = S.lib
    const meta = await getMeta(acc, groupJid)
    const creds = acc.client.getCredentials()
    const myUsers = new Set([userOf(creds?.meJid), userOf(creds?.meLid)].filter(Boolean))

    const ordered = [...meta.participants].sort((a, b) => Number(!!b.isAdmin || !!b.isSuperAdmin) - Number(!!a.isAdmin || !!a.isSuperAdmin))
    const lids = []
    const needLookup = []

    for (const p of ordered) {
        const jids = Object.values(p).filter((v) => typeof v === 'string' && v.includes('@'))
        if (jids.some((j) => myUsers.has(userOf(j)))) continue
        const lid = jids.find((j) => isLidJid(j))
        if (lid) lids.push(lid)
        else if (jids[0]) needLookup.push(userOf(jids[0]))
    }

    // Lookup LID dipecah per batch kecil + di-cache; gagal/timeout tidak menggagalkan call.
    const toLookup = []
    for (const u of needLookup) {
        const hitLid = lidGet(u)
        if (hitLid) lids.push(hitLid)
        else toLookup.push(u)
    }
    for (let i = 0; i < toLookup.length && new Set(lids).size < RING_MAX; i += LOOKUP_BATCH) {
        const batch = toLookup.slice(i, i + LOOKUP_BATCH)
        const t = Date.now()
        try {
            const res = await acc.client.profile.getLidsByPhoneNumbers(batch)
            let got = 0
            for (const r of res) {
                if (!r.lidJid) continue
                got++
                lids.push(r.lidJid)
                const phone = userOf(r.phoneJid || r.jid || r.phoneNumber || '')
                if (phone) lidSet(phone, r.lidJid)
            }
            console.log(`[playcall] [lid] batch ${batch.length} -> ${got} LID (${Date.now() - t} ms)`)
        } catch (e) {
            console.warn(`[playcall] [lid] batch ${batch.length} gagal (${Date.now() - t} ms):`, e.message)
        }
    }

    console.log(`[${acc.name}] [ring] total LID terkumpul: ${new Set(lids).size} (dari ${ordered.length} peserta)`)
    return [...new Set(lids)].slice(0, RING_MAX).map((j) => { const jid = j.replace(/:\d+@/, '@'); return { jid, devices: [jid] } })
}

// Target call private: LID dulu (kalau bisa dicari), lalu jid asli sebagai cadangan.
async function privateTargets(acc, chatJid) {
    const { isLidJid } = S.lib
    const user = userOf(chatJid)
    const creds = acc.client.getCredentials()
    if ([userOf(creds?.meJid), userOf(creds?.meLid)].includes(user)) throw new Error('tidak bisa menelepon nomor call sendiri')
    const out = []
    if (isLidJid(chatJid)) {
        out.push(chatJid)
    } else {
        const hitLid = lidGet(user)
        if (hitLid) {
            out.push(hitLid)
        } else {
            try {
                const res = await acc.client.profile.getLidsByPhoneNumbers([user])
                for (const r of res) {
                    if (!r.lidJid) continue
                    lidSet(user, r.lidJid)
                    out.push(r.lidJid)
                    break
                }
            } catch (e) {
                console.warn(`[${acc.name}] [lid] lookup private gagal: ${e.message}`)
            }
        }
        out.push(chatJid)
    }
    return [...new Set(out)]
}

// ---------- aksi call ----------
// Tunggu hasil awal call: true = naik (ringing/active), false = ditolak server / langsung berakhir.
async function waitOutcome(acc, callId, ms = 4000) {
    const { CallState } = S.lib
    // 'ringing' muncul langsung setelah startCall, SEBELUM server menjawab, jadi bukan bukti sukses.
    const DEAD = /end|fail|terminat|reject|refus|declin|cancel|timeout|error|closed|missed|busy/i
    const t0 = Date.now()
    let last = null
    while (Date.now() - t0 < ms) {
        if (endedCalls.has(callId)) { console.log(`[playcall] [ring] voip_call_ended diterima (+${Date.now() - t0} ms) -> ditolak/berakhir`); return false }
        const info = acc.client?.voip.getCall(callId)
        if (!info) { console.log(`[playcall] [ring] getCall kosong (+${Date.now() - t0} ms) -> call sudah hilang`); return false }
        const st = String(info.stateData?.state)
        if (st !== last) { last = st; console.log(`[playcall] [ring] state: ${st} (+${Date.now() - t0} ms)`) }
        if (info.stateData?.state === CallState.Active) return true
        if (DEAD.test(st)) return false
        await sleepMs(200)
    }
    const info = acc.client?.voip.getCall(callId)
    const st = String(info?.stateData?.state)
    const alive = !!info && !DEAD.test(st) && !endedCalls.has(callId)
    console.log(`[playcall] [ring] masa tenggang ${ms} ms selesai, state: ${st} -> ${alive ? 'masih hidup (dianggap naik)' : 'gagal'}`)
    return alive
}

// Mulai call (grup atau private); kalau ditolak server (mis. 411) coba pola berikutnya
// (grup: peserta lebih sedikit sampai 1; private: LID lalu jid asli) sampai ada yang naik.
async function startCallWithFallback(acc, chatJid, participants, file) {
    let lateAudio = LATE_AUDIO
    const plans = []
    const seen = new Set()
    const addPlan = (label, params) => {
        const key = JSON.stringify(params)
        if (seen.has(key)) return
        seen.add(key)
        plans.push({ label, params })
    }

    if (isGroupJid(chatJid)) {
        const asGroup = (list) => ({ groupJid: chatJid, participants: list, isVideo: false })
        if (participants.length) addPlan(`${participants.length} peserta`, asGroup(participants))
        else addPlan('tanpa ring (participants kosong)', asGroup([]))
        if (participants.length > 2) addPlan('2 peserta', asGroup(participants.slice(0, 2)))
        if (participants.length) addPlan('1 peserta', asGroup(participants.slice(-1)))
    } else {
        for (const jid of await privateTargets(acc, chatJid)) {
            addPlan(`private ${jid} (participants)`, { participants: [{ jid }] })
            addPlan(`private ${jid} (peerJid)`, { peerJid: jid })
        }
    }
    if (!plans.length) throw new Error('tidak ada target call yang valid')

    const begin = async (params) => {
        if (lateAudio) {
            try {
                return await acc.client.voip.startCall(params)
            } catch (e) {
                if (!/audio/i.test(e.message)) throw e
                console.warn('[playcall] [step] startCall tanpa audioFile ditolak (' + e.message + ') -> pakai audioFile')
                lateAudio = false
            }
        }
        return await acc.client.voip.startCall({ ...params, audioFile: file })
    }

    const errs = []
    for (let i = 0; i < plans.length; i++) {
        const { label, params } = plans[i]
        console.log(`[${acc.name}] [ring] percobaan ${i + 1}/${plans.length}: ${label}`)
        let callId = null
        try {
            callId = await begin(params)
            if (await waitOutcome(acc, callId)) {
                console.log(`[playcall] [ring] BERHASIL naik dengan ${label} (percobaan ${i + 1})`)
                return { callId, lateAudio, used: params.participants || [{ jid: params.peerJid }] }
            }
            console.warn(`[playcall] [ring] ditolak server dengan ${label} -> coba pola berikutnya`)
        } catch (e) {
            errs.push(e.message)
            console.warn(`[${acc.name}] [ring] percobaan ${i + 1} (${label}) error: ${e.message}`)
        }
        // pastikan call yang gagal benar-benar ditutup sebelum mencoba lagi
        if (callId) Promise.resolve().then(() => acc.client?.voip.leaveCall(callId)).catch(() => {})
        await sleepMs(1500)
    }
    acc.cooldownUntil = Date.now() + ACC_COOLDOWN_MS
    throw new Error('semua percobaan ring ditolak server WhatsApp (kode 411/412/207, berubah-ubah; bahkan dengan 1 peserta)' + (errs.length ? ' | ' + errs[errs.length - 1] : ''))
}

// Putar lagu berikutnya dari antrean. true = berhasil, false = antrean kosong / semua gagal,
// null = sedang ada proses pindah lagu lain (mencegah dua pemicu menggeser antrean bersamaan).
async function playNext(st) {
    if (st.advancing) return null
    st.advancing = true
    try {
        while (st.queue.length) {
            const next = st.queue.shift()
            const prev = st.current
            try {
                console.log('[playcall] [queue] putar berikutnya:', next.file, '| sisa antrean', st.queue.length)
                await st.acc.client.voip.loadAudio(st.callId, next.file)
                st.current = next
                st.playing = true
                st.songAt = Date.now()
                pushHistory(st, next)
                removeFiles(prev?.files)
                return true
            } catch (e) {
                console.error('[playcall] [queue] loadAudio gagal, lagu dilewati:', e?.message || e)
                removeFiles(next.files)
            }
        }
        return false
    } finally {
        st.advancing = false
    }
}

// Ubah volume file WAV hasil transcode (rasio gain baru/lama), opsional mulai dari detik tertentu
async function rescaleFile(src, ratio, startSec = 0) {
    const dir = join(tmpdir(), 'zapo-call')
    await mkdir(dir, { recursive: true })
    const out = join(dir, Date.now() + '-' + Math.random().toString(36).slice(2) + '.wav')
    const args = ['-y', '-hide_banner', '-loglevel', 'error']
    if (startSec > 0) args.push('-ss', startSec.toFixed(2))
    args.push('-i', src, '-vn', '-af', `volume=${ratio.toFixed(4)},alimiter=limit=${AUDIO_LIMIT}`,
        '-ac', String(AUDIO_CH), '-ar', String(AUDIO_RATE), '-c:a', 'pcm_s16le', out)
    try { await S.prepSem.run(() => runFfmpeg(args)) } catch (e) { removeFiles([out]); throw e }
    return out
}

// Terapkan volume chat ke lagu yang SEDANG diputar (lanjut dari posisi sekarang) + antrean (latar belakang)
async function applyVolumeLive(chat) {
    const g = normChat(chat) || chat
    const st = calls.get(g)
    if (!st || !st.active) return { inCall: false }
    const out = { inCall: true, current: false, queue: 0 }
    const diff = (x) => Math.abs((x.gain || AUDIO_GAIN) - volOf(g)) > 0.001

    // lagu yang sedang jalan
    const cur = st.current
    if (st.playing && cur && !cur.voice && !st.advancing && !st.volBusy && diff(cur)) {
        st.volBusy = true
        let nf = null
        try {
            const target = volOf(g)
            const pos = Math.max(0, (Date.now() - (st.songAt || Date.now())) / 1000)
            nf = await rescaleFile(cur.file, target / (cur.gain || AUDIO_GAIN), pos)
            const dur = ((await stat(nf)).size - 44) / (AUDIO_RATE * AUDIO_CH * 2)
            if (dur < 3 || calls.get(g) !== st || st.current !== cur || !st.playing || st.advancing) {
                removeFiles([nf]) // lagu hampir habis / sudah berganti
            } else {
                st.advancing = true
                try {
                    await st.acc.client.voip.loadAudio(st.callId, nf)
                    st.current = { ...cur, file: nf, files: [nf], gain: target }
                    st.songAt = Date.now()
                    removeFiles(cur.files)
                    out.current = true
                } catch (e) {
                    removeFiles([nf])
                    throw e
                } finally { st.advancing = false }
            }
        } catch (e) {
            console.warn('[playcall] [volume] gagal terapkan ke lagu yang sedang diputar:', e?.message || e)
        } finally { st.volBusy = false }
    }

    // antrean: disesuaikan di latar belakang (satu proses per call)
    out.queue = st.queue.filter(diff).length
    if (out.queue) {
        if (st.qBusy) st.qDirty = true
        else {
            st.qBusy = true
            ;(async () => {
                try {
                    do {
                        st.qDirty = false
                        for (const song of st.queue.filter(diff)) {
                            try {
                                const target = volOf(g)
                                const nf = await rescaleFile(song.file, target / (song.gain || AUDIO_GAIN))
                                if (calls.get(g) !== st || !st.queue.includes(song)) { removeFiles([nf]); continue }
                                const oldFiles = song.files
                                song.file = nf; song.files = [nf]; song.gain = target
                                removeFiles(oldFiles)
                            } catch (e) { console.warn('[playcall] [volume] antrean gagal disesuaikan:', e?.message || e) }
                        }
                    } while (st.qDirty)
                } finally { st.qBusy = false }
            })()
        }
    }
    return out
}

// Daftar lagu untuk .playlist: yang sedang diputar + antrean (urutan = nomor antrean)
function getQueue(groupJid) {
    groupJid = normChat(groupJid) || groupJid
    const st = calls.get(groupJid)
    if (!st) return { now: null, ringing: false, queue: [] }
    const nowPlaying = st.playing || !st.active // !active = call masih menelepon, lagu pertama menunggu diangkat
    return {
        now: nowPlaying ? (st.current?.title || null) : null,
        ringing: !st.active,
        queue: st.queue.map((x) => x.title || '')
    }
}

// Durasi call per chat: dihitung sejak bot join (mode join/accept/adopt) atau sejak call tersambung (mode playcall)
function getDuration(groupJid) {
    groupJid = normChat(groupJid) || groupJid
    const st = calls.get(groupJid)
    if (!st) return { inCall: false }
    const since = st.joined ? st.startedAt : (st.activeAt || st.startedAt)
    return {
        inCall: true,
        callId: st.callId,
        mode: st.joined ? 'join' : 'play',
        ringing: !st.active,
        since,
        seconds: Math.max(0, Math.floor((Date.now() - since) / 1000)),
        now: (st.playing && st.current?.title) || null,
        queued: st.queue.length
    }
}

// Lagu di chat ini (yang sedang diputar + antrean) beserta peminta, buat batas per pengguna & izin skip
// Lagu playlist bawaan (auto) tidak dihitung ke batas pengguna/antrean.
function songsOf(chat) {
    const st = calls.get(normChat(chat) || chat)
    if (!st) return []
    return [...(st.current && !st.current.auto ? [st.current] : []), ...st.queue].map((x) => ({ title: x.title, requester: x.requester }))
}

async function skip(groupJid) {
    groupJid = normChat(groupJid) || groupJid
    const st = calls.get(groupJid)
    if (!st) throw new Error('tidak ada call aktif di chat ini')
    if (!st.active) throw new Error('call belum aktif (belum ada yang join)')
    if (!st.queue.length) {
        if (!AUTO_PLAYLIST) throw new Error('antrean kosong, tidak ada lagu berikutnya (pakai .stopcall untuk keluar)')
        st.playing = false
        if (!(await playAuto(st))) throw new Error('antrean kosong dan playlist bawaan kosong / gagal diputar')
        return { remaining: 0 }
    }
    const ok = await playNext(st)
    if (ok === null) throw new Error('lagu sedang berpindah, coba lagi sebentar')
    if (!ok) throw new Error('gagal memutar lagu berikutnya, lihat log bot')
    return { remaining: st.queue.length }
}

async function play(groupJid, url, headers, title, requester) {
    const { CallState } = S.lib
    groupJid = normChat(groupJid)
    if (!groupJid) throw new Error('jid chat tidak valid (harus grup @g.us atau private @s.whatsapp.net / @lid)')
    const existing = calls.get(groupJid)
    if (existing) {
        if (existing.queue.length >= MAX_QUEUE_PER_CALL) throw new Error(`antrean penuh (maks ${MAX_QUEUE_PER_CALL} lagu)`)
        const song = await prepareAudio(url, headers, volOf(groupJid))
        if (calls.get(groupJid) !== existing) {
            removeFiles(song.files)
            throw new Error('call sudah berakhir saat lagu disiapkan, coba .playcall lagi')
        }
        song.title = title || url
        song.requester = requester
        existing.queue.push(song)
        if (!existing.playing && existing.active) {
            // call masih ada tapi tidak ada lagu yang sedang jalan -> langsung putar
            const ok = await playNext(existing)
            if (ok === null) return { queued: existing.queue.length } // sedang pindah lagu; lagu ini ikut antre
            if (!ok) throw new Error('gagal memutar lagu di call yang sedang berjalan, lihat log bot')
            return { playingNow: true }
        }
        console.log('[playcall] [queue] ditambahkan, posisi', existing.queue.length)
        return { queued: existing.queue.length }
    }

    // grup: bot TIDAK menelepon member. Harus sudah join call yang aktif / di-ring lewat .joincall
    if (isGroupJid(groupJid) && !RING_NONE) throw new Error('bot belum ada di call grup ini. Mulai Voice Chat / call grup dulu, lalu kirim .joincall (bot masuk ke call yang berjalan / sedang me-ring), baru .playcall')
    // pilih akun yang siap: sudah login, tidak sedang jeda
    const now = Date.now()
    const all = [...accounts.values()].filter(scopeOk)
    if (!all.length) throw new Error(reqOwner() ? 'nomor kamu belum dipasang untuk call. Kirim .paircall dulu' : NO_ACC_MSG)
    const ready = all.filter(isReady)
    if (!ready.length) {
        throw new Error('bot belum terhubung ke WhatsApp, tunggu sampai online lalu coba lagi')
    }
    const usable = ready.filter((a) => now >= a.cooldownUntil)
    if (!usable.length) {
        const wait = Math.ceil((Math.min(...ready.map((a) => a.cooldownUntil)) - now) / 1000)
        throw new Error(`semua akun call sedang jeda setelah ditolak WhatsApp. Tunggu ${wait} detik lalu coba lagi (jangan spam)`)
    }
    if (starting.has(groupJid)) throw new Error('call sedang dibuat, tunggu beberapa detik lalu .playcall lagi untuk antre')
    if (calls.size + starting.size >= MAX_CALLS) throw new Error('call sedang penuh, coba lagi beberapa menit')
    starting.add(groupJid)
    let file, files, gain
    try {
        ;({ file, files, gain } = await prepareAudio(url, headers, volOf(groupJid)))
    } catch (e) {
        starting.delete(groupJid)
        throw e
    }
    let step = 'pilih akun'
    try {
        // coba tiap akun sesuai urutan sampai ada yang berhasil naik
        const errors = []
        let acc = null
        let started = null
        let participants = []
        for (const cand of usable) {
            try {
                let list = []
                if (!RING_NONE && isGroupJid(groupJid)) {
                    step = `[${cand.name}] ambil data grup/member`
                    try {
                        list = await buildParticipants(cand, groupJid)
                    } catch (e) {
                        if (!/query timeout/i.test(e.message)) throw e
                        console.warn(`[${cand.name}] [step] buildParticipants timeout, coba sekali lagi:`, e.message)
                        list = await buildParticipants(cand, groupJid)
                    }
                    if (!list.length) throw new Error('tidak ada member yang bisa di-ring (akun ini mungkin bukan anggota grup)')
                }
                step = `[${cand.name}] startCall (kirim sinyal call ke WhatsApp)`
                started = await startCallWithFallback(cand, groupJid, list, file)
                acc = cand
                participants = started.used
                break
            } catch (e) {
                errors.push(`[${cand.name}] ${e.message}`)
                console.warn(`[playcall] akun ${cand.name} gagal: ${e.message}${usable.length > 1 ? ' -> coba akun berikutnya' : ''}`)
            }
        }
        if (!started) throw new Error(errors.join(' || '))

        const callId = started.callId
        const lateAudio = started.lateAudio
        console.log(`[${acc.name}] [step] mode audio:`, lateAudio ? 'loadAudio setelah Active' : 'audioFile di startCall')
        const entry = { chat: groupJid, acc, callId, current: { file, files, gain, title: title || url, requester }, queue: [], playing: false, advancing: false, timer: null, poll: null, active: false, startedAt: Date.now() }

        // pantau state: tandai active begitu ada yang join; kalau call hilang tanpa event, bersihkan
        let lastState = null
        const poll = setInterval(() => {
            try {
                const info = acc.client?.voip.getCall(callId)
                if (!info) {
                    clearInterval(poll)
                    cleanup(groupJid, callId)
                    return
                }
                const cur = info.stateData?.state
                if (cur !== lastState) {
                    lastState = cur
                    console.log(`[${acc.name}] [call] state -> ${String(cur)} (+${Math.round((Date.now() - entry.startedAt) / 1000)} dtk)`)
                }
                if (cur === CallState.Active && !entry.active) {
                    entry.active = true; entry.activeAt = Date.now()
                    console.log(`[${acc.name}] [call] state Active setelah`, Math.round((Date.now() - entry.startedAt) / 1000), 'dtk')
                    // pastikan bot tidak mute
                    Promise.resolve()
                        .then(() => acc.client.voip.setMute(callId, false))
                        .catch((e) => console.log(`[${acc.name}] [call] setMute gagal:`, e?.message || e))
                    // muat lagu SETELAH call aktif: loadAudio(callId, audioPath); dicoba sampai 3x
                    if (lateAudio) {
                        setTimeout(async () => {
                            for (let n = 1; n <= 3; n++) {
                                try {
                                    console.log(`[${acc.name}] [audio] loadAudio mulai (percobaan ${n}/3):`, entry.current.file)
                                    await acc.client.voip.loadAudio(callId, entry.current.file)
                                    entry.playing = true
                                    entry.songAt = Date.now()
                                    pushHistory(entry, entry.current)
                                    console.log(`[${acc.name}] [audio] loadAudio selesai (lagu mulai diputar)`)
                                    return
                                } catch (e) {
                                    console.error(`[${acc.name}] [audio] loadAudio GAGAL (percobaan ${n}/3):`, e?.message || e)
                                    if (calls.get(groupJid) !== entry) return // call sudah berakhir
                                    await sleepMs(1500)
                                }
                            }
                        }, 1500)
                    }
                }
            } catch (e) {
                console.error(`[${acc.name}] [call] poll error:`, e?.message || e)
            }
        }, 1000)
        entry.poll = poll

        entry.timer = setTimeout(() => {
            try {
                const info = acc.client?.voip.getCall(callId)
                if (info && info.stateData?.state !== CallState.Active) {
                    console.log(`[${acc.name}] [call] tidak ada yang join dalam`, CALL_WAIT_MS / 1000, 'dtk -> keluar')
                    Promise.resolve()
                        .then(() => acc.client?.voip.leaveCall(callId))
                        .catch(() => {})
                        .finally(() => cleanup(groupJid, callId)) // jangan sampai chat nyangkut kalau leaveCall gagal
                }
            } catch (e) {
                console.error(`[${acc.name}] [call] timer error:`, e?.message || e)
            }
        }, CALL_WAIT_MS)
        calls.set(groupJid, entry)
        console.log(`[${acc.name}] [call] mulai callId`, callId, '| ring', participants.length, 'member | file', file)
        return { callId, rung: participants.length, account: acc.name }
    } catch (e) {
        removeFiles(files)
        console.error(`[playcall] gagal di langkah "${step}":`, e.message)
        throw new Error(e.message)
    } finally {
        starting.delete(groupJid)
    }
}

async function stop(groupJid) {
    groupJid = normChat(groupJid) || groupJid
    const st = calls.get(groupJid)
    if (!st) throw new Error('tidak ada call aktif di chat ini')
    manualStops.add(groupJid) // keluar atas perintah: jangan auto-rejoin
    setTimeout(() => manualStops.delete(groupJid), 60_000)
    try {
        await st.acc.client.voip.leaveCall(st.callId)
    } catch (e) {
        console.warn('[playcall] [stop] leaveCall gagal:', e?.message || e, '-> call dibersihkan paksa')
    } finally {
        cleanup(groupJid, st.callId)
    }
    return { callId: st.callId, account: st.acc.name }
}

// ---------- cari lagu dari judul lewat API musik ----------
const IMG_RE = /\.(jpe?g|png|webp|gif)(\?|$)|ytimg\.com|googleusercontent\.com/i
const LINK_KEYS = ['url', 'link', 'videoUrl', 'video_url', 'webpage_url', 'watch']
// Field yang biasanya berisi link FILE audio langsung
const AUDIO_KEYS = ['audio', 'audioUrl', 'audio_url', 'download', 'downloadUrl', 'download_url', 'dl', 'mp3', 'stream', 'streamUrl', 'stream_url', 'file', 'media']

// Telusuri JSON hasil pencarian: ambil link lagu paling cocok (bukan gambar) + judul pertama.
function digJson(root) {
    let title = ''
    const links = []
    const queue = [root]
    let guard = 0
    while (queue.length && guard++ < 500) {
        const cur = queue.shift()
        if (Array.isArray(cur)) { queue.push(...cur.slice(0, 20)); continue }
        if (!cur || typeof cur !== 'object') continue
        for (const [k, v] of Object.entries(cur)) {
            if (typeof v === 'string') {
                if (!title && k === 'title') title = v
                if (/^https?:\/\//i.test(v) && !IMG_RE.test(v)) links.push({ k, v })
            } else if (v && typeof v === 'object') {
                queue.push(v)
            }
        }
    }
    const best = links.find((l) => LINK_KEYS.includes(l.k)) || links[0]
    const audio = links.find((l) => AUDIO_KEYS.includes(l.k))
    return { link: best?.v || '', audioLink: audio?.v || '', title }
}

const fillTpl = (tpl, vars) => tpl.replace(/\{(q|url|key)\}/g, (_, n) => encodeURIComponent(vars[n] ?? ''))
const maskKey = (u) => (MUSIC_KEY ? u.split(encodeURIComponent(MUSIC_KEY)).join('***').split(MUSIC_KEY).join('***') : u)

// Judul / link YouTube -> { url ('yt:<id>'), title }. Link audio http(s) lain dipakai langsung.
async function resolveSong(input) {
    const q = String(input || '').trim()
    if (!q) throw new Error('judul / link lagu kosong')
    const yt = extractYouTubeVideoId(q)
    if (yt) {
        const t = await resolveTrack(q)
        return { url: 'yt:' + yt.videoId, title: t?.title || q }
    }
    if (/^https?:\/\//i.test(q)) return { url: q, title: q }
    const t = await resolveTrack(q)
    if (!t) throw new Error('lagu tidak ditemukan')
    if (t.durationSec && t.durationSec > MAX_AUDIO_SEC) throw new Error('lagu terlalu panjang')
    return { url: 'yt:' + t.id, title: t.title }
}

// Ambil beberapa hasil dari JSON pencarian: array pertama yang berisi objek berjudul + berlink; kalau tidak ada, 1 hasil tunggal
function digItems(root, max = SEARCH_MAX) {
    let items = []
    const queue = [root]
    let guard = 0
    while (queue.length && guard++ < 500) {
        const cur = queue.shift()
        if (Array.isArray(cur)) {
            const found = []
            for (const el of cur.slice(0, 20)) {
                if (!el || typeof el !== 'object' || Array.isArray(el)) continue
                const d = digJson(el)
                if (d.title && (d.link || d.audioLink)) found.push(d)
            }
            if (found.length) { items = found; break }
            queue.push(...cur.slice(0, 20))
        } else if (cur && typeof cur === 'object') {
            queue.push(...Object.values(cur).filter((v) => v && typeof v === 'object'))
        }
    }
    if (!items.length) {
        const d = digJson(root)
        if (d.title && (d.link || d.audioLink)) items = [d]
    }
    const seen = new Set()
    return items.filter((d) => { const k = d.audioLink || d.link; if (seen.has(k)) return false; seen.add(k); return true }).slice(0, max)
}

// Judul -> beberapa pilihan [{ title, url }] (url = 'yt:<id>')
async function searchSongs(input) {
    const q = String(input || '').trim()
    if (!q) throw new Error('judul lagu kosong')
    const list = (await ytSearch(q, 8)).filter((v) => !v.durationSec || v.durationSec <= MAX_AUDIO_SEC).slice(0, SEARCH_MAX)
    if (!list.length) throw new Error('lagu tidak ditemukan')
    return list.map((v) => ({ title: v.title + (v.author ? ' - ' + v.author : ''), url: 'yt:' + v.id }))
}

// .playcall: cek dulu akun & call grup sebelum buang waktu mencari lagu
async function playRequest(chat, query, requester, preset = null) {
    const g = normChat(chat)
    if (!g) throw new Error('jid chat tidak valid (harus grup @g.us atau private @s.whatsapp.net / @lid)')
    if (![...accounts.values()].some(scopeOk)) throw new Error(reqOwner() ? 'nomor kamu belum dipasang untuk call. Kirim .paircall dulu' : NO_ACC_MSG)
    if (isGroupJid(g) && !calls.get(g) && !RING_NONE) throw new Error('bot belum ada di call grup ini. Mulai Voice Chat / call grup dulu, lalu kirim .joincall (bot masuk ke call yang berjalan / sedang me-ring), baru .playcall')
    // sudah ada di playlist bawaan -> pakai file lokal, tidak diunduh lagi
    const lib = findLib(preset ? preset.title : query)
    const song = lib ? { url: 'local:' + lib.file, title: lib.title } : (preset || await resolveSong(query))
    return { title: song.title, ...(await play(g, song.url, {}, song.title, requester)) }
}

// ---------- boot: dependensi, registry, koneksi semua akun ----------
async function init() {
    let zapo, voip
    try {
        zapo = await import('zapo-js')
        voip = await import('@zapo-js/voip')
    } catch (e) {
        throw new Error('dependensi call belum terpasang (' + (e?.message || e) + '). Jalankan: npm i zapo-js @zapo-js/voip @ffmpeg-installer/ffmpeg ws')
    }
    S.lib = { isLidJid: zapo.isLidJid, CallState: voip.CallState }
    S.logger = new zapo.ConsoleLogger('warn')

    if (typeof globalThis.WebSocket === 'undefined') {
        try { globalThis.WebSocket = (await import('ws')).default } catch {}
    }
    // cari ffmpeg yang BENAR-BENAR bisa jalan: env FFMPEG_PATH -> ffmpeg-static -> @ffmpeg-installer -> ffmpeg sistem
    {
        const cands = []
        if (ENV.FFMPEG_PATH) cands.push(['env FFMPEG_PATH', ENV.FFMPEG_PATH])
        try { const p = (await import('ffmpeg-static')).default; if (p) cands.push(['ffmpeg-static', p]) } catch {}
        try { const m = await import('@ffmpeg-installer/ffmpeg'); const p = (m.default || m).path; if (p) cands.push(['@ffmpeg-installer', p]) } catch {}
        cands.push(['ffmpeg sistem', 'ffmpeg'])
        let picked = null
        for (const [name, p] of cands) {
            if (p !== 'ffmpeg' && !existsSync(p)) { console.warn(`[playcall] ffmpeg ${name} tidak ada di ${p}, coba berikutnya`); continue }
            try { chmodSync(p, 0o755) } catch {}
            const r = spawnSync(p, ['-version'], { encoding: 'utf8' })
            if (!r.error && r.status === 0) { picked = [name, p]; break }
            console.warn(`[playcall] ffmpeg ${name} tidak bisa dijalankan:`, r.error?.message || r.stderr?.slice(0, 120))
        }
        if (picked) {
            S.ffmpeg = picked[1]
            console.log(`[playcall] ffmpeg dipakai: ${picked[0]} (${picked[1]})`)
            if (picked[1] !== 'ffmpeg' && !String(process.env.PATH || '').split(delimiter).includes(dirname(picked[1]))) process.env.PATH = dirname(picked[1]) + delimiter + process.env.PATH
        } else {
            console.error('[playcall] TIDAK ADA ffmpeg yang bisa dijalankan. Pasang: npm i @ffmpeg-installer/ffmpeg  (atau isi env FFMPEG_PATH)')
        }
    }
    mkdirSync(AUTH_DIR, { recursive: true })
    mkdirSync(LIB_DIR, { recursive: true })
    await openRegistry()

    // playlist bawaan: muat indeks, lalu unduh yang belum ada (latar belakang)
    await loadLibIndex()
    syncLibrary().catch((e) => console.warn('[playcall] [lib] sync gagal:', e?.message || e))

    if (!S.timers) {
        S.timers = []
        // perawatan SQLite: tiap menit ringan, tiap 30 menit checkpoint penuh + optimize
        let tick = 0
        S.timers.push(setInterval(() => {
            tick++
            const now = Date.now()
            for (const [id, t] of endedCalls) if (now - t > 10 * 60_000) endedCalls.delete(id)
            dbMaintain(tick % 30 === 0)
        }, 60_000))
        for (const t of S.timers) t.unref?.()
        // sisa file audio dari run sebelumnya dibersihkan saat bot berhenti (sinkron, best-effort)
        // catatan: hanya folder tmp; playlist bawaan (data/playcall/library) TIDAK ikut dihapus
        if (!KEEP_FILES) process.once('exit', () => { try { rmSync(join(tmpdir(), 'zapo-call'), { recursive: true, force: true }) } catch {} })
    }

    // sisa file audio dari run sebelumnya (mis. bot sempat crash)
    if (!KEEP_FILES) {
        readdir(join(tmpdir(), 'zapo-call')).then((names) => Promise.all(names.filter((n) => /\.(wav|src)$/.test(n)).map((n) => unlink(join(tmpdir(), 'zapo-call', n)).catch(() => {})))).catch(() => {})
    }

    // pasang ke client zapo bot utama: yang sudah ada sekarang + setiap client baru (reconnect) lewat hook dari shim
    globalThis.__onZapoClient = (c) => { try { attachClient(c) } catch (e) { console.error('[playcall] attach gagal:', e?.message || e) } }
    if (globalThis.__zapoMain) globalThis.__onZapoClient(globalThis.__zapoMain)
    for (const x of globalThis.__zapoExtras || []) globalThis.__onZapoClient(x)
}

function ensureReady() {
    if (!S.ready) S.ready = init().catch((e) => { S.ready = null; throw e })
    return S.ready
}

// ===== PEMBERSIH OTOMATIS =====
const CLEAN_EVERY_MS = Math.max(1, Number(ENV.CALL_CLEAN_MIN || 5)) * 60_000
const TMP_MAX_AGE_MS = Math.max(2, Number(ENV.CALL_TMP_MAX_MIN || 15)) * 60_000
const HISTORY_TTL_MS = Math.max(0.1, Number(ENV.CALL_HISTORY_HOURS || 6)) * 3_600_000
const LIB_ORPHAN_AGE_MS = 30 * 60_000

async function janitor() {
    if (S.cleaning) return
    S.cleaning = true
    Promise.resolve(S.dailyTick?.()).catch(() => {}) // cek ganti hari (punya pengaman sendiri, tidak memblokir)
    const n = { peta: 0, riwayat: 0, call: 0, tmp: 0, lib: 0 }
    try {
        const now = Date.now()

        // 1) data sementara di memori
        for (const [k, t] of cooldown) if (now - t > COOLDOWN_MS) { cooldown.delete(k); n.peta++ }
        for (const [k, t] of searchCool) if (now - t > SEARCH_COOLDOWN) { searchCool.delete(k); n.peta++ }
        for (const [k, v] of S.searches) if (now - v.at > SEARCH_TTL) { S.searches.delete(k); n.peta++ }
        for (const [id, t] of endedCalls) if (now - t > 10 * 60_000) { endedCalls.delete(id); n.peta++ }
        for (const acc of accounts.values()) {
            const map = acc.client && trackers.get(acc.client)
            if (map) for (const [k, v] of map) if (now - v.seenAt > TRACK_MAX_AGE) { map.delete(k); n.peta++ }
        }
        if (S.db) for (const k of [...S.vols.keys()]) if (!calls.has(k)) S.vols.delete(k) // volume tersimpan di sqlite, dimuat lagi saat perlu
        for (const [chat, arr] of [...S.history]) {
            const keep = arr.filter((h) => now - h.at <= HISTORY_TTL_MS)
            if (keep.length === arr.length) continue
            n.riwayat += arr.length - keep.length
            if (keep.length) S.history.set(chat, keep)
            else S.history.delete(chat)
        }

        // 2) call yang nyangkut (client hilang / call sudah tidak ada)
        for (const [key, st] of [...calls]) {
            let dead = false
            try {
                const c = st.acc?.client
                if (!c || !st.acc.open) dead = true
                else {
                    const info = c.voip.getCall(st.callId)
                    if (!info || info.isEnded) dead = true
                }
            } catch {}
            if (dead) { cleanup(key, st.callId, 'dibersihkan otomatis (call sudah tidak ada)'); n.call++ }
        }

        // 3) file audio sementara di tmp yang tidak dipakai call mana pun
        if (!KEEP_FILES) {
            try {
                const dir = join(tmpdir(), 'zapo-call')
                const inUse = new Set()
                for (const st of calls.values()) for (const f of [...(st.current?.files || []), ...st.queue.flatMap((x) => x.files)]) inUse.add(f)
                for (const name of await readdir(dir)) {
                    if (!/\.(wav|src)$/.test(name)) continue
                    const f = join(dir, name)
                    if (inUse.has(f)) continue
                    const st = await stat(f).catch(() => null)
                    if (st && now - st.mtimeMs > TMP_MAX_AGE_MS) { await unlink(f).catch(() => {}); n.tmp++ }
                }
            } catch {}
        }

        // 4) playlist bawaan: buang entri indeks yang filenya hilang + file yatim/parsial (yang valid tetap aman)
        if (!S.libr.syncing && !S.libr.adding && !S.daily.running) {
            let changed = false
            for (const [k, e] of Object.entries(S.libr.index)) {
                if (!existsSync(e.file)) { delete S.libr.index[k]; changed = true; n.lib++ }
            }
            if (changed) await saveLibIndex()
            const known = new Set(Object.values(S.libr.index).map((e) => e.file))
            for (const name of await readdir(LIB_DIR).catch(() => [])) {
                if (name === 'index.json') continue
                const f = join(LIB_DIR, name)
                if (known.has(f)) continue
                const st = await stat(f).catch(() => null)
                if (st?.isFile() && now - st.mtimeMs > LIB_ORPHAN_AGE_MS) { await unlink(f).catch(() => {}); n.lib++ }
            }
        }

        if (Object.values(n).some(Boolean)) {
            console.log(`[playcall] [clean] peta/cache:${n.peta} riwayat:${n.riwayat} call:${n.call} tmp:${n.tmp} playlist:${n.lib}`)
        }
    } finally { S.cleaning = false }
}
// fungsi selalu diganti ke versi terbaru (hot-reload aman), timer dibuat sekali saja
S.janitor = janitor
if (!S.janTimer) {
    S.janTimer = setInterval(() => {
        Promise.resolve(S.janitor?.()).catch((e) => console.warn('[playcall] [clean] gagal:', e?.message || e))
    }, CLEAN_EVERY_MS)
    S.janTimer.unref?.()
}
setTimeout(() => Promise.resolve(S.janitor?.()).catch(() => {}), 30_000).unref?.()

// nyalakan akun di latar belakang begitu plugin dimuat (supaya auto-join bekerja tanpa menunggu perintah pertama)
if (!S.booted) {
    S.booted = true
    ensureReady().catch((e) => { S.booted = false; console.error('[playcall] gagal start:', e?.message || e) })
}

// ===== API untuk plugin lain (aivoice.js) =====
globalThis.playcallApi = {
    inCall: (chat) => { const st = calls.get(normChat(chat) || chat); return !!(st && st.active) },
    ffmpeg: () => S.ffmpeg,
    // Putar file audio lokal (suara AI) di call chat ini. Menyela playlist bawaan / saat sepi,
    // tapi menunggu giliran kalau ada lagu request atau suara AI lain yang sedang diputar.
    async speak(chat, srcFile, title = 'Suara AI') {
        const g = normChat(chat) || chat
        const st = calls.get(g)
        if (!st || !st.active) throw new Error('bot tidak sedang aktif di call chat ini')
        const song = await prepareLocal(srcFile, volOf(g))
        if (calls.get(g) !== st) { removeFiles(song.files); throw new Error('call sudah berakhir saat suara disiapkan') }
        song.title = title; song.requester = null; song.auto = true; song.voice = true
        const cur = st.current
        if (!st.playing || (cur && cur.auto && !cur.voice)) {
            st.queue.unshift(song)
            const ok = await playNext(st)
            if (ok === false) throw new Error('gagal memutar suara AI, lihat log bot')
            return { playingNow: ok === true }
        }
        let i = 0
        while (st.queue[i]?.voice) i++
        st.queue.splice(i, 0, song)
        return { queued: i + 1 }
    }
}

// ===== util handler =====
// owner bot (sesuaikan nama properti kalau framework botmu beda)
const isOwner = (m) => !!(m.isOwner || m.isROwner || m.fromMe)

// Identitas pengguna: samakan LID dan nomor asli (m.sender bisa berganti format antar pesan)
function who(jid) {
    return String(jid || '').split(':')[0].split('@')[0]
}

function friendlyError(e) {
    const msg = e?.message || String(e)
    if (e?.name === 'TimeoutError') return 'Terlalu lama merespons, coba lagi sebentar.'
    return msg
}

// Cek admin grup: pakai flag dari handler kalau ada, kalau tidak baca metadata grup.
async function isGroupAdmin(m, ctx, chat) {
    if (typeof m.isAdmin === 'boolean') return m.isAdmin
    if (typeof ctx.isAdmin === 'boolean') return ctx.isAdmin
    try {
        const sock = ctx.conn || ctx.sock || m.conn || m.sock
        const meta = await sock.groupMetadata(chat)
        const me = String(m.sender || '').split('@')[0].split(':')[0]
        return (meta.participants || []).some((p) => {
            const ids = [p.id, p.jid, p.lid, p.phoneNumber].filter(Boolean).map((x) => String(x).split('@')[0].split(':')[0])
            return ids.includes(me) && !!p.admin
        })
    } catch {
        return false
    }
}

// Respons tombol / list (buttonId) milik .setvolume & .pickcall -> dibaca sebagai perintah, bukan teks tombol yang tampil
function buttonIdOf(m) {
    const msg = m.msg || m.message || {}
    let id = m.selectedButtonId || m.msg?.selectedButtonId || msg.buttonsResponseMessage?.selectedButtonId ||
        msg.templateButtonReplyMessage?.selectedId || msg.listResponseMessage?.singleSelectReply?.selectedRowId || ''
    if (!id) {
        try { id = JSON.parse(msg.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson || '{}').id || '' } catch {}
    }
    id = String(id || '').trim()
    return /^[^a-z0-9]*(setvolume|pickcall)\b/i.test(id) ? id : ''
}

// Ambil nama perintah + isi pesan. Pakai data dari handler kalau ada, kalau tidak urai dari teks mentah.
function parseCommand(m, ctx) {
    const raw = String(buttonIdOf(m) || m.text || m.body || m.budy || '').trim()
    const first = raw.split(/\s+/)[0] || ''
    const firstCmd = first.replace(/^[^a-z0-9]+/i, '').toLowerCase()

    let cmd = String(ctx.command ?? m.command ?? '').toLowerCase()
    if (!COMMANDS.includes(cmd)) cmd = COMMANDS.includes(firstCmd) ? firstCmd : 'playcall'

    let q = buttonIdOf(m) ? undefined : (ctx.text ?? (Array.isArray(ctx.args) ? ctx.args.join(' ') : undefined))
    if (q === undefined) q = COMMANDS.includes(firstCmd) ? raw.slice(first.length) : raw
    return { cmd, q: String(q).trim() }
}

// Kirim panel volume + tombol. Kalau client tidak mendukung tombol, jatuh ke teks biasa.
async function sendVolumePanel(m, ctx, chat, pct, note) {
    const n = Math.round(pct / 10)
    const bar = '█'.repeat(n) + '░'.repeat(10 - n)
    const text = `🔊 *Volume call:* ${pct}%\n${bar}\n\n${note}\nTekan tombol di bawah, atau ketik .setvolume <${VOL_MIN}-${VOL_MAX}>`
    const cn = ctx.conn || ctx.sock || m.conn || m.sock
    try {
        if (typeof cn?.sendMessage !== 'function') throw new Error('sendMessage tidak tersedia')
        await cn.sendMessage(chat, {
            text,
            footer: 'Playcall',
            buttons: [
                { buttonId: '.setvolume down', buttonText: { displayText: '🔉 Turunkan' }, type: 1 },
                { buttonId: '.setvolume up', buttonText: { displayText: '🔊 Naikkan' }, type: 1 },
                { buttonId: '.setvolume reset', buttonText: { displayText: '↩️ Default' }, type: 1 }
            ],
            headerType: 1
        }, { quoted: m })
    } catch (e) {
        console.warn('[playcall] [volume] kirim tombol gagal, pakai teks biasa:', e?.message || e)
        await m.reply(text)
    }
}

// Kirim hasil pencarian sebagai list (pilih lagu). Kalau client tidak mendukung list, jatuh ke teks biasa.
async function sendSearchPanel(m, ctx, chat, query, items) {
    const text = `🔎 *Hasil untuk:* ${query}\n\n` + items.map((it, i) => `${i + 1}. ${it.title}`).join('\n') +
        `\n\nPilih lewat tombol, atau ketik .pickcall <nomor> (berlaku ${Math.round(SEARCH_TTL / 60000)} menit).`
    const cn = ctx.conn || ctx.sock || m.conn || m.sock
    try {
        if (typeof cn?.sendMessage !== 'function') throw new Error('sendMessage tidak tersedia')
        await cn.sendMessage(chat, {
            text,
            footer: 'Playcall',
            title: 'Hasil pencarian',
            buttonText: 'Pilih lagu',
            sections: [{
                title: 'Lagu',
                rows: items.map((it, i) => ({ title: `${i + 1}. ${it.title}`.slice(0, 24), description: it.title.slice(0, 72), rowId: `.pickcall ${i + 1}` }))
            }]
        }, { quoted: m })
    } catch (e) {
        console.warn('[playcall] [search] kirim list gagal, pakai teks biasa:', e?.message || e)
        await m.reply(text)
    }
}

// Teks menu semua fitur (angka batas ikut setelan di atas)
function buildMenu() {
    return [
        '*🎵 MENU PLAYCALL*',
        'Putar musik di panggilan WhatsApp.',
        '',
        '*Mulai*',
        '• .joincall [id] : bot masuk ke call grup yang berjalan / me-ring',
        '• .playcall <judul|link> : putar / tambah ke antrean',
        '• .searchcall <judul> : cari lagu, lalu pilih lewat tombol',
        '• .pickcall <no> : pilih hasil .searchcall',
        '',
        '*Saat memutar*',
        '• .playlist : lagu yang diputar + antrean',
        '• .skipcall : lewati lagu (peminta / admin / owner)',
        '• .historycall : 10 lagu terakhir',
        '• .durasi : lama bot di call',
        '',
        '*Admin grup / owner*',
        '• .setvolume [10-100|up|down|reset] : atur volume, pakai tombol',
        '• .stopcall <kode> : bot keluar dari call',
        '',
        '*Owner*',
        '• .addlib <judul|link> : tambah ke playlist bawaan',
        '• .dellib [no|judul] : lihat / hapus playlist bawaan',
        '• .libsync : sinkron playlist bawaan',
        '• .dailycall [sync|next] : status / paksa playlist harian',
        '',
        '*Info*',
        `• Maks ${MAX_PER_USER} lagu per orang, antrean maks ${MAX_QUEUE}, jeda ${Math.round(COOLDOWN_MS / 1000)} detik per request`,
        '• Antrean kosong: bot memutar playlist bawaan / harian otomatis',
        PRIVATE_PREMIUM_ONLY ? '• Di private chat khusus premium, di grup bebas' : ''
    ].filter((x, i, a) => x !== '' || a[i - 1] !== '').join('\n').trim()
}

// ===== handler =====
const handlerInner = async (m, ctx = {}) => {
    const chat = m.chat || m.key?.remoteJid
    if (!chat) return
    const isGroup = m.isGroup ?? chat.endsWith('@g.us')
    let { cmd, q } = parseCommand(m, ctx)
    let preset = null // lagu pilihan dari .pickcall

    try {
        if (cmd === 'menuplay') return m.reply(buildMenu()) // info saja: tidak butuh voip / premium
        await ensureReady()
        const cn = ctx.conn || ctx.sock || m.conn || m.sock
        if (cn && cn.client && accounts.size && ![...accounts.values()].some((a) => a.client === cn.client)) {
            return m.reply('Fitur call hanya tersedia di bot utama.')
        }

        // ---- izin: private khusus premium (grup bebas kecuali GROUP_PREMIUM_ONLY) ----
        const needPremium = isGroup ? GROUP_PREMIUM_ONLY : PRIVATE_PREMIUM_ONLY
        if (needPremium && !m.isPremium) {
            return m.reply(isGroup
                ? 'Fitur ini khusus pengguna premium.'
                : 'Call musik di private chat khusus pengguna *premium*. Di grup tetap bisa dipakai.')
        }

        if (cmd === 'libsync') {
            if (!isOwner(m)) return m.reply('Khusus owner.')
            if (S.libr.syncing) return m.reply('Sinkron playlist bawaan masih berjalan, cek log bot.')
            m.reply('Sinkron playlist bawaan dimulai di latar belakang (daftar: ' + LIB_LIST + '). Hasilnya dikabari di sini.')
            syncLibrary()
                .then((r) => m.reply(`Sinkron selesai. Baru diunduh: ${r.added}, total tersimpan: ${r.total}`))
                .catch((e) => m.reply('Sinkron gagal: ' + friendlyError(e)))
            return
        }

        if (cmd === 'setvolume') {
            // grup: khusus admin grup / owner bot. Private chat: sudah dibatasi premium di atas, jadi bebas.
            if (isGroup && !isOwner(m) && !(await isGroupAdmin(m, ctx, chat))) return m.reply('Khusus admin grup.')
            const cur = volPct(chat)
            const a = q.toLowerCase().replace(/\s+/g, '')
            let next = cur
            let note = 'Atur volume lagu di chat ini.'
            if (!a) {
                // tampilkan panel saja
            } else if (['up', 'naik', '+'].includes(a)) {
                next = cur + VOL_STEP
            } else if (['down', 'turun', '-'].includes(a)) {
                next = cur - VOL_STEP
            } else if (['reset', 'default'].includes(a)) {
                next = AUDIO_GAIN * 100
            } else if (/^\d{1,3}%?$/.test(a)) {
                next = parseInt(a, 10)
                if (next < VOL_MIN || next > VOL_MAX) return m.reply(`Volume harus ${VOL_MIN}-${VOL_MAX}. Contoh: .setvolume 50`)
            } else {
                return m.reply(`Format: .setvolume ${VOL_MIN}-${VOL_MAX} (contoh .setvolume 50), atau up / down / reset.`)
            }
            const now = a ? setVolPct(chat, next) : cur
            if (a && now === cur && next !== cur) note = `Sudah di batas ${now >= VOL_MAX ? 'maksimum' : 'minimum'}.`
            if (a && now !== cur) {
                const r = await applyVolumeLive(chat)
                if (!r.inCall) note = 'Disimpan, dipakai saat bot masuk call berikutnya.'
                else if (r.current) note = 'Langsung diterapkan ke lagu yang sedang diputar (suara bisa putus ~1 detik).' + (r.queue ? ' Antrean ikut disesuaikan.' : '')
                else note = 'Tidak ada lagu yang bisa diubah sekarang, berlaku untuk lagu berikutnya.' + (r.queue ? ' Antrean ikut disesuaikan.' : '')
            }
            return sendVolumePanel(m, ctx, chat, now, note)
        }

        if (cmd === 'dailycall') {
            if (!isOwner(m)) return m.reply('Khusus owner.')
            const a = q.toLowerCase().trim()
            if (a === 'sync' || a === 'next') {
                if (!DAILY_ON) return m.reply('Playlist harian dimatikan (CALL_DAILY=0).')
                if (S.daily.running) return m.reply('Playlist harian sedang diproses, kirim .dailycall untuk melihat kemajuan.')
                m.reply(a === 'next'
                    ? 'Pindah ke daftar berikutnya, unduhan jalan di latar belakang. Hasilnya dikabari di sini.'
                    : 'Mengecek & mengunduh yang kurang di latar belakang. Hasilnya dikabari di sini.')
                dailySync({ forceNext: a === 'next' })
                    .then((r) => m.reply(r.empty
                        ? `Daftar induk kosong / tidak ditemukan: ${DAILY_LIST}`
                        : `Selesai. Diunduh: ${r.added}, gagal: ${r.failed}, file lama dihapus: ${r.purged}`))
                    .catch((e) => m.reply('Gagal: ' + friendlyError(e)))
                return
            }
            const d = await dailyStatus()
            if (!d.on) return m.reply('Playlist harian dimatikan (CALL_DAILY=0).')
            if (!d.total) return m.reply(`Daftar induk kosong. Isi file ${DAILY_LIST} (1 baris = 1 judul / link audio).`)
            if (!d.st) return m.reply(`Belum berjalan. Daftar induk: ${d.total} baris. Mulai otomatis dalam beberapa menit, atau kirim .dailycall sync`)
            const hariKe = Math.floor(d.st.offset / DAILY_SIZE) + 1
            return m.reply([
                '*Playlist harian*',
                `Tanggal: ${d.st.day} (WIB)`,
                `Daftar ke-${hariKe} dari ${d.days} (induk ${d.total} baris, ${DAILY_SIZE}/hari)`,
                `Terunduh: ${d.ok}/${d.size}${d.running ? ' (sedang mengunduh...)' : ''}`,
                '',
                'Perintah: .dailycall sync (unduh yang kurang) | .dailycall next (lompat ke daftar berikutnya)'
            ].join('\n'))
        }

        if (cmd === 'addlib') {
            if (!isOwner(m)) return m.reply('Khusus owner.')
            if (!q) return m.reply('Contoh: .addlib judul lagu\natau .addlib https://link-audio')
            await m.reply('Menambahkan ke playlist bawaan...')
            const r = await addLib(q)
            return m.reply(r.existed
                ? `Sudah ada di playlist bawaan: ${r.title}`
                : `Ditambahkan ke playlist bawaan: ${r.title}\nTotal: ${r.total}/${LIB_MAX}`)
        }

        if (cmd === 'dellib') {
            if (!isOwner(m)) return m.reply('Khusus owner.')
            const list = await libList()
            if (!list.length) return m.reply('Playlist bawaan kosong.')
            if (!q) {
                return m.reply('*Playlist bawaan:*\n' + list.map((x, i) => `${i + 1}. ${x.title}${x.ok ? '' : ' (belum terunduh)'}`).join('\n') +
                    '\n\nHapus: .dellib <nomor> atau .dellib <judul>')
            }
            if (S.libr.syncing || S.libr.adding) return m.reply('Playlist bawaan sedang disinkron / ditambah, coba lagi sebentar.')
            let hit = null
            if (/^\d+$/.test(q)) {
                hit = list[parseInt(q, 10) - 1] || null
            } else {
                const n = normTitle(q)
                const found = n ? list.filter((x) => normTitle(x.title).includes(n) || normTitle(x.entry).includes(n)) : []
                hit = found.find((x) => normTitle(x.title) === n) || (found.length === 1 ? found[0] : null)
                if (!hit && found.length > 1) {
                    return m.reply('Ada beberapa yang cocok, pakai nomor:\n' + found.map((x) => `${list.indexOf(x) + 1}. ${x.title}`).join('\n'))
                }
            }
            if (!hit) return m.reply('Tidak ketemu. Kirim .dellib saja untuk melihat daftar.')
            await delLib(hit)
            return m.reply(`Dihapus dari playlist bawaan: ${hit.title}`)
        }

        if (cmd === 'historycall') {
            const g = normChat(chat) || chat
            const arr = S.history.get(g) || []
            if (!arr.length) return m.reply('Belum ada lagu yang diputar di chat ini.')
            const st = calls.get(g)
            const live = !!(st && st.playing && st.current && !st.current.voice)
            const lines = arr.slice(0, 10).map((h, i) => {
                const jam = new Date(h.at).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' }).replace('.', ':')
                const by = h.auto ? 'playlist bawaan' : (h.requester ? '@' + h.requester : 'request')
                return `${i === 0 && live ? '▶️' : `${i + 1}.`} ${h.title}\n    ${jam} WIB • ${by}`
            })
            return m.reply('*Riwayat lagu (terbaru di atas):*\n' + lines.join('\n'))
        }

        if (cmd === 'searchcall') {
            if (!q) return m.reply('Contoh: .searchcall judul lagu')
            if (/^https?:\/\//i.test(q)) return m.reply('Untuk link langsung pakai .playcall https://...')
            if (isGroup && !getDuration(chat).inCall) {
                return m.reply('Bot belum ada di call grup ini.\nMulai Voice Chat / call grup dulu, lalu kirim .joincall, baru cari lagu.')
            }
            const wait = SEARCH_COOLDOWN - (Date.now() - (searchCool.get(m.sender) || 0))
            if (wait > 0) return m.reply(`Tunggu ${Math.ceil(wait / 1000)} detik lagi ya.`)
            searchCool.set(m.sender, Date.now())
            const items = await searchSongs(q)
            const now = Date.now()
            for (const [k, v] of S.searches) if (now - v.at > SEARCH_TTL) S.searches.delete(k)
            S.searches.set(`${chat}|${who(m.sender)}`, { items, at: now })
            return sendSearchPanel(m, ctx, chat, q, items)
        }

        if (cmd === 'joincall') {
            if (!isGroup) return m.reply('Fitur ini hanya untuk grup. Di private chat pakai .playcall saja.')
            const callId = q.replace(/\s+/g, '').toUpperCase()
            if (callId && !/^[0-9A-F]{16,64}$/.test(callId)) return m.reply('ID call tidak valid. Contoh: .joincall 8A1FE4A2EB238F6D5099B38E011DDE14\nAtau kirim .joincall saja untuk join call grup yang berjalan.')
            manualStops.delete(normChat(chat)) // .joincall manual = boleh auto-rejoin lagi
            const r = await joinCall(chat, callId || undefined)
            const how = {
                already: 'Bot sudah ada di call grup ini.',
                adopt: 'Bot sudah terhubung di call grup ini.',
                accept: 'Bot menerima panggilan grup dan masuk ke call.',
                join: 'Bot bergabung ke call grup.'
            }[r.mode] || 'Bot masuk ke call grup.'
            const extra = r.participants ? ` (${r.participants} peserta)` : ''
            const hasLib = AUTO_PLAYLIST && Object.keys(S.libr.index).length > 0
            return m.reply(`${how}${extra}\n${hasLib ? 'Playlist bawaan akan diputar otomatis. Kirim .playcall judul lagu untuk request.' : 'Sekarang kirim .playcall judul lagu untuk memutar.'}`)
        }

        if (cmd === 'durasi') {
            const r = getDuration(chat)
            if (!r.inCall) return m.reply('Bot sedang tidak berada di call di chat ini.')
            if (r.ringing) return m.reply('Call masih menunggu diangkat, durasi belum berjalan.')
            const t = r.seconds
            const jam = Math.floor(t / 3600), mnt = Math.floor((t % 3600) / 60), dtk = t % 60
            const durasi = [jam ? `${jam} jam` : '', (jam || mnt) ? `${mnt} menit` : '', `${dtk} detik`].filter(Boolean).join(' ')
            const mulai = new Date(r.since).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' }).replace('.', ':')
            const lines = [`*Durasi call:* ${durasi}`, `Bot masuk: ${mulai} WIB`]
            if (r.now) lines.push(`Sedang diputar: ${r.now}`)
            if (r.queued) lines.push(`Antrean: ${r.queued} lagu`)
            return m.reply(lines.join('\n'))
        }

        if (cmd === 'stopcall') {
            // di grup: hanya admin grup atau owner bot
            if (isGroup && !isOwner(m) && !(await isGroupAdmin(m, ctx, chat))) {
                return m.reply('Khusus admin grup.')
            }
            // plus wajib kode khusus: .stopcall <kode>
            if (!q) return m.reply('Masukkan kode untuk menghentikan call. Contoh: .stopcall 123456')
            if (q.replace(/\s+/g, '') !== STOP_CODE) return m.reply('Kode salah.')
            await stop(chat)
            return m.reply('Bot keluar dari call.')
        }

        if (cmd === 'skipcall') {
            const qr = getQueue(chat)
            if (!qr.now) return m.reply('Tidak ada lagu yang sedang diputar.')
            const requester = calls.get(normChat(chat) || chat)?.current?.requester || null
            const allowed = requester
                ? requester === who(m.sender)
                : (isOwner(m) || (isGroup && (await isGroupAdmin(m, ctx, chat)))) // peminta tidak diketahui (lagu playlist bawaan / sebelum bot restart)
            if (!allowed && !(SKIP_OWNER_BYPASS && isOwner(m))) {
                return m.reply(requester
                    ? `Hanya yang request lagu ini yang bisa skip (@${requester}).`
                    : 'Lagu ini dari playlist bawaan / peminta tidak tercatat, jadi hanya admin/owner yang bisa skip.')
            }
            const r = await skip(chat)
            return m.reply(`Lagu dilewati. Sisa antrean: ${r.remaining}`)
        }

        if (cmd === 'playlist') {
            const r = getQueue(chat)
            const list = Array.isArray(r.queue) ? r.queue : []
            if (!r.now && !list.length) return m.reply('Antrean kosong. Tambah lagu dengan .playcall judul lagu')
            const out = [`*${r.ringing ? 'Menunggu diangkat' : 'Sedang diputar'}:*\n${r.now || '-'}`]
            out.push(list.length
                ? '*Antrean:*\n' + list.map((t, i) => `${i + 1}. ${t || '(tanpa judul)'}`).join('\n')
                : 'Antrean berikutnya kosong.')
            return m.reply(out.join('\n\n'))
        }

        if (cmd === 'pickcall') {
            const pend = S.searches.get(`${chat}|${who(m.sender)}`)
            if (!pend || Date.now() - pend.at > SEARCH_TTL) return m.reply('Belum ada hasil pencarian atau sudah kedaluwarsa. Cari dulu dengan .searchcall judul lagu')
            const n = parseInt(String(q).replace(/\D/g, ''), 10)
            const item = pend.items[n - 1]
            if (!item) return m.reply(`Pilih nomor 1-${pend.items.length}. Contoh: .pickcall 2`)
            preset = { url: item.url, title: item.title }
            q = item.title // lanjut ke alur .playcall di bawah (cek call, cooldown, batas antrean)
        }

        // playcall
        if (!q) return m.reply('Contoh: .playcall judul lagu\natau .playcall https://link-audio')

        // grup: bot tidak menelepon member. Harus sudah join call yang aktif / di-ring lewat .joincall
        if (isGroup && !getDuration(chat).inCall) {
            return m.reply('Bot belum ada di call grup ini.\nMulai Voice Chat / call grup dulu, lalu kirim .joincall (saat bot di-ring atau call sedang berjalan), baru .playcall judul lagu.')
        }

        const wait = COOLDOWN_MS - (Date.now() - (cooldown.get(m.sender) || 0))
        if (wait > 0) return m.reply(`Tunggu ${Math.ceil(wait / 1000)} detik lagi ya.`)

        const lockKey = `${chat}|${m.sender}`
        if (inflight.has(lockKey)) return m.reply('Request lagu sebelumnya masih diproses, tunggu sampai selesai ya.')

        // batasi antrean total & per pengguna (peminta tercatat langsung di tiap lagu)
        const active = songsOf(chat)
        if (active.length >= MAX_QUEUE) return m.reply(`Antrean penuh (maks ${MAX_QUEUE} lagu). Tunggu ada lagu yang selesai.`)
        if (active.filter((x) => x.requester === who(m.sender)).length >= MAX_PER_USER) {
            return m.reply(`Kamu sudah punya ${MAX_PER_USER} lagu di antrean. Tunggu salah satunya selesai dulu.`)
        }

        cooldown.set(m.sender, Date.now())
        inflight.add(lockKey)

        try {
            await m.reply('Menyiapkan lagu...')
            // cari lagu, unduh + transcode, lalu menelepon / antre (bisa lama)
            const r = await playRequest(chat, q, who(m.sender), preset)
            const title = r.title || q

            if (r.playingNow) return m.reply(`Memutar sekarang: ${title}`)
            if (r.queued) return m.reply(`Ditambahkan ke antrean #${r.queued}: ${title}`)

            return m.reply(isGroup
                ? `Memanggil ${r.rung} member. Angkat panggilannya, lagu "${title}" diputar setelah ada yang masuk.`
                : `Aku telepon kamu sekarang. Angkat ya, lagu "${title}" diputar setelah tersambung.`)
        } catch (e) {
            throw e
        } finally {
            cooldown.set(m.sender, Date.now()) // jeda dihitung dari selesainya request
            inflight.delete(lockKey)
        }
    } catch (e) {
        return m.reply('Gagal: ' + friendlyError(e))
    }
}

const handler = (m, ctx = {}) => runAs(m.callOwner, () => handlerInner(m, ctx))
handler.command = COMMANDS

export default handler
