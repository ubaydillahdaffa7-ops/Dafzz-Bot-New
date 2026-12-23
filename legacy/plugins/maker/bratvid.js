// DAFZZ BOT
'use strict'
/*
 * Plugin : bratvid — stiker brat ANIMASI (video, bukan gambar diam).
 * Pakai  : .bratvid <teks> -pink -blur=1   (alias: .bratgif, .bratgif2, .bgif)
 * Sumber : diambil dari DAFZZ BOT__7_.zip (plugins/maker/bratgif2.js), dirapikan —
 *          lib/config diganti global.botName/global.ownerName, gate premium
 *          dibuat OPSIONAL (hanya aktif kalau ctx.isPremium ada nilainya).
 * Ketergantungan: @napi-rs/canvas, ffmpeg di PATH (atau paket ffmpeg-static /
 *          @ffmpeg-installer/ffmpeg terpasang).
 * Catatan: proses berat (render video lalu encode ulang ke webp) — tiap chat
 *          dibatasi satu proses jalan sekaligus lewat flag `busy`.
 */
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas')
const fs = require('fs')
const path = require('path')
const os = require('os')
const { spawn, spawnSync } = require('child_process')

const CACHE = path.join(os.tmpdir(), 'brat-cache')
const EMOJI_DIR = path.join(CACHE, 'emoji-cache')
const FONT = path.join(CACHE, 'impact.ttf')
const FONT_URL = 'https://cdn.jsdelivr.net/gh/Napoleon-Fibonacci/assets@main/font/impact.ttf'
const EMOJI_URL = process.env.EMOJI_URL || 'https://cdn.jsdelivr.net/npm/emoji-datasource-apple@16.0.0/img/apple/64/{code}.png'

const THEMES = {
  black: ['#000000', '#ffffff'], white: ['#ffffff', '#000000'], green: ['#8ace00', '#000000'],
  pink: ['#ffb6d9', '#000000'], blue: ['#87ceeb', '#000000'], sky: ['#87ceeb', '#000000'],
  cyan: ['#7fdbff', '#000000'], red: ['#ff5252', '#ffffff'], maroon: ['#800000', '#ffffff'],
  orange: ['#ffa500', '#000000'], yellow: ['#ffe66d', '#000000'], purple: ['#b19cd9', '#000000'],
  violet: ['#8a2be2', '#ffffff'], lavender: ['#e6e6fa', '#000000'], mint: ['#a8e6cf', '#000000'],
  teal: ['#008080', '#ffffff'], navy: ['#001f3f', '#ffffff'], olive: ['#808000', '#ffffff'],
  gray: ['#cccccc', '#000000'], grey: ['#cccccc', '#000000'], brown: ['#8b6f47', '#ffffff'],
  peach: ['#ffdab9', '#000000'], coral: ['#ff7f50', '#000000']
}
const FLAGS = new RegExp(`-{1,2}(${Object.keys(THEMES).join('|')}|blur=\\d)\\b`, 'gi')
const SHEEN = [[0, 0], [0.1, 0.35], [0.25, 0.95], [0.38, 0.35], [0.45, 0.05], [0.52, 0.05], [0.6, 0.35], [0.75, 0.95], [0.88, 0.35], [1, 0]]
const SIZE = 1000, PAD = 70, BOX = 860, WIDTH = 780, GAP = 15

const busyPerChat = new Set() // kunci per-chat, bukan global — chat lain tetap bisa pakai bareng

async function download(url, file) {
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) })
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()))
}

async function emojiImage(emoji) {
  fs.mkdirSync(EMOJI_DIR, { recursive: true })
  const code = Array.from(emoji, (c) => c.codePointAt(0).toString(16).padStart(4, '0')).join('-')
  for (const name of new Set([code, code.replaceAll('-fe0f', '')])) {
    const file = path.join(EMOJI_DIR, `${name}.png`)
    try {
      if (!fs.existsSync(file)) await download(EMOJI_URL.replace('{code}', name), file)
      return await loadImage(file)
    } catch {}
  }
  return null
}

