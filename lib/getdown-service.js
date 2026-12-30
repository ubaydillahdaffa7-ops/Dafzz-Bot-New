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

const exists = file => access(file).then(() => true, () => false)

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: options.cwd || ROOT,
      env: options.env || process.env,
      stdio: 'inherit',
      shell: false
    })
    child.once('error', reject)
    child.once('exit', code => code === 0
      ? resolve()
      : reject(new Error(`${command} keluar dengan kode ${code ?? 'unknown'}`)))
  })
}

async function prepareGetDown() {
  await mkdir(path.dirname(SERVICE_DIR), { recursive: true })
  if (!await exists(path.join(SERVICE_DIR, 'package.json'))) {
    console.log('[GETDOWN] Mengambil source resmi Livvux/GetDown...')
    await run('git', ['clone', '--depth', '1', 'https://github.com/Livvux/getdown.git', SERVICE_DIR])
  }

  if (!await exists(path.join(SERVICE_DIR, 'node_modules', 'next'))) {
    console.log('[GETDOWN] Memasang dependency...')
    await run('npx', ['--yes', 'pnpm@12.9.1', 'install', '--frozen-lockfile'], { cwd: SERVICE_DIR })
  }

  if (!await exists(YT_DLP_BIN)) {
    console.log('[GETDOWN] Menyiapkan Python virtualenv dan yt-dlp...')
    await run('python3', ['-m', 'venv', VENV_DIR])
    await run(path.join(VENV_DIR, 'bin', 'python'), ['-m', 'pip', 'install', '--upgrade', 'yt-dlp'], { cwd: SERVICE_DIR })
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

async function waitForHealth(child) {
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

export async function startGetDownService() {
  const env = await prepareGetDown()
  const nextBin = path.join(SERVICE_DIR, 'node_modules', '.bin', 'next')
  const child = spawn(nextBin, ['start', '--hostname', HOST, '--port', String(PORT)], {
    cwd: SERVICE_DIR,
    env,
    stdio: 'inherit',
    shell: false
  })

  child.once('error', error => {
    console.error('[GETDOWN] Gagal start:', error.message)
    process.exit(1)
  })
  child.once('exit', code => {
    if (!process.exitCode) {
      console.error('[GETDOWN] Proses berhenti:', code)
      process.exit(1)
    }
  })

  try {
    await waitForHealth(child)
  } catch (error) {
    child.kill('SIGTERM')
    throw error
  }

  process.once('exit', () => {
    if (child.exitCode === null) child.kill('SIGTERM')
  })
  process.env.DAFZZ_GETDOWN_URL = API_BASE
  return API_BASE
}
