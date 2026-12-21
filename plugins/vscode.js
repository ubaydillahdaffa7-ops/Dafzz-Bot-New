// ═══════════════════════════════════════════════════════════
// plugins/vscode.js • .vscodelirik
//   Video lirik gaya editor VS Code (9:16) + audio otomatis.
//   Mesin render: lib/vscodeVideo.js
//   Mode OTOMATIS : .vscodelirik <judul lagu / link youtube / link spotify>
//   Mode MANUAL   : .vscodelirik <judul> | lalu baris [00:42.50] lirik ... (+ reply audio / link)
// ═══════════════════════════════════════════════════════════
import fs from 'node:fs'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import config from '../config.js'
import { box, kv } from '../lib/style.js'
import { tmpPath, removeFile } from '../lib/myfunc.js'
import { resolveTrack, getLyrics, fetchMp3 } from '../lib/music.js'
import { getFfmpegBin } from '../lib/voipPlayer.js'
import { parseLyricsInput, pickWindow, alignToCut, buildTimeline, renderVideo, MAX_DURATION_SEC } from '../lib/vscodeVideo.js'

const run = promisify(execFile)
const p = () => config.prefix[0]
const MAX_SONG_SEC = 15 * 60
let busy = false // render berat: satu per satu agar panel tidak tumbang

const usage = () =>
  box('Code Lyric Video', [
    '*Paling gampang (otomatis):*',
    `\`${p()}vscodelirik blinding lights the weeknd\``,
    `\`${p()}vscodelirik https://youtu.be/xxxx\``,
    '_Lirik sinkron + audio dicari otomatis, bagian reff dipilih sendiri (~40 detik)._',
    '',
    '*Manual (lirik sendiri):*',
    `\`${p()}vscodelirik Judul |\``,
    '`[00:42.50] baris 1`',
    '`[00:44.04] baris 2`',
    '_Timestamp pakai waktu lagu asli (copy dari LRC). Audio: reply audio/VN, atau tambah link YouTube / Spotify._',
    '',
    '*Opsional:*',
    '`--theme dark | onedark | dracula | tokyo`',
    '`--gaya baca | code | say | raw` (baca = lirik utuh, default)',
    '`--mulai 00:43 --sampai 01:21` (atur potongan sendiri)'
  ])

const clockStr = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

