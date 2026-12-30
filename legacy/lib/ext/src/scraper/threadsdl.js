'use strict'

const { spawn } = require('child_process')
const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

const SCRIPT = path.join(__dirname, 'vendor', 'threads_dl.py')
const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp'])
const VIDEO_EXTENSIONS = new Set(['.mp4'])
const MAX_FILE_BYTES = 100 * 1024 * 1024
const MAX_TOTAL_BYTES = 300 * 1024 * 1024
const MAX_MEDIA_ITEMS = 20
const TEMP_ROOT = path.join(process.cwd(), '.tmp', 'dafzz-downloads')

function createTempDirectory(prefix) {
  fs.mkdirSync(TEMP_ROOT, { recursive: true })
  return fs.mkdtempSync(path.join(TEMP_ROOT, prefix))
}

function formatDownloadError(error) {
  if (error?.code === 'ENOSPC' || /ENOSPC|no space left on device/i.test(error?.message || '')) {
    return new Error('Storage sementara server penuh saat mengunduh Threads. File sementara sudah dibersihkan; periksa batas storage atau folder .tmp server.')
  }
  return error
}

function validateThreadsUrl(input) {
  let url
  try { url = new URL(String(input || '').trim()) } catch {
    throw new Error('URL Threads tidak valid.')
  }
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    !/(^|\.)(threads\.com|threads\.net)$/i.test(url.hostname) ||
    !(/\/@[^/]+\/post\/|\/share\/|\/t\//i.test(url.pathname))
  ) {
    throw new Error('Gunakan tautan postingan publik Threads (threads.com / threads.net).')
  }
  return url.href
}

function runProcess(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, options)
    let stdout = ''
    let stderr = ''
    let settled = false
    const timer = setTimeout(() => {
      child.kill('SIGKILL')
      if (!settled) {
        settled = true
        reject(new Error('Proses Threads downloader melewati batas waktu 5 menit.'))
      }
    }, 300000)
    child.stdout?.on('data', chunk => { if (stdout.length < 300000) stdout += chunk.toString() })
    child.stderr?.on('data', chunk => { if (stderr.length < 300000) stderr += chunk.toString() })
    child.once('error', error => {
      clearTimeout(timer)
      if (settled) return
      settled = true
      reject(error)
    })
    child.once('close', code => {
      clearTimeout(timer)
      if (settled) return
      settled = true
      resolve({ code, stdout, stderr })
    })
  })
}

function buildEnvironment() {
  const env = { ...process.env }
  try {
    const ffmpegPath = require('@ffmpeg-installer/ffmpeg').path
    if (ffmpegPath && fs.existsSync(ffmpegPath)) {
      env.PATH = path.dirname(ffmpegPath) + path.delimiter + (env.PATH || '')
    }
  } catch {}
  return env
}

async function runThreadsDownloader(url, directory) {
  const pythonCandidates = [
    process.env.THREADS_DL_PYTHON,
    process.env.PYTHON_BIN,
    'python3',
    'python'
  ].filter(Boolean)
  const args = [SCRIPT, url, '--images', '--output-dir', directory, '--preset', 'medium']
  // Optional authenticated access: set THREADS_COOKIE in the panel environment.
  // Never log or include the cookie value in user-facing errors.
  if (process.env.THREADS_COOKIE?.trim()) {
    args.push('--cookie', process.env.THREADS_COOKIE.trim())
  }
  const env = buildEnvironment()
  let lastError

  for (const python of [...new Set(pythonCandidates)]) {
    try {
      return await runProcess(python, args, { stdio: ['ignore', 'pipe', 'pipe'], env })
    } catch (error) {
      lastError = error
      if (error.code !== 'ENOENT') throw error
    }
  }
  if (lastError?.code === 'ENOENT') {
    throw new Error('Python 3.9+ belum tersedia di server. Pasang Python 3 lalu restart bot.')
  }
  throw lastError || new Error('Python tidak ditemukan.')
}

function collectMedia(directory) {
  const files = fs.readdirSync(directory, { withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => path.join(directory, entry.name))
    .filter(file => {
      const ext = path.extname(file).toLowerCase()
      const name = path.basename(file)
      return (IMAGE_EXTENSIONS.has(ext) || VIDEO_EXTENSIONS.has(ext)) &&
        !name.endsWith('.part') &&
        !name.endsWith('.video.mp4') &&
        !name.endsWith('.audio.mp4')
    })
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))

  if (files.length > MAX_MEDIA_ITEMS) {
    throw new Error('Postingan berisi terlalu banyak media (maksimal 20 item per permintaan).')
  }

  let total = 0
  return files.map(file => {
    const stat = fs.statSync(file)
    if (!stat.size || stat.size > MAX_FILE_BYTES) {
      throw new Error('Ada file media kosong atau melebihi batas 100 MB.')
    }
    total += stat.size
    if (total > MAX_TOTAL_BYTES) throw new Error('Total ukuran media melebihi batas 300 MB.')
    const ext = path.extname(file).toLowerCase()
    return { file, ext, type: VIDEO_EXTENSIONS.has(ext) ? 'video' : 'image', size: stat.size }
  })
}

async function downloadThreads(input) {
  const url = validateThreadsUrl(input)
  if (!fs.existsSync(SCRIPT)) throw new Error('File downloader Threads lokal tidak ditemukan.')
  let directory
  try {
    directory = createTempDirectory('threads-' + crypto.randomBytes(6).toString('hex') + '-')
    const result = await runThreadsDownloader(url, directory)
    const items = collectMedia(directory)
    if (!items.length) {
      const details = (result.stderr || result.stdout || '').trim().split('\n').filter(Boolean).slice(-3).join(' ').slice(0, 280)
      throw new Error(details || 'Tidak ada media publik yang berhasil diambil. Postingan mungkin privat, dihapus, atau sedang dibatasi Threads.')
    }
    return {
      directory,
      items,
      warning: result.code !== 0 ? 'Sebagian media gagal diambil; file yang berhasil tetap dikirim.' : ''
    }
  } catch (error) {
    if (directory) fs.rmSync(directory, { recursive: true, force: true })
    throw formatDownloadError(error)
  }
}

function cleanupThreads(result) {
  if (result?.directory) {
    try { fs.rmSync(result.directory, { recursive: true, force: true, maxRetries: 3, retryDelay: 150 }) } catch {}
  }
}

module.exports = { downloadThreads, cleanupThreads }
