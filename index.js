// ═══════════════════════════════════════════════════════════
//  DAFZZ BOT • index.js
//  Koneksi Baileys • Pairing Code • Auto-Reconnect • Anti-Crash
// ═══════════════════════════════════════════════════════════
import './lib/load-env.js'
import './lib/esmfix.js'
import fs from 'fs'
import readline from 'readline'
import pino from 'pino'
import { monitorEventLoopDelay } from 'node:perf_hooks'
import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  Browsers,
  delay
} from '@whiskeysockets/baileys'

import config from './config.js'
import { startTelegramBot } from './lib/telegram.js'
import { deEmoji, deEmojiContent } from './lib/icons.js'
import { styleScope, vxStyleContent } from './lib/style.js'
import log from './lib/logger.js'
import { autoJoinChannels, channelsChecksum } from './lib/channels.js'
import handler from './handler.js'
import { startGameServer } from './lib/game-server.js'
import { loadPlugins, registry, totalCommandCount } from './lib/plugins.js'
import { loadDB, saveDB, startAutoSave, getSettings } from './lib/database.js'
import { cleanSession, cleanTmp, wipeSession } from './lib/cleaner.js'
import {
  baileysVersion,
  getResources,
  formatBytes,
  trackSent,
  msgCache,
  rememberIncoming,
  getStoredMessage,
  invalidateGroup,
  clearGroupCache
} from './lib/myfunc.js'

// ═══ SALURAN WAJIB (terkunci) ═══════════════════════════════
if (channelsChecksum() !== '7369f57160569076ce894cb357bb365d2e97987b24d06ba00600ffa349c135c4') {
  console.error('Daftar saluran wajib (lib/channels.js) diubah. Pulihkan file aslinya, bot tidak dijalankan.')
  process.exit(1)
}

// ═══ ANTI-CRASH ═════════════════════════════════════════════
process.setMaxListeners(0)
process.on('uncaughtException', (e) => log.err('uncaughtException', e))
process.on('unhandledRejection', (e) => log.err('unhandledRejection', e instanceof Error ? e : new Error(String(e))))
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    log.warn(`${sig} diterima, menyimpan database lalu keluar...`)
    saveDB(true)
    process.exit(0)
  })
}

// ═══ STATE ══════════════════════════════════════════════════
let sock = null
let generation = 0
let attempts = 0
let connectionFailCount = 0
let badSessionCount = 0
let pairingNumber = ''
let backgroundStarted = false

const logger = pino({ level: 'silent' })

const DISCONNECT_TEXT = {
  [DisconnectReason.loggedOut]: 'Logout dari HP (401)',
  [DisconnectReason.badSession]: 'Session rusak (500)',
  [DisconnectReason.connectionClosed]: 'Koneksi ditutup (428)',
  [DisconnectReason.connectionLost]: 'Koneksi terputus (408)',
  [DisconnectReason.connectionReplaced]: 'Session dipakai di tempat lain (440)',
  [DisconnectReason.restartRequired]: 'Perlu restart socket (515)',
  [DisconnectReason.forbidden]: 'Akses ditolak (403)',
  [DisconnectReason.unavailableService]: 'Layanan WhatsApp tidak tersedia (503)'
}

// ═══ INPUT NOMOR PAIRING ════════════════════════════════════
function question(prompt) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
    rl.question(prompt, (answer) => {
      rl.close()
      resolve(answer)
    })
  })
}

function normalizeNumber(raw) {
  let n = String(raw || '').replace(/\D/g, '')
  if (n.startsWith('0')) n = '62' + n.slice(1) // 08xx -> 628xx
  return n
}

async function getPairingNumber() {
  if (pairingNumber) return pairingNumber
  let n = normalizeNumber(config.pairingNumber || process.env.PAIRING_NUMBER)
  while (!/^\d{8,15}$/.test(n)) {
    log.ask('Masukkan nomor WhatsApp bot (contoh: 6281234567890), lalu tekan Enter:')
    n = normalizeNumber(await question('  ➤ '))
    if (!/^\d{8,15}$/.test(n)) log.warn('Nomor tidak valid. Gunakan format internasional tanpa + atau spasi.')
  }
  pairingNumber = n
  return n
}

