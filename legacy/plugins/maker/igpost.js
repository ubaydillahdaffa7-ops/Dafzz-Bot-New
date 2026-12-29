// maker/igpost — generator mockup feed Instagram lokal, tanpa VXAPI / API key.
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": ["igpost"],
  "category": "maker",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Membuat mockup postingan feed Instagram secara lokal",
  "usage": ".igpost username|like|comment|repost (reply foto)"
}
const __vdir = __dirname.split('\\').join('/')
module.exports = __vx.plugin("vxnew/maker/igpost", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/igpost.js"
  const sharp = require("sharp")

  const xml = (value) => String(value).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;'
  })[c])
  const short = (value, max = 24) => {
    const s = String(value || '')
    return s.length > max ? s.slice(0, max - 1) + '…' : s
  }

  let handler = async (m, { conn, text, usedPrefix, command }) => {
    const q = m.quoted || m
    const mime = (q.msg || q).mimetype || ''
    if (!mime.startsWith('image/')) {
      return m.reply(
        `*INSTAGRAM POST — LOCAL MAKER*\n\n` +
        `Reply/kirim foto dengan caption:\n` +
        `${usedPrefix}${command} username|like|comment|repost\n\n` +
        `Contoh: ${usedPrefix}${command} dafzz|1200|85|12\n` +
        `Semua proses gambar dilakukan lokal, tanpa API key.`
      )
    }

    const [rawUsername, rawLikes, rawComments, rawReposts] = String(text || '').split('|').map(v => v.trim())
    const username = short(rawUsername || m.pushName || 'dafzz', 28).replace(/^@/, '')
    const likes = short(rawLikes || '1.2K', 18)
    const comments = short(rawComments || '86', 18)
    const reposts = short(rawReposts || '12', 18)

    try {
      await conn.sendMessage(m.chat, { react: { text: "⏳", key: m.key } })
      const media = await q.download()
      if (!media || !media.length) throw new Error('Foto tidak berhasil diunduh.')

      const photo = await sharp(media)
        .rotate()
        .resize(1080, 820, { fit: 'cover', position: 'centre' })
        .jpeg({ quality: 92 })
        .toBuffer()

      const nameInitial = xml((username.trim()[0] || 'U').toUpperCase())
      const safeUser = xml(username)
      const safeLikes = xml(likes)
      const safeComments = xml(comments)
      const safeReposts = xml(reposts)

      const overlay = Buffer.from(`<svg width="1080" height="1350" viewBox="0 0 1080 1350" xmlns="http://www.w3.org/2000/svg">
        <rect width="1080" height="1350" fill="#ffffff"/>
        <rect x="0" y="0" width="1080" height="110" fill="#ffffff"/>
        <circle cx="62" cy="55" r="34" fill="#d62976"/>
        <circle cx="62" cy="55" r="29" fill="#ffffff"/>
        <circle cx="62" cy="55" r="25" fill="#f77737"/>
        <text x="62" y="64" text-anchor="middle" font-family="Arial,sans-serif" font-size="25" font-weight="700" fill="#ffffff">${nameInitial}</text>
        <text x="116" y="63" font-family="Arial,sans-serif" font-size="31" font-weight="700" fill="#171717">${safeUser}</text>
        <circle cx="1004" cy="55" r="5" fill="#171717"/><circle cx="1024" cy="55" r="5" fill="#171717"/><circle cx="1044" cy="55" r="5" fill="#171717"/>
        <rect x="0" y="930" width="1080" height="420" fill="#ffffff"/>
        <path d="M45 982 C25 956 64 930 85 961 C106 930 145 956 125 982 L85 1020 Z" fill="none" stroke="#171717" stroke-width="8" stroke-linejoin="round"/>
        <path d="M172 950 L208 950 L208 1004 L172 1004 Z M172 950 L208 950" fill="none" stroke="#171717" stroke-width="7" stroke-linejoin="round"/>
        <path d="M267 953 C267 936 290 930 302 944 C314 930 337 936 337 953 C337 972 302 991 302 991 C302 991 267 972 267 953 Z" fill="none" stroke="#171717" stroke-width="7"/>
        <path d="M1010 948 L1040 978 L1010 1008 L980 978 Z" fill="none" stroke="#171717" stroke-width="7"/>
        <path d="M1010 948 L1010 1008 M980 978 L1040 978" stroke="#171717" stroke-width="5"/>
        <path d="M1025 945 C1044 925 1060 945 1045 960" fill="none" stroke="#171717" stroke-width="6"/>
        <text x="45" y="1065" font-family="Arial,sans-serif" font-size="29" font-weight="700" fill="#171717">${safeLikes} likes</text>
        <text x="45" y="1112" font-family="Arial,sans-serif" font-size="26" fill="#333333">View all ${safeComments} comments</text>
        <text x="45" y="1158" font-family="Arial,sans-serif" font-size="25" fill="#333333">Reposted ${safeReposts} times</text>
        <text x="45" y="1230" font-family="Arial,sans-serif" font-size="24" font-weight="700" fill="#171717">${safeUser}</text>
        <text x="45" y="1282" font-family="Arial,sans-serif" font-size="22" fill="#888888">Add a comment…</text>
        <path d="M0 1320 H1080" stroke="#eeeeee" stroke-width="2"/>
        <text x="45" y="1338" font-family="Arial,sans-serif" font-size="15" fill="#999999">MOCKUP • CREATED WITH DAFZZ BOT</text>
      </svg>`)

      const result = await sharp({
        create: {
          width: 1080,
          height: 1350,
          channels: 3,
          background: '#ffffff'
        }
      })
        .composite([
          { input: photo, left: 0, top: 110 },
          { input: overlay, left: 0, top: 0 }
        ])
        .jpeg({ quality: 92, mozjpeg: true })
        .toBuffer()

      await conn.sendMessage(m.chat, {
        image: result,
        caption: `*DAFZZ BOT — INSTAGRAM POST MOCKUP*\n\n✧ Username: @${username}\n✧ Likes: ${likes}\n✧ Comments: ${comments}\n✧ Reposts: ${reposts}\n\nMockup dibuat secara lokal.`
      }, { quoted: m })
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (e) {
      console.error('[IGPOST LOCAL]', e)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } })
      return m.reply(`Gagal membuat Instagram post: ${e.message || 'kesalahan tidak diketahui'}`)
    }
  }

  handler.help = ['igpost username|like|comment|repost']
  handler.tags = ['maker']
  handler.command = /^igpost$/i
  handler.limit = 1

  const __vxExports = {}
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => handler })
  return __vxExports
})
