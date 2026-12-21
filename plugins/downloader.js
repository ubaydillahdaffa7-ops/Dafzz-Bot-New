// ═══════════════════════════════════════════════════════════
// plugins/downloader.js • TikTok (video / foto / audio)
// Tambah downloader lain dengan pola yang sama.
// ═══════════════════════════════════════════════════════════
import config from '../config.js'
import { button } from '../lib/button.js'
import { fetchJson, isUrl } from '../lib/myfunc.js'

const p = () => config.prefix[0]

async function tikwm(url) {
  const api = `${config.apis.tikwm}?url=${encodeURIComponent(url)}&hd=1`
  const json = await fetchJson(api, { timeout: 30000 })
  if (json.code !== 0 || !json.data) throw new Error(json.msg || 'Video tidak ditemukan / link tidak valid')
  return json.data
}

const abs = (u) => (u && u.startsWith('/') ? `https://www.tikwm.com${u}` : u)

export default [
  {
    name: 'tiktok',
    alias: ['tt', 'ttdl'],
    category: 'downloader',
    desc: 'Unduh video/foto TikTok tanpa watermark',
    usage: '<link tiktok>',
    needsText: true,
    run: async ({ sock, m, text, sendButtons }) => {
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
        // Slideshow foto
        for (const img of d.images.slice(0, 10)) {
          await sock.sendMessage(m.chat, { image: { url: abs(img) } }, { quoted: m.raw })
        }
        await m.reply(caption)
      } else {
        await sock.sendMessage(m.chat, { video: { url: abs(d.hdplay || d.play) }, caption }, { quoted: m.raw })
      }

      if (d.music) {
        await sendButtons({
          text: '♫ _Mau audionya juga?_',
          buttons: [button.reply('♫ Ambil Audio', `${p()}tiktokmp3 ${text}`)]
        })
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
      await sock.sendMessage(
        m.chat,
        { audio: { url: abs(d.music) }, mimetype: 'audio/mpeg', fileName: `${(d.music_info?.title || 'tiktok').slice(0, 60)}.mp3` },
        { quoted: m.raw }
      )
    }
  }
]
