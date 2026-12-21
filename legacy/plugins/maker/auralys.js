// DAFZZ BOT
'use strict'
// .auralys <url_gambar> | <lagu1> | <lagu2> | <lagu3> | <lagu4>   (atau kirim/reply gambar lalu isi nama lagunya)
const axios = require('axios')

const DEFAULTS = ['December', 'just give me a reason', 'gunslinger', 'payphone']
const isHttp = (u) => { try { return ['http:', 'https:'].includes(new URL(u).protocol) } catch { return false } }
let sharpP = null
const getSharp = () => (sharpP || (sharpP = Promise.resolve().then(() => require('sharp')).catch(() => null)))

// -> { imageUrl, songs[4] }; imageUrl = '' kalau tidak ada URL (pakai gambar kiriman/reply)
function parseInput(raw) {
  let rest = String(raw || '').trim()
  let imageUrl = ''
  const hit = rest.match(/https?:\/\/[^\s|]+/i)
  if (hit && isHttp(hit[0])) { imageUrl = hit[0]; rest = rest.replace(hit[0], '').trim() }
  const parts = rest.replace(/^\|+/, '').split('|').map((s) => s.trim()).filter(Boolean)
  return { imageUrl, songs: DEFAULTS.map((d, i) => parts[i] || d) }
}

function imageSource(m) {
  if (m.type === 'imageMessage') return m
  if (m.quoted?.type === 'imageMessage') return m.quoted
  return null
}

module.exports = {
  name: 'auralys',
  alias: ['auralyscard', 'playlistcard'],
  category: 'maker',
  platform: 'whatsapp',
  desc: 'Kartu Auralys: gambar + 4 judul lagu',

  async run({ sock, m, text, reply, react, prefix }) {
    const { imageUrl, songs } = parseInput(text)
    const src = imageUrl ? null : imageSource(m)
    if (!imageUrl && !src) {
      return reply(`URL gambar tidak ditemukan.\n\nFormat *Auralys Canvas*:\n${prefix}auralys <url_gambar> | <lagu1> | <lagu2> | <lagu3> | <lagu4>\n\nContoh:\n${prefix}auralys https://u.pone.rs/rjgvlbon.jpg | December | just give me a reason | gunslinger | payphone\n\nAtau kirim / reply gambar dengan caption ${prefix}auralys lagu1 | lagu2 | lagu3 | lagu4`)
    }

    let image = imageUrl
    if (src) {
      try {
        let buf = await src.download()
        if (!buf || !Buffer.isBuffer(buf) || !buf.length) return reply('Gagal mengunduh gambar.')
        // perkecil dulu: gambar dikirim lewat query URL, ukuran besar sering ditolak server
        const sharp = await getSharp()
        if (sharp) buf = await sharp(buf).rotate().resize({ width: 480, height: 480, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 70 }).toBuffer()
        image = `data:image/jpeg;base64,${buf.toString('base64')}`
      } catch (e) { return reply(`Gagal memproses gambar: ${e.message}`) }
    }

    await react('🎵')
    try {
      const { data } = await axios.get('https://apiii-xrina.my.id/canvas/auralys', {
        params: { image, lagu1: songs[0], lagu2: songs[1], lagu3: songs[2], lagu4: songs[3] },
        responseType: 'arraybuffer', timeout: 60000, validateStatus: () => true
      })
      const buf = Buffer.from(data)
      if (!buf.length) return reply('API mengembalikan respons kosong.')
      const first = buf.toString('utf8', 0, 1)
      if (first === '{' || first === '[') {
        let j = {}
        try { j = JSON.parse(buf.toString('utf8')) } catch {}
        return reply(`Gagal membuat canvas Auralys:\n${j?.message || j?.error || 'Respons API bukan gambar.'}`)
      }
      await sock.sendMessage(m.chat, {
        image: buf,
        caption: `*AURALYS CANVAS*\n\n• Lagu 1: ${songs[0]}\n• Lagu 2: ${songs[1]}\n• Lagu 3: ${songs[2]}\n• Lagu 4: ${songs[3]}`
      }, { quoted: m.msg })
      await react('✅')
    } catch (e) {
      await reply(`Terjadi kesalahan saat memproses Auralys:\n${e?.message || String(e)}`)
    }
  }
}
