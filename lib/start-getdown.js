import { spawn } from 'node:child_process'
import { access, mkdir } from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'

const ROOT = process.cwd()
const SERVICE_DIR = path.join(ROOT, 'services', 'getdown')
const DOWNLOAD_DIR = path.join(SERVICE_DIR, 'downloads')
const VENV_DIR = path.join(SERVICE_DIR, '.venv')
const YT_DLP_BIN = path.join(VENV_DIR, 'bin', 'yt-dlp')
const HOST = '127.0.0.1'
const PORT = Number(process.env.DAFZZ_GETDOWN_PORT || 3010)
const API_BASE = `http://${HOST}:${PORT}`

function exists(file) {
  return access(file).then(() => true, () => false)
}

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: options.cwd || ROOT,
      env: options.env || process.env,
      stdio: 'inherit',
      shell: false
    })
    child.once('error', reject)
    child.once('exit', code => {
      if (code === 0) resolve()
      else reject(new Error(`${command} keluar dengan kode ${code ?? 'unknown'}`))
    })
  })
}

async function prepareGetDown() {
  await mkdir(path.dirname(SERVICE_DIR), { recursive: true })
  if (!await exists(path.join(SERVICE_DIR, 'package.json'))) {
    console.log('[GETDOWN] Mengambil source resmi Livvux/GetDown...')
    await run('git', [
      'clone', '--depth', '1',
      'https://github.com/Livvux/getdown.git',
      SERVICE_DIR
    ])
  }

  if (!await exists(path.join(SERVICE_DIR, 'node_modules', 'next'))) {
    console.log('[GETDOWN] Memasang dependency...')
    await run('npx', ['--yes', 'pnpm@12.9.1', 'install', '--frozen-lockfile'], { cwd: SERVICE_DIR })
  }

  if (!await exists(YT_DLP_BIN)) {
    console.log('[GETDOWN] Menyiapkan Python virtualenv dan yt-dlp...')
    await run('python3', ['-m', 'venv', VENV_DIR])
    await run(YT_DLP_BIN.replace(/yt-dlp$/, 'python'), ['-m', 'pip', 'install', '--upgrade', 'yt-dlp'], { cwd: SERVICE_DIR })
  }

  await mkdir(DOWNLOAD_DIR, { recursive: true })
  const env = {
    ...process.env,
    NODE_ENV: 'production',
    NEXT_TELEMETRY_DISABLED: '1',
    YT_DLP_BIN,
    DOWNLOAD_DIR,
    MAX_CONCURRENT_DOWNLOADS: '1',
    MAX_QUEUED_DOWNLOADS: '4',
    MAX_FILE_MB: '100',
    MAX_DURATION_SECONDS: '7200',
    JOB_TIMEOUT_SECONDS: '1800',
    FILE_TTL_MINUTES: '30',
    TRUST_PROXY_HEADERS: '0'
  }

  if (!await exists(path.join(SERVICE_DIR, '.next', 'BUILD_ID'))) {
    console.log('[GETDOWN] Build pertama kali (hanya saat instalasi)...')
    await run('npx', ['--yes', 'pnpm@12.9.1', 'build'], { cwd: SERVICE_DIR, env })
  }

  return env
}

async function waitForHealth(child, env) {
  const deadline = Date.now() + 60_000
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error('Proses GetDown berhenti sebelum siap.')
    try {
      const response = await fetch(API_BASE + '/api/health', { signal: AbortSignal.timeout(2500) })
      if (response.ok) {
        const result = await response.json()
        if (result?.dependencies?.ytDlp && result?.dependencies?.ffmpeg) {
          console.log('[GETDOWN] Siap di ' + API_BASE)
          return
        }
        throw new Error('Dependensi GetDown belum siap: yt-dlp/FFmpeg.')
      }
    } catch (error) {
      if (String(error?.message || '').includes('Dependensi GetDown')) throw error
    }
    await new Promise(resolve => setTimeout(resolve, 1000))
  }
  throw new Error('GetDown tidak merespons health check dalam 60 detik.')
}

async function main() {
  let getdown
  let bot
  let stopping = false

  const stop = (code = 0) => {
    if (stopping) return
    stopping = true
    if (bot && bot.exitCode === null) bot.kill('SIGTERM')
    if (getdown && getdown.exitCode === null) getdown.kill('SIGTERM')
    setTimeout(() => process.exit(code), 1500).unref()
  }

  process.on('SIGINT', () => stop(0))
  process.on('SIGTERM', () => stop(0))

  const env = await prepareGetDown()
  const nextBin = path.join(SERVICE_DIR, 'node_modules', '.bin', 'next')
  getdown = spawn(nextBin, ['start', '--hostname', HOST, '--port', String(PORT)], {
    cwd: SERVICE_DIR,
    env,
    stdio: 'inherit',
    shell: false
  })
  getdown.once('error', error => {
    console.error('[GETDOWN] Gagal start:', error.message)
    stop(1)
  })
  getdown.once('exit', code => {
    if (!stopping) {
      console.error('[GETDOWN] Proses berhenti:', code)
      stop(code || 1)
    }
  })

  await waitForHealth(getdown, env)
  console.log('[DAFZZ] Menjalankan WhatsApp bot...')
  bot = spawn(process.execPath, [
    '--env-file-if-exists=.env',
    '--expose-gc',
    '--max-old-space-size=480',
    'index.js'
  ], {
    cwd: ROOT,
    env: { ...process.env, DAFZZ_GETDOWN_URL: API_BASE },
    stdio: 'inherit',
    shell: false
  })
  bot.once('error', error => {
    console.error('[DAFZZ] Gagal start:', error.message)
    stop(1)
  })
  bot.once('exit', code => stop(code || 0))
}

main().catch(error => {
  console.error('[STARTUP] Gagal menyiapkan GetDown:', error.message)
  console.error('[STARTUP] Pastikan git, python3, dan akses instalasi npm tersedia di container Pterodactyl.')
  process.exit(1)
})
