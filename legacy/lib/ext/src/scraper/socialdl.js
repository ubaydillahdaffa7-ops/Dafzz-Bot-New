'use strict'

const { spawn } = require('child_process')
const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const axios = require('axios')

const BIN = path.join(process.cwd(), 'bin', process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp')
const MAX_BYTES = 100 * 1024 * 1024
const TEMP_ROOT = path.join(process.cwd(), '.tmp', 'dafzz-downloads')

function createTempDirectory(prefix) {
  fs.mkdirSync(TEMP_ROOT, { recursive: true })
  return fs.mkdtempSync(path.join(TEMP_ROOT, prefix))
}

function formatDownloadError(error) {
  if (error?.code === 'ENOSPC' || /ENOSPC|no space left on device/i.test(error?.message || '')) {
    return new Error('Storage sementara server penuh saat mengunduh media. Periksa batas storage atau folder .tmp server.')
  }
  return error
}

function run(bin, args, timeout = 180000) {
  return new Promise((resolve, reject) => {
    let stdout = ''
    let stderr = ''
    const child = spawn(bin, args, { stdio: ['ignore', 'pipe', 'pipe'] })
    const timer = setTimeout(() => {
      child.kill('SIGKILL')
      reject(new Error('Proses downloader melewati batas waktu.'))
    }, timeout)
    child.stdout.on('data', chunk => { if (stdout.length < 2e6) stdout += chunk })
    child.stderr.on('data', chunk => { if (stderr.length < 2e5) stderr += chunk })
    child.once('error', error => {
      clearTimeout(timer)
      reject(new Error(error.code === 'ENOENT' ? 'yt-dlp belum tersedia di server.' : error.message))
    })
    child.once('close', code => {
      clearTimeout(timer)
      if (code !== 0) return reject(new Error((stderr.trim().split('\n').pop() || 'yt-dlp gagal memproses tautan.').slice(0, 240)))
      resolve({ stdout, stderr })
    })
  })
}

async function ensureBinary() {
  for (const candidate of [process.env.YTDLP_BIN, BIN, 'yt-dlp'].filter(Boolean)) {
    if (candidate !== 'yt-dlp' && !fs.existsSync(candidate)) continue
    try {
      await run(candidate, ['--version'], 15000)
      return candidate
    } catch {}
  }
  if (process.env.YTDLP_AUTO_INSTALL === '0') throw new Error('yt-dlp tidak ditemukan dan instalasi otomatis dinonaktifkan.')
  if (process.platform === 'android') throw new Error('Auto-install yt-dlp tidak didukung langsung di Android. Pasang yt-dlp yang kompatibel lalu atur YTDLP_BIN.')
  const asset = process.platform === 'win32' ? 'yt-dlp.exe' : process.platform === 'darwin' ? 'yt-dlp_macos' : process.arch === 'arm64' ? 'yt-dlp_linux_aarch64' : 'yt-dlp_linux'
  const response = await axios.get('https://github.com/yt-dlp/yt-dlp/releases/latest/download/' + asset, {
    responseType: 'arraybuffer', timeout: 180000, maxRedirects: 8
  })
  const buffer = Buffer.from(response.data)
  if (buffer.length < 1000000) throw new Error('Unduhan binary yt-dlp tidak valid.')
  fs.mkdirSync(path.dirname(BIN), { recursive: true })
  const temporary = BIN + '.' + crypto.randomBytes(4).toString('hex') + '.tmp'
  fs.writeFileSync(temporary, buffer)
  fs.chmodSync(temporary, 0o755)
  fs.renameSync(temporary, BIN)
  return BIN
}

const HOSTS = {
  instagram: /(^|\.)instagram\.com$/i,
  tiktok: /(^|\.)(tiktok\.com|vm\.tiktok\.com|vt\.tiktok\.com)$/i,
  twitter: /(^|\.)(x\.com|twitter\.com)$/i,
  youtube: /(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)$/i
}

function validateUrl(input, platform) {
  let url
  try { url = new URL(String(input || '').trim()) } catch { throw new Error('URL tidak valid.') }
  if (url.protocol !== 'https:' || url.username || url.password || !HOSTS[platform]?.test(url.hostname)) {
    throw new Error('Gunakan tautan HTTPS publik dari platform yang sesuai.')
  }
  return url.href
}

async function downloadSocial(input, platform) {
  const url = validateUrl(input, platform)
  const bin = await ensureBinary()
  const id = crypto.randomBytes(8).toString('hex')
  let directory
  try {
    directory = createTempDirectory('social-' + id + '-')
    const output = path.join(directory, '%(id)s.%(ext)s')
    await run(bin, [
      '--no-warnings', '--no-playlist', '--no-part', '--no-simulate',
      '--format', 'best[ext=mp4]/best',
      '--max-filesize', '100M',
      '--write-info-json',
      '--output', output,
      url
    ], 180000)
    const files = fs.readdirSync(directory)
    const infoName = files.find(name => name.endsWith('.info.json'))
    if (!infoName) throw new Error('Metadata media tidak ditemukan.')
    const info = JSON.parse(fs.readFileSync(path.join(directory, infoName), 'utf8'))
    const mediaName = files.find(name => name !== infoName && !name.endsWith('.part'))
    if (!mediaName) throw new Error('File media tidak berhasil dibuat.')
    const file = path.join(directory, mediaName)
    const stat = fs.statSync(file)
    if (!stat.size || stat.size > MAX_BYTES) throw new Error('Ukuran media kosong atau melebihi batas 100 MB.')
    return {
      file, directory,
      title: String(info.title || platform).replace(/[\r\n]+/g, ' ').slice(0, 180),
      uploader: info.uploader || info.channel || info.uploader_id || '',
      ext: path.extname(mediaName).slice(1).toLowerCase()
    }
  } catch (error) {
    if (directory) fs.rmSync(directory, { recursive: true, force: true })
    throw formatDownloadError(error)
  }
}

function cleanup(result) {
  if (result?.directory) {
    try { fs.rmSync(result.directory, { recursive: true, force: true, maxRetries: 3, retryDelay: 150 }) } catch {}
  }
}

module.exports = { downloadSocial, cleanup }