// Link Spotify -> kata kunci pencarian (judul lagu dari oEmbed Spotify)
async function spotifyQuery(url) {
  try {
    const r = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`, { signal: AbortSignal.timeout(10000) })
    const j = await r.json()
    const t = String(j?.title || '').trim()
    if (t) return t
  } catch {}
  throw new Error('Gagal membaca link Spotify. Kirim judul lagunya atau link YouTube.')
}

// Potong audio: mulai startSec, panjang durSec
async function cutAudio(input, output, startSec, durSec) {
  const args = ['-y']
  if (startSec > 0) args.push('-ss', startSec.toFixed(3))
  args.push('-i', input, '-vn')
  if (durSec > 0) args.push('-t', durSec.toFixed(3))
  args.push('-codec:a', 'libmp3lame', '-b:a', '192k', output)
  await run(getFfmpegBin(), args, { timeout: 120000 })
  const st = await fs.promises.stat(output).catch(() => null)
  if (!st || st.size < 2000) throw new Error(`Hasil potongan kosong. --mulai (${startSec.toFixed(1)}s) kemungkinan melebihi durasi lagu.`)
}

// YouTube (link / kata kunci) -> { mp3Path, track, info }
async function youtubeAudio(urlOrQuery) {
  const track = await resolveTrack(urlOrQuery)
  if (!track) throw new Error('Lagu tidak ditemukan. Coba judul lain atau kirim link YouTube.')
  if (track.durationSec > MAX_SONG_SEC) throw new Error(`Durasi lagu ${clockStr(track.durationSec)} terlalu panjang (maks ${clockStr(MAX_SONG_SEC)}).`)
  const dl = await fetchMp3(track.url, { maxSec: MAX_SONG_SEC, bitrate: '192k' })
  return { mp3Path: dl.mp3Path, track, info: dl.info }
}

export default [
  {
    name: 'vscodelirik',
    alias: ['vslirik', 'vscodelyrics', 'vscvid', 'lirikcode', 'codelirik'],
    category: 'music',
    desc: 'Video lirik gaya VS Code (lirik + audio otomatis, tema, potong lagu)',
    usage: '<judul lagu / link youtube / link spotify>',
    run: async ({ sock, m, text }) => {
      const rawInput = (text || '').trim() || (m.quoted?.text || '').trim()
      if (!rawInput) return m.reply(usage())
      if (busy) return m.reply('◉ Masih ada video lirik yang diproses. Tunggu sampai selesai ya.')

      const parsed = parseLyricsInput(rawInput)
      const files = []
      const tmp = (ext) => {
        const f = tmpPath(ext)
        files.push(f)
        return f
      }
      busy = true
      try {
        let audioPath = null
        let fullAudio = null // audio penuh yang akan dipotong
        let artist = parsed.artist || ''
        let songTitle = parsed.title

        if (parsed.auto) {
          // ── MODE OTOMATIS ──────────────────────────────
          if (!parsed.query && !parsed.youtubeUrl && !parsed.spotifyUrl) return m.reply(usage())
          await m.reply(config.msg.wait)
          const query = parsed.youtubeUrl || (parsed.spotifyUrl ? await spotifyQuery(parsed.spotifyUrl) : parsed.query)
          const yt = await youtubeAudio(query)
          files.push(yt.mp3Path)
          fullAudio = yt.mp3Path
          const dur = yt.track.durationSec || yt.info?.durationSec || 0
          const title = yt.track.title && !/^YouTube \(/.test(yt.track.title) ? yt.track.title : yt.info?.title || yt.track.title
          const author = yt.track.author && yt.track.author !== 'YouTube' ? yt.track.author : yt.info?.author || ''
          const lyr = await getLyrics({ title, author, durationSec: dur }).catch(() => null)
          if (!lyr?.synced?.length) {
            return m.reply(
              box('Lirik Tidak Ditemukan', [
                `Lirik sinkron untuk "${String(title).slice(0, 60)}" belum ada.`,
                'Pakai judul + nama artis yang lebih jelas, atau kirim lirik sendiri:',
                `\`${p()}vscodelirik Judul |\` lalu baris \`[00:42.50] lirik\``
              ])
            )
          }
          const win = pickWindow(lyr.synced, { from: parsed.mulaiGiven ? parsed.startOffset : null, to: parsed.endCut, maxSec: 42 })
          if (!win.lines.length) return m.reply('✕ Tidak ada lirik pada rentang waktu itu.')
          parsed.lines = win.lines
          const last = parsed.lines[parsed.lines.length - 1]
          if (win.after !== null && win.after > last.time) last.endTime = Math.min(win.after, last.time + 8)
          parsed.endMarkers = []
          parsed.mulaiGiven = false
          parsed.startOffset = 0
          parsed.endCut = null
          songTitle = (lyr.track || title).slice(0, 42)
          artist = (lyr.artist || author).slice(0, 42)
        } else {
          // ── MODE MANUAL ────────────────────────────────
          if (!parsed.lines.length || parsed.invalidLines.length > 0) {
            return m.reply(
              box('Setiap Baris Wajib Ada Timestamp', [
                ...(parsed.invalidLines.length ? ['Baris tanpa timestamp:', ...parsed.invalidLines.slice(0, 3).map((l) => `> ${l}`), ''] : []),
                'Contoh:',
                '`[00:00.00] Baris 1`',
                '`[00:04.00] Baris 2`',
                `_Atau cukup kirim judul lagu: \`${p()}vscodelirik judul artis\`_`
              ])
            )
          }
          await m.reply(config.msg.wait)
          const q = m.quoted
          const qKind = q?.isMedia && /^(audio|video)/.test(q.mimetype || '') ? (q.mimetype.startsWith('video') ? 'mp4' : 'ogg') : null
          if (qKind) {
            const buf = await q.download()
            fullAudio = tmp(qKind)
            await fs.promises.writeFile(fullAudio, buf)
          } else if (parsed.youtubeUrl || parsed.spotifyUrl) {
            const query = parsed.youtubeUrl || (await spotifyQuery(parsed.spotifyUrl))
            const yt = await youtubeAudio(query)
            files.push(yt.mp3Path)
            fullAudio = yt.mp3Path
            if (!artist && yt.track.author && yt.track.author !== 'YouTube') artist = yt.track.author.slice(0, 42)
          }
        }

        const hasAudio = !!fullAudio
        alignToCut(parsed, hasAudio)
        const { events, totalDuration } = buildTimeline(parsed, hasAudio)
        if (!events.length || totalDuration <= 0) return m.reply('✕ Gagal menyusun timeline lirik.')
        if (totalDuration > MAX_DURATION_SEC) return m.reply(`✕ Durasi ${totalDuration.toFixed(1)} detik, maksimal ${MAX_DURATION_SEC} detik.`)

        // potong audio sesuai lirik (kalau audio ini bukan sudah berupa potongan)
        let cutDur = null
        if (fullAudio) {
          if (parsed.startOffset > 0 || parsed.auto) {
            audioPath = tmp('mp3')
            cutDur = totalDuration
            await cutAudio(fullAudio, audioPath, parsed.startOffset || 0, cutDur)
          } else audioPath = fullAudio
        }

        const out = tmp('mp4')
        await renderVideo({
          events,
          title: parsed.auto ? songTitle : parsed.title,
          artist,
          theme: parsed.theme,
          gaya: parsed.gaya,
          totalDuration,
          audioPath,
          outputPath: out,
          ffmpegBin: getFfmpegBin()
        })

        const caption = box('Code Lyric Video', [
          kv('Judul', parsed.auto ? songTitle : parsed.title),
          ...(artist ? [kv('Artis', artist)] : []),
          kv('Tema', parsed.theme.name),
          kv('Durasi', `${totalDuration.toFixed(1)} detik${audioPath ? ' (audio aktif)' : ''}`),
          ...(parsed.startOffset ? [kv('Mulai', `${clockStr(parsed.startOffset)} (waktu lagu asli)`)] : [])
        ])
        await sock.sendMessage(m.chat, { video: fs.readFileSync(out), caption, mimetype: 'video/mp4' }, { quoted: m.raw })
      } finally {
        busy = false
        removeFile(...files)
      }
    }
  }
]
