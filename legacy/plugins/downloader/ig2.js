// downloader/ig2 — IGramAPI v2
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": ["ig2"],
  "category": "downloader",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Instagram Downloader via IGramAPI"
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/downloader").split('\\').join('/')
module.exports = __vx.plugin("downloader/ig2", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/ig2.js'
  const __vxExports = {}

  const API_BASE = 'https://api.igramapi.com'
  const API_KEY = process.env.IGRAM_API_KEY || process.env.INSTAGRAM_DOWNLOADER_API_KEY || ''

  const readJson = async (response) => {
    const raw = await response.text().catch(() => '')
    let body = {}
    try { body = raw ? JSON.parse(raw) : {} } catch {}
    if (!response.ok) {
      const apiError = body.error || body
      const message = apiError.message || apiError.detail || apiError.code || raw || 'Tidak ada detail dari IGramAPI.'
      throw new Error(`IGramAPI HTTP ${response.status}: ${String(message).slice(0, 350)}`)
    }
    return body
  }

  const apiRequest = async (path, options = {}, timeout = 45000) => {
    const response = await fetch(API_BASE + path, {
      ...options,
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        Accept: 'application/json',
        ...(options.headers || {})
      },
      signal: AbortSignal.timeout(timeout)
    })
    return readJson(response)
  }

  const getFileBuffer = async (url) => {
    let parsed
    try { parsed = new URL(url) } catch { throw new Error('Tautan hasil unduhan tidak valid.') }
    if (parsed.protocol !== 'https:') throw new Error('Tautan unduhan harus menggunakan HTTPS.')

    const response = await fetch(parsed, {
      headers: { 'User-Agent': 'Mozilla/5.0', Accept: '*/*' },
      signal: AbortSignal.timeout(60000)
    })
    if (!response.ok) throw new Error(`Gagal mengambil file media (HTTP ${response.status}).`)

    const declaredSize = Number(response.headers.get('content-length') || 0)
    const maxSize = 80 * 1024 * 1024
    if (declaredSize > maxSize) throw new Error('Ukuran media melebihi batas 80 MB.')

    const buffer = Buffer.from(await response.arrayBuffer())
    if (!buffer.length) throw new Error('File media kosong.')
    if (buffer.length > maxSize) throw new Error('Ukuran media melebihi batas 80 MB.')
    return { buffer, contentType: response.headers.get('content-type') || '' }
  }

  const handler = async (m, { conn, args }) => {
    const url = args?.[0]
    if (!url) {
      return m.reply(
        '[dl] *INSTAGRAM DOWNLOADER*\\n\\n' +
        'Contoh:\\n' +
        '.ig2 https://www.instagram.com/reel/xxxxx/'
      )
    }

    if (!/^https?:\\/\\/(www\\.)?instagram\\.com\\//i.test(url)) {
      return m.reply('✕ Link Instagram tidak valid.')
    }

    if (!API_KEY) {
      return m.reply('✕ API IGramAPI belum dikonfigurasi. Tambahkan IGRAM_API_KEY di Environment server.')
    }

    await m.reply('[wait] Sedang mengambil media Instagram...')
    try {
      const query = new URLSearchParams({ url })
      const lookup = await apiRequest(`/v2/instagram/content?${query.toString()}`, {}, 45000)
      const content = lookup.data
      if (!content || !content.id) throw new Error('Data konten tidak ditemukan pada respons IGramAPI.')

      const mediaItems = Array.isArray(content.media) ? content.media : []
      if (!mediaItems.length) throw new Error('Postingan tidak memiliki media yang dapat diunduh.')

      const caption = String(content.text || content.title || '').trim()
      const author = content.author?.username ? `@\\${content.author.username}` : ''
      const finalCaption = [caption, author].filter(Boolean).join('\\n\\n') || '[dl] Instagram Downloader'
      const maxItems = Math.min(mediaItems.length, 10)
      let sent = 0

      for (let index = 0; index < maxItems; index++) {
        const item = mediaItems[index] || {}
        const type = item.type === 'image' || item.type === 'gif' ? 'image' : item.type === 'video' ? 'video' : null
        if (!type) continue

        const formats = Array.isArray(item.formats) ? item.formats : []
        const preferred = type === 'video'
          ? (formats.find(f => f.kind === 'muxed') || formats.find(f => f.kind === 'video_only' && f.audio_format_id) || formats.find(f => f.kind === 'video_only') || formats[0])
          : null

        const downloadBody = {
          type,
          content: content.id,
          media_index: index,
          ...(preferred?.id ? { format_id: preferred.id } : {})
        }

        const prepared = await apiRequest('/v2/instagram/downloads', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(downloadBody)
        }, 60000)

        const downloadUrl = prepared.data?.url
        if (!downloadUrl) throw new Error('IGramAPI tidak mengembalikan tautan unduhan.')

        const { buffer, contentType } = await getFileBuffer(downloadUrl)
        const isImage = type === 'image' || contentType.startsWith('image/')
        const mediaCaption = maxItems > 1
          ? `${finalCaption}\\n\\n(${index + 1}/${maxItems})`
          : finalCaption

        if (isImage) {
          await conn.sendMessage(m.chat, {
            image: buffer,
            mimetype: contentType.startsWith('image/') ? contentType : 'image/jpeg',
            caption: mediaCaption
          }, { quoted: m })
        } else {
          await conn.sendMessage(m.chat, {
            video: buffer,
            mimetype: contentType.startsWith('video/') ? contentType : 'video/mp4',
            caption: mediaCaption
          }, { quoted: m })
        }
        sent++
      }

      if (!sent) throw new Error('Tidak ada file media yang berhasil diproses.')
    } catch (error) {
      console.error('IGramAPI Instagram Downloader Error:', error)
      await m.reply(`✕ *Gagal mengunduh Instagram*\\n\\nPenyebab: ${error.message || 'Terjadi kesalahan pada API.'}`)
    }
  }

  handler.help = ['ig2']
  handler.tags = ['downloader']
  handler.command = /^ig2$/i
  handler.limit = true

  const __vxDefault = handler
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault })
  return __vxExports
})
