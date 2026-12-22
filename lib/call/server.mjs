// Modul CALL (embedded): zapo-js (nomor call) + playcall.js berjalan SATU PROSES dengan lullibot.
// Tanpa server HTTP, tanpa token, tanpa .env. Semua setting ada di config.js -> blok `call`.
// Dipakai dari case.js:  startCall()  dan  callCommand(m, client, { command, text })
// Dependensi: npm i zapo-js @zapo-js/store-sqlite @zapo-js/voip ffmpeg-static ws   (Node 22+ untuk driver sqlite 'node')
import { mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs'
import { dirname } from 'node:path'
// zapo-js dimuat belakangan (dynamic import) supaya case.js tetap jalan walau paketnya belum terpasang
let ConsoleLogger, createStore, WaClient, createSqliteStore, voipPlugin
let callMissing = ''
let SQLITE_DRIVER = 'node' // 'node' = node:sqlite (Node 22.13+), kalau tidak ada pakai better-sqlite3
import { readSetting, ENV } from './cfg.js'


const AUTH_DB = ENV.AUTH_DB || './database/call/state.sqlite'
const SESSION_ID = ENV.SESSION_ID || 'call'
const ACC_FILE = ENV.ACC_FILE || './database/call/accounts.json'
const MAX_EXTRA = Math.max(0, Number(ENV.CALL_MAX_ACCOUNTS || 5))
mkdirSync(dirname(AUTH_DB), { recursive: true })

let handler = null
let main = null // sesi akun utama
const extras = new Map() // nomor jadibot -> sesi

// ---------- daftar akun tambahan (bertahan setelah restart) ----------
const loadOwners = () => { try { return JSON.parse(readFileSync(ACC_FILE, 'utf8')).filter((x) => /^\d{8,16}$/.test(x)) } catch { return [] } }
const saveOwners = () => { try { writeFileSync(ACC_FILE, JSON.stringify([...extras.keys()])) } catch (e) { console.error('[server2] simpan akun gagal:', e?.message || e) } }
const dbPathOf = (owner) => AUTH_DB.replace(/\.sqlite$/, '') + `-jb-${owner}.sqlite`

// ---------- sesi WhatsApp (satu client zapo-js per akun) ----------
// Nomor akun call untuk pairing pertama: config.js (call.callNumber) -> ENV.PAIR_NUMBER -> file call/pair_number.txt
function readPairNumber() {
    const clean = (x) => String(x || '').replace(/\D/g, '')
    const st = clean(readSetting('callNumber'))
    if (st) return st
    if (clean(ENV.PAIR_NUMBER)) return clean(ENV.PAIR_NUMBER)
    
    return ''
}

function makeSession({ name, owner, sessionId, dbPath, pairNumber, wantPair }) {
    const s = {
        name, owner, sessionId, dbPath, pairNumber, wantPair,
        client: null, ready: false, registered: false, needPair: false,
        pairing: false, waiters: [], reconnectTimer: null, delay: 5000, stopped: false, isMain: owner === '*',
        authReady: false, startedAt: 0
    }
    const tag = `[server2:${name}]`

    const createClient = () => {
        const store = createStore({
            backends: { sqlite: createSqliteStore({ path: dbPath, driver: SQLITE_DRIVER }) },
            providers: {
                auth: 'sqlite', signal: 'sqlite', preKey: 'sqlite', session: 'sqlite', identity: 'sqlite',
                senderKey: 'sqlite', appState: 'sqlite', privacyToken: 'sqlite',
                messages: 'none', threads: 'none', contacts: 'none'
            }
        })
        const c = new WaClient({
            store, sessionId, markOnlineOnConnect: true,
            plugins: [voipPlugin({ maxConcurrentCalls: 2 })]
        }, new ConsoleLogger('warn'))

        // hook yang dibaca playcall.js -> dipasang SEBELUM playcall init
        c.__accName = name
        c.__accOwner = owner
        if (s.isMain) globalThis.__zapoMain = c
        else {
            const set = (globalThis.__zapoExtras ??= new Set())
            if (s.client) set.delete(s.client)
            set.add(c)
        }
        try { globalThis.__onZapoClient?.(c) } catch {}

        c.on('error', (e) => console.error(tag, 'client error:', e?.message || e))

        const failWaiters = (e) => { for (const w of s.waiters.splice(0)) w.rej(e) }
        const doPair = async (force = false) => {
            if (s.pairing) return
            // Satu kode per koneksi untuk event otomatis (auth_qr berputar tiap ~20 detik, jangan minta terus-menerus).
            // Permintaan eksplisit (.paircall -> force) SELALU boleh minta kode baru, jangan menunggu event lagi.
            if (c.__pairIssued && !force) return
            if (s.pairBlockedUntil && Date.now() < s.pairBlockedUntil) {
                const mnt = Math.ceil((s.pairBlockedUntil - Date.now()) / 60000)
                if (!s.pairBlockLogged) { s.pairBlockLogged = true; console.log(tag, `pairing ditahan karena rate-limit WhatsApp, coba lagi ~${mnt} menit lagi (jangan restart berulang).`) }
                if (force) failWaiters(new Error(`kena rate-limit WhatsApp, tunggu ~${mnt} menit (jangan restart bot / minta kode berulang)`))
                return
            }
            if (!s.wantPair) { s.needPair = true; return } // akun tambahan: hanya pairing kalau diminta user (.paircall)
            const number = String(s.pairNumber || '').replace(/\D/g, '')
            if (number.length < 8 || number.startsWith('0')) {
                s.needPair = true
                if (force) failWaiters(new Error('nomor pairing tidak valid (harus 628xxx, tanpa + / 0 di depan)'))
                return // event otomatis: diam saja, nomor belum diketahui
            }
            s.pairing = true
            try {
                const code = await Promise.race([
                    c.auth.requestPairingCode(number),
                    new Promise((_, rej) => setTimeout(() => rej(new Error('WhatsApp tidak membalas permintaan kode (30 detik)')), 30_000))
                ])
                c.__pairIssued = true
                console.log(`\n${tag} === KODE PAIRING: ${code} ===\nWhatsApp > Perangkat tertaut > Tautkan dengan nomor telepon\n`)
                s.needPair = false
                for (const w of s.waiters.splice(0)) w.res(code)
            } catch (e) {
                console.error(tag, 'pairing gagal:', e?.message || e)
                if (/429|rate-?overlimit/i.test(String(e?.message || e))) {
                    s.pairBlockedUntil = Date.now() + 45 * 60 * 1000
                    s.pairBlockLogged = false
                    console.log(tag, 'kena rate-limit WhatsApp. Tunggu ~45 menit tanpa restart, lalu coba lagi.')
                }
                failWaiters(e)
            } finally { s.pairing = false }
        }
        s.doPair = () => doPair(true)
        // authReady = koneksi sedang di tahap "belum login" (siap menerima requestPairingCode)
        c.on('auth_pairing_required', () => { if (s.client === c) { s.authReady = true; doPair(false) } })
        c.on('auth_qr', () => { if (s.client === c) { s.authReady = true; doPair(false) } })
        c.on('auth_paired', ({ credentials }) => { s.authReady = false; s.registered = true; s.needPair = false; console.log(tag, 'paired sebagai', credentials?.meJid) })

        c.on('connection', async (e) => {
            if (s.client !== c) return // client lama
            if (e.status === 'open') {
                s.delay = 5000
                s.ready = true
                s.registered = true
                s.needPair = false
                s.authReady = false
                console.log(tag, 'WhatsApp tersambung')
                for (const w of s.waiters.splice(0)) w.res(null) // sudah terpasang / baru saja tertaut
                return
            }
            if (e.status === 'close') {
                s.ready = false
                s.authReady = false
                console.log(tag, 'koneksi tutup:', e.reason || e.code || 'unknown')
                if (s.stopped) return
                if (e.isLogout) {
                    console.log(tag, 'logout.', s.isMain ? 'Hapus folder auth lalu pairing ulang.' : 'Akun call dilepas (perangkat tertaut dihapus dari WhatsApp).')
                    if (!s.isMain) removeExtra(owner, { keepFiles: false, silent: true })
                    return
                }
                clearTimeout(s.reconnectTimer)
                s.reconnectTimer = setTimeout(() => start().catch(() => {}), s.delay)
                s.delay = Math.min(s.delay * 2, 60000)
            }
        })
        return c
    }

    const start = async () => {
        if (s.stopped) return
        try {
            if (s.client) { try { await s.client.disconnect() } catch {} }
            s.client = createClient()
            s.startedAt = Date.now()
            if (!handler) handler = (await import('./playcall.js')).default // import SETELAH __zapoMain ada
            await s.client.connect()
        } catch (e) {
            console.error(tag, 'start error:', e?.message || e)
            clearTimeout(s.reconnectTimer)
            s.reconnectTimer = setTimeout(() => start().catch(() => {}), 10000)
        }
    }

    // minta kode pairing; null = nomor ini sudah terpasang
    // Tidak lagi bergantung pada event auth_qr berikutnya (penyebab timeout 40 detik): kalau koneksi sudah
    // di tahap belum-login, kode diminta LANGSUNG; kalau belum, koneksi dimulai ulang agar tahap itu tercapai.
    s.requestPair = () => {
        s.wantPair = true
        if (s.registered && s.ready) return Promise.resolve(null)
        const number = String(s.pairNumber || '').replace(/\D/g, '')
        if (number.length < 8 || number.startsWith('0')) return Promise.reject(new Error('nomor akun call belum diketahui. Kirim .paircall 628xxxxxxxxxx'))
        return new Promise((res, rej) => {
            let w, tRestart, tFail
            const done = (fn) => (v) => { clearTimeout(tRestart); clearTimeout(tFail); fn(v) }
            w = { res: done(res), rej: done(rej) }
            s.waiters.push(w)
            const kick = () => {
                if (s.authReady) return s.doPair?.()
                // belum di tahap login: mulai ulang koneksi (kecuali baru saja dimulai)
                if (Date.now() - s.startedAt > 6000) { clearTimeout(s.reconnectTimer); start().catch(() => {}) }
            }
            kick()
            // masih kosong setelah 15 detik -> coba sekali lagi (restart koneksi bila perlu)
            tRestart = setTimeout(() => { if (s.waiters.includes(w)) kick() }, 15_000)
            tFail = setTimeout(() => {
                const i = s.waiters.indexOf(w)
                if (i < 0) return
                s.waiters.splice(i, 1)
                w.rej(new Error(s.registered
                    ? 'akun call sudah pernah terpasang tapi belum tersambung. Cek perangkat tertaut di WhatsApp, atau hapus folder database/call lalu coba lagi'
                    : 'WhatsApp belum mengirim kode (45 detik). Cek koneksi/ IP panel, lalu coba lagi'))
            }, 45_000)
        })
    }

    s.start = start
    s.stop = async () => {
        s.stopped = true
        clearTimeout(s.reconnectTimer)
        clearTimeout(s.expiry)
        s.ready = false
        const old = s.client
        if (old) { try { globalThis.__zapoExtras?.delete(old) } catch {}; try { await old.disconnect() } catch {} }
    }
    return s
}

// ---------- kelola akun tambahan ----------
// nomor yang minta pairing tapi tidak pernah memasukkan kode dilepas otomatis (biar slot tidak penuh)
const PAIR_TTL = Math.max(60_000, Number(ENV.PAIR_TTL_MS || 5 * 60_000))
function armPairExpiry(s) {
    clearTimeout(s.expiry)
    s.expiry = setTimeout(() => {
        if (!s.registered && extras.get(s.owner) === s) removeExtra(s.owner).catch(() => {})
    }, PAIR_TTL)
}
function addExtra(owner, { wantPair }) {
    const s = makeSession({
        name: `jb:${owner}`, owner, sessionId: `jb-${owner}`, dbPath: dbPathOf(owner),
        pairNumber: owner, wantPair
    })
    mkdirSync(dirname(s.dbPath), { recursive: true })
    extras.set(owner, s)
    saveOwners()
    if (wantPair) armPairExpiry(s)
    s.start().catch(() => {})
    return s
}

async function removeExtra(owner, { keepFiles = false, silent = false } = {}) {
    const s = extras.get(owner)
    if (!s) return false
    extras.delete(owner)
    saveOwners()
    await s.stop()
    if (!keepFiles) for (const suf of ['', '-wal', '-shm']) { try { rmSync(s.dbPath + suf, { force: true }) } catch {} }
    if (!silent) console.log('[server2] akun call dilepas:', owner)
    return true
}

async function accountCommand(cmd, owner) {
    if (!owner) return 'Nomor utama sudah terpasang untuk call. Perintah ini hanya untuk jadibot Exclusive.'
    if (cmd === 'unpaircall') {
        const ok = await removeExtra(owner)
        return ok ? 'Nomor kamu dilepas dari fitur call. Hapus juga perangkat tertaut di WhatsApp kalau mau bersih.' : 'Nomor kamu belum terpasang untuk call.'
    }
    // paircall
    let s = extras.get(owner)
    if (!s && extras.size >= MAX_EXTRA) return `Slot akun call penuh (maks ${MAX_EXTRA}). Hubungi admin.`
    if (!s) s = addExtra(owner, { wantPair: true })
    try {
        const code = await s.requestPair()
        if (!code) return 'Nomor kamu sudah terpasang untuk call. Mulai call grup, tambahkan nomor kamu ke call, lalu kirim .joincall'
        return [
            `Kode pairing: *${code}*`,
            '',
            'Buka WhatsApp di nomor ini > Perangkat tertaut > Tautkan perangkat > Tautkan dengan nomor telepon, lalu masukkan kode di atas.',
            'Kode berlaku beberapa menit. Setelah terhubung, kirim .joincall saat call grup berjalan.'
        ].join('\n')
    } catch (e) {
        return 'Gagal membuat kode pairing: ' + (e?.message || e)
    }
}

// ---------- dipanggil dari WEB (tombol Pair Call): hasil JSON terstruktur ----------
const callState = (s) => !s ? 'none' : s.ready ? 'ready' : (!s.registered && (s.wantPair || s.needPair)) ? 'waiting_code' : 'connecting'
async function webCall(act, owner) {
    if (!/^\d{8,16}$/.test(owner)) return { ok: false, error: 'Nomor jadibot tidak valid.' }
    let s = extras.get(owner)
    if (act === 'status') return { ok: true, state: callState(s) }
    if (act === 'unpair') {
        await removeExtra(owner)
        return { ok: true, state: 'none' }
    }
    if (act !== 'pair') return { ok: false, error: 'Aksi tidak dikenal.' }
    if (!s && extras.size >= MAX_EXTRA) return { ok: false, error: `Slot akun call penuh (maks ${MAX_EXTRA}). Hubungi admin.` }
    if (!s) s = addExtra(owner, { wantPair: true })
    try {
        const code = await s.requestPair()
        if (!code) return { ok: true, state: 'ready', code: null } // sudah terpasang
        armPairExpiry(s)
        return { ok: true, state: 'waiting_code', code: String(code) }
    } catch (e) {
        return { ok: false, error: 'Gagal membuat kode pairing: ' + (e?.message || e), state: callState(extras.get(owner)) }
    }
}

// ---------- boot ----------
export const CALL_COMMANDS = ['playcall', 'joincall', 'durasi', 'skipcall', 'stopcall', 'playlist', 'libsync', 'setvolume', 'searchcall', 'pickcall', 'historycall', 'addlib', 'dellib', 'dailycall', 'menuplay']

export function startCall() {
    if (globalThis.__callStarted) return // case.js bisa di-hot-reload: jangan buat sesi ganda
    globalThis.__callStarted = true
    ;(async () => {
        try {
            ;({ ConsoleLogger, createStore, WaClient } = await import('zapo-js'))
            ;({ createSqliteStore } = await import('@zapo-js/store-sqlite'))
            ;({ voipPlugin } = await import('@zapo-js/voip'))
            try { await import('node:sqlite') } catch { SQLITE_DRIVER = 'better-sqlite3' }
            console.log('[call] driver sqlite:', SQLITE_DRIVER)
        } catch (e) {
            callMissing = e?.message || String(e)
            console.error('[call] fitur call nonaktif, paket belum terpasang. Jalankan: npm i zapo-js @zapo-js/store-sqlite @zapo-js/voip ws\n       ->', callMissing)
            return
        }
        boot()
    })()
}

function boot() {
    try { mkdirSync(dirname(AUTH_DB), { recursive: true }) } catch {}
    main = makeSession({ name: 'bot', owner: '*', sessionId: SESSION_ID, dbPath: AUTH_DB, pairNumber: readPairNumber(), wantPair: ENV.AUTO_PAIR === '1' })
    ;(async () => {
        await main.start()
        for (const owner of loadOwners()) {
            if (extras.size >= MAX_EXTRA) break
            addExtra(owner, { wantPair: false })
        }
    })().catch((e) => console.error('[call] start gagal:', e?.message || e))
}

export { webCall, accountCommand }

// ---------- pairing akun call utama (dipanggil dari .paircall) ----------
export async function pairMain(number) {
    if (!main) startCall()
    for (let i = 0; i < 20 && !main && !callMissing; i++) await new Promise((r) => setTimeout(r, 500))
    if (callMissing) throw new Error('paket call belum terpasang: ' + callMissing)
    if (!main) throw new Error('fitur call belum siap, coba lagi sebentar')
    if (main.registered && main.ready) return null
    const n = String(number || '').replace(/\D/g, '')
    if (n) main.pairNumber = n
    else if (!String(main.pairNumber || '').replace(/\D/g, '')) main.pairNumber = globalThis.__dinoBotNumber || ''
    return main.requestPair()
}

// ---------- pairing otomatis: bot kirim kode ke chat sendiri begitu online ----------
// Nomor = nomor bot yang sedang login. Pemilik cukup memasukkan kode di WhatsApp (sekali seumur hidup).
export async function autoPair(sock, number) {
    // Pairing otomatis dinonaktifkan kecuali owner mengaktifkannya secara eksplisit.
    // Pairing manual tetap tersedia melalui .paircall.
    if (ENV.AUTO_PAIR !== '1') return
    try {
        if (autoPairing) return
        autoPairing = true
        if (!main) startCall()
        for (let i = 0; i < 30 && !main && !callMissing; i++) await new Promise((r) => setTimeout(r, 500))
        if (callMissing || !main) return
        // beri waktu client memuat sesi tersimpan; kalau sudah terdaftar tidak perlu kode
        for (let i = 0; i < 20 && !main.ready && !main.needPair; i++) await new Promise((r) => setTimeout(r, 1000))
        if (main.registered || main.ready) return
        const MARK = './database/call/autopair.json'
        let st = { n: 0, at: 0 }
        try { st = JSON.parse(readFileSync(MARK, 'utf8')) } catch {}
        if (st.n >= 3 || Date.now() - st.at < 20 * 60_000) return // jangan spam
        writeFileSync(MARK, JSON.stringify({ n: st.n + 1, at: Date.now() }))
        const num = String(number || '').replace(/\D/g, '')
        if (num) { main.pairNumber = num; globalThis.__dinoBotNumber = num }
        const code = await main.requestPair()
        if (!code) return
        const jid = `${num}@s.whatsapp.net`
        await sock.sendMessage(jid, { text: [
            '╭┈┈⬡「 *ᴘᴀsᴀɴɢ ᴘʟᴀʏ ᴄᴀʟʟ* 」',
            `┃ ✧ > ◦ ᴋᴏᴅᴇ : *${code}*`,
            '┃ ✧ Buka WhatsApp > Perangkat tertaut > Tautkan perangkat > Tautkan dengan nomor telepon, lalu masukkan kode ini.',
            '┃ ✧ Cukup sekali. Setelah tersambung, mulai call grup lalu kirim .joincall dan .playcall judul.',
            '╰┈┈┈┈┈┈┈┈⬡'
        ].join('\n') })
    } catch (e) {
        console.warn('[call] pairing otomatis gagal:', e?.message || e)
    } finally { autoPairing = false }
}
let autoPairing = false

export const callStatus = () => ({
    missing: callMissing,
    started: !!main,
    ready: !!main?.ready,
    registered: !!main?.registered,
    needPair: !!main?.needPair
})

// ---------- jalankan satu perintah call dari pesan DINO MD ----------
// send(text) mengirim balasan (sudah dibungkus gaya dino oleh pemanggil)
export async function callCommand({ m, sock, command, text, isOwner, isAdmin, isPremium, send }) {
    const info = command === 'menuplay'
    if (!main) startCall()
    if (!info) {
        if (callMissing) return send('Fitur call belum aktif: paket zapo-js belum terpasang di server.\nPenyebab: ' + callMissing.slice(0, 200) + '\nRestart bot agar npm install memasangnya.')
        if (!main) {
            for (let i = 0; i < 10 && !main && !callMissing; i++) await new Promise((r) => setTimeout(r, 500))
            if (!main) return send('Fitur call sedang disiapkan, coba lagi sebentar.')
        }
        if (!main.ready) {
            return send(main.registered
                ? 'Akun call sedang menyambung ke WhatsApp, coba lagi sebentar.'
                : 'Akun call belum dipasang. Owner: kirim .paircall lalu masukkan kodenya di WhatsApp (Perangkat tertaut > Tautkan dengan nomor telepon).')
        }
    }
    if (!handler) handler = (await import('./playcall.js')).default // import SETELAH __zapoMain ada

    const m2 = {
        chat: m.chat, key: m.raw?.key, isGroup: !!m.isGroup, sender: m.sender,
        text: m.text || '', body: m.text || '',
        msg: m.raw?.message, message: m.raw?.message,
        isOwner: !!isOwner, isAdmin: !!isAdmin, isPremium: !!isPremium,
        callOwner: '', // akun utama
        reply: (t) => send(String(t))
    }
    // conn.client = client zapo akun call -> lolos cek "bot utama" di playcall.js; pesan keluar lewat baileys dino
    const ctxConn = { client: main?.client, sendMessage: async (_jid, content) => send(String(content?.text ?? content?.caption ?? '')) }
    try {
        await handler(m2, { conn: ctxConn, command, text })
    } catch (e) {
        console.error('[call] handler error:', e?.stack || e)
        await send('Gagal: ' + (e?.message || e)).catch(() => {})
    }
}