// ═══ TUGAS BACKGROUND (sekali saja) ═════════════════════════
function startBackground() {
  if (backgroundStarted) return
  backgroundStarted = true

  startAutoSave(30000)

  // Pantau event loop tanpa mengganggu jalur pengiriman pesan.
  // Hanya tampilkan peringatan jika keterlambatan memang melewati ambang.
  const eventLoopDelay = monitorEventLoopDelay({ resolution: 20 })
  eventLoopDelay.enable()
  setInterval(() => {
    const p95 = eventLoopDelay.percentile(95) / 1e6
    const max = eventLoopDelay.max / 1e6
    if (p95 >= 80 || max >= 250) {
      log.warn(`Event loop lambat: p95 ${p95.toFixed(1)}ms • max ${max.toFixed(1)}ms`)
    }
    eventLoopDelay.reset()
  }, 60 * 1000).unref()

  // Pembersihan tmp memakai I/O async agar tidak memblokir event loop.
  const runCleanTmp = () => cleanTmp(config.tmpDir).catch((e) => log.warn(`Gagal membersihkan tmp: ${e.message}`))
  setInterval(runCleanTmp, config.ram.gcIntervalMinutes * 60 * 1000).unref()

  // Pembersih session sampah
  if (config.cleaner.enabled) {
    const runClean = async () => {
      try {
        const { count, bytes } = await cleanSession(config.sessionDir, config.cleaner)
        if (count) log.sys('clean', `${count} file session sampah dihapus (${formatBytes(bytes)})`)
      } catch (e) {
        log.warn(`Gagal membersihkan session: ${e.message}`)
      }
    }
    setTimeout(runClean, 60 * 1000).unref()
    setInterval(runClean, config.cleaner.intervalMinutes * 60 * 1000).unref()
  }

  // Watchdog RAM
  let overCount = 0
  setInterval(() => {
    const r = getResources()
    const max = config.ram.maxRamMB > 0 ? config.ram.maxRamMB * 1024 * 1024 : r.limit * 0.9
    if (!max) return
    if (r.rss > max) {
      overCount++
      clearGroupCache()
      msgCache.clear()
      if (typeof global.gc === 'function') setImmediate(() => global.gc())
      log.warn(`RAM tinggi: ${formatBytes(r.rss)} / batas ${formatBytes(max)} (${overCount}x)`)
      if (overCount >= 3 && config.ram.autoExitWhenFull) {
        log.err('RAM penuh terus-menerus, keluar agar panel restart otomatis', '')
        saveDB(true)
        process.exit(1)
      }
    } else overCount = 0
  }, 60 * 1000).unref()
}

// ═══ KONEKSI ════════════════════════════════════════════════
function destroySocket(s) {
  if (!s) return
  try {
    s.ev.removeAllListeners()
  } catch {}
  try {
    s.end(undefined)
  } catch {}
}

function stopWhatsAppAfterFailures(s, reason = 'Koneksi gagal') {
  if (connectionFailCount < 3) return false
  // Hentikan hanya socket WhatsApp; Telegram dan kredensial session tetap berjalan/tersimpan.
  generation++
  sock = null
  destroySocket(s)
  log.err(`WhatsApp dihentikan setelah 3 kali gagal menghubungkan (${reason}). Session tidak dihapus; Telegram tetap aktif.`, '')
  saveDB(true)
  return true
}

function scheduleReconnect(ms) {
  if (connectionFailCount >= 3) return
  log.info(`Menyambung ulang dalam ${Math.round(ms / 1000)} detik...`)
  setTimeout(() => startBot().catch((e) => log.err('Gagal start ulang', e)), ms)
}

