// ═══════════════════════════════════════════════════════════
//  DAFZZ BOT • lib/music.js
//  Pencarian YouTube • Lirik (sinkron) • Unggah audio • Pemutar HTML ala Spotify
//  Dipakai oleh .play, .play2 dan .playcall
// ═══════════════════════════════════════════════════════════
import fs from 'node:fs'
import Jimp from 'jimp'
import { execFile } from 'node:child_process'
import path from 'node:path'
import { createRequire } from 'node:module'
import {
  extractYouTubeVideoId,
  downloadYouTubeAudioFile,
  convertToMp3,
  getFfmpegBin,
  removeTempFile
} from './voipPlayer.js'

const require = createRequire(import.meta.url)
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36'

// ── Util ────────────────────────────────────────────────────
export const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

const safeUrl = (u) => (/^https?:\/\/[^\s"'<>]+$/i.test(String(u || '')) || /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(String(u || '')) ? String(u) : '')

export const clock = (sec) => {
  const s = Math.max(0, Math.floor(Number(sec) || 0))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

const parseClock = (txt) => {
  const t = String(txt || '').trim()
  if (/^\d+(:\d+)+$/.test(t)) return t.split(':').map(Number).reduce((a, n) => a * 60 + n, 0)
  // label aksesibilitas: "3 minutes, 7 seconds" / "3 menit, 7 detik" / "1 hour, 2 minutes"
  let sec = 0
  const g = (re) => { const m = t.match(re); return m ? parseInt(m[1], 10) : 0 }
  sec += g(/(\d+)\s*(?:hours?|jam)/i) * 3600
  sec += g(/(\d+)\s*(?:minutes?|menit)/i) * 60
  sec += g(/(\d+)\s*(?:seconds?|detik)/i)
  return sec
}

async function http(url, { method = 'GET', headers = {}, body, timeout = 15000 } = {}) {
  const res = await fetch(url, {
    method,
    headers: { 'User-Agent': UA, ...headers },
    body,
    signal: AbortSignal.timeout(timeout)
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res
}

// ── Pencarian YouTube ───────────────────────────────────────
const textOf = (node) => node?.simpleText || node?.runs?.map((r) => r.text).join('') || ''

function collectVideos(root, out = []) {
  if (!root || typeof root !== 'object') return out
  if (Array.isArray(root)) {
    for (const x of root) collectVideos(x, out)
    return out
  }
  if (root.videoRenderer?.videoId) {
    const v = root.videoRenderer
    const lengthText = textOf(v.lengthText)
    // lewati siaran langsung (tanpa durasi)
    if (lengthText) {
      out.push({
        id: v.videoId,
        title: textOf(v.title),
        author: textOf(v.ownerText) || textOf(v.longBylineText),
        durationText: lengthText,
        durationSec: parseClock(lengthText),
        views: textOf(v.viewCountText),
        published: textOf(v.publishedTimeText),
        thumb: `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`,
        url: `https://www.youtube.com/watch?v=${v.videoId}`
      })
    }
  }
  for (const k of Object.keys(root)) {
    if (k === 'videoRenderer') continue
    collectVideos(root[k], out)
  }
  return out
}

export function parseSearchData(data) {
  const seen = new Set()
  return collectVideos(data).filter((v) => (seen.has(v.id) ? false : seen.add(v.id)))
}

export async function ytSearch(query, limit = 8) {
  const q = String(query || '').trim()
  if (!q) return []
  // 1) InnerTube
  try {
    const res = await http('https://www.youtube.com/youtubei/v1/search?prettyPrint=false', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-YouTube-Client-Name': '1', 'X-YouTube-Client-Version': '2.20250101.00.00' },
      body: JSON.stringify({
        context: { client: { clientName: 'WEB', clientVersion: '2.20250101.00.00', hl: 'id', gl: 'ID' } },
        query: q,
        params: 'EgIQAQ%3D%3D'
      })
    })
    const list = parseSearchData(await res.json())
    if (list.length) return list.slice(0, limit)
  } catch {}
  // 2) Halaman hasil pencarian
  try {
    const res = await http(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&sp=EgIQAQ%253D%253D&hl=id`, {
      headers: { 'Accept-Language': 'id-ID,id;q=0.9' }
    })
    const html = await res.text()
    const m = html.match(/var ytInitialData\s*=\s*(\{.+?\});\s*<\/script>/s) || html.match(/ytInitialData"\]\s*=\s*(\{.+?\});/s)
    if (m) {
      const list = parseSearchData(JSON.parse(m[1]))
      if (list.length) return list.slice(0, limit)
    }
  } catch {}
  return []
}

/** Terima link YouTube atau kata kunci -> info video terpilih. */
export async function resolveTrack(input) {
  const parsed = extractYouTubeVideoId(input)
  if (parsed) {
    let meta = null
    try {
      const r = await http(`https://www.youtube.com/oembed?url=${encodeURIComponent(parsed.canonicalUrl)}&format=json`, { timeout: 8000 })
      meta = await r.json()
    } catch {}
    return {
      id: parsed.videoId,
      url: parsed.canonicalUrl,
      title: meta?.title || `YouTube (${parsed.videoId})`,
      author: meta?.author_name || 'YouTube',
      thumb: `https://i.ytimg.com/vi/${parsed.videoId}/hqdefault.jpg`,
      durationSec: 0,
      durationText: '',
      views: '',
      published: ''
    }
  }
  const list = await ytSearch(input, 6)
  // utamakan hasil yang durasinya wajar untuk satu lagu (<= 12 menit)
  return list.find((v) => v.durationSec > 0 && v.durationSec <= 720) || list[0] || null
}

// ── Lirik ───────────────────────────────────────────────────
const NOISE =
  /\s*[\(\[\{][^\)\]\}]*(official|video|lyrics?|lirik|audio|mv|m\/v|hd|4k|clip|visuali[sz]er|live|remaster|cover|karaoke|full album|music)[^\)\]\}]*[\)\]\}]/gi

