// ═══════════════════════════════════════════════════════════
// lib/sticker.js • konversi gambar/video <-> stiker + metadata
// ═══════════════════════════════════════════════════════════
import fs from 'fs'
import crypto from 'crypto'
import { execFile } from 'child_process'
import { promisify } from 'util'
import webp from 'node-webpmux'
import config from '../config.js'
import { tmpPath, removeFile } from './myfunc.js'

const run = promisify(execFile)

let ffmpegPath = 'ffmpeg'
try {
  const mod = await import('@ffmpeg-installer/ffmpeg')
  ffmpegPath = (mod.default || mod).path || 'ffmpeg'
} catch {}

async function ffmpeg(args) {
  await run(ffmpegPath, ['-y', '-hide_banner', '-loglevel', 'error', ...args], { timeout: 90000, maxBuffer: 20 * 1024 * 1024 })
}

// ── Metadata (packname / author) ────────────────────────────
export async function addExif(buffer, { packname = config.packname, author = config.author } = {}) {
  const img = new webp.Image()
  await img.load(buffer)
  const json = {
    'sticker-pack-id': crypto.randomBytes(16).toString('hex'),
    'sticker-pack-name': packname,
    'sticker-pack-publisher': author,
    emojis: ['◈']
  }
  const head = Buffer.from([0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00])
  const body = Buffer.from(JSON.stringify(json), 'utf8')
  const exif = Buffer.concat([head, body])
  exif.writeUIntLE(body.length, 14, 4)
  img.exif = exif
  return img.save(null)
}

// ── Gambar → webp (FFmpeg; tanpa native Canvas/Sharp) ───────
export async function imageToWebp(buffer) {
  const input = tmpPath('image')
  const output = tmpPath('webp')
  fs.writeFileSync(input, buffer)
  try {
    await ffmpeg([
      '-i', input,
      '-frames:v', '1',
      '-vf', 'scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000',
      '-c:v', 'libwebp',
      '-lossless', '0',
      '-q:v', '80',
      output
    ])
    return fs.readFileSync(output)
  } finally {
    removeFile(input, output)
  }
}

// ── Video / GIF → webp animasi ──────────────────────────────
export async function videoToWebp(buffer) {
  const input = tmpPath('mp4')
  const output = tmpPath('webp')
  fs.writeFileSync(input, buffer)
  try {
    const attempts = [
      { fps: 12, size: 320, q: 45 },
      { fps: 8, size: 256, q: 30 }
    ]
    let result
    for (const a of attempts) {
      await ffmpeg([
        '-i', input,
        '-t', '7',
        '-vf', `fps=${a.fps},scale=${a.size}:${a.size}:force_original_aspect_ratio=decrease,format=rgba,pad=${a.size}:${a.size}:(ow-iw)/2:(oh-ih)/2:color=#00000000`,
        '-c:v', 'libwebp',
        '-lossless', '0',
        '-q:v', String(a.q),
        '-compression_level', '6',
        '-loop', '0',
        '-an',
        output
      ])
      result = fs.readFileSync(output)
      if (result.length <= 1000 * 1000) break // batas stiker animasi ±1MB
    }
    return result
  } finally {
    removeFile(input, output)
  }
}

export async function isAnimatedWebp(buffer) {
  try {
    const img = new webp.Image()
    await img.load(buffer)
    return !!img.hasAnim
  } catch {
    return false
  }
}

/** kind: 'image' | 'video' | 'sticker' */
export async function createSticker(buffer, kind, meta) {
  let out
  if (kind === 'video') out = await videoToWebp(buffer)
  else if (kind === 'sticker') out = buffer
  else out = await imageToWebp(buffer)
  return addExif(out, meta)
}

// ── Stiker → gambar / video ─────────────────────────────────
export async function webpToPng(buffer) {
  const input = tmpPath('webp')
  const output = tmpPath('png')
  fs.writeFileSync(input, buffer)
  try {
    await ffmpeg(['-i', input, '-frames:v', '1', output])
    return fs.readFileSync(output)
  } finally {
    removeFile(input, output)
  }
}

export async function webpToMp4(buffer) {
  const input = tmpPath('webp')
  const output = tmpPath('mp4')
  fs.writeFileSync(input, buffer)
  try {
    await ffmpeg([
      '-i', input,
      '-movflags', 'faststart',
      '-pix_fmt', 'yuv420p',
      '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2',
      output
    ])
    return fs.readFileSync(output)
  } finally {
    removeFile(input, output)
  }
}
