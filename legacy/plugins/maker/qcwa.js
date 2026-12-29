// maker/qcwa — HeyFake WhatsApp screenshot API
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": ["qcwa"],
  "category": "maker",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Membuat mockup screenshot chat WhatsApp satu pesan",
  "usage": ".qcwa <teks>"
}
const __vdir = __dirname.split('\\').join('/')
module.exports = __vx.plugin("vxnew/maker/qcwa", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/qcwa.js"
  const __vxExports = {}

  const API_URL = 'https://heyfake.com/api/screenshot'

  let handler = async (m, { conn, text, usedPrefix, command }) => {
    const messageText = String(text || '').trim()
    if (!messageText) {
      return m.reply(`teksnya belum diisi\\ncontoh: ${usedPrefix}${command} halo`)
    }

    const apiKey = String(process.env.HEYFAKE_API_KEY || '').trim()
    if (!apiKey) {
      return m.reply('◈ *API key belum diatur.*\\nTambahkan HEYFAKE_API_KEY di file .env, lalu restart bot.')
    }

    const who = m.mentionedJid?.[0] || (m.fromMe ? conn.user.jid : m.sender)
    let name = 'WhatsApp Contact'
    try {
      name = await conn.getName(who) || name
    } catch {}

    const now = new Date()
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`

    await m.reply('◌ _Sedang membuat screenshot WhatsApp..._')
    try {
      const response = await globalThis.fetch(API_URL, {
        method: 'POST',
        headers: {
          authorization: `Bearer ${apiKey}`,
          'content-type': 'application/json',
          accept: 'image/png'
        },
        body: JSON.stringify({
          slug: 'fake-whatsapp-chat-generator',
          scale: 2,
          doc: {
            contact: { name: String(name) },
            messages: [
              {
                id: '1',
                sender: 'them',
                text: messageText,
                time
              }
            ]
          }
        }),
        signal: AbortSignal.timeout(60000)
      })

      if (!response.ok) {
        const detail = (await response.text()).slice(0, 500)
        throw new Error(`HeyFake HTTP ${response.status}: ${detail || response.statusText}`)
      }

      const contentType = response.headers.get('content-type') || ''
      if (!contentType.toLowerCase().includes('image/png')) {
        const detail = (await response.text()).slice(0, 500)
        throw new Error(`Respons bukan PNG (${contentType || 'content-type tidak tersedia'}): ${detail}`)
      }

      const image = Buffer.from(await response.arrayBuffer())
      if (image.length < 100 || image.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') {
        throw new Error('Data dari HeyFake bukan file PNG yang valid.')
      }

      await conn.sendMessage(m.chat, { image, mimetype: 'image/png', caption: '*DAFZZ BOT - QCWA*' }, { quoted: m })
    } catch (error) {
      console.error('[QCWA/HEYFAKE]', error)
      const message = String(error?.message || error)
      if (/401|403|unauthorized|invalid.*key/i.test(message)) {
        return m.reply('✕ *API key HeyFake ditolak.*\\nPeriksa HEYFAKE_API_KEY di .env dan pastikan key masih aktif.')
      }
      if (/429|quota|limit/i.test(message)) {
        return m.reply('✕ *Kuota HeyFake habis atau limit tercapai.*\\nCoba lagi setelah kuota tersedia.')
      }
      return m.reply('✕ *Gagal membuat QCWA.*\\nAPI HeyFake sedang bermasalah atau format respons berubah.\\n\\n' + message.slice(0, 300))
    }
  }

  handler.help = ['qcwa <teks>']
  handler.tags = ['maker']
  handler.command = /^qcwa$/i
  handler.limit = 1

  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => handler })
  return __vxExports
})
