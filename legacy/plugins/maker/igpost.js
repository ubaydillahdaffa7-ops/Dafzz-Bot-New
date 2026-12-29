// maker/igpost — clean Instagram feed post mockup, rendered locally.
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["igpost"],
  category: "maker",
  owner: false,
  group: false,
  admin: false,
  botAdmin: false,
  desc: "Membuat mockup postingan feed Instagram",
  usage: ".igpost username|like|comment|caption (reply foto)"
}
const __vdir = __dirname.split('\\\\').join('/')
module.exports = __vx.plugin("vxnew/maker/igpost", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/igpost.js"
  const sharp = require("sharp")
  const xml = (v) => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]))
  const short = (v, n=32) => { const s=String(v || ''); return s.length>n ? s.slice(0,n-1)+'…' : s }

  let handler = async (m, { conn, text, usedPrefix, command }) => {
    const q = m.quoted || m
    const mime = (q.msg || q).mimetype || ''
    if (!mime.startsWith('image/')) return m.reply(
      `*INSTAGRAM POST MOCKUP*\n\nReply foto dengan caption:\n${usedPrefix}${command} username|like|comment|caption\n\nContoh: ${usedPrefix}${command} dafzz|1.2K|86|Foto hari ini`
    )
    const [u, l, c, ...cap] = String(text || '').split('|').map(x=>x.trim())
    const username = short((u || m.pushName || 'dafzz').replace(/^@/, ''), 28)
    const likes = short(l || '1.2K', 16)
    const comments = short(c || '86', 16)
    const caption = short(cap.join('|') || ' ', 72)
    try {
      await conn.sendMessage(m.chat, { react: { text: "⏳", key: m.key } })
      const media = await q.download()
      if (!media || !media.length) throw new Error('Foto tidak berhasil diunduh.')
      const photo = await sharp(media).rotate().resize(1080, 1080, { fit:'cover', position:'centre' }).jpeg({quality:92}).toBuffer()
      const safeUser=xml(username), safeLikes=xml(likes), safeComments=xml(comments), safeCaption=xml(caption)
      const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1510" viewBox="0 0 1080 1510">
        <rect width="1080" height="1510" fill="#fff"/>
        <rect x="0" y="0" width="1080" height="112" fill="#fff"/>
        <circle cx="64" cy="56" r="38" fill="none" stroke="#d62976" stroke-width="5"/>
        <circle cx="64" cy="56" r="31" fill="#f77737"/>
        <text x="64" y="67" font-family="Arial,sans-serif" font-size="31" font-weight="700" text-anchor="middle" fill="#fff">${xml((username[0]||'D').toUpperCase())}</text>
        <text x="126" y="67" font-family="Arial,sans-serif" font-size="34" font-weight="700" fill="#161616">${safeUser}</text>
        <circle cx="1000" cy="56" r="6" fill="#161616"/><circle cx="1025" cy="56" r="6" fill="#161616"/><circle cx="1050" cy="56" r="6" fill="#161616"/>
        <rect x="0" y="1192" width="1080" height="318" fill="#fff"/>
        <path d="M42 1243 C42 1204 92 1196 116 1230 C140 1196 190 1204 190 1243 C190 1281 116 1321 116 1321 C116 1321 42 1281 42 1243Z" fill="none" stroke="#161616" stroke-width="9" stroke-linejoin="round"/>
        <path d="M244 1215 H314 Q328 1215 328 1229 V1278 Q328 1292 314 1292 H281 L258 1311 V1292 H244 Q230 1292 230 1278 V1229 Q230 1215 244 1215Z" fill="none" stroke="#161616" stroke-width="9" stroke-linejoin="round"/>
        <path d="M382 1218 L468 1253 L382 1288 L401 1253 Z M401 1253 L468 1253" fill="none" stroke="#161616" stroke-width="9" stroke-linejoin="round"/>
        <path d="M1000 1216 H1050 V1302 L1025 1282 L1000 1302 Z" fill="none" stroke="#161616" stroke-width="9" stroke-linejoin="round"/>
        <text x="42" y="1370" font-family="Arial,sans-serif" font-size="34" font-weight="700" fill="#161616">${safeLikes} likes</text>
        <text x="42" y="1420" font-family="Arial,sans-serif" font-size="30" fill="#444">View all ${safeComments} comments</text>
        <text x="42" y="1470" font-family="Arial,sans-serif" font-size="28" fill="#161616"><tspan font-weight="700">${safeUser}</tspan><tspan>  ${safeCaption}</tspan></text>
      </svg>`)
      const result = await sharp({create:{width:1080,height:1510,channels:3,background:'#fff'}})
        .composite([{input:photo,left:0,top:112},{input:svg,left:0,top:0}])
        .jpeg({quality:94,mozjpeg:true}).toBuffer()
      await conn.sendMessage(m.chat,{image:result,caption:`*DAFZZ BOT — INSTAGRAM POST*\n\n✧ @${username}\n✧ Likes: ${likes}\n✧ Comments: ${comments}\n✧ Caption: ${caption}`},{quoted:m})
      await conn.sendMessage(m.chat,{react:{text:"✓",key:m.key}})
    } catch(e) {
      console.error('[IGPOST]',e)
      await conn.sendMessage(m.chat,{react:{text:"✕",key:m.key}})
      return m.reply(`Gagal membuat Instagram post: ${e.message || 'kesalahan tidak diketahui'}`)
    }
  }
  handler.help=['igpost username|like|comment|caption']
  handler.tags=['maker']
  handler.command=/^igpost$/i
  handler.limit=1
  const __vxExports={}
  Object.defineProperty(__vxExports,"default",{enumerable:true,get:()=>handler})
  return __vxExports
})