export function guessArtistTitle(title, author) {
  let t = String(title || '').replace(NOISE, '').replace(/\s+/g, ' ').trim()
  t = t.replace(/\s*[|｜].*$/, '').replace(/\s+(official|lyrics?|lirik)\b.*$/i, '').trim()
  const a = String(author || '').replace(/\s*-\s*topic$/i, '').replace(/\s*(vevo|official|music|channel|records?)\s*$/i, '').trim()
  const sep = t.match(/^(.{1,60}?)\s+[-–—]\s+(.+)$/)
  if (sep) return { artist: sep[1].trim(), track: sep[2].replace(/\s*\(.*$/, '').trim() }
  return { artist: a, track: t }
}

export function parseLrc(lrc) {
  const lines = []
  for (const raw of String(lrc || '').split(/\r?\n/)) {
    const stamps = [...raw.matchAll(/\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g)]
    if (!stamps.length) continue
    const text = raw.replace(/\[[^\]]*\]/g, '').trim()
    for (const s of stamps) {
      const frac = s[3] ? parseInt(s[3].padEnd(3, '0').slice(0, 3), 10) / 1000 : 0
      lines.push({ t: parseInt(s[1], 10) * 60 + parseInt(s[2], 10) + frac, text })
    }
  }
  return lines.sort((a, b) => a.t - b.t)
}

const lrc = async (url) => (await http(url, { headers: { 'Lrclib-Client': 'DAFZZ BOT' }, timeout: 12000 })).json()

function pickBest(list, durationSec) {
  const arr = (Array.isArray(list) ? list : []).filter((x) => x && (x.syncedLyrics || x.plainLyrics))
  if (!arr.length) return null
  const score = (x) =>
    (x.syncedLyrics ? 0 : 1000) + (durationSec && x.duration ? Math.abs(Number(x.duration) - durationSec) : 50)
  return arr.sort((a, b) => score(a) - score(b))[0]
}

/**
 * Cari lirik. Prioritas lirik sinkron (LRC) dari lrclib.net, cadangan lirik biasa.
 * Hasil: { synced: [{t,text}], plain, source } atau null.
 */
export async function getLyrics({ title, author, durationSec = 0 }) {
  const { artist, track } = guessArtistTitle(title, author)
  if (!track) return null
  const dur = Math.round(durationSec) || 0
  const make = (x, source) => ({
    synced: x.syncedLyrics ? parseLrc(x.syncedLyrics) : [],
    plain: x.plainLyrics || String(x.syncedLyrics || '').replace(/\[[^\]]*\]\s*/g, ''),
    source,
    artist: x.artistName || artist,
    track: x.trackName || track
  })

  const attempts = []
  if (artist) {
    attempts.push(async () => {
      const q = new URLSearchParams({ artist_name: artist, track_name: track })
      if (dur) q.set('duration', String(dur))
      const r = await lrc(`https://lrclib.net/api/get?${q}`)
      return r?.syncedLyrics || r?.plainLyrics ? r : null
    })
    attempts.push(async () => pickBest(await lrc(`https://lrclib.net/api/search?${new URLSearchParams({ artist_name: artist, track_name: track })}`), dur))
  }
  attempts.push(async () => pickBest(await lrc(`https://lrclib.net/api/search?${new URLSearchParams({ q: `${artist} ${track}`.trim() })}`), dur))
  attempts.push(async () => pickBest(await lrc(`https://lrclib.net/api/search?${new URLSearchParams({ q: track })}`), dur))

  for (const fn of attempts) {
    try {
      const hit = await fn()
      if (hit) return make(hit, 'lrclib')
    } catch {}
  }
  // cadangan: lirik polos
  if (artist) {
    try {
      const r = await (await http(`https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(track)}`, { timeout: 12000 })).json()
      if (r?.lyrics) return { synced: [], plain: String(r.lyrics).trim(), source: 'lyrics.ovh', artist, track }
    } catch {}
  }
  return null
}