function runs(word) {
  const out = []
  for (const { segment } of new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(word)) {
    const em = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20E3/u.test(segment)
    const last = out[out.length - 1]
    if (em || !last || last.em) out.push({ s: segment, em })
    else last.s += segment
  }
  return out
}

function layout(ctx, text) {
  const words = text.split(' ').map(runs)
  const widths = (fs_) => words.map((w) => {
    ctx.font = `${fs_}px Impact`
    return w.reduce((n, r) => n + (r.em ? fs_ : ctx.measureText(r.s).width), 0)
  })
  const space = (fs_) => { ctx.font = `${fs_}px Impact`; return ctx.measureText(' ').width }
  const wrap = (list, fs_) => {
    const sp = space(fs_), lines = [[]]
    let used = 0
    list.forEach((width, i) => {
      const line = lines[lines.length - 1]
      if (line.length && used + sp + width > WIDTH) { lines.push([i]); used = width }
      else { used = line.length ? used + sp + width : width; line.push(i) }
    })
    return lines
  }

  let lo = 10, hi = 700, size = 10
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    const w = widths(mid)
    if (Math.max(...w) <= WIDTH && wrap(w, mid).length * (mid + GAP) - GAP <= WIDTH) { size = mid; lo = mid + 1 }
    else hi = mid - 1
  }

  const w = widths(size), lines = wrap(w, size), sp = space(size), placed = []
  let y = PAD + (BOX - (lines.length * (size + GAP) - GAP)) / 2
  lines.forEach((line, i) => {
    const gap = i < lines.length - 1 && line.length > 1 ? (WIDTH - line.reduce((n, k) => n + w[k], 0)) / (line.length - 1) : sp
    let x = 110
    for (const k of line) { placed.push({ runs: words[k], w: w[k], x, y }); x += w[k] + gap }
    y += size + GAP
  })
  return { size, words: placed }
}

function drawFrame({ size, words }, emojis, { theme, blur }, { pose, sheen }) {
  const [bg, fg] = THEMES[theme] || THEMES.white
  const canvas = createCanvas(SIZE, SIZE)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, SIZE, SIZE)
  ctx.beginPath()
  ctx.rect(PAD, PAD, BOX, BOX)
  ctx.clip()
  ctx.fillStyle = fg
  ctx.font = `${size}px Impact`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  if (blur > 0) ctx.filter = `blur(${blur}px)`

  words.forEach((word, i) => {
    const { on, scale, alpha } = pose(i)
    if (!on) return
    const cx = word.x + word.w / 2, cy = word.y + size / 2
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha))
    ctx.setTransform(scale, 0, 0, scale, cx * (1 - scale), cy * (1 - scale))
    let x = word.x
    for (const r of word.runs) {
      const img = r.em && emojis.get(r.s)
      if (img) ctx.drawImage(img, x, word.y, size, size)
      else ctx.fillText(r.s, x, word.y)
      x += r.em ? size : ctx.measureText(r.s).width
    }
  })
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.globalAlpha = 1

  if (sheen > 0 && sheen <= 1) {
    const start = PAD + BOX * (2.8 * sheen - 1)
    const grad = ctx.createLinearGradient(start, start, start + 817, start + 817)
    for (const [stop, a] of SHEEN) grad.addColorStop(stop, `rgba(255,255,255,${a})`)
    ctx.fillStyle = grad
    ctx.fillRect(PAD, PAD, BOX, BOX)
  }
  return canvas
}

const HIDDEN = { on: false, scale: 0, alpha: 0 }
const SHOWN = { on: true, scale: 1, alpha: 1 }