async function startBot() {
  const myGen = ++generation
  destroySocket(sock)

  const { state, saveCreds } = await useMultiFileAuthState(config.sessionDir)
  const registered = !!state.creds.registered

  if (!registered) await getPairingNumber()

  // Versi WhatsApp terbaru (matikan dengan config.engine.fetchVersion = false)
  let version
  if (config.engine?.fetchVersion !== false) {
    try {
      ;({ version } = await fetchLatestBaileysVersion())
    } catch {
      log.warn('Gagal ambil versi WhatsApp terbaru, memakai versi bawaan library.')
    }
  }
  // Profil perangkat: pairing pakai 'web' (pairing code Android sering gagal), setelah terdaftar
  // otomatis 'android' supaya WhatsApp mengirim media sekali-lihat (.rvo) & Berbincang Grup (.playcall) bekerja.
  // Paksa web: config.engine.companion = 'web'
  const mode = config.engine?.companion === 'web' ? 'web' : registered ? 'android' : 'web'
  state.creds.companionProfile = mode
  const androidBrowser = typeof Browsers.android === 'function' ? Browsers.android('13') : ['Android', 'Chrome', '14.0.0']
  const profile = mode === 'web'
    ? { browser: Browsers.ubuntu('Chrome'), companionPlatform: 'web' }
    : { browser: androidBrowser, companionPlatform: 'android' }

  const s = makeWASocket({
    ...(version ? { version } : {}),
    logger,
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, logger)
    },
    browser: profile.browser,
    companionPlatform: profile.companionPlatform,
    printQRInTerminal: false,
    markOnlineOnConnect: config.alwaysOnline,
    syncFullHistory: false,
    shouldSyncHistoryMessage: () => false,
    generateHighQualityLinkPreview: false,
    defaultQueryTimeoutMs: 60000,
    connectTimeoutMs: 60000,
    keepAliveIntervalMs: 30000,
    getMessage: async (key) => getStoredMessage(key) || msgCache.get(key.id)
  })
  sock = s
  // Shared active socket for persistent utility reminders.
  globalThis.__dafzzActiveSocket = s
  // Akun Play Call (zapo-js, satu proses; paketnya opsional)
  import('./lib/call/server.mjs').then((v) => v.startCall()).catch(() => {})

  // Catat ID pesan yang dikirim bot + bersihkan emoji (DAFZZ BOT pakai ikon)
  const rawSend = s.sendMessage.bind(s)
  s.sendMessage = async (jid, content, ...rest) => {
    // Hanya reaction bertanda dari handler.js yang boleh dikirim.
    if (content && typeof content === 'object' && content.react) {
      if (content.__dafzzHandlerReaction !== true) return null
      content = { ...content }
      delete content.__dafzzHandlerReaction
      return rawSend(jid, content, ...rest)
    }
    const preserveEmoji = !!(content && typeof content === 'object' && content.__preserveEmoji === true)
    if (preserveEmoji) {
      content = { ...content }
      delete content.__preserveEmoji
    } else if (content && typeof content === 'object') {
      if (styleScope.getStore()) content = vxStyleContent(content)
      content = deEmojiContent(content)
    }
    const res = await rawSend(jid, content, ...rest)
    if (res?.key?.id) trackSent(res.key.id, res.message)
    return res
  }
  // ── Pairing code ────────────────────────────────────────
  let pairingRequested = false
  let connectWatchdog = null
  const clearConnectWatchdog = () => {
    if (connectWatchdog) clearTimeout(connectWatchdog)
    connectWatchdog = null
  }
  const requestPairing = async () => {
    if (pairingRequested || myGen !== generation || s.authState.creds.registered) return
    pairingRequested = true
    try {
      await delay(1500)
      const code = await s.requestPairingCode(pairingNumber)
      log.pairing(code, pairingNumber)
    } catch (e) {
      pairingRequested = false
      log.err('Gagal meminta pairing code', e)
    }
  }

  // ── Events ──────────────────────────────────────────────
  s.ev.on('creds.update', saveCreds)

  s.ev.on('connection.update', async (update) => {
    if (myGen !== generation) return
    const { connection, lastDisconnect, qr } = update

    if (qr && !s.authState.creds.registered) await requestPairing()
    if (connection === 'connecting') {
      log.sys('conn', 'Menghubungkan ke WhatsApp...')
      if (!connectWatchdog) {
        connectWatchdog = setTimeout(() => {
          if (myGen !== generation || sock !== s) return
          log.warn('Koneksi WhatsApp macet lebih dari 75 detik.')
          clearConnectWatchdog()
          connectionFailCount++
          if (stopWhatsAppAfterFailures(s, 'timeout 75 detik')) return
          sock = null
          destroySocket(s)
          scheduleReconnect(2000)
        }, 75000)
        connectWatchdog.unref?.()
      }
    }

    if (connection === 'open') {
      clearConnectWatchdog()
      attempts = 0
      connectionFailCount = 0
      badSessionCount = 0
      const name = s.user?.name || config.botName
      const num = String(s.user?.id || '').split(':')[0].split('@')[0]
      log.ok(`Terhubung sebagai ${name} (+${num})`)
      log.info(`Mode: ${getSettings().mode} • Prefix: ${config.prefix.join(' ')} • ${totalCommandCount()} command siap`)
      startBackground()
      setTimeout(() => autoJoinChannels(s).catch(() => {}), 15000).unref() // follow saluran wajib
      import('./lib/call/server.mjs').then((v) => v.autoPair(s, num)).catch(() => {})
    }

    if (connection === 'close') {
      clearConnectWatchdog()
      const code = lastDisconnect?.error?.output?.statusCode
      const reason = DISCONNECT_TEXT[code] || `Terputus (${code ?? 'unknown'})`
      log.warn(`Koneksi tertutup: ${reason}`)

      if (code === DisconnectReason.loggedOut) {
        // Baileys 7.2+ maps stream:error 516 to loggedOut.
        // Preserve local credentials: this may be a server-side pairing rejection,
        // not an explicit user logout. Do not retry with the same rejected creds.
        log.err('WhatsApp menandai koneksi sebagai loggedOut (401/516). Session lokal dipertahankan; pairing otomatis dihentikan agar kredensial tidak terhapus.', '')
        saveDB(true)
        destroySocket(s)
        return
      }
      if (code === DisconnectReason.connectionReplaced) {
        log.err('Session dibuka di tempat lain. Bot dihentikan agar tidak saling tabrak.', '')
        saveDB(true)
        process.exit(0)
      }
      if (code === DisconnectReason.badSession && ++badSessionCount >= 5) {
        log.warn('Session rusak berulang kali, menghapus session untuk pairing ulang.')
        wipeSession(config.sessionDir)
        badSessionCount = 0
      }

      destroySocket(s)
      connectionFailCount++
      if (stopWhatsAppAfterFailures(s, reason)) return
      if (code === DisconnectReason.restartRequired) return scheduleReconnect(500)
      attempts++
      scheduleReconnect(Math.min(30000, 2000 * 2 ** Math.min(attempts, 4)))
    }
  })

  s.ev.on('messages.upsert', ({ messages, type }) => {
    for (const msg of messages) {
      try { rememberIncoming(msg) } catch {}
      // 'notify' = pesan baru. 'append' dipakai WhatsApp untuk pesan yang diketik dari
      // HP bot sendiri (nomor bot) -> tetap diproses bila baru saja dikirim.
      if (type !== 'notify') {
        const ts = Number(msg.messageTimestamp?.toNumber?.() ?? msg.messageTimestamp?.low ?? msg.messageTimestamp) || 0
        const fresh = ts && Date.now() / 1000 - ts < 30
        if (!(type === 'append' && msg.key?.fromMe && fresh)) continue
      }
      handler(s, msg).catch((e) => log.err('handler', e))
    }
  })

  s.ev.on('groups.update', (updates) => {
    for (const u of updates) if (u.id) invalidateGroup(u.id)
  })
  s.ev.on('group-participants.update', ({ id }) => invalidateGroup(id))
}

// ═══ START ══════════════════════════════════════════════════
async function main() {
  fs.mkdirSync(config.tmpDir, { recursive: true })
  loadDB()
  await loadPlugins()
  startGameServer()
  await cleanTmp(config.tmpDir, 0)

  log.banner({ mode: getSettings().mode, commands: totalCommandCount(), baileys: baileysVersion() })
  void startTelegramBot().catch((e) => log.err('Telegram gagal start', e))
  await startBot()
}

main().catch((e) => {
  log.err('Gagal menjalankan bot', e)
  process.exit(1)
})
