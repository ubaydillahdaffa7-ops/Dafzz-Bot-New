/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

let handler = async (m, { conn, text, usedPrefix, command }) => {

  try {

    if (!text && !m.quoted && !m.message?.imageMessage && !m.message?.extendedTextMessage?.contextInfo?.quotedMessage?.imageMessage) {

      return m.reply(

        `Masukkan foto dan judul lagu terlebih dahulu!\n\n` +

        `Contoh:\n` +

        `${usedPrefix + command} Lagu 1 | Lagu 2\n\n` +

        `Atau gunakan URL gambar:\n` +

        `${usedPrefix + command} https://example.com/foto.jpg | Lagu 1 | Lagu 2`

      )

    }

    let songs = []

    let imageUrl = ''

    let buffer

    let parts = (text || '').split('|').map(v => v.trim()).filter(Boolean)

    let urlIndex = parts.findIndex(v => /^https?:\/\/\S+$/i.test(v))

    if (urlIndex !== -1) {

      imageUrl = parts[urlIndex]

      parts.splice(urlIndex, 1)

    }

    songs = parts

    if (!songs.length) {

      return m.reply('Masukkan minimal 1 judul lagu!')

    }

    if (songs.length > 5) {

      return m.reply('Maksimal hanya 5 lagu ya!')

    }

    if (!imageUrl) {

      let target = m.quoted || m

      let mime = (

        target.mimetype ||

        target.msg?.mimetype ||

        target.message?.imageMessage?.mimetype ||

        ''

      )

      if (!/image\/(jpe?g|png|webp)/i.test(mime)) {

        return m.reply('Reply atau kirim foto terlebih dahulu!')

      }

      buffer = await target.download()

      if (!buffer || !buffer.length) {

        throw new Error('Gagal mengunduh gambar dari WhatsApp.')

      }

      imageUrl = await uploadUguu(buffer, 'auvalys-poster.jpg')

    }

    await m.react('◌')

    let api = new URL('https://api.snowping.cfd/api/maker/auvalys-poster')

    api.searchParams.set('image', imageUrl)

    api.searchParams.set('songs', songs.join('|'))

    api.searchParams.set('mode', 'behind')

    let response = await fetch(api, {

      method: 'GET',

      signal: AbortSignal.timeout(180000)

    })

    if (!response.ok) {

      throw new Error(`API error: HTTP ${response.status}`)

    }

    let json = await response.json()

    if (json.status !== 200 || !json.result?.url) {

      throw new Error(json.message || 'API tidak berhasil membuat poster.')

    }

    let result = await fetch(json.result.url, {

      signal: AbortSignal.timeout(120000)

    })

    if (!result.ok) {

      throw new Error('Gagal mengambil hasil poster.')

    }

    let poster = Buffer.from(await result.arrayBuffer())

    if (!poster.length) {

      throw new Error('Hasil poster kosong.')

    }

    await conn.sendMessage(m.chat, {

      image: poster,

      caption:

        `❀ *AUVALYS POSTER* ❀\n\n` +

        `♪ *Songs:*\n` +

        songs.map((song, i) => `${i + 1}. ${song}`).join('\n') +

        `\n\n▣ Size: ${json.result.size || 'Unknown'}\n` +

        `✦ Created by DAFZZ BOT`

    }, { quoted: m })

    await m.react('✦')

  } catch (e) {

    console.error('[AUVALYS POSTER]', e)

    await m.react('✕')

    m.reply(`Gagal membuat poster!\n\n${e.message || global.eror}`)

  }

}

async function uploadUguu(buffer, filename = 'image.jpg') {

  let form = new FormData()

  form.append(

    'files[]',

    new Blob([buffer], { type: 'image/jpeg' }),

    filename

  )

  let response = await fetch('https://uguu.se/upload', {

    method: 'POST',

    body: form,

    signal: AbortSignal.timeout(120000)

  })

  if (!response.ok) {

    throw new Error(`Uguu upload error: HTTP ${response.status}`)

  }

  let json = await response.json()

  let url = json.files?.[0]?.url ||

            json.files?.[0]?.url_full ||

            json.url

  if (!url || !/^https?:\/\//i.test(url)) {

    throw new Error('Uguu gagal memberikan URL gambar.')

  }

  return url

}

handler.help = ['auvalys']

handler.tags = ['maker']

handler.command = ['auvalys']

handler.limit = true

export default handler