function popIn(frame) {
  if (frame < 0) return HIDDEN
  if (frame >= 28) return SHOWN
  const t = frame / 27, n = t - 1
  return { on: true, scale: 0.2 + 0.8 * (1 + n * n * (2.4 * n + 1.4)), alpha: Math.min(1, 1.8 * t) }
}

function* timeline(count, hold) {
  yield { pose: () => HIDDEN, sheen: 0, repeat: 9 }
  const intro = 5 * (count - 1) + 28
  for (let f = 0; f < intro; f++) yield { pose: (i) => popIn(f - 5 * i), sheen: (f + 1) / intro, repeat: 1 }
  for (let f = 1; f <= 38; f++) yield { pose: () => SHOWN, sheen: f / 38, repeat: 1 }
  yield { pose: () => SHOWN, sheen: 0, repeat: Math.round(60 * hold) }
}

function ffmpegPath() {
  if (!spawnSync('ffmpeg', ['-version']).error) return 'ffmpeg'
  for (const pkg of ['ffmpeg-static', '@ffmpeg-installer/ffmpeg']) {
    try { const p = require(pkg); return p.path || p } catch {}
  }
  throw new Error('ffmpeg tidak ditemukan — install ffmpeg di sistem atau `npm i ffmpeg-static`')
}

function ffmpeg(bin, args) {
  const proc = spawn(bin, args, { stdio: ['pipe', 'ignore', 'pipe'] })
  let log = ''
  proc.stderr.on('data', (d) => { log = (log + d).slice(-300) })
  proc.stdin.on('error', () => {})
  const done = new Promise((resolve, reject) => {
    proc.on('error', reject)
    proc.on('close', (code) => code === 0 ? resolve() : reject(new Error(`ffmpeg gagal (${code}): ${log}`)))
  })
  done.catch(() => {})
  return { stdin: proc.stdin, done }
}

