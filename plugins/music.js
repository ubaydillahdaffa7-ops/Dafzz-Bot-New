// ═══════════════════════════════════════════════════════════
// plugins/music.js • .play  .play2  .playcall
//   .play     → cari lagu YouTube, kirim audio MP3
//   .play2    → pemutar HTML ala Spotify (Rich) + lirik sinkron
//   .playcall → putar lagu ke Berbincang Grup (Voice Chat grup)
// ═══════════════════════════════════════════════════════════
import config from '../config.js'
import { box, kv } from '../lib/style.js'
import {
  resolveTrack,
  getLyrics,
  fetchMp3,
  buildEmbeddedAudio,
  coverToDataUri,
  buildPlayerHtml,
  sendRichHtml,
  removeTempFile,
  clock
} from '../lib/music.js'
import { downloadYouTubeAudioFile, convertToMp3 } from '../lib/voipPlayer.js'

const p = () => config.prefix[0]
const MAX_PLAY_SEC = 15 * 60 // batas .play / .play2

const nameOf = (t) => String(t.title || 'lagu').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 80)

function card(title, track, extra = []) {
  return box(title, [
    kv('Judul', track.title),
    kv('Channel', track.author || '-'),
    kv('Durasi', track.durationSec ? clock(track.durationSec) : '-'),
    ...(track.views ? [kv('Dilihat', track.views)] : []),
    ...extra
  ])
}

// Pesan error yang ramah untuk kegagalan unduh/validasi (bukan stack trace)
const friendly = (fn) => async (ctx) => {
  try {
    return await fn(ctx)
  } catch (e) {
    if (e?.name === 'ValidationRejectionError' || e?.reason) return ctx.m.reply(`✕ ${e.message}`)
    throw e
  }
}

async function pickTrack(m, text) {
  const track = await resolveTrack(text)
  if (!track) {
    await m.reply('✕ Lagu tidak ditemukan. Coba judul lain atau kirim link YouTube.')
    return null
  }
  if (track.durationSec > MAX_PLAY_SEC) {
    await m.reply(`✕ Durasi ${clock(track.durationSec)} melebihi batas ${clock(MAX_PLAY_SEC)} untuk fitur ini.`)
    return null
  }
  return track
}

function lyricsText(lyr, max = 3500) {
  if (!lyr) return ''
  const body = lyr.synced?.length ? lyr.synced.map((l) => l.text).filter(Boolean).join('\n') : lyr.plain || ''
  return body.length > max ? `${body.slice(0, max)}\n…` : body
}

// ── Play Call (Voice Chat grup) ─────────────────────────────
// Mesin: lib/call (zapo-js + @zapo-js/voip). Perintah: lihat CALL_COMMANDS.
const CALL_COMMANDS = ['playcall', 'joincall', 'durasi', 'skipcall', 'stopcall', 'playlist', 'libsync', 'setvolume', 'searchcall', 'pickcall', 'historycall', 'addlib', 'dellib', 'dailycall', 'menuplay']

const callRun = (command) => async ({ sock, m, text, isOwner, isAdmin, user }) => {
  const { callCommand } = await import('../lib/call/server.mjs')
  const send = (t) => {
    const lines = String(t || '').split('\n').map((x) => x.trimEnd()).filter((x, i, arr) => x !== '' || (i > 0 && arr[i - 1] !== ''))
    return m.reply(box('Play Call', lines.length ? lines : ['-']))
  }
  return callCommand({ m, sock, command, text, isOwner, isAdmin, isPremium: isOwner || !!user?.premium, send })
}

