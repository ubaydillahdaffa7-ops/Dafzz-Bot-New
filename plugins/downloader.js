// ═══════════════════════════════════════════════════════════
// plugins/downloader.js • TikTok (video / foto / audio)
// Tambah downloader lain dengan pola yang sama.
// ═══════════════════════════════════════════════════════════
import config from '../config.js'
import { fetchJson, isUrl } from '../lib/myfunc.js'

const p = () => config.prefix[0]

function normalizeTikTokUrl(input) {
  let parsed
  try { parsed = new URL(String(input || '').trim()) } catch { throw new Error('Link TikTok tidak valid.') }
  const host = parsed.hostname.toLowerCase().replace(/^www\./, '')
  if (!['tiktok.com', 'm.tiktok.com', 'vt.tiktok.com', 'vm.tiktok.com'].includes(host) && !host.endsWith('.tiktok.com')) {
    throw new Error('Gunakan tautan dari domain resmi TikTok.')
  }
  if (parsed.protocol !== 'https:') throw new Error('Link TikTok harus menggunakan HTTPS.')
  return parsed.toString()
}

async function tikwm(url) {
  const safeUrl = normalizeTikTokUrl(url);
  const endpoint = new URL("https://download-tktk-video.drummerduck.com/api/extract");
  endpoint.searchParams.set("url", safeUrl);

  const json = await fetchJson(endpoint.toString(), {
    timeout: 45000,
    headers: { Accept: "application/json" }
  });

  if (!json?.ok || !json?.data) {
    const code = json?.error?.code || "PROVIDER_ERROR";
    const message = json?.error?.message || "Provider tidak menemukan media TikTok.";
    throw new Error(`DrummerDuck (${code}): ${message}`);
  }

  const data = json.data;
  const media = Array.isArray(data.media) ? data.media : [];
  const video = media.find(item => item?.type === "video" && Array.isArray(item.variants));
  const audio = media.find(item => item?.type === "audio" && Array.isArray(item.variants));
  const images = media
    .filter(item => item?.type === "image")
    .flatMap(item => (item.variants || []).map(variant => variant?.url).filter(Boolean));

  const variants = video?.variants || [];
  const selected = variants.find(item => /1080|hd/i.test(String(item?.quality || "")) && item?.url)
    || variants.find(item => item?.url)
    || null;
  const audioVariant = audio?.variants?.find(item => item?.url) || null;

  if (!selected && !images.length) {
    throw new Error("DrummerDuck tidak mengembalikan file video/foto yang bisa diunduh.");
  }

  return {
    title: data.text || "",
    sourceUrl: safeUrl,
    quality: selected?.quality || "1080p",
    content_type: images.length ? "photo" : "video",
    duration: video?.durationMs ? Math.round(video.durationMs / 1000) : 0,
    author: {
      nickname: data.author?.name || data.author?.handle || "-",
      unique_id: data.author?.handle || "-"
    },
    digg_count: data.stats?.digg_count ?? 0,
    comment_count: data.stats?.comment_count ?? 0,
    play: selected?.url || null,
    hdplay: selected?.url || null,
    images,
    music: audioVariant?.url || null,
    music_info: { title: audio?.title || data.text || "tiktok" }
  };
}

const abs = (u) => {
  if (typeof u !== 'string' || !u.trim()) return null
  const resolved = new URL(u, 'https://www.tikwm.com/')
  if (resolved.protocol !== 'https:') throw new Error('URL media tidak aman.')
  return resolved.toString()
}