async function render(bin, text, output, opts) {
  fs.mkdirSync(CACHE, { recursive: true })
  if (!fs.existsSync(FONT)) await download(FONT_URL, FONT)
  GlobalFonts.registerFromPath(FONT, 'Impact')

  const plan = layout(createCanvas(SIZE, SIZE).getContext('2d'), text)
  const needed = new Set(plan.words.flatMap((w) => w.runs.filter((r) => r.em).map((r) => r.s)))
  const emojis = new Map(await Promise.all([...needed].map(async (e) => [e, await emojiImage(e)])))

  const video = ffmpeg(bin, ['-y', '-f', 'image2pipe', '-vcodec', 'png', '-framerate', '60', '-i', '-',
    '-vf', 'fps=60,scale=1000:1000', '-c:v', 'libx264', '-preset', 'fast', '-crf', '18',
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', output])
  try {
    for (const frame of timeline(plan.words.length, 1.5)) {
      const png = await drawFrame(plan, emojis, opts, frame).encode('png')
      for (let i = 0; i < frame.repeat; i++) await new Promise((r) => video.stdin.write(png, () => r()))
    }
  } finally {
    video.stdin.end()
  }
  await video.done
}

function addExif(webp, pack, author) {
  if (webp.toString('ascii', 12, 16) !== 'VP8X') return webp
  const json = Buffer.from(JSON.stringify({ 'sticker-pack-id': 'bratvid', 'sticker-pack-name': pack, 'sticker-pack-publisher': author }))
  const head = Buffer.from([0x49, 0x49, 0x2a, 0, 8, 0, 0, 0, 1, 0, 0x41, 0x57, 7, 0, 0, 0, 0, 0, 22, 0, 0, 0])
  head.writeUInt32LE(json.length, 14)
  const exif = Buffer.concat([head, json])
  const chunk = Buffer.alloc(8)
  chunk.write('EXIF')
  chunk.writeUInt32LE(exif.length, 4)
  const out = Buffer.concat([webp, chunk, exif, Buffer.alloc(exif.length % 2)])
  out[20] |= 0x08
  out.writeUInt32LE(out.length - 8, 4)
  return out
}

const help = (p) => `Contoh: ${p}bratvid anjay alok -green

🎨 *Warna* (boleh 1 atau 2 strip):
${Object.keys(THEMES).join(', ')}

💧 *Blur*: -blur=1 s/d -blur=3
📝 Contoh: ${p}bratvid halo dunia -pink -blur=1`

module.exports = {
  name: 'bratvid',
  alias: ['bratgif', 'bratgif2', 'bgif'],
  category: 'maker',
  desc: 'Stiker brat animasi (video, butuh ffmpeg)',

  async run({ m, sock, text, reply, prefix, isPremium }) {
    // Gate premium OPSIONAL: hanya aktif kalau ctx.isPremium benar-benar dikirim
    // oleh handler.js. Hapus blok ini kalau mau fitur ini bebas dipakai semua orang.
    if (typeof isPremium !== 'undefined' && !isPremium) return reply('Fitur ini khusus user premium.')
    if (busyPerChat.has(m.chat)) return reply('✦ Masih ada proses bratvid berjalan di chat ini, tunggu sampai selesai.')

    // Serializer DAFZZ menyediakan m.quoted.text/content, bukan m.quoted.message.
    const quoted = m.quoted
    const input = text || quoted?.text || quoted?.content?.conversation || quoted?.content?.extendedTextMessage?.text || ''
    let theme = 'white', blur = 0
    const clean = input.replace(FLAGS, (_, flag) => {
      const f = flag.toLowerCase()
      if (f.startsWith('blur=')) blur = Math.min(3, Number(f.slice(5)) || 0)
      else theme = f
      return ''
    }).replace(/\s+/g, ' ').trim()

    if (!clean) return reply(help(prefix))
    if (clean.includes('ㅤ')) return reply('✗ Dilarang menggunakan tanda aneh (spasi khusus) dalam teks.')
    if (clean.length > 250) return reply('✗ Maksimal *250* karakter!')

    busyPerChat.add(m.chat)
    let dir
    const react = (e) => sock.sendMessage(m.chat, { react: { text: e, key: m.key } }).catch(() => {})
    try {
      await react('🕒')
      const bin = ffmpegPath()
      dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bratvid-'))
      const mp4 = path.join(dir, 'v.mp4'), webp = path.join(dir, 's.webp')
      await render(bin, clean, mp4, { theme, blur })

      for (const q of [60, 35, 15]) {
        await ffmpeg(bin, ['-y', '-i', mp4, '-vf', 'fps=15,scale=320:320', '-c:v', 'libwebp',
          '-lossless', '0', '-q:v', String(q), '-an', '-loop', '0', '-t', '4', webp]).done
        if (fs.statSync(webp).size <= 1024 * 1024) break
      }
      const stickerBuffer = fs.readFileSync(webp)
      if (stickerBuffer.length < 100 || stickerBuffer.toString('ascii', 0, 4) !== 'RIFF' || stickerBuffer.toString('ascii', 8, 12) !== 'WEBP') {
        throw new Error('Hasil konversi bukan file WebP yang valid.')
      }
      if (stickerBuffer.length > 1024 * 1024) {
        throw new Error('Ukuran stiker masih melebihi batas 1 MB setelah kompresi. Coba teks yang lebih singkat.')
      }
      const name = global.botName || 'Bot'
      // m.raw adalah pesan Baileys asli dan memiliki key.remoteJid; m.msg tidak disediakan serializer.
      await sock.sendMessage(m.chat, { sticker: addExif(stickerBuffer, name, global.ownerName || name) }, { quoted: m.raw || m })
      await react('✅')
    } catch (e) {
      console.error('[bratvid]', e)
      await react('❌')
      await reply(`✗ Terjadi kesalahan saat membuat stiker Brat Video: ${e.message}`)
    } finally {
      busyPerChat.delete(m.chat)
      if (dir) fs.rmSync(dir, { recursive: true, force: true })
    }
  }
}