// ── Unggah audio (untuk pemutar HTML) ───────────────────────
export async function uploadAudio(filePath) {
  const { upload } = require('../legacy/lib/uploader.js')
  const buffer = await fs.promises.readFile(filePath)
  const url = await upload(buffer, { filename: path.basename(filePath), mime: 'audio/mpeg' })
  if (!/^https?:\/\//i.test(String(url || ''))) throw new Error('Unggah audio gagal')
  return String(url)
}


// ── Audio & cover untuk pemutar HTML ────────────────────────
// Tampilan Rich WhatsApp TIDAK bisa memuat audio/gambar dari link luar, jadi keduanya
// ditanam langsung (base64) di dalam HTML.
const EMBED_MAX_BYTES = 650 * 1024 // kecil = pesan rich pasti terkirim (WhatsApp membuang pesan rich yang terlalu besar)

function runFfmpeg(args, timeout = 120000) {
  return new Promise((resolve, reject) => {
    execFile(getFfmpegBin(), args, { timeout, maxBuffer: 8 * 1024 * 1024 }, (err) => (err ? reject(err) : resolve()))
  })
}

function audioSignature(buffer) {
  if (buffer.length >= 4 && buffer.subarray(0, 4).toString('ascii') === 'OggS') return 'ogg'
  if (buffer.length >= 3 && buffer.subarray(0, 3).toString('ascii') === 'ID3') return 'mp3-id3'
  for (let i = 0; i < Math.min(buffer.length - 1, 4096); i++) {
    if (buffer[i] === 0xff && (buffer[i + 1] & 0xe0) === 0xe0) return 'mp3-frame'
  }
  return 'unknown'
}

async function probeAudio(filePath) {
  return new Promise((resolve) => {
    execFile(getFfmpegBin(), ['-hide_banner', '-i', filePath, '-f', 'null', '-'], {
      timeout: 15000,
      maxBuffer: 2 * 1024 * 1024
    }, (error, stdout = '', stderr = '') => {
      const report = String(stderr || stdout || error?.message || '')
      const match = report.match(/Audio:\s*([^,\s]+)/i)
      const duration = report.match(/Duration:\s*(\d{2}:\d{2}:\d{2}(?:\.\d+)?)/i)
      resolve({ codec: match?.[1] || 'unknown', duration: duration?.[1] || '', probeOk: Boolean(match) })
    })
  })
}

/** Kompres audio dan validasi codec, signature, MIME serta Base64 round-trip. */
export async function buildEmbeddedAudio(inputPath, durationSec = 0) {
  const dur = Math.max(30, Number(durationSec) || 240)
  let kbps = Math.floor((EMBED_MAX_BYTES * 8) / dur / 1000)
  kbps = Math.max(10, Math.min(16, kbps))
  const tries = [
    { ext: 'mp3', mime: 'audio/mpeg', expectedCodec: 'mp3', k: Math.max(16, Math.min(32, kbps)), a: ['-c:a', 'libmp3lame', '-ar', '22050'] },
    { ext: 'mp3', mime: 'audio/mpeg', expectedCodec: 'mp3', k: 16, a: ['-c:a', 'libmp3lame', '-ar', '16000'] },
    { ext: 'ogg', mime: 'audio/ogg', expectedCodec: 'opus', k: kbps, a: ['-c:a', 'libopus', '-application', 'audio', '-ar', '16000'] },
    { ext: 'ogg', mime: 'audio/ogg', expectedCodec: 'opus', k: 10, a: ['-c:a', 'libopus', '-application', 'audio', '-ar', '16000'] }
  ]
  let lastErr
  for (const t of tries) {
    const out = inputPath.replace(/\.[^.]+$/, '') + `-emb${t.k}.${t.ext}`
    try {
      await runFfmpeg(['-y', '-i', inputPath, '-vn', '-map_metadata', '-1', ...t.a, '-b:a', `${t.k}k`, '-ac', '1', out])
      const buf = await fs.promises.readFile(out)
      const stat = await fs.promises.stat(out)
      const signature = audioSignature(buf)
      const probe = await probeAudio(out)
      const mimeMatches = t.expectedCodec === 'mp3'
        ? signature.startsWith('mp3') && probe.codec === 'mp3'
        : signature === 'ogg' && probe.codec === 'opus'
      if (!stat.isFile() || !buf.length || !mimeMatches) {
        throw new Error(`Validasi format gagal: ext=${t.ext}, signature=${signature}, codec=${probe.codec}`)
      }

      const base64 = buf.toString('base64')
      const urlSafe = base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
      const normalized = urlSafe.replace(/-/g, '+').replace(/_/g, '/')
      const padded = normalized + '='.repeat((4 - normalized.length % 4) % 4)
      const decoded = Buffer.from(padded, 'base64')
      const roundTripOk = decoded.length === buf.length && decoded.equals(buf)
      if (!roundTripOk) throw new Error('Validasi Base64 gagal: hasil decode berbeda dari file audio')
      if (buf.length > EMBED_MAX_BYTES) throw new Error(`Audio melebihi batas embed ${EMBED_MAX_BYTES} byte (aktual ${buf.length})`)

      const diagnostics = {
        inputBytes: (await fs.promises.stat(inputPath)).size,
        outputBytes: stat.size,
        signature,
        codec: probe.codec,
        probeDuration: probe.duration,
        mime: t.mime,
        mimeMatches,
        base64Chars: urlSafe.length,
        decodedBytes: decoded.length,
        roundTripOk,
        embedLimitBytes: EMBED_MAX_BYTES
      }
      console.log('[PLAY2_DIAG]', JSON.stringify(diagnostics))
      return { b64: urlSafe, mime: t.mime, bytes: buf.length, diagnostics }
    } catch (e) {
      lastErr = e
      console.warn('[PLAY2_DIAG] encode-attempt-failed:', e?.message || String(e))
    } finally {
      fs.promises.unlink(out).catch(() => {})
    }
  }
  throw lastErr || new Error('Gagal menyiapkan audio pemutar')
}

/** Ambil cover, kecilkan, jadikan data URI. Gagal → '' (pemutar tetap jalan tanpa cover). */
export async function coverToDataUri(url) {
  try {
    if (!url) return ''
    const r = await fetch(url, { signal: AbortSignal.timeout(12000) })
    if (!r.ok) return ''
    let buf = Buffer.from(await r.arrayBuffer())
    try {
      const image = await Jimp.read(buf)
      buf = await image.cover(300, 300).quality(55).getBufferAsync(Jimp.MIME_JPEG)
    } catch {
      if (buf.length > 150 * 1024) return ''
    }
    return `data:image/jpeg;base64,${buf.toString('base64')}`
  } catch {
    return ''
  }
}

/** Unduh + konversi MP3. Mengembalikan { info, mp3Path } — pemanggil menghapus mp3Path setelah dikirim. */
export async function fetchMp3(rawUrl, { maxSec = 0, bitrate = '128k' } = {}) {
  const info = await downloadYouTubeAudioFile(rawUrl)
  const actualDuration = Number(info.durationSec) || 0
  if (maxSec > 0 && actualDuration > maxSec) {
    removeTempFile(info.filePath)
    const error = new Error(`Durasi lagu ${clock(actualDuration)} melebihi batas ${clock(maxSec)} untuk fitur ini.`)
    error.reason = 'duration_exceeded'
    throw error
  }

  let mp3Path

  try {
    mp3Path = await convertToMp3(info.filePath, { bitrate, maxSec })
    const stat = await fs.promises.stat(mp3Path)
    if (!stat.isFile() || stat.size <= 0) {
      throw new Error('File audio hasil unduhan kosong atau tidak valid.')
    }

    // Jika FFmpeg tidak tersedia dan sumber sudah MP3, convertToMp3()
    // mengembalikan path sumber. Jangan hapus file yang akan dikirim ke WhatsApp.
    if (mp3Path !== info.filePath) removeTempFile(info.filePath)

    return { info, mp3Path, sizeBytes: stat.size }
  } catch (error) {
    // Bersihkan file sementara saat konversi/stat gagal agar tidak menumpuk.
    if (mp3Path && mp3Path !== info.filePath) removeTempFile(mp3Path)
    removeTempFile(info.filePath)
    throw error
  }
}

export { removeTempFile }

// ── Pemutar HTML ala Spotify ────────────────────────────────
export function buildPlayerHtml({ title, artist, cover, audioUrl = '', audioB64 = '', audioMime = 'audio/ogg', durationSec = 0, lyrics = null, ytUrl = '', brand = 'DAFZZ BOT' }) {
  const data = {
    synced: lyrics?.synced?.length ? lyrics.synced : [],
    plain: lyrics?.synced?.length ? '' : String(lyrics?.plain || '').slice(0, 6000),
    duration: Number(durationSec) || 0
  }
  const json = JSON.stringify(data).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, '')
  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<meta name="theme-color" content="#121212">
<title>${esc(brand)} Player</title>
<style>
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
html,body{width:100%;height:100%;overflow:hidden;background:#121212;color:#fff;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif}
.app{position:relative;height:100svh;min-height:560px;display:flex;flex-direction:column;overflow:hidden;background:#121212}
:root{--ac:#1ed760;--ac2:#7c5cff}
.bg{position:absolute;inset:-60px;background:center/cover no-repeat;filter:blur(64px) saturate(1.8);opacity:.7;transform:scale(1.25);animation:drift 14s ease-in-out infinite alternate}
@keyframes drift{0%{transform:scale(1.25) translate(-2%,-1%)}100%{transform:scale(1.4) translate(3%,2%)}}
.orb{position:absolute;border-radius:50%;filter:blur(70px);opacity:.35;pointer-events:none;animation:float 11s ease-in-out infinite alternate}
.o1{width:240px;height:240px;background:var(--ac);top:-60px;right:-70px}
.o2{width:220px;height:220px;background:var(--ac2);bottom:120px;left:-90px;animation-delay:-5s}
@keyframes float{0%{transform:translate(0,0) scale(1)}100%{transform:translate(-26px,34px) scale(1.2)}}
.chips{flex:none;display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
.chip{font-size:10px;letter-spacing:.1em;text-transform:uppercase;font-weight:800;padding:4px 10px;border-radius:20px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.14);color:rgba(255,255,255,.88);backdrop-filter:blur(6px)}
.chip.ac{background:var(--ac);border-color:transparent;color:#05140a}
.glow{flex:none;position:relative;display:flex;justify-content:center}
.glow:before{content:"";position:absolute;inset:6% 4% -4%;border-radius:20px;background:var(--ac);filter:blur(38px);opacity:.28;transition:opacity .4s}
.playing .glow:before{opacity:.6;animation:pulse 2.2s ease-in-out infinite}
@keyframes pulse{50%{transform:scale(1.07);opacity:.35}}
.eq{flex:none;display:flex;align-items:flex-end;justify-content:center;gap:3px;height:34px;width:100%}
.eq i{display:block;width:5px;height:4px;border-radius:3px;background:linear-gradient(180deg,var(--ac),var(--ac2));transition:height .12s linear;opacity:.9}
.spin{animation:none}
.shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(18,18,18,.15) 0%,rgba(18,18,18,.78) 55%,#121212 100%)}
.wrap{position:relative;z-index:2;flex:1;display:flex;flex-direction:column;padding:max(14px,env(safe-area-inset-top)) 22px max(18px,env(safe-area-inset-bottom));min-height:0}
.top{display:flex;align-items:center;justify-content:space-between;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:rgba(255,255,255,.72);font-weight:700}
.top b{display:block;font-size:12px;letter-spacing:.06em;color:#fff;margin-top:2px;text-transform:none;font-weight:800}
.top .mid{text-align:center;flex:1;min-width:0}
.badge{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.1);font-size:15px}
.stage{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:12px;padding-top:12px;transition:all .35s ease}
.cover{position:relative;width:min(56vw,230px);aspect-ratio:1/1;border-radius:16px;overflow:hidden;box-shadow:0 24px 64px rgba(0,0,0,.65),0 0 0 1px rgba(255,255,255,.1);background:linear-gradient(135deg,#2a2a35,#14141a);transition:all .4s cubic-bezier(.2,.8,.2,1)}
.cover img{width:100%;height:100%;object-fit:cover;display:block}
.playing .cover{transform:scale(1)}
.paused .cover{transform:scale(.88)}
.meta{flex:none;width:100%;display:flex;align-items:center;justify-content:space-between;gap:12px}
.meta .t{min-width:0}
.meta h1{font-size:20px;font-weight:900;line-height:1.2;letter-spacing:-.2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.meta p{font-size:14px;color:rgba(255,255,255,.66);margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.like{flex:none;width:38px;height:38px;border-radius:50%;border:0;background:transparent;color:var(--ac);font-size:26px;cursor:pointer;line-height:1}
.like.off{color:rgba(255,255,255,.7)}
.lyr{flex:none;width:100%;height:150px;overflow-y:auto;border-radius:18px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.1);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);padding:14px 16px;scroll-behavior:smooth;-webkit-overflow-scrolling:touch;scrollbar-width:none}
.lyr::-webkit-scrollbar{display:none}
.lyr .h{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:rgba(255,255,255,.55);font-weight:800;margin-bottom:8px;display:flex;justify-content:space-between}
.lyr .ln{font-size:20px;line-height:1.35;font-weight:800;color:rgba(255,255,255,.34);padding:5px 0;cursor:pointer;transition:color .25s,transform .25s;transform-origin:left center}
.lyr .ln.on{color:#fff;transform:scale(1.05);text-shadow:0 0 22px var(--ac)}
.lyr .ln.far{filter:blur(.6px);opacity:.6}
.lyr .ln.past{color:rgba(255,255,255,.55)}
.lyr .plain{white-space:pre-wrap;font-size:16px;line-height:1.6;font-weight:600;color:rgba(255,255,255,.88)}
.lyr .none{color:rgba(255,255,255,.55);font-size:14px;padding:8px 0}
.big .stage{gap:10px;justify-content:flex-start}
.big .cover{width:64px;border-radius:6px;box-shadow:none;position:absolute;left:0;top:0;opacity:0;pointer-events:none}
.big .lyr{height:46svh;flex:1}
.big .eq,.big .chips,.big .glow{display:none}
.big .lyr .ln{font-size:26px}
.bar{padding-top:6px}
.seek{width:100%;-webkit-appearance:none;appearance:none;height:4px;border-radius:2px;outline:none;background:linear-gradient(to right,var(--ac) var(--p,0%),rgba(255,255,255,.25) var(--p,0%));cursor:pointer}
.seek::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:14px;height:14px;border-radius:50%;background:#fff;border:0;box-shadow:0 0 10px var(--ac)}
.seek::-moz-range-thumb{width:12px;height:12px;border-radius:50%;background:#fff;border:0}
.times{display:flex;justify-content:space-between;font-size:11px;color:rgba(255,255,255,.62);margin-top:6px;font-variant-numeric:tabular-nums}
.ctrl{display:flex;align-items:center;justify-content:space-between;padding:6px 6px 0}
.ctrl button{border:0;background:transparent;color:#fff;cursor:pointer;display:grid;place-items:center;font-weight:800}
.ctrl .s{width:42px;height:42px;font-size:15px;opacity:.85;border-radius:50%}
.ctrl .s.act{color:var(--ac);opacity:1}
.ctrl .s:active{transform:scale(.9)}
.ctrl .pp{width:70px;height:70px;border-radius:50%;background:linear-gradient(135deg,#fff,#e8e8ef);color:#000;font-size:26px;box-shadow:0 8px 30px rgba(0,0,0,.5),0 0 0 6px rgba(255,255,255,.12)}
.playing .pp{box-shadow:0 8px 30px rgba(0,0,0,.5),0 0 0 6px color-mix(in srgb,var(--ac) 35%,transparent)}
.ctrl .pp:active{transform:scale(.94)}
.foot{display:flex;align-items:center;justify-content:space-between;margin-top:10px;font-size:12px;color:rgba(255,255,255,.62)}
.foot button,.foot a{border:0;background:rgba(255,255,255,.1);color:#fff;font-size:12px;font-weight:700;border-radius:18px;padding:8px 14px;cursor:pointer;text-decoration:none}
.err{display:none;margin-top:8px;font-size:12px;color:#ff8a8a;text-align:center}
@media(max-height:640px){.cover{width:min(56vw,220px)}.lyr{height:110px}.meta h1{font-size:18px}.ctrl .pp{width:58px;height:58px}}
</style>
</head>
<body>
<div class="app paused" id="app">
  <div class="bg" style="background-image:url('${safeUrl(cover)}')"></div>
  <div class="orb o1"></div><div class="orb o2"></div>
  <div class="shade"></div>
  <div class="wrap">
    <div class="top">
      <div class="badge">&#8964;</div>
      <div class="mid">Sedang diputar dari<b>${esc(brand)}</b></div>
      <div class="badge">&#8943;</div>
    </div>
    <div class="stage" id="stage">
      <div class="glow"><div class="cover"><img id="cimg" src="${safeUrl(cover)}" alt="" onerror="this.style.display='none'"></div></div>
      <div class="chips"><span class="chip ac" id="st">Siap</span>${durationSec ? `<span class="chip">${clock(durationSec)}</span>` : ''}<span class="chip">${lyrics?.synced?.length ? 'Lirik sinkron' : (lyrics?.plain ? 'Lirik' : 'Tanpa lirik')}</span><span class="chip">MP3</span></div>
      <div class="meta">
        <div class="t"><h1>${esc(title)}</h1><p>${esc(artist)}</p></div>
        <button class="like" id="like" aria-label="Suka">&#9829;</button>
      </div>
      <div class="eq" id="eq"></div>
      <div class="lyr" id="lyr"><div class="h"><span>Lirik</span><span id="expand" style="cursor:pointer">Perbesar</span></div><div id="lines"></div></div>
    </div>
    <div class="bar">
      <input class="seek" id="seek" type="range" min="0" max="1000" value="0" aria-label="Posisi lagu">
      <div class="times"><span id="cur">0:00</span><span id="dur">${clock(durationSec)}</span></div>
      <div class="ctrl">
        <button class="s" id="rep" aria-label="Ulangi">&#8635;</button>
        <button class="s" id="back" aria-label="Mundur 10 detik">-10</button>
        <button class="pp" id="pp" aria-label="Putar">&#9654;</button>
        <button class="s" id="fwd" aria-label="Maju 10 detik">+10</button>
        <button class="s" id="mute" aria-label="Suara">&#9835;</button>
      </div>
      <div class="foot"><span>${esc(brand)} &bull; Musik</span>${ytUrl ? `<a href="${esc(safeUrl(ytUrl))}" target="_blank" rel="noopener noreferrer">YouTube</a>` : ''}<button id="spd">1x</button>${audioUrl ? `<a href="${esc(safeUrl(audioUrl))}" target="_blank" rel="noopener noreferrer" download>Unduh</a>` : ''}</div>
      <div class="err" id="err">Audio gagal dimuat di tampilan ini.</div>
    </div>
  </div>
  <div id="au-status" class="sr-only" aria-live="polite"></div>
</div>
<script>
(()=>{
'use strict'
const D=${json}
const $=id=>document.getElementById(id)
const app=$('app'),pp=$('pp'),seek=$('seek'),cur=$('cur'),dur=$('dur'),lyr=$('lyr'),lines=$('lines'),err=$('err')
const AB='${audioB64}',AM='${audioMime}'
class WebAudioPlayer{
  constructor(){this._events={};this._src='';this._base64='';this._mime='audio/mpeg';this._loadPromise=null;this._ctx=null;this._buffer=null;this._source=null;this._gain=null;this._paused=true;this._offset=0;this._startedAt=0;this._rate=1;this._loop=false;this._muted=false;this._duration=Number(D.duration)||0;this._ready=0;this._network=0;this._error=null;this._raf=0;this._generation=0}
  addEventListener(type,fn){(this._events[type]||(this._events[type]=[])).push(fn)}
  _emit(type){for(const fn of this._events[type]||[]){try{fn.call(this,{type,target:this})}catch(e){}}}
  get src(){return this._src} set src(v){this._src=String(v||'')}
  get currentSrc(){return this._src}
  get duration(){return this._buffer?this._buffer.duration:this._duration}
  get paused(){return this._paused}
  get loop(){return this._loop} set loop(v){this._loop=!!v;if(this._source)this._source.loop=this._loop}
  get muted(){return this._muted} set muted(v){this._muted=!!v;if(this._gain)this._gain.gain.value=this._muted?0:1}
  get playbackRate(){return this._rate} set playbackRate(v){const now=this.currentTime;this._rate=Math.max(.25,Math.min(4,Number(v)||1));if(!this._paused)this._startedAt=this._ctx.currentTime;this._offset=now;if(this._source)this._source.playbackRate.value=this._rate}
  get networkState(){return this._network}
  get readyState(){return this._ready}
  get error(){return this._error}
  canPlayType(type){return this._ctx&&/audio\/(mpeg|ogg|opus)/i.test(type)?'probably':''}
  get currentTime(){if(!this._paused&&this._ctx)return Math.min(this.duration||0,this._offset+(this._ctx.currentTime-this._startedAt)*this._rate);return this._offset}
  set currentTime(value){const next=Math.max(0,Math.min(this.duration||Number(value)||0,Number(value)||0));const wasPlaying=!this._paused;this._offset=next;if(wasPlaying)this._startSource()}
  _context(){if(this._ctx)return this._ctx;const C=window.AudioContext||window.webkitAudioContext;if(!C)throw new Error('Web Audio API tidak tersedia di WebView ini');this._ctx=new C();return this._ctx}
  async load(){
    this._network=2;this._ready=0;this._error=null;
    try{
      let encoded=this._base64;
      if(!encoded&&this._src){
        const match=this._src.match(/^data:([^;,]+);base64,([\\s\\S]+)$/i);
        if(match){this._mime=match[1];encoded=match[2]}
      }
      if(!encoded)throw new Error('Payload Base64 audio kosong atau format sumber tidak dikenal');
      encoded=encoded.replace(/-/g,'+').replace(/_/g,'/');
      while(encoded.length%4)encoded+='=';
      const raw=atob(encoded);const bytes=new Uint8Array(raw.length);
      for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
      const ctx=this._context();const payload=bytes.buffer;
      const decoded=await new Promise((resolve,reject)=>{let settled=false;const ok=v=>{if(!settled){settled=true;resolve(v)}};const fail=e=>{if(!settled){settled=true;reject(e||new Error('Dekode audio gagal'))}};try{const result=ctx.decodeAudioData(payload,ok,fail);if(result&&typeof result.then==='function')result.then(ok,fail)}catch(e){fail(e)}});
      this._buffer=decoded;this._duration=decoded.duration;this._network=1;this._ready=4;this._offset=0;
      this._emit('loadedmetadata');this._emit('canplay');
      console.info('[PLAY2_MEDIA_DIAG] decoded',{duration:decoded.duration,sampleRate:decoded.sampleRate,channels:decoded.numberOfChannels,bytes:bytes.length,engine:'WebAudio'});
    }catch(e){this._network=3;this._ready=0;this._error={code:4,message:String(e&&e.message||e)};this._emit('error');console.error('[PLAY2_MEDIA_DIAG] decode-failed',{message:this._error.message,userAgent:navigator.userAgent})}
  }
  _stopSource(){if(this._source){const old=this._source;this._source=null;old.onended=null;try{old.stop(0)}catch(e){}}}
  _startSource(){
    if(!this._buffer||!this._ctx)return;
    this._stopSource();const source=this._ctx.createBufferSource();const gain=this._ctx.createGain();
    source.buffer=this._buffer;source.loop=this._loop;source.playbackRate.value=this._rate;gain.gain.value=this._muted?0:1;
    source.connect(gain);gain.connect(this._ctx.destination);this._source=source;this._gain=gain;this._startedAt=this._ctx.currentTime;this._paused=false;
    const generation=++this._generation;
    source.onended=()=>{if(generation!==this._generation||this._paused||this._loop)return;this._offset=0;this._paused=true;this._source=null;this._emit('ended');this._emit('pause')};
    source.start(0,this._offset);this._emit('play');this._timeLoop();
  }
  _timeLoop(){if(this._raf)cancelAnimationFrame(this._raf);const step=()=>{if(this._paused)return;this._emit('timeupdate');this._raf=requestAnimationFrame(step)};this._raf=requestAnimationFrame(step)}
  async play(){
    if(!this._buffer&&this._loadPromise)await this._loadPromise;
    if(!this._buffer)throw new Error(this._error?.message||'Audio masih diproses atau gagal didekode');
    const ctx=this._context();if(ctx.state==='suspended')await ctx.resume();
    if(!this._paused)return;
    if(this._offset>=this.duration)this._offset=0;
    this._startSource();
  }
  pause(){if(this._paused)return;this._offset=this.currentTime;this._paused=true;this._generation++;this._stopSource();if(this._raf)cancelAnimationFrame(this._raf);this._raf=0;this._emit('pause')}
}
const au=new WebAudioPlayer()
if(AB){try{au._base64=AB;au._mime=AM;au._loadPromise=au.load()}catch(e){err.style.display='block';err.textContent='Audio gagal disiapkan: '+(e.message||e)}}
const fmt=s=>{s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
let rows=[],active=-1,drag=false
if(D.synced.length){
  D.synced.forEach((l,i)=>{const d=document.createElement('div');d.className='ln';d.textContent=l.text||'\\u266A';d.addEventListener('click',()=>{au.currentTime=l.t;play()});lines.appendChild(d);rows.push(d)})
}else if(D.plain){
  const d=document.createElement('div');d.className='plain';d.textContent=D.plain;lines.appendChild(d)
}else{
  const d=document.createElement('div');d.className='none';d.textContent='Lirik untuk lagu ini belum tersedia.';lines.appendChild(d)
}
function setActive(t){
  if(!rows.length)return
  let idx=-1
  for(let i=0;i<D.synced.length;i++){if(D.synced[i].t<=t+0.15)idx=i;else break}
  if(idx===active)return
  active=idx
  rows.forEach((r,i)=>{r.classList.toggle('on',i===idx);r.classList.toggle('past',i<idx);r.classList.toggle('far',Math.abs(i-idx)>2)})
  if(idx>=0){const r=rows[idx];lyr.scrollTo({top:Math.max(0,r.offsetTop-lyr.clientHeight/2+r.clientHeight/2),behavior:'smooth'})}
}
function mediaDiag(reason){
  const e=au.error
  const details={reason,mediaErrorCode:e?.code||0,mediaErrorMessage:e?.message||'',networkState:au.networkState,readyState:au.readyState,canPlayMp3:au.canPlayType('audio/mpeg'),canPlayOgg:au.canPlayType('audio/ogg'),sourcePrefix:String(au.currentSrc||au.src||'').slice(0,24),userAgent:navigator.userAgent}
  console.error('[PLAY2_MEDIA_DIAG]',details)
  err.style.display='block'
  err.textContent='Audio gagal dimuat ('+reason+', mediaError='+(e?.code||0)+', network='+au.networkState+', ready='+au.readyState+'). Coba .play untuk menerima audio biasa.'
}
function play(){const p=au.play();if(p&&p.catch)p.catch(e=>mediaDiag('play-rejected: '+(e?.name||'Error')+' '+(e?.message||'')))}
function sync(){
  const d=au.duration&&isFinite(au.duration)?au.duration:(D.duration||0)
  if(!drag&&d){const v=Math.min(1000,au.currentTime/d*1000);seek.value=v;seek.style.setProperty('--p',(v/10)+'%')}
  cur.textContent=fmt(au.currentTime)
  if(d)dur.textContent=fmt(d)
  setActive(au.currentTime)
}
au.addEventListener('timeupdate',sync)
au.addEventListener('loadedmetadata',sync)
au.addEventListener('play',()=>{st.textContent='Memutar';app.classList.add('playing');app.classList.remove('paused');pp.innerHTML='&#10074;&#10074;';pp.style.fontSize='22px'})
au.addEventListener('pause',()=>{st.textContent='Jeda';app.classList.remove('playing');app.classList.add('paused');pp.innerHTML='&#9654;';pp.style.fontSize='26px'})
au.addEventListener('ended',()=>{if(au.loop)return;au.currentTime=0;active=-1;sync()})
au.addEventListener('error',()=>mediaDiag('media-error'))
au.addEventListener('loadedmetadata',()=>console.info('[PLAY2_MEDIA_DIAG] loadedmetadata',{duration:au.duration,readyState:au.readyState,networkState:au.networkState}))
au.addEventListener('canplay',()=>console.info('[PLAY2_MEDIA_DIAG] canplay',{readyState:au.readyState,networkState:au.networkState}))
pp.addEventListener('click',()=>{if(au.paused)play();else au.pause()})
$('back').addEventListener('click',()=>{au.currentTime=Math.max(0,au.currentTime-10)})
$('fwd').addEventListener('click',()=>{au.currentTime=Math.min((au.duration||D.duration||1e9),au.currentTime+10)})
$('rep').addEventListener('click',e=>{au.loop=!au.loop;e.currentTarget.classList.toggle('act',au.loop)})
$('mute').addEventListener('click',e=>{au.muted=!au.muted;e.currentTarget.style.opacity=au.muted?.35:.85})
$('like').addEventListener('click',e=>e.currentTarget.classList.toggle('off'))
seek.addEventListener('input',()=>{drag=true;const d=au.duration||D.duration||0;seek.style.setProperty('--p',(seek.value/10)+'%');cur.textContent=fmt(seek.value/1000*d)})
seek.addEventListener('change',()=>{const d=au.duration||D.duration||0;if(d)au.currentTime=seek.value/1000*d;drag=false})
$('expand').addEventListener('click',e=>{const on=app.classList.toggle('big');e.currentTarget.textContent=on?'Kecilkan':'Perbesar'})
const st=$('st'),eq=$('eq'),bars=[]
for(let i=0;i<28;i++){const b=document.createElement('i');eq.appendChild(b);bars.push(b)}
let ph=0
function tick(){
  ph+=0.18
  const on=!au.paused
  bars.forEach((b,i)=>{
    const h=on?6+Math.abs(Math.sin(ph+i*0.55)*0.6+Math.sin(ph*1.7+i*1.3)*0.4)*26*(0.55+0.45*Math.sin(i/27*Math.PI)):3
    b.style.height=h+'px'
  })
  requestAnimationFrame(tick)
}
tick()
const speeds=[1,1.25,1.5,0.75];let si=0
$('spd').addEventListener('click',e=>{si=(si+1)%speeds.length;au.playbackRate=speeds[si];e.currentTarget.textContent=speeds[si]+'x'})
try{
  const im=$('cimg');const c=new Image();c.crossOrigin='anonymous'
  c.onload=()=>{try{const k=document.createElement('canvas');k.width=k.height=16;const x=k.getContext('2d');x.drawImage(c,0,0,16,16);const d=x.getImageData(0,0,16,16).data;let best=null,bs=-1;for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b),sat=(mx-mn)/(mx||1),sc=sat*(mx/255);if(sc>bs&&mx>90){bs=sc;best=[r,g,b]}}if(best){const rt=document.documentElement.style;rt.setProperty('--ac','rgb('+best.join(',')+')');rt.setProperty('--ac2','rgb('+best[2]+','+best[0]+','+best[1]+')')}}catch(e){}}
  if(im&&im.src)c.src=im.src
}catch(e){}
document.addEventListener('keydown',e=>{if(e.key===' '){e.preventDefault();pp.click()}})
})()
</script>
</body>
</html>`
}

// ── Kirim HTML melalui AIRich (mekanisme yang dipakai game HTML) ──
const { AIRich } = require('../legacy/lib/MessageBuilder.js')

export async function sendRichHtml(sock, jid, html, title = 'DAFZZ BOT Player', quoted) {
  const aiRich = new AIRich(sock).addSection(
    AIRich.newLayout('Single', {
      __typename: 'GenAIaeacdsnwHtmlPrimitive',
      payload: html,
      trusted_sources: []
    })
  )

  return aiRich.send(jid, quoted ? { quoted } : {})
}
