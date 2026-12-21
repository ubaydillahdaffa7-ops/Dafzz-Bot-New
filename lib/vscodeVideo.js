// ═══════════════════════════════════════════════════════════
//  DAFZZ BOT • lib/vscodeVideo.js
//  Video lirik gaya editor VS Code (9:16): parser lirik, timeline, renderer canvas, encoder ffmpeg
//  Dipakai oleh plugins/vscode.js  (.vscodelirik)
// ═══════════════════════════════════════════════════════════
import { createCanvas, GlobalFonts } from '@napi-rs/canvas'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const WIDTH = 720
export const HEIGHT = 1280
export const FPS = Number(process.env.VSC_FPS) > 0 ? Number(process.env.VSC_FPS) : 30
export const MAX_DURATION_SEC = 90

// ── Font (dibawa bersama bot, jadi tidak tergantung font server) ──
const FONT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'legacy', 'assets', 'fonts')
for (const [file, fam] of [
  ['DejaVuSansMono.ttf', 'DinoMono'],
  ['DejaVuSansMono-Bold.ttf', 'DinoMono'],
  ['Inter-Regular.ttf', 'DinoUI'],
  ['Inter-Medium.ttf', 'DinoUI'],
  ['Inter-SemiBold.ttf', 'DinoUI'],
  ['Inter-Bold.ttf', 'DinoUI']
]) {
  try {
    const f = path.join(FONT_DIR, file)
    if (fs.existsSync(f)) GlobalFonts.registerFromPath(f, fam)
  } catch {}
}
const MONO = '"DinoMono", "DejaVu Sans Mono", monospace'
const UI = '"DinoUI", "Inter", sans-serif'

// ── Tema ────────────────────────────────────────────────────
const mk = (o) => o
export const THEMES = {
  dark: mk({ name: 'Midnight', bg: '#06070a', win: '#0e1015', title: '#0a0b0f', tab: '#0a0b0f', tabOn: '#0e1015', line: 'rgba(255,255,255,0.07)', num: '#454b59', numOn: '#cdd6e0', accent: '#2f6fed', glowA: '#4f46e5', glowB: '#0ea5b7', band: 'rgba(120,150,255,0.075)', cursor: '#ffffff', ident: ['#ffa657', '#ffd479'], method: '#d2a8ff', fn: '#79c0ff', type: '#56d4c4', string: '#7ee787', number: '#ffd479', keyword: '#ff7b9c', bracket: '#f2cc60', punct: '#a5b0bf', comment: '#5c6573' }),
  onedark: mk({ name: 'One Dark Pro', bg: '#08090c', win: '#21252b', title: '#1b1f23', tab: '#1b1f23', tabOn: '#21252b', line: 'rgba(255,255,255,0.07)', num: '#495162', numOn: '#abb2bf', accent: '#3d7cf0', glowA: '#61afef', glowB: '#c678dd', band: 'rgba(97,175,239,0.09)', cursor: '#528bff', ident: ['#e5c07b', '#d19a66'], method: '#c678dd', fn: '#61afef', type: '#56b6c2', string: '#98c379', number: '#d19a66', keyword: '#c678dd', bracket: '#e5c07b', punct: '#abb2bf', comment: '#5c6370' }),
  dracula: mk({ name: 'Dracula', bg: '#08070d', win: '#282a36', title: '#21222c', tab: '#21222c', tabOn: '#282a36', line: 'rgba(255,255,255,0.08)', num: '#6272a4', numOn: '#f8f8f2', accent: '#8b5cf6', glowA: '#bd93f9', glowB: '#ff79c6', band: 'rgba(189,147,249,0.11)', cursor: '#f8f8f2', ident: ['#ffb86c', '#f1fa8c'], method: '#bd93f9', fn: '#8be9fd', type: '#50fa7b', string: '#f1fa8c', number: '#bd93f9', keyword: '#ff79c6', bracket: '#f1fa8c', punct: '#f8f8f2', comment: '#6272a4' }),
  tokyo: mk({ name: 'Tokyo Night', bg: '#07080d', win: '#1a1b26', title: '#16161e', tab: '#16161e', tabOn: '#1a1b26', line: 'rgba(255,255,255,0.07)', num: '#3b4261', numOn: '#a9b1d6', accent: '#3b6fd8', glowA: '#7aa2f7', glowB: '#bb9af7', band: 'rgba(122,162,247,0.09)', cursor: '#c0caf5', ident: ['#e0af68', '#ff9e64'], method: '#7aa2f7', fn: '#7aa2f7', type: '#2ac3de', string: '#9ece6a', number: '#ff9e64', keyword: '#bb9af7', bracket: '#e0af68', punct: '#89ddff', comment: '#565f89' })
}

const KEYWORDS = new Set(['fn', 'let', 'mut', 'const', 'if', 'else', 'return', 'pub', 'impl', 'struct', 'match', 'for', 'in', 'while', 'loop', 'async', 'await', 'use', 'mod', 'self', 'true', 'false', 'break', 'continue', 'where', 'as', 'dyn', 'move', 'ref', 'static', 'type', 'enum', 'trait'])

// ════════════════ PARSER LIRIK ════════════════
export function parseClockString(raw) {
  const m = /^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?:[.,:](\d{1,3}))?$/.exec(String(raw || '').trim())
  if (!m) return null
  const hrs = m[1] !== undefined ? Number(m[1]) : 0
  const min = Number(m[2])
  const sec = Number(m[3])
  if (sec >= 60 || (m[1] !== undefined && min >= 60)) return null
  const frac = m[4] ? Number(m[4]) / Math.pow(10, m[4].length) : 0
  return hrs * 3600 + min * 60 + sec + frac
}

const CLOCK_CORE = '(?:\\d{1,2}:)?\\d{1,2}:\\d{2}(?:[.,:]\\d{1,3})?'

