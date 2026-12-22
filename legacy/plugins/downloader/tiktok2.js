// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import axios from 'axios'
import { wrapPlugin, te, oneCommand } from '../../lib/dinomd-shim.mjs'
import * as cheerio from 'cheerio'
import crypto from 'crypto'
import { generateWAMessage, generateWAMessageFromContent, jidNormalizedUser } from '@whiskeysockets/baileys'

const feature = async ({ rbG, rbLib }) => {
  const _tiktokdl2 = (() => {
  const headers = {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      Origin: 'https://savett.cc',
      Referer: 'https://savett.cc/en1/download',
      'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36'
  }

  async function getToken() {
      const res = await axios.get('https://savett.cc/en1/download', { timeout: 20000 })
      const csrf = res.data.match(/name="csrf_token" value="([^"]+)"/)?.[1]
      const cookies = res.headers['set-cookie'] || []
      const cookie = cookies.map(v => v.split(';')[0]).join('; ')
      if (!csrf || !cookie) throw new Error('Token sesi SaveTT tidak ditemukan.')
      return { csrf, cookie }
  }

  async function fetchTikTok(url, csrf, cookie) {
      const res = await axios.post(
          'https://savett.cc/en1/download',
          `csrf_token=${encodeURIComponent(csrf)}&url=${encodeURIComponent(url)}`,
          { headers: { ...headers, Cookie: cookie }, timeout: 30000 }
      )
      return res.data
  }

  function parseResponse(html) {
      const $ = cheerio.load(html)

      const stats = []
      $('#video-info .my-1 span').each((_, el) => {
          stats.push($(el).text().trim())
      })

      const data = {
          username: $('#video-info h3').first().text().trim(),
          views: stats[0] || null,
          likes: stats[1] || null,
          bookmarks: stats[2] || null,
          comments: stats[3] || null,
          shares: stats[4] || null,
          duration: $('#video-info p.text-muted').first().text().replace(/Duration:/i, '').trim() || null,
          type: null,
          downloads: { nowm: [], wm: [] },
          mp3: [],
          slides: []
      }

      const slides = $('.carousel-item[data-data]')

      if (slides.length) {
          data.type = 'photo'
          slides.each((_, el) => {
              try {
                  const json = JSON.parse($(el).attr('data-data').replace(/&quot;/g, '"'))
                  if (Array.isArray(json.URL)) {
                      json.URL.forEach(url => {
                          data.slides.push({ index: data.slides.length + 1, url })
                      })
                  }
              } catch {}
          })
          return data
      }

      data.type = 'video'

      $('#formatselect option').each((_, el) => {
          const label = $(el).text().toLowerCase()
          const raw = $(el).attr('value')
          if (!raw) return

          try {
              const json = JSON.parse(raw.replace(/&quot;/g, '"'))
              if (!json.URL) return

              if (label.includes('mp4') && !label.includes('watermark')) {
                  data.downloads.nowm.push(...json.URL)
              }
              if (label.includes('watermark')) {
                  data.downloads.wm.push(...json.URL)
              }
              if (label.includes('mp3')) {
                  data.mp3.push(...json.URL)
              }
          } catch {}
      })

      return data
  }

  async function savett(url) {
      const { csrf, cookie } = await getToken()
      const html = await fetchTikTok(url, csrf, cookie)
      return parseResponse(html)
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

              const opener = generateWAMessageFromContent(
                  m.chat,
                  {
                      messageContextInfo: { messageSecret: crypto.randomBytes(32) },
                      albumMessage: {
                          expectedImageCount: mediaList.length,
                          expectedVideoCount: 0
                      }
                  },
                  {
                      userJid: jidNormalizedUser(sock.user.id),
                      quoted: m,
                      upload: sock.waUploadToServer
                  }
              )

              await sock.relayMessage(opener.key.remoteJid, opener.message, {
                  messageId: opener.key.id
              })

              for (const content of mediaList) {
                  const msg = await generateWAMessage(
                      opener.key.remoteJid,
                      content,
                      { upload: sock.waUploadToServer }
                  )

                  msg.message.messageContextInfo = {
                      messageSecret: crypto.randomBytes(32),
                      messageAssociation: {
                          associationType: 1,
                          parentMessageKey: opener.key
                      }
                  }

                  await sock.relayMessage(msg.key.remoteJid, msg.message, {
                      messageId: msg.key.id
                  })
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
