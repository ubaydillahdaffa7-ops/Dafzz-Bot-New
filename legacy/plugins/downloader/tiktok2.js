// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import axios from 'axios'
import { wrapPlugin, te, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const _tiktokdl2 = (() => {
  async function savett(url) {
      const response = await axios.get('https://api.ttget.com/free/tiktok', {
          params: { url },
          timeout: 45000,
          headers: { Accept: 'application/json', 'User-Agent': 'Mozilla/5.0' }
      })
      const payload = response.data
      if (!payload || typeof payload !== 'object') throw new Error('Respons TTGet tidak valid.')
      if (payload.code === -1) throw new Error('Kuota gratis TTGet habis (5 permintaan per IP per hari).')
      const data = payload.data && typeof payload.data === 'object' ? payload.data : payload
      const pick = (...values) => values.find(v => typeof v === 'string' && /^https:\/\//i.test(v))
      const list = (...values) => {
          for (const value of values) {
              if (!Array.isArray(value)) continue
              const urls = value.map(v => typeof v === 'string' ? v : v?.url || v?.src)
                  .filter(v => typeof v === 'string' && /^https:\/\//i.test(v))
              if (urls.length) return urls
          }
          return []
      }
      const slides = list(data.images, data.image_urls, data.photo_urls, data.photos, data.slides, data.image_list)
      const video = pick(data.video_link_nwm, data.video_url, data.video, data.play, data.hdplay)
      const music = pick(data.music_url, data.audio_url, data.music, data.audio)
      const author = data.author && typeof data.author === 'object' ? data.author : {}
      const username = author.nickname || author.name || author.unique_id || data.author_name || data.author_unique_id || '-'
      if (!video && !slides.length && !music) throw new Error(payload.message || data.message || 'TTGet tidak menyediakan media untuk tautan ini.')
      return {
          username,
          views: data.play_count || data.view_count || null,
          likes: data.digg_count || data.like_count || data.likes || null,
          comments: data.comment_count || data.comments || null,
          shares: data.share_count || data.shares || null,
          duration: data.duration || null,
          type: slides.length ? 'photo' : 'video',
          downloads: { nowm: video ? [video] : [], wm: [] },
          mp3: music ? [music] : [],
          slides: slides.map((url, index) => ({ index: index + 1, url }))
      }
  }

  const pluginConfig = {
      name: 'tiktok2',
      alias: [],
      category: 'download',
      description: 'Download video/slide TikTok tanpa watermark',
      usage: '.tiktok2 <url>',
      example: '.tiktok2 https://vt.tiktok.com/xxx',
      isOwner: false,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 10,
      energi: 1,
      isEnabled: true
  }

  async function handler(m, { sock }) {
      const url = m.text?.trim()

      if (!url) {
          return m.reply(
              `🎵 *TIKTOK V2*\n\nDownload video/slide TikTok tanpa watermark.\n\n*COMMAND:*\n- \`${m.prefix}tiktok2\` — Download video/slide TikTok tanpa watermark.\n\n*PENGGUNAAN:*\n\`${m.prefix}tiktok2 <url>\``
          )
      }

      let parsedUrl
      try { parsedUrl = new URL(url) } catch { return m.reply('❌ URL tidak valid. Gunakan link TikTok HTTPS.') }
      if (parsedUrl.protocol !== 'https:' || !/(^|\.)tiktok\.com$/i.test(parsedUrl.hostname)) {
          return m.reply('❌ URL tidak valid. Gunakan link TikTok.')
      }

      m.react('⏱️')

      try {
          const result = await savett(url)

          const caption =
              `✅ *Done kak*\n\n` +
              `👤 *${result.username || '-'}*\n` +
              `👁️ Views: ${result.views || '-'} | ❤️ Likes: ${result.likes || '-'}\n` +
              `� Comments: ${result.comments || '-'} | 🔗 Shares: ${result.shares || '-'}\n` +
              `⏱️ Duration: ${result.duration || '-'}`

          if (result.type === 'video' && result.downloads.nowm.length > 0) {
              const videoUrl = result.downloads.nowm[0]
              if (!/^https:\/\//i.test(videoUrl)) throw new Error('URL video tidak aman atau tidak valid')
              const videoRes = await axios.get(videoUrl, {
                  responseType: 'arraybuffer',
                  maxContentLength: 80 * 1024 * 1024,
                  maxBodyLength: 80 * 1024 * 1024,
                  timeout: 60000,
                  headers: {
                      'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
                      'Referer': 'https://www.tiktok.com/'
                  }
              })

              await sock.sendMessage(
                  m.chat,
                  {
                      video: Buffer.from(videoRes.data),
                      mimetype: 'video/mp4',
                      caption,
                  },
                  { quoted: m }
              )

              m.react('✅')
              return
          }

          if (result.type === 'photo' && result.slides.length > 0) {
              await m.reply(`📸 *Mengirim ${result.slides.length} slide...*`)

              const mediaList = []
              for (let i = 0; i < result.slides.length; i++) {
                  const imgUrl = result.slides[i].url
                  if (!imgUrl) continue

                  try {
                      const res = await axios.get(imgUrl, {
                          responseType: 'arraybuffer',
                          timeout: 30000
                      })
                      mediaList.push({
                          image: Buffer.from(res.data),
                          caption: i === 0 ? caption : ''
                      })
                  } catch (e) {
                      console.error(`[TikTok2] Failed to download slide ${i}:`, e.message)
                  }
              }

              if (mediaList.length === 0) {
                  throw new Error('Gagal mengunduh gambar slide')
              }

              for (let i = 0; i < mediaList.length; i++) {
                  await sock.sendMessage(m.chat, mediaList[i], { quoted: m })
              }

              if (result.mp3.length > 0) {
                  await sock.sendMessage(
                      m.chat,
                      {
                          audio: { url: result.mp3[0] },
                          mimetype: 'audio/mpeg'
                      },
                      { quoted: m }
                  )
              }

              m.react('✅')
              return
          }

          if (result.mp3.length > 0) {
              m.reply(`*NOTE*\n> Konten ini tidak memiliki video/slide, mengirim audio saja...`)
              await sock.sendMessage(
                  m.chat,
                  {
                      audio: { url: result.mp3[0] },
                      mimetype: 'audio/mpeg'
                  },
                  { quoted: m }
              )
              m.react('✅')
              return
          }

          throw new Error('Tidak ada media yang dapat diunduh')
      } catch (err) {
          console.error('[TikTokDL2] Error:', err)
          m.react('☢')
          m.reply(`✕ Gagal mengunduh TikTok: ${err.message || 'Layanan downloader bermasalah.'}`)
      }
  }

  const __plugin = wrapPlugin(pluginConfig, handler)

    return __plugin
  })()

  _tiktokdl2.tags = ['download']

  _tiktokdl2.limit = true

  const rbPlugin = oneCommand(_tiktokdl2, 'tiktok2')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("download/tiktok2", feature)

let handler = (m, ctx) => rbRun("download/tiktok2", m, ctx)

handler.command = ['tiktok2']
handler.help = ['tiktok2']
handler.tags = ['download']
handler.description = 'Download video/slide TikTok tanpa watermark'
handler.example = '.tiktok2 https://vt.tiktok.com/xxx'
handler.limit = true

export default handler