function cleanLyricText(raw) {
  return String(raw || '')
    .replace(/<\s*(?:\d{1,2}:)?\d{1,2}:\d{2}(?:[.,:]\d{1,3})?\s*>/g, ' ')
    .replace(/\[\s*(?:\d{1,2}:)?\d{1,2}:\d{2}(?:[.,:]\d{1,3})?\s*\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function parseLrcTimestamp(line) {
  const normalized = String(line || '').trim().replace(/^\d+[.)]\s+(?=[\[(]?\d{1,2}:\d{2})/, '')
  const rangeRe = new RegExp(`^[\\[(]\\s*(${CLOCK_CORE})\\s*(?:[\\])]\\s*(?:[-–~]+|-+>)\\s*[\\[(]\\s*|\\s*(?:[-–~]+|-+>)\\s*)(${CLOCK_CORE})\\s*[\\])]\\s*(?:[:|\\-–>]+\\s*)?(.*)$`)
  const bracketRange = rangeRe.exec(normalized)
  if (bracketRange) {
    const start = parseClockString(bracketRange[1])
    const end = parseClockString(bracketRange[2])
    if (start === null || end === null) return null
    return { time: start, endTime: end > start ? end : null, text: cleanLyricText(bracketRange[3]) }
  }
  const plainRangeRe = new RegExp(`^(${CLOCK_CORE})\\s*(?:[-–~]+|-+>)\\s*(${CLOCK_CORE})(?:\\s*[:|\\-–>]+\\s*|\\s+|$)(.*)$`)
  const plainRange = plainRangeRe.exec(normalized)
  if (plainRange) {
    const start = parseClockString(plainRange[1])
    const end = parseClockString(plainRange[2])
    if (start === null || end === null) return null
    return { time: start, endTime: end > start ? end : null, text: cleanLyricText(plainRange[3]) }
  }
  const multiBracketRe = new RegExp(`^((?:[\\[(]\\s*${CLOCK_CORE}\\s*[\\])]\\s*)+)(?:[:|\\-–>]+\\s*)?(.*)$`)
  const multiBracket = multiBracketRe.exec(normalized)
  if (multiBracket) {
    const tagRe = new RegExp(`[\\[(]\\s*(${CLOCK_CORE})\\s*[\\])]`, 'g')
    const tags = [...multiBracket[1].matchAll(tagRe)]
    const start = parseClockString(tags[0]?.[1])
    if (start === null) return null
    let body = multiBracket[2].trim()
    let endTime = null
    const trailingRe = new RegExp(`^(.*?)[\\[(]\\s*(${CLOCK_CORE})\\s*[\\])]\\s*$`)
    const trailing = trailingRe.exec(body)
    if (trailing) {
      const maybeEnd = parseClockString(trailing[2])
      if (maybeEnd !== null && maybeEnd > start) endTime = maybeEnd
      body = trailing[1].trim()
    }
    return { time: start, endTime, text: cleanLyricText(body) }
  }
  const plainMatchRe = new RegExp(`^(${CLOCK_CORE})(?:\\s*[:|\\-–>]+\\s*|\\s+|$)(.*)$`)
  const plainMatch = plainMatchRe.exec(normalized)
  if (plainMatch) {
    const start = parseClockString(plainMatch[1])
    if (start === null) return null
    let body = plainMatch[2].trim()
    let endTime = null
    const trailingRe = new RegExp(`^(.*?)(?:\\s+[\\[(]?(${CLOCK_CORE})[\\])]?)\\s*$`)
    const trailing = trailingRe.exec(body)
    if (trailing && trailing[1].trim()) {
      const maybeEnd = parseClockString(trailing[2])
      if (maybeEnd !== null && maybeEnd > start) {
        endTime = maybeEnd
        body = trailing[1].trim()
      }
    }
    return { time: start, endTime, text: cleanLyricText(body) }
  }
  return null
}

function splitInlineTimestampedSegments(line) {
  const pipeParts = line.split(/\s*\|\s*(?=[\[(]?\d{1,2}:\d{2})/)
  const result = []
  for (const part of pipeParts) {
    const pieces = part
      .split(/(?<=[^\s\-–~>|\]\)])\s+(?=\[\s*(?:\d{1,2}:)?\d{1,2}:\d{2}(?:[.,:]\d{1,3})?\s*\](?!\s*$))/)
      .map((s) => s.trim())
      .filter(Boolean)
    result.push(...pieces)
  }
  return result
}

const CLOCK_ANY = '(?:\\d{1,2}:)?\\d{1,2}:\\d{2}(?:[.,:]\\d{1,3})?'
const YT_RE = /https?:\/\/(?:www\.|m\.|music\.)?(?:youtube\.com|youtu\.be)\/[^\s]+/i
const SPOTIFY_RE = /https?:\/\/open\.spotify\.com\/(?:intl-[a-z]+\/)?track\/[A-Za-z0-9]+(?:\?[^\s]*)?/i

/**
 * Parse input perintah. Dua mode:
 *  - manual : ada baris ber-timestamp ([00:42.50] lirik)  -> parsed.lines terisi
 *  - otomatis: tanpa timestamp (judul lagu / link)         -> parsed.auto = true, parsed.query = teks pencarian
 */
export function parseLyricsInput(rawInput) {
  let cleaned = String(rawInput || '').trim()
  let themeKey = 'dark'
  let gaya = 'baca'
  let startOffset = 0
  let mulaiGiven = false
  let endCut = null
  let spotifyUrl = null
  let youtubeUrl = null

  const themeMatch = cleaned.match(/--theme\s+(dark|onedark|dracula|tokyo)\b/i)
  if (themeMatch) {
    themeKey = themeMatch[1].toLowerCase()
    cleaned = cleaned.replace(themeMatch[0], '').trim()
  }
  // --gaya baca (default: lirik utuh jadi teks string, mudah dibaca) | code (lirik diubah jadi kode) | say | raw
  const gayaMatch = cleaned.match(/--gaya\s+(baca|code|say|raw)\b/i)
  if (gayaMatch) {
    gaya = gayaMatch[1].toLowerCase()
    cleaned = cleaned.replace(gayaMatch[0], '').trim()
  }
  const mulaiMatch = cleaned.match(new RegExp(`--mulai\\s+(${CLOCK_ANY})`, 'i'))
  if (mulaiMatch) {
    startOffset = parseClockString(mulaiMatch[1]) || 0
    mulaiGiven = true
    cleaned = cleaned.replace(mulaiMatch[0], '').trim()
  }
  const sampaiMatch = cleaned.match(new RegExp(`--sampai\\s+(${CLOCK_ANY})`, 'i'))
  if (sampaiMatch) {
    endCut = parseClockString(sampaiMatch[1])
    cleaned = cleaned.replace(sampaiMatch[0], '').trim()
  }
  const spotifyMatch = cleaned.match(SPOTIFY_RE)
  if (spotifyMatch) {
    spotifyUrl = spotifyMatch[0]
    cleaned = cleaned.replace(spotifyMatch[0], '').trim()
  }
  const ytMatch = cleaned.match(YT_RE)
  if (ytMatch) {
    youtubeUrl = ytMatch[0]
    cleaned = cleaned.replace(ytMatch[0], '').trim()
  }

  const base = { theme: THEMES[themeKey] || THEMES.dark, themeKey, gaya, startOffset, mulaiGiven, endCut, spotifyUrl, youtubeUrl, artist: '' }

  // Mode otomatis: tidak ada satu pun timestamp di teks
  if (!new RegExp(CLOCK_ANY).test(cleaned)) {
    const query = cleaned.replace(/\|/g, ' ').replace(/\s+/g, ' ').trim()
    return { ...base, auto: true, query, title: query.slice(0, 42) || 'lyrics', lines: [], invalidLines: [], endMarkers: [] }
  }

  let title = 'lyrics'
  if (cleaned.includes('|')) {
    const idx = cleaned.indexOf('|')
    const maybeTitle = cleaned.slice(0, idx).trim()
    const rest = cleaned.slice(idx + 1).trim()
    const hasTime = /[\[(]?\d{1,2}:\d{2}/.test(maybeTitle)
    if (maybeTitle && !hasTime && maybeTitle.length <= 42 && !maybeTitle.includes('\n') && rest) {
      title = maybeTitle
      cleaned = rest
    }
  }

  const baseLines = cleaned.includes('\n') ? cleaned.split(/\r?\n/) : cleaned.split(/\s*;\s*/)
  const rawLines = baseLines.flatMap((l) => splitInlineTimestampedSegments(l.trim()))
  const parsedLines = []
  const invalidLines = []
  const endMarkers = []
  let pendingStamp = null

  for (const raw of rawLines) {
    const line = raw.trim()
    if (!line) continue
    if (/^\d{1,3}$/.test(line)) continue
    const metaMatch = /^\[(ti|ar|al|by|offset):([^\]]*)\]$/i.exec(line)
    if (metaMatch) {
      if (metaMatch[1].toLowerCase() === 'ti' && title === 'lyrics' && metaMatch[2].trim()) title = metaMatch[2].trim().slice(0, 42)
      if (metaMatch[1].toLowerCase() === 'ar' && metaMatch[2].trim()) base.artist = metaMatch[2].trim().slice(0, 42)
      continue
    }
    const lrc = parseLrcTimestamp(line)
    if (lrc) {
      if (pendingStamp) {
        endMarkers.push(pendingStamp.time)
        pendingStamp = null
      }
      if (lrc.text) parsedLines.push(lrc)
      else pendingStamp = lrc
    } else if (pendingStamp) {
      const body = cleanLyricText(line)
      if (body) parsedLines.push({ time: pendingStamp.time, endTime: pendingStamp.endTime, text: body })
      pendingStamp = null
    } else invalidLines.push(line)
  }
  if (pendingStamp) endMarkers.push(pendingStamp.time)
  parsedLines.sort((a, b) => a.time - b.time)

  return { ...base, auto: false, title, lines: parsedLines, invalidLines, endMarkers }
}

/**
 * Pilih potongan lirik sinkron (dari lrclib) untuk mode otomatis.
 * Tanpa --mulai: mulai dari bagian reff (baris yang berulang), lalu ambil ~maxSec detik.
 */
export function pickWindow(synced, { from = null, to = null, maxSec = 42 } = {}) {
  const lines = (synced || []).filter((l) => l && String(l.text || '').trim())
  if (!lines.length) return { lines: [], after: null }
  const norm = (s) => String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  let startIdx = 0
  if (from !== null) {
    startIdx = lines.findIndex((l) => l.t >= from - 1.5)
    if (startIdx < 0) startIdx = 0
  } else {
    const count = new Map()
    for (const l of lines) count.set(norm(l.text), (count.get(norm(l.text)) || 0) + 1)
    const rep = (i) => (count.get(norm(lines[i].text)) || 0) >= 2
    const first = lines.findIndex((_, i) => i > 3 && rep(i))
    if (first >= 0) {
      startIdx = first
      while (startIdx > 4 && rep(startIdx - 1)) startIdx--
    }
  }
  const t0 = lines[startIdx].t
  const end = to !== null ? to : t0 + maxSec
  const picked = lines.slice(startIdx).filter((l) => l.t < end).slice(0, 40)
  const nextIdx = startIdx + picked.length
  return {
    lines: picked.map((l) => ({ time: l.t, endTime: null, text: String(l.text).trim() })),
    after: lines[nextIdx]?.t ?? null
  }
}

// Samakan timestamp lirik dengan potongan audio (timestamp boleh pakai waktu lagu asli).
export function alignToCut(parsed, hasAudio) {
  if (!hasAudio || !parsed.lines.length) return
  const first = parsed.lines[0].time
  const last = parsed.lines[parsed.lines.length - 1]
  let shift
  let endRel = null
  if (parsed.mulaiGiven && first < parsed.startOffset - 1.5) {
    // lirik sudah ditulis relatif ke potongan (mulai dari 00:00), jangan digeser
    shift = 0
    if (parsed.endCut !== null) endRel = parsed.endCut - parsed.startOffset
  } else {
    const lead = first - 0.8
    shift = Math.max(0, parsed.mulaiGiven ? Math.min(parsed.startOffset, lead) : lead)
    if (parsed.endCut !== null) endRel = parsed.endCut - shift
    for (const l of parsed.lines) {
      l.time -= shift
      if (l.endTime !== null && l.endTime !== undefined) l.endTime -= shift
    }
    parsed.endMarkers = parsed.endMarkers.map((t) => t - shift)
  }
  if (endRel !== null && (last.endTime === null || last.endTime === undefined)) last.endTime = Math.max(endRel, last.time + 3.0)
  parsed.audioStart = shift === 0 && parsed.mulaiGiven ? parsed.startOffset : shift
  parsed.startOffset = parsed.audioStart
  parsed.endCut = null
}

export function buildTimeline(parsed, hasAudio = false) {
  const lines = parsed.lines.slice(0, 40)
  if (!lines.length) return { events: [], totalDuration: 0 }
  const baseOffset = !hasAudio && lines[0].time > 2.0 ? lines[0].time - 0.8 : 0
  const events = []
  for (let i = 0; i < lines.length; i++) {
    const rawStart = Math.max(0.2, lines[i].time - baseOffset)
    const prevEnd = i > 0 ? events[i - 1].start + 0.6 : 0
    const start = Math.max(rawStart, prevEnd)
    let nextStart
    if (i + 1 < lines.length) nextStart = Math.max(start + 0.8, lines[i + 1].time - baseOffset)
    else if (lines[i].endTime && lines[i].endTime - baseOffset > start + 0.8) nextStart = lines[i].endTime - baseOffset
    else {
      const trailingMarker = parsed.endMarkers.find((t) => t - baseOffset > start + 1.0)
      nextStart = trailingMarker ? trailingMarker - baseOffset : start + Math.max(3.5, lines[i].text.length * 0.14 + 1.4)
    }
    const span = lines[i].endTime && lines[i].endTime - baseOffset > start + 0.5 ? Math.min(nextStart - start, lines[i].endTime - baseOffset - start) : nextStart - start
    const charPace = Math.max(1.4, lines[i].text.length * 0.14)
    const maxNatural = Math.max(1.6, lines[i].text.length * 0.25)
    const idealTypeDur = Math.min(maxNatural, Math.max(charPace, span * 0.68))
    const typeDur = Math.min(span * 0.85, idealTypeDur)
    events.push({ text: lines[i].text, start, typeEnd: start + typeDur, end: nextStart })
  }
  const totalDuration = events[events.length - 1].end + 1.0
  return { events, totalDuration }
}

// ════════════════ LIRIK → KODE ════════════════
const snake = (s) => String(s || '').toLowerCase().replace(/['’`]/g, '').replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_+|_+$/g, '') || 'lyrics'
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s)
const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"')

const BACA = [
  (s) => `heart.say("${s}");`,
  (s, n) => `let line_${n} = "${s}";`,
  (s) => `soul.whisper("${s}")?;`,
  (s) => `println!("${s}");`,
  (s) => `voice.sing("${s}").await;`
]

// Mengembalikan { code, a, b }: a..b = rentang karakter lirik (untuk sinkron ketikan dengan nyanyian)
function toCodeLine(lyric, idx, gaya) {
  const raw = String(lyric || '').trim()
  if (gaya === 'raw') return { code: raw, a: 0, b: raw.length }
  if (gaya === 'say') {
    const code = `say("${raw.replace(/"/g, "'")}");`
    return { code, a: 5, b: code.length - 3 }
  }
  if (gaya === 'baca') {
    const code = BACA[idx % BACA.length](esc(raw), idx + 1)
    return { code, a: code.indexOf('"') + 1, b: code.lastIndexOf('"') }
  }
  // gaya "code" (lama): lirik diubah jadi pemanggilan fungsi
  if (/[()]|::|[\p{L}_]\.[\p{L}_]/u.test(raw)) return { code: raw, a: 0, b: raw.length }
  const words = raw.toLowerCase().replace(/['’`]/g, '').replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean)
  let code
  if (!words.length) code = `// ${raw}`
  else {
    const [a, b, c, ...rest] = words
    const p = idx % 4
    if (words.length === 1) code = `${a}();`
    else if (words.length === 2) code = p % 2 ? `${a}(${b});` : `${a}.${b}();`
    else if (words.length === 3) code = p % 2 ? `${cap(a)}::${b}_${c}();` : `${a}.${b}(${c});`
    else {
      const arg = rest.length <= 2 ? rest.join('_') : `"${rest.join(' ')}"`
      if (p === 0) code = `${a}.${b}_${c}(${arg});`
      else if (p === 1) code = `${cap(a)}::${b}_${c}(${arg});`
      else if (p === 2) code = `let ${a} = ${b}_${c}(${arg});`
      else code = `${a}.${b}(${c}).${rest[0]}(${rest.slice(1).join('_')});`
    }
  }
  return { code, a: 0, b: code.length }
}

function tokenizeCode(code, theme, seed = 0) {
  const re = /(\/\/.*)|("(?:[^"\\]|\\.)*"?)|(\d+(?:\.\d+)?)|([\p{L}_][\p{L}\p{N}_]*)|(::|->|=>|>=|<=|==|!=|&&|\|\||\?)|([()[\]{}])|(\s+)|([\s\S])/gu
  const toks = []
  let mm
  while ((mm = re.exec(code))) {
    const kind = mm[1] ? 'comment' : mm[2] ? 'string' : mm[3] ? 'number' : mm[4] ? 'ident' : mm[5] ? 'op' : mm[6] ? 'bracket' : mm[7] ? 'space' : 'punct'
    toks.push({ text: mm[0], kind })
  }
  const sig = (i, dir) => {
    for (let j = i + dir; j >= 0 && j < toks.length; j += dir) if (toks[j].kind !== 'space') return toks[j]
    return null
  }
  let identCount = seed
  const out = []
  toks.forEach((tk, i) => {
    let color = theme.punct
    if (tk.kind === 'comment') color = theme.comment
    else if (tk.kind === 'string') color = theme.string
    else if (tk.kind === 'number') color = theme.number
    else if (tk.kind === 'bracket') color = theme.bracket
    else if (tk.kind === 'op') color = tk.text === '::' || tk.text === '?' ? theme.punct : theme.keyword
    else if (tk.kind === 'ident') {
      const next = sig(i, 1)
      const prev = sig(i, -1)
      if (KEYWORDS.has(tk.text)) color = theme.keyword
      else if (next?.text === '(' || next?.text === '!') color = prev?.text === '.' ? theme.method : theme.fn
      else if (prev?.text === '.') color = theme.method
      else if (next?.text === '::' || /^\p{Lu}/u.test(tk.text)) color = theme.type
      else color = theme.ident[identCount++ % theme.ident.length]
    }
    for (const ch of tk.text) out.push({ c: ch, color })
  })
  return out
}

// ════════════════ RENDERER ════════════════
const clamp01 = (x) => Math.max(0, Math.min(1, x))
const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3)
const lerp = (a, b, k) => a + (b - a) * k

function rr(ctx, x, y, w, h, r) {
  const k = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + k, y)
  ctx.arcTo(x + w, y, x + w, y + h, k)
  ctx.arcTo(x + w, y + h, x, y + h, k)
  ctx.arcTo(x, y + h, x, y, k)
  ctx.arcTo(x, y, x + w, y, k)
  ctx.closePath()
}

function fitText(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text
  let t = text
  while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1)
  return t.trimEnd() + '…'
}

const clock = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`

// Tata letak jendela (px, kanvas 720x1280)
const WIN = { x: 24, y: 96, w: 672, h: 960 }
const TITLE_H = 44
const TAB_H = 40
const CRUMB_H = 30
const STATUS_H = 30
const BODY_TOP = WIN.y + TITLE_H + TAB_H + CRUMB_H
const BODY_BOT = WIN.y + WIN.h - STATUS_H
const BODY_H = BODY_BOT - BODY_TOP
const GUTTER_W = 52
const MM_W = 56
const TEXT_X = WIN.x + GUTTER_W + 14
const TEXT_W = WIN.w - GUTTER_W - MM_W - 14 - 10
const PAD_TOP = 14
const ANCHOR = 0.6
const CARD = { x: 24, y: 1084, w: 672, h: 152 }
const HEADER_N = 4

export function createRenderer({ events, title, artist = '', theme, gaya, totalDuration }) {
  const name = snake(title)
  const ctxBase = createCanvas(WIDTH, HEIGHT)
  const ctx = ctxBase.getContext('2d')

  // ── baris kode logis ──
  const logical = []
  const push = (code, extra = {}) => logical.push({ chars: tokenizeCode(code, theme, extra.seed || 0), a: 0, b: code.length, ...extra })
  push(`// ♫ ${title}${artist ? ` — ${artist}` : ''}`)
  push('use std::feelings::*;')
  push('')
  push(`fn ${name}() -> Feeling {`)
  events.forEach((ev, i) => {
    const { code, a, b } = toCodeLine(ev.text, i, gaya)
    const indent = '    '
    const chars = [...indent.split('').map((c) => ({ c, color: theme.punct })), ...tokenizeCode(code, theme, i)]
    logical.push({ chars, a: a + indent.length, b: b + indent.length, lyric: true })
  })
  push('}')
  const CLOSE = logical.length - 1

  // ── ukuran font: muat sebaris penuh bila bisa, kalau tidak: bungkus (word-wrap) ──
  const longest = Math.max(...logical.map((l) => l.chars.length))
  const fontPx = 24 // besar & enak dibaca di layar HP; baris panjang dibungkus (word-wrap) seperti VS Code
  ctx.font = `bold ${fontPx}px ${MONO}`
  const em = ctx.measureText('0').width / fontPx || 0.602
  const charW = fontPx * em
  const cols = Math.max(20, Math.floor(TEXT_W / charW))
  const LH = Math.round(fontPx * 1.72)
  const font = `bold ${fontPx}px ${MONO}`
  const CONT = 4

  // ── bungkus jadi baris visual ──
  const vrows = []
  logical.forEach((ln, li) => {
    ln.rows = []
    const ch = ln.chars
    if (ch.length <= cols) {
      const r = { line: li, s: 0, e: ch.length, cont: false, runs: runsOf(ch, 0, ch.length), gi: vrows.length }
      ln.rows.push(r)
      vrows.push(r)
      return
    }
    let s = 0
    let first = true
    while (s < ch.length) {
      const cap = first ? cols : cols - CONT
      let e = Math.min(ch.length, s + cap)
      if (e < ch.length) {
        let k = e
        while (k > s + 4 && ch[k - 1].c !== ' ') k--
        if (k > s + 4) e = k
      }
      const r = { line: li, s, e, cont: !first, runs: runsOf(ch, s, e), gi: vrows.length }
      ln.rows.push(r)
      vrows.push(r)
      s = e
      first = false
    }
  })
  function runsOf(ch, s, e) {
    const runs = []
    for (let i = s; i < e; i++) {
      const last = runs[runs.length - 1]
      if (last && last.color === ch[i].color) last.text += ch[i].c
      else runs.push({ text: ch[i].c, color: ch[i].color })
    }
    return runs
  }
  const ROWS = vrows.length

  // ── lapisan statis (jendela, tab, kartu pemutar) ──
  const stat = createCanvas(WIDTH, HEIGHT)
  drawStatic(stat.getContext('2d'))

  function drawStatic(g) {
    // bayangan jendela
    g.save()
    g.shadowColor = 'rgba(0,0,0,0.65)'
    g.shadowBlur = 50
    g.shadowOffsetY = 18
    g.fillStyle = theme.win
    rr(g, WIN.x, WIN.y, WIN.w, WIN.h, 18)
    g.fill()
    g.restore()
    g.save()
    rr(g, WIN.x, WIN.y, WIN.w, WIN.h, 18)
    g.clip()
    // title bar
    g.fillStyle = theme.title
    g.fillRect(WIN.x, WIN.y, WIN.w, TITLE_H)
    ;['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => {
      g.fillStyle = c
      g.beginPath()
      g.arc(WIN.x + 26 + i * 22, WIN.y + TITLE_H / 2, 6.5, 0, Math.PI * 2)
      g.fill()
    })
    g.fillStyle = 'rgba(255,255,255,0.45)'
    g.font = `500 13px ${UI}`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(fitText(g, `${name}.rs — ${name} — Visual Studio Code`, 420), WIN.x + WIN.w / 2, WIN.y + TITLE_H / 2 + 1)
    // tab bar
    const tabY = WIN.y + TITLE_H
    g.fillStyle = theme.tab
    g.fillRect(WIN.x, tabY, WIN.w, TAB_H)
    const tabW = Math.min(250, 40 + name.length * 9.5 + 40)
    g.fillStyle = theme.tabOn
    g.fillRect(WIN.x, tabY, tabW, TAB_H)
    g.fillStyle = theme.accent
    g.fillRect(WIN.x, tabY, tabW, 2)
    g.fillStyle = '#f08d49'
    g.font = `bold 13px ${MONO}`
    g.textAlign = 'left'
    g.fillText('rs', WIN.x + 14, tabY + TAB_H / 2 + 2)
    g.fillStyle = 'rgba(255,255,255,0.88)'
    g.font = `500 14px ${UI}`
    g.fillText(fitText(g, `${name}.rs`, tabW - 70), WIN.x + 38, tabY + TAB_H / 2 + 1)
    g.fillStyle = 'rgba(255,255,255,0.4)'
    g.font = `15px ${MONO}`
    g.fillText('×', WIN.x + tabW - 22, tabY + TAB_H / 2 + 1)
    g.fillStyle = 'rgba(255,255,255,0.32)'
    g.font = `500 14px ${UI}`
    g.fillText('Cargo.toml', WIN.x + tabW + 22, tabY + TAB_H / 2 + 1)
    g.fillStyle = theme.line
    g.fillRect(WIN.x, tabY + TAB_H - 1, WIN.w, 1)
    // breadcrumb + body
    g.fillStyle = theme.win
    g.fillRect(WIN.x, tabY + TAB_H, WIN.w, BODY_BOT - (tabY + TAB_H))
    g.fillStyle = 'rgba(255,255,255,0.4)'
    g.font = `13px ${MONO}`
    g.fillText(fitText(g, `src  ›  ${name}.rs  ›  fn ${name}`, WIN.w - 40), WIN.x + 20, tabY + TAB_H + CRUMB_H / 2 + 1)
    // minimap & gutter separator
    g.fillStyle = 'rgba(0,0,0,0.12)'
    g.fillRect(WIN.x + WIN.w - MM_W, BODY_TOP, MM_W, BODY_H)
    g.fillStyle = theme.line
    g.fillRect(WIN.x + WIN.w - MM_W, BODY_TOP, 1, BODY_H)
    g.restore()
    // kartu pemutar
    g.save()
    g.shadowColor = 'rgba(0,0,0,0.5)'
    g.shadowBlur = 30
    g.shadowOffsetY = 10
    g.fillStyle = 'rgba(255,255,255,0.055)'
    rr(g, CARD.x, CARD.y, CARD.w, CARD.h, 22)
    g.fill()
    g.restore()
    g.strokeStyle = 'rgba(255,255,255,0.09)'
    g.lineWidth = 1
    rr(g, CARD.x + 0.5, CARD.y + 0.5, CARD.w - 1, CARD.h - 1, 22)
    g.stroke()
    // sampul (gradien + not)
    const cg = g.createLinearGradient(CARD.x + 24, CARD.y + 24, CARD.x + 120, CARD.y + 120)
    cg.addColorStop(0, theme.glowA)
    cg.addColorStop(1, theme.glowB)
    g.fillStyle = cg
    rr(g, CARD.x + 24, CARD.y + 24, 88, 88, 18)
    g.fill()
    g.fillStyle = 'rgba(255,255,255,0.92)'
    g.font = `bold 46px ${MONO}`
    g.textAlign = 'center'
    g.fillText('♫', CARD.x + 68, CARD.y + 70)
    g.textAlign = 'left'
    g.fillStyle = 'rgba(255,255,255,0.5)'
    g.font = `600 12px ${UI}`
    g.fillText('NOW PLAYING', CARD.x + 132, CARD.y + 32)
    g.fillStyle = '#ffffff'
    g.font = `bold 27px ${UI}`
    g.fillText(fitText(g, title, 380), CARD.x + 132, CARD.y + 62)
    g.fillStyle = 'rgba(255,255,255,0.6)'
    g.font = `500 18px ${UI}`
    g.fillText(fitText(g, artist || 'DAFZZ BOT • Code Lyrics', 380), CARD.x + 132, CARD.y + 94)
    g.fillStyle = 'rgba(255,255,255,0.14)'
    rr(g, CARD.x + 24, CARD.y + 124, CARD.w - 48, 6, 3)
    g.fill()
    // lencana tema
    g.fillStyle = 'rgba(255,255,255,0.4)'
    g.font = `600 14px ${UI}`
    g.textAlign = 'center'
    g.fillText('D I N O   M D   •   C O D E   L Y R I C S', WIDTH / 2, 52)
    g.textAlign = 'left'
  }

  // lapisan vignette
  const vig = createCanvas(WIDTH, HEIGHT)
  {
    const g = vig.getContext('2d')
    const rad = g.createRadialGradient(WIDTH / 2, HEIGHT * 0.48, HEIGHT * 0.28, WIDTH / 2, HEIGHT / 2, HEIGHT * 0.78)
    rad.addColorStop(0, 'rgba(0,0,0,0)')
    rad.addColorStop(1, 'rgba(0,0,0,0.55)')
    g.fillStyle = rad
    g.fillRect(0, 0, WIDTH, HEIGHT)
  }

  const cam = { y: 0, ready: false }
  const camMin = BODY_H * ANCHOR - 10 + PAD_TOP
  const mmScale = Math.min(3.6, (BODY_H - 24) / Math.max(1, ROWS)) // px minimap per baris visual
  const rowTop = (gi) => gi * LH + PAD_TOP

  // jumlah karakter terketik untuk baris lirik ke-i pada waktu t (3 fase: awalan cepat, lirik mengikuti nyanyian, penutup)
  function typedOf(i, t) {
    const ev = events[i]
    const ln = logical[HEADER_N + i]
    const len = ln.chars.length
    if (t >= ev.typeEnd) return len
    const p = clamp01((t - ev.start) / Math.max(0.01, ev.typeEnd - ev.start))
    const A = Math.min(ln.a, len)
    const B = Math.max(A, Math.min(ln.b, len))
    const P1 = 0.1
    const P2 = 0.94
    let n
    if (p < P1) n = Math.floor((p / P1) * A)
    else if (p < P2) n = A + Math.floor(((p - P1) / (P2 - P1)) * (B - A))
    else n = B + Math.floor(((p - P2) / (1 - P2)) * (len - B))
    return Math.max(1, Math.min(len, n))
  }

  function render(t, dt) {
    // ── status waktu ──
    let curEv = -1
    for (let i = 0; i < events.length; i++) {
      if (t >= events[i].start) curEv = i
      else break
    }
    const curLine = curEv >= 0 ? HEADER_N + curEv : HEADER_N - 1
    const closeVisible = t >= events[events.length - 1].end - 0.5
    const typedN = curEv >= 0 ? typedOf(curEv, t) : logical[HEADER_N - 1].chars.length
    const curLn = logical[curLine]
    let curRow = curLn.rows[curLn.rows.length - 1]
    for (const r of curLn.rows) {
      if (typedN > r.s && typedN <= r.e) {
        curRow = r
        break
      }
    }
    const typing = curEv >= 0 && t < events[curEv].typeEnd

    // ── kamera: ikuti baris aktif dengan halus ──
    const target = Math.max(rowTop(curRow.gi) + LH / 2, camMin)
    if (!cam.ready) {
      cam.y = target
      cam.ready = true
    }
    cam.y += (target - cam.y) * (1 - Math.exp(-dt * 4.2))

    // ── latar ──
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalAlpha = 1
    ctx.fillStyle = theme.bg
    ctx.fillRect(0, 0, WIDTH, HEIGHT)
    const gx = WIDTH * (0.25 + 0.06 * Math.sin(t * 0.4))
    const gy = HEIGHT * (0.2 + 0.04 * Math.cos(t * 0.33))
    let gr = ctx.createRadialGradient(gx, gy, 0, gx, gy, 520)
    gr.addColorStop(0, hexA(theme.glowA, 0.28))
    gr.addColorStop(1, hexA(theme.glowA, 0))
    ctx.fillStyle = gr
    ctx.fillRect(0, 0, WIDTH, HEIGHT)
    const hx = WIDTH * (0.8 + 0.05 * Math.cos(t * 0.37))
    const hy = HEIGHT * (0.82 + 0.04 * Math.sin(t * 0.29))
    gr = ctx.createRadialGradient(hx, hy, 0, hx, hy, 520)
    gr.addColorStop(0, hexA(theme.glowB, 0.24))
    gr.addColorStop(1, hexA(theme.glowB, 0))
    ctx.fillStyle = gr
    ctx.fillRect(0, 0, WIDTH, HEIGHT)

    // ── kamera global: masuk halus + zoom pelan + sedikit melayang ──
    const intro = easeOut(t / 0.9)
    const z = (0.955 + 0.045 * intro) * (1 + 0.035 * clamp01(t / totalDuration)) + 0.004 * Math.sin(t * 0.5)
    ctx.translate(WIDTH / 2 + 3 * Math.sin(t * 0.45), HEIGHT / 2 + 4 * Math.cos(t * 0.38))
    ctx.scale(z, z)
    ctx.translate(-WIDTH / 2, -HEIGHT / 2)
    ctx.globalAlpha = intro
    ctx.drawImage(stat, 0, 0)

    // ── isi editor ──
    ctx.save()
    ctx.beginPath()
    ctx.rect(WIN.x, BODY_TOP, WIN.w - MM_W, BODY_H)
    ctx.clip()
    const oy = BODY_TOP + BODY_H * ANCHOR - cam.y // geser dunia -> layar
    ctx.translate(0, oy)
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'left'
    ctx.font = font

    const visLine = (li) => li <= curLine || (li === CLOSE && closeVisible)
    const reached = (r) => r.line !== curLine || r.s === 0 || typedN > r.s // baris visual yang sudah mulai diketik
    // sorot baris aktif
    for (const r of curLn.rows) {
      if (!reached(r)) continue
      ctx.fillStyle = theme.band
      ctx.fillRect(WIN.x, rowTop(r.gi), WIN.w - MM_W, LH)
      ctx.fillStyle = theme.accent
      ctx.fillRect(WIN.x + GUTTER_W - 1, rowTop(r.gi), 2, LH)
    }
    // nomor baris + penanda git (hijau = baris baru)
    ctx.font = `13px ${MONO}`
    ctx.textAlign = 'right'
    for (let li = 0; li < logical.length; li++) {
      if (!visLine(li)) continue
      const r0 = logical[li].rows[0]
      ctx.fillStyle = li === curLine ? theme.numOn : theme.num
      ctx.fillText(String(li + 1), WIN.x + GUTTER_W - 14, rowTop(r0.gi) + LH / 2 + 1)
      if (li >= HEADER_N - 1) {
        ctx.fillStyle = 'rgba(63,185,80,0.9)'
        const rs = logical[li].rows.filter(reached)
        const last = rs[rs.length - 1]
        ctx.fillRect(WIN.x + GUTTER_W - 6, rowTop(r0.gi) + 2, 3, rowTop(last.gi) + LH - rowTop(r0.gi) - 4)
      }
    }
    ctx.textAlign = 'left'
    ctx.font = font

    // teks (aktif = terang + glow; sekitarnya meredup)
    for (let li = 0; li < logical.length; li++) {
      if (!visLine(li)) continue
      const ln = logical[li]
      const isLyric = li >= HEADER_N && li < CLOSE
      let alpha = 1
      if (li !== curLine) {
        const d = curLine - li
        const sinceNext = curEv >= 0 && li === curLine - 1 && isLyric ? t - events[curEv].start : 9
        alpha = li >= HEADER_N - 1 && li < curLine ? lerp(1, d === 1 ? 0.7 : 0.58, clamp01(sinceNext / 0.45)) : 0.58
        if (!isLyric) alpha = Math.min(alpha, 0.6)
      }
      const typedHere = li === curLine ? typedN : ln.chars.length
      for (const r of ln.rows) {
        if (typedHere <= r.s && li === curLine && r !== ln.rows[0]) continue
        const upto = Math.min(r.e, typedHere) - r.s
        if (upto <= 0 && !(r === ln.rows[0] && ln.chars.length === 0)) continue
        const y = rowTop(r.gi) + LH / 2 + 1
        let col = r.cont ? CONT : 0
        let left = upto
        ctx.globalAlpha = intro * alpha
        for (const run of r.runs) {
          if (left <= 0) break
          const txt = run.text.length <= left ? run.text : run.text.slice(0, left)
          left -= txt.length
          if (li === curLine && txt.trim()) {
            ctx.shadowColor = run.color
            ctx.shadowBlur = 12
          }
          ctx.fillStyle = run.color
          ctx.fillText(txt, TEXT_X + col * charW, y)
          ctx.shadowBlur = 0
          ctx.shadowColor = 'transparent'
          col += txt.length
        }
      }
    }
    ctx.globalAlpha = intro

    // kursor
    const blinkOn = typing || Math.floor(t * 2.2) % 2 === 0
    if (blinkOn) {
      const ccol = (curRow.cont ? CONT : 0) + (typedN - curRow.s)
      ctx.shadowColor = 'rgba(255,255,255,0.9)'
      ctx.shadowBlur = 14
      ctx.fillStyle = theme.cursor
      ctx.fillRect(TEXT_X + ccol * charW + 1, rowTop(curRow.gi) + LH * 0.17, 2.6, LH * 0.66)
      ctx.shadowBlur = 0
      ctx.shadowColor = 'transparent'
    }
    ctx.restore()

    // pudar tepi atas/bawah editor
    ctx.save()
    ctx.globalAlpha = intro
    const scrolled = clamp01((cam.y - camMin) / (LH * 1.5))
    let fg = ctx.createLinearGradient(0, BODY_TOP, 0, BODY_TOP + 70)
    fg.addColorStop(0, hexA(theme.win, scrolled))
    fg.addColorStop(1, hexA(theme.win, 0))
    ctx.fillStyle = fg
    ctx.fillRect(WIN.x, BODY_TOP, WIN.w - MM_W, 70)
    fg = ctx.createLinearGradient(0, BODY_BOT - 90, 0, BODY_BOT)
    fg.addColorStop(0, hexA(theme.win, 0))
    fg.addColorStop(1, hexA(theme.win, 0.95))
    ctx.fillStyle = fg
    ctx.fillRect(WIN.x, BODY_BOT - 90, WIN.w - MM_W, 90)
    ctx.restore()

    // minimap
    ctx.save()
    ctx.globalAlpha = intro
    ctx.beginPath()
    ctx.rect(WIN.x + WIN.w - MM_W, BODY_TOP, MM_W, BODY_H)
    ctx.clip()
    const mmX = WIN.x + WIN.w - MM_W + 8
    for (const r of vrows) {
      if (!visLine(r.line) || !reached(r)) continue
      const w = Math.min(MM_W - 16, Math.max(2, (r.e - r.s) * 1.05))
      const hot = r.line === curLine
      ctx.fillStyle = hexA(r.runs.find((x) => x.text.trim())?.color || theme.punct, hot ? 0.95 : 0.5)
      ctx.fillRect(mmX + (r.cont ? 4 : 0), BODY_TOP + 12 + r.gi * mmScale, w, Math.max(1.6, mmScale * 0.55))
    }
    const vTop = cam.y - BODY_H * ANCHOR - PAD_TOP
    const sy = BODY_TOP + 12 + (vTop / LH) * mmScale
    const sh = (BODY_H / LH) * mmScale
    ctx.fillStyle = 'rgba(255,255,255,0.07)'
    ctx.fillRect(WIN.x + WIN.w - MM_W + 1, Math.max(BODY_TOP, Math.min(BODY_BOT - sh, sy)), MM_W - 1, sh)
    ctx.restore()

    // status bar
    ctx.save()
    ctx.globalAlpha = intro
    rr(ctx, WIN.x, WIN.y, WIN.w, WIN.h, 18)
    ctx.clip()
    ctx.fillStyle = theme.accent
    ctx.fillRect(WIN.x, BODY_BOT, WIN.w, STATUS_H)
    ctx.fillStyle = 'rgba(255,255,255,0.95)'
    ctx.font = `600 12.5px ${UI}`
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'left'
    ctx.fillText('⎇ main', WIN.x + 16, BODY_BOT + STATUS_H / 2 + 1)
    ctx.fillText('⊗ 0   ⚠ 0', WIN.x + 92, BODY_BOT + STATUS_H / 2 + 1)
    ctx.textAlign = 'right'
    ctx.fillText(`Ln ${curLine + 1}, Col ${typedN + 1}     Spaces: 4     UTF-8     Rust     ♫`, WIN.x + WIN.w - 16, BODY_BOT + STATUS_H / 2 + 1)
    ctx.restore()

    // progres + equalizer pada kartu
    ctx.save()
    ctx.globalAlpha = intro
    const prog = clamp01(t / totalDuration)
    const pg = ctx.createLinearGradient(CARD.x + 24, 0, CARD.x + CARD.w - 24, 0)
    pg.addColorStop(0, theme.glowA)
    pg.addColorStop(1, theme.glowB)
    ctx.fillStyle = pg
    rr(ctx, CARD.x + 24, CARD.y + 124, Math.max(6, (CARD.w - 48) * prog), 6, 3)
    ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.arc(CARD.x + 24 + (CARD.w - 48) * prog, CARD.y + 127, 6, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.5)'
    ctx.font = `500 12px ${UI}`
    ctx.textAlign = 'left'
    ctx.fillText(clock(t), CARD.x + 24, CARD.y + 144)
    ctx.textAlign = 'right'
    ctx.fillText(clock(totalDuration), CARD.x + CARD.w - 24, CARD.y + 144)
    for (let i = 0; i < 5; i++) {
      const h = 8 + 26 * Math.abs(Math.sin(t * (3.1 + i * 0.7) + i * 1.3)) * (typing ? 1 : 0.55)
      ctx.fillStyle = hexA(i % 2 ? theme.glowB : theme.glowA, 0.9)
      rr(ctx, CARD.x + CARD.w - 100 + i * 13, CARD.y + 66 - h, 7, h, 3)
      ctx.fill()
    }
    ctx.restore()

    // vignette + fade masuk/keluar
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalAlpha = 1
    ctx.drawImage(vig, 0, 0)
    const fade = Math.min(1, t / 0.5, (totalDuration - t) / 0.8)
    if (fade < 1) {
      ctx.fillStyle = `rgba(0,0,0,${1 - Math.max(0, fade)})`
      ctx.fillRect(0, 0, WIDTH, HEIGHT)
    }
    return ctxBase
  }

  return { render, canvas: ctxBase, info: { fontPx, cols, rows: ROWS, wrapped: longest > cols } }
}

function hexA(hex, a) {
  const h = String(hex).replace('#', '')
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
}

// ════════════════ ENCODE ════════════════
export async function renderVideo({ events, title, artist, theme, gaya, totalDuration, audioPath, outputPath, ffmpegBin = 'ffmpeg', onProgress }) {
  const renderer = createRenderer({ events, title, artist, theme, gaya, totalDuration })
  const totalFrames = Math.max(1, Math.ceil(totalDuration * FPS))
  const dt = 1 / FPS
  const args = [
    '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${WIDTH}x${HEIGHT}`, '-r', String(FPS), '-i', 'pipe:0',
    ...(audioPath ? ['-i', audioPath] : []),
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
    ...(audioPath
      ? ['-af', `afade=t=in:d=0.25,afade=t=out:st=${Math.max(0, totalDuration - 0.9).toFixed(2)}:d=0.8,apad`, '-c:a', 'aac', '-b:a', '160k', '-map', '0:v:0', '-map', '1:a:0']
      : ['-an']),
    '-t', totalDuration.toFixed(2), '-movflags', '+faststart', outputPath
  ]
  await new Promise((resolve, reject) => {
    const ff = spawn(ffmpegBin, args, { stdio: ['pipe', 'ignore', 'pipe'] })
    let errLog = ''
    let failed = false
    ff.stderr.on('data', (c) => {
      errLog += c.toString()
      if (errLog.length > 2500) errLog = errLog.slice(-2500)
    })
    ff.on('error', reject)
    ff.stdin.on('error', () => {}) // ffmpeg berhenti lebih awal: errornya dilaporkan lewat 'close'
    ff.on('close', (code) => {
      if (code === 0) resolve()
      else if (!failed) reject(new Error(`FFmpeg gagal (code ${code}): ${errLog.slice(-400)}`))
    })
    ;(async () => {
      try {
        for (let f = 0; f < totalFrames; f++) {
          const canvas = renderer.render(f / FPS, dt)
          if (!ff.stdin.write(canvas.data())) await new Promise((res) => ff.stdin.once('drain', res))
          if (onProgress && f % 30 === 0) onProgress(f / totalFrames)
        }
        ff.stdin.end()
      } catch (err) {
        failed = true
        ff.kill('SIGKILL')
        reject(err)
      }
    })()
  })
}