export default [
  // ── .play ────────────────────────────────────────────────
  {
    name: 'play',
    alias: ['putar', 'lagu'],
    category: 'music',
    desc: 'Cari & kirim lagu dari YouTube (audio)',
    usage: '<judul / link youtube>',
    needsText: true,
    run: friendly(async ({ sock, m, text }) => {
      await m.reply(config.msg.wait)
      const track = await pickTrack(m, text)
      if (!track) return

      await sock.sendMessage(
        m.chat,
        { image: { url: track.thumb }, caption: card('Play', track, [kv('Link', track.url)]) },
        { quoted: m.raw }
      ).catch(() => m.reply(card('Play', track, [kv('Link', track.url)])))

      let dl
      try {
        dl = await fetchMp3(track.url, { maxSec: MAX_PLAY_SEC })
        await sock.sendMessage(
          m.chat,
          {
            audio: { url: dl.mp3Path },
            mimetype: 'audio/mpeg',
            fileName: `${nameOf(track)}.mp3`
          },
          { quoted: m.raw }
        )
      } finally {
        if (dl?.mp3Path) removeTempFile(dl.mp3Path)
      }
    })
  },

  // ── .play2 (Rich HTML ala Spotify + lirik) ───────────────
  {
    name: 'play2',
    alias: ['spotify', 'musicplayer'],
    category: 'music',
    desc: 'Pemutar HTML ala Spotify dengan lirik sinkron',
    usage: '<judul / link youtube>',
    needsText: true,
    run: friendly(async ({ sock, m, text }) => {
      await m.reply(config.msg.wait)
      const track = await pickTrack(m, text)
      if (!track) return

      let info
      try {
        info = await downloadYouTubeAudioFile(track.url)
        const merged = {
          ...track,
          title: track.title && !/^YouTube \(/.test(track.title) ? track.title : info.title,
          author: track.author && track.author !== 'YouTube' ? track.author : info.author,
          durationSec: track.durationSec || info.durationSec
        }

        // Audio + cover ditanam di dalam HTML (Rich WhatsApp tidak bisa memuat link luar)
        const [lyrics, emb, cover] = await Promise.all([
          getLyrics({ title: merged.title, author: merged.author, durationSec: merged.durationSec }).catch(() => null),
          buildEmbeddedAudio(info.filePath, merged.durationSec).catch(() => null),
          coverToDataUri(merged.thumb)
        ])

        // Cadangan: pemutar tidak bisa dibuat → kirim audio biasa + lirik teks
        const fallback = async (why) => {
          await sock.sendMessage(
            m.chat,
            { image: { url: merged.thumb }, caption: card('Play', merged, [kv('Link', merged.url), `◉ ${why}`]) },
            { quoted: m.raw }
          ).catch(() => {})
          let mp3
          try {
            mp3 = await convertToMp3(info.filePath, { bitrate: '128k', maxSec: MAX_PLAY_SEC })
            await sock.sendMessage(
              m.chat,
              { audio: { url: mp3 }, mimetype: 'audio/mpeg', fileName: `${nameOf(merged)}.mp3` },
              { quoted: m.raw }
            )
          } finally {
            if (mp3 && mp3 !== info.filePath) removeTempFile(mp3)
          }
          const body = lyricsText(lyrics)
          if (body) await m.reply(box('Lirik', [body]))
        }

        if (!emb) return await fallback('Audio tidak bisa disiapkan untuk pemutar HTML, dikirim langsung.')

        const html = buildPlayerHtml({
          title: merged.title,
          artist: merged.author,
          cover,
          audioB64: emb.b64,
          audioMime: emb.mime,
          durationSec: merged.durationSec,
          lyrics,
          ytUrl: merged.url,
          brand: config.botName || 'DAFZZ BOT'
        })
        const htmlBytes = Buffer.byteLength(html, 'utf8')
        const payloadDiag = {
          htmlChars: html.length,
          htmlBytes,
          base64Chars: emb.b64.length,
          encodedAudioBytes: emb.bytes,
          base64RoundTripOk: emb.diagnostics?.roundTripOk === true,
          codec: emb.diagnostics?.codec || 'unknown',
          mime: emb.mime
        }
        console.log('[PLAY2_DIAG] html-payload:', JSON.stringify(payloadDiag))
        if (htmlBytes > 1.6 * 1024 * 1024) return await fallback('HTML terlalu besar (' + htmlBytes + ' byte), audio dikirim langsung.')
        try {
          await sendRichHtml(sock, m.chat, html, `${merged.title} • ${config.botName || 'DAFZZ BOT'}`, m.raw)
        } catch (e) {
          return await fallback('Pemutar HTML ditolak WhatsApp, audio dikirim langsung.')
        }
        if (!lyrics) await m.reply('◉ Lirik untuk lagu ini belum ditemukan.')
      } finally {
        if (info?.filePath) removeTempFile(info.filePath)
      }
    })
  },

  // ── Play Call: putar lagu ke Voice Chat grup ─────────────
  ...CALL_COMMANDS.map((name) => ({
    name,
    alias: name === 'playcall' ? ['pc', 'vcplay'] : [],
    category: 'music',
    desc: {
      playcall: 'Putar lagu YouTube ke Voice Chat / call grup',
      joincall: 'Bot masuk ke call grup yang sedang berjalan',
      durasi: 'Lama bot di call chat ini',
      skipcall: 'Lewati lagu yang diputar di call',
      stopcall: 'Bot keluar dari call (butuh kode)',
      playlist: 'Lagu yang diputar + antrean call',
      libsync: 'Sinkron playlist bawaan call (owner)',
      setvolume: 'Atur volume lagu di call',
      searchcall: 'Cari lagu untuk call, lalu pilih',
      pickcall: 'Pilih hasil .searchcall',
      historycall: '10 lagu terakhir di call',
      addlib: 'Tambah lagu ke playlist bawaan call (owner)',
      dellib: 'Lihat / hapus playlist bawaan call (owner)',
      dailycall: 'Playlist harian call (owner)',
      menuplay: 'Menu lengkap fitur Play Call'
    }[name],
    usage: name === 'playcall' ? '<judul / link yt>' : '',
    group: ['joincall'].includes(name),
    run: callRun(name)
  })),

  // ── .paircall (owner): perangkat tambahan untuk Play Call ────
  {
    name: 'paircall',
    alias: ['pasangcall'],
    category: 'music',
    desc: 'Tautkan sesi Play Call sebagai perangkat tambahan pada nomor bot yang sama (sekali saja)',
    usage: '',
    owner: true,
    run: async ({ sock, m }) => {
      const { pairMain, callStatus } = await import('../lib/call/server.mjs')
      try {
        // Nomor harus berasal dari socket utama DAFZZ. Argumen dan config nomor lain
        // sengaja tidak dipakai agar sesi Play Call selalu tertaut ke akun yang sama.
        const botNum = String(sock.user?.id || '').split(':')[0].split('@')[0].replace(/\D/g, '')
        if (!/^\d{8,16}$/.test(botNum)) {
          return m.reply(box('Pair Call', ['Identitas nomor bot utama belum terbaca. Pastikan koneksi WhatsApp DAFZZ sudah online.']))
        }
        await m.reply('◉ Menyiapkan perangkat tertaut Play Call pada nomor bot utama...')
        const code = await pairMain(botNum)
        if (!code) return m.reply(box('Akun Call', ['Perangkat tambahan Play Call sudah terpasang dan online.']))
        await m.reply(String(code)).catch(() => {})
        return m.reply(box('Kode Pairing Play Call', [
          kv('Kode', code),
          'Gunakan WhatsApp Business dengan nomor bot DAFZZ yang sama.',
          'Buka Perangkat tertaut > Tautkan perangkat > Tautkan dengan nomor telepon.',
          'Masukkan kode di atas. Ini menambahkan perangkat Play Call, bukan mengganti sesi utama.',
          'Setelah tersambung, mulai call grup lalu kirim .joincall.'
        ]))
      } catch (e) {
        const st = callStatus()
        return m.reply(box('Gagal Membuat Kode', [String(e?.message || e).slice(0, 200), st.missing ? 'Paket call belum terpasang. Restart bot agar npm install jalan.' : ''].filter(Boolean)))
      }
    }
  }
]