async function fetchTikTokMedia(url, kind = 'video', options = {}) {
  let mediaUrl = abs(url)
  if (kind === 'video' && options.sourceUrl) {
    const downloadEndpoint = new URL('https://download-tktk-video.drummerduck.com/api/download')
    downloadEndpoint.searchParams.set('url', options.sourceUrl)
    downloadEndpoint.searchParams.set('quality', options.quality || '1080p')
    mediaUrl = downloadEndpoint.toString()
  }
  if (!mediaUrl) throw new Error('Tautan media TikTok tidak tersedia.')

  const response = await fetch(mediaUrl, {
    method: 'GET',
    redirect: 'follow',
    headers: {
      'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
      'Accept': kind === 'image' ? 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8' : 'video/*,*/*;q=0.8',
      'Referer': 'https://www.tiktok.com/'
    },
    signal: AbortSignal.timeout(60000)
  })

  if (!response.ok) throw new Error(`CDN TikTok gagal mengirim media (HTTP ${response.status}).`)
  const length = Number(response.headers.get('content-length') || 0)
  if (length > 100 * 1024 * 1024) throw new Error('Ukuran media melebihi batas 100 MB.')

  const buffer = Buffer.from(await response.arrayBuffer())
  if (!buffer.length) throw new Error('File media TikTok kosong.')
  if (buffer.length > 100 * 1024 * 1024) throw new Error('Ukuran media melebihi batas 100 MB.')
  return buffer
}

export default [
  {
    name: 'tiktok',
    alias: ['tt', 'ttdl'],
    category: 'downloader',
    desc: 'Unduh video/foto TikTok tanpa watermark',
    usage: '<link tiktok>',
    needsText: true,
    run: async ({ sock, m, text }) => {
      if (!isUrl(text)) return m.reply('✕ Link tidak valid. Kirim link TikTok yang lengkap.')
      await m.reply(config.msg.wait)

      const d = await tikwm(text)
      const caption = [
        '> ♪ *ᴛɪᴋᴛᴏᴋ ᴅᴏᴡɴʟᴏᴀᴅᴇʀ*',
        '',
        `▸ *Akun* : ${d.author?.nickname || '-'} (@${d.author?.unique_id || '-'})`,
        `▸ *Judul* : ${(d.title || '-').slice(0, 150)}`,
        `▸ *Durasi* : ${d.duration ?? 0} detik`,
        `▸ *Suka* : ${d.digg_count ?? 0} • *Komentar* : ${d.comment_count ?? 0}`
      ].join('\n')

      if (Array.isArray(d.images) && d.images.length) {
        const images = d.images.slice(0, 10).map(abs).filter(Boolean)
        if (!images.length) throw new Error('Tautan foto TikTok tidak tersedia.')
        for (const img of images) {
          const imageBuffer = await fetchTikTokMedia(img, 'image')
          await sock.sendMessage(m.chat, { image: imageBuffer }, { quoted: m.raw })
        }
        await m.reply(caption)
      } else {
        const videoUrl = abs(d.hdplay || d.play)
        if (!videoUrl) throw new Error('Tautan video TikTok tidak tersedia.')
        const videoBuffer = await fetchTikTokMedia(videoUrl, 'video', {
          sourceUrl: d.sourceUrl,
          quality: d.quality
        })
        await sock.sendMessage(m.chat, { video: videoBuffer, caption }, { quoted: m.raw })
      }

      if (d.music && typeof d.music === 'string') {
        await m.reply(`♫ Audio tersedia. Gunakan: ${p()}tiktokmp3 ${text}`)
      }
    }
  },
  {
    name: 'tiktokmp3',
    alias: ['ttmp3', 'ttaudio'],
    category: 'downloader',
    desc: 'Ambil audio dari video TikTok',
    usage: '<link tiktok>',
    needsText: true,
    run: async ({ sock, m, text }) => {
      if (!isUrl(text)) return m.reply('✕ Link tidak valid.')
      await m.reply(config.msg.wait)
      const d = await tikwm(text)
      if (!d.music) throw new Error('Audio tidak tersedia')
      const audioUrl = abs(d.music)
      if (!audioUrl) throw new Error('Tautan audio tidak tersedia.')
      const audioBuffer = await fetchTikTokMedia(audioUrl, 'audio')
      await sock.sendMessage(
        m.chat,
        { audio: audioBuffer, mimetype: 'audio/mpeg', fileName: `${(d.music_info?.title || 'tiktok').slice(0, 60)}.mp3` },
        { quoted: m.raw }
      )
    }
  }
]
