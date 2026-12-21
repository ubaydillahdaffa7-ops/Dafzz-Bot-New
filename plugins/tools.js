// ═══════════════════════════════════════════════════════════
// plugins/tools.js • sticker, toimg, rvo, shorturl, qr
// ═══════════════════════════════════════════════════════════
import config from '../config.js'
import { createSticker, webpToPng, webpToMp4, isAnimatedWebp } from '../lib/sticker.js'
import { getBuffer, isUrl, getStoredMessage } from '../lib/myfunc.js'
import { downloadMediaMessage, downloadContentFromMessage } from '@whiskeysockets/baileys'

const peel = (message) => {
  let cur = message
  for (let i = 0; i < 6 && cur; i++) {
    const w = cur.ephemeralMessage || cur.viewOnceMessage || cur.viewOnceMessageV2 || cur.viewOnceMessageV2Extension || cur.documentWithCaptionMessage || cur.editedMessage
    if (w?.message) cur = w.message
    else break
  }
  return cur
}
const silent = { level: 'silent', trace() {}, debug() {}, info() {}, warn() {}, error() {}, fatal() {}, child() { return silent } }

const p = () => config.prefix[0]

export default [
  {
    name: 'sticker',
    alias: ['s', 'stiker', 'sgif'],
    category: 'tools',
    desc: 'Ubah gambar / video pendek jadi stiker',
    usage: '[pack|author] (reply / kirim media)',
    run: async ({ sock, m, text }) => {
      const q = m.isMedia ? m : m.quoted
      if (!q || !['imageMessage', 'videoMessage', 'stickerMessage'].includes(q.type)) {
        return m.reply(`◈ *Cara pakai:*\nKirim / reply gambar atau video (maks 10 detik) dengan \`${p()}sticker\``)
      }
      if (q.type === 'videoMessage') {
        const seconds = Number(q.content.videoMessage.seconds || 0)
        if (seconds > 10) return m.reply('✕ Durasi video maksimal *10 detik*.')
      }

      await m.react('◌')
      const [pack, author] = text.split('|').map((s) => s?.trim())
      const kind = q.type.replace('Message', '')
      const buffer = await q.download()
      const sticker = await createSticker(buffer, kind, {
        packname: pack || config.packname,
        author: author || config.author
      })
      await sock.sendMessage(m.chat, { sticker }, { quoted: m.raw })
      await m.react('✓')
    }
  },
  {
    name: 'toimg',
    alias: ['toimage', 'tovid'],
    category: 'tools',
    desc: 'Ubah stiker jadi gambar / video',
    usage: '(reply stiker)',
    run: async ({ sock, m }) => {
      const q = m.type === 'stickerMessage' ? m : m.quoted
      if (!q || q.type !== 'stickerMessage') return m.reply(`◈ Reply sebuah *stiker* dengan \`${p()}toimg\``)

      await m.react('◌')
      const buffer = await q.download()
      if (await isAnimatedWebp(buffer)) {
        const video = await webpToMp4(buffer)
        await sock.sendMessage(m.chat, { video, gifPlayback: true, caption: ' Stiker animasi → video' }, { quoted: m.raw })
      } else {
        const image = await webpToPng(buffer)
        await sock.sendMessage(m.chat, { image, caption: '▣ Stiker → gambar' }, { quoted: m.raw })
      }
      await m.react('✓')
    }
  },
  {
    name: 'rvo',
    alias: ['vv', 'vo', 'viewonce', 'readviewonce', 'rvv'],
    category: 'tools',
    desc: 'Buka pesan sekali lihat (view once), dikirim ke chat yang sama',
    usage: '(reply pesan view once)',
    run: async ({ sock, m }) => {
      const own = peel(m.raw?.message) || {}
      const qctx = Object.values(own).find((v) => v && typeof v === 'object' && v.contextInfo?.stanzaId)?.contextInfo
      if (!qctx?.stanzaId) {
        return m.reply(`◈ Reply pesan *sekali lihat* (foto / video / audio) dengan \`${p()}rvo\`\nReply SEBELUM dibuka di HP.`)
      }
      await m.react('◌')

      const unwrap = (message) => {
        let cur = message
        let viewOnce = false
        for (let i = 0; i < 6 && cur; i++) {
          const vo = cur.viewOnceMessage || cur.viewOnceMessageV2 || cur.viewOnceMessageV2Extension
          if (vo?.message) { viewOnce = true; cur = vo.message; continue }
          const wrap = cur.ephemeralMessage || cur.documentWithCaptionMessage
          if (wrap?.message) { cur = wrap.message; continue }
          break
        }
        const type = cur?.imageMessage ? 'image' : cur?.videoMessage ? 'video' : cur?.audioMessage ? 'audio' : null
        return { cur, type, media: type ? cur[`${type}Message`] : null, viewOnce }
      }

      const key = {
        remoteJid: m.chat,
        id: qctx.stanzaId,
        ...(qctx.participant ? { participant: qctx.participant } : {}),
        ...(m.raw?.key?.remoteJidAlt ? { remoteJidAlt: m.raw.key.remoteJidAlt } : {})
      }
      const sources = [['salinan asli', getStoredMessage(key)], ['pesan yang di-reply', qctx.quotedMessage]].filter(([, x]) => x)
      const notes = []
      if (!sources.length) notes.push('Bot tidak punya salinan pesan itu (dikirim sebelum bot menyala).')

      let buffer = null
      let found = null
      for (const [label, source] of sources) {
        const u = unwrap(source)
        if (!u.type) { notes.push(`${label}: tidak ada foto/video/vn`); continue }
        const hasUrl = !!(u.media.url || u.media.directPath)
        notes.push(`${label}: ${u.type}${u.viewOnce ? ' (sekali lihat)' : ''}, ${hasUrl ? 'ada link media' : 'TANPA link media'}`)
        if (!hasUrl) continue
        try {
          buffer = await downloadMediaMessage({ key, message: u.cur }, 'buffer', {}, { logger: silent, reuploadRequest: (x) => sock.updateMediaMessage(x) })
        } catch (e1) {
          notes.push(`unduh gagal: ${e1?.message || e1}`)
          try {
            const stream = await downloadContentFromMessage(u.media, u.type)
            const chunks = []
            for await (const c of stream) chunks.push(c)
            buffer = Buffer.concat(chunks)
          } catch (e2) { notes.push(`coba ulang gagal: ${e2?.message || e2}`); buffer = null }
        }
        if (Buffer.isBuffer(buffer) && buffer.length) { found = u; break }
        buffer = null
      }

      if (!found) {
        await m.react('✕')
        return m.reply(
          `✕ Gagal membuka pesan sekali lihat.\n${notes.map((n) => `◦ ${n}`).join('\n')}\n\n◉ Reply pesannya SEBELUM dibuka di HP. Bila pesannya dikirim sebelum bot menyala atau bot masih memakai profil web, WhatsApp tidak mengirim medianya.`
        )
      }

      const caption = found.media.caption || '*View once dibuka*'
      const opt = { quoted: m.raw }
      if (found.type === 'image') await sock.sendMessage(m.chat, { image: buffer, caption, mimetype: found.media.mimetype || 'image/jpeg' }, opt)
      else if (found.type === 'video') await sock.sendMessage(m.chat, { video: buffer, caption, mimetype: found.media.mimetype || 'video/mp4' }, opt)
      else await sock.sendMessage(m.chat, { audio: buffer, mimetype: found.media.mimetype || 'audio/ogg; codecs=opus', ptt: !!found.media.ptt }, opt)
      await m.react('✓')
    }
  },
  {
    name: 'shorturl',
    alias: ['short', 'tinyurl'],
    category: 'tools',
    desc: 'Pendekkan link',
    usage: '<link>',
    needsText: true,
    run: async ({ m, text }) => {
      if (!isUrl(text)) return m.reply('✕ Link tidak valid (harus diawali http/https).')
      const res = await fetch(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(text)}`, {
        signal: AbortSignal.timeout(20000)
      })
      if (!res.ok) throw new Error('Layanan pemendek link bermasalah')
      await m.reply(`⌘ *ꜱʜᴏʀᴛ ᴜʀʟ*\n\n${(await res.text()).trim()}`)
    }
  },
  {
    name: 'qr',
    alias: ['qrcode'],
    category: 'tools',
    desc: 'Buat QR code dari teks / link',
    usage: '<teks>',
    needsText: true,
    run: async ({ sock, m, text }) => {
      const url = `https://api.qrserver.com/v1/create-qr-code/?size=600x600&margin=10&data=${encodeURIComponent(text)}`
      const image = await getBuffer(url, { timeout: 20000 })
      await sock.sendMessage(m.chat, { image, caption: ' *ǫʀ ᴄᴏᴅᴇ ꜱɪᴀᴘ*' }, { quoted: m.raw })
    }
  }
]
