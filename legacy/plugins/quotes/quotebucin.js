/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import fs from 'fs'
import path from 'path'
import sharp from 'sharp'
import { prepareWAMessageMedia } from '@whiskeysockets/baileys'

const URL = 'https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b'
const THUMB_URL = 'https://raw.githubusercontent.com/hamm-r/uploader/main/1783126493162-298.jpg'

let handler = async (m, { conn, sock }) => {
  const client = conn || sock
  await m.react?.('✦').catch(() => {})

  let quote = ""
  try {
    let url = `${global.APIs?.faa || 'https://api-faa.my.id'}/faa/quote-bucin`
    let res = await fetch(url, { signal: AbortSignal.timeout(6000) })
    let json = await res.json()
    if (json?.status && json?.quote) quote = json.quote.trim()
  } catch (_) {}

  if (!quote) {
    const fallbackQuotes = [
      "Aku memilih untuk sendiri, bukan karena menunggu yang sempurna, tetapi butuh yang tak pernah menyerah.",
      "Cinta itu bukan tentang seberapa lama kamu mengenal seseorang, tapi tentang seberapa tulus kamu mencintainya.",
      "Aku tidak butuh orang yang sempurna, aku hanya butuh seseorang yang bisa membuatku merasa cukup.",
      "Jika mencintaimu adalah kesalahan, maka aku tidak pernah ingin menjadi benar.",
      "Bersamamu, bahkan diam pun terasa begitu nyaman dan menenangkan."
    ]
    quote = fallbackQuotes[Math.floor(Math.random() * fallbackQuotes.length)]
  }

  const thumb = await getThumbUrl(THUMB_URL)
  const highQualityThumbnail = await createHighQualityThumbnail(client, thumb)
  const invisible = '\u200B'.repeat(400)
  const caption = `✦ *Q U O T E S B U C I N*\n\n"${quote}"`

  await client.sendMessage(
    m.chat,
    {
      text: `${URL}${invisible}\n\n${caption}`,
      linkPreview: {
        'matched-text': URL,
        matchedText: URL,
        canonicalUrl: URL,
        title: '「 𝐐𝐔𝐎𝐓𝐄 𝐁𝐔𝐂𝐈𝐍 」',
        description: 'Untaian Kata Manis & Romantis',
        previewType: 0,
        jpegThumbnail: thumb,
        highQualityThumbnail,
        thumbnailUrl: THUMB_URL,
        linkPreviewMetadata: {
          linkMediaDuration: 0,
          socialMediaPostType: 4
        }
      },
      favicon: {
        url: THUMB_URL
      }
    },
    { quoted: global.fmeta || m }
  )
}

handler.help = ['quotebucin']
handler.tags = ['quotes']
handler.command = ['quotebucin']
handler.limit = true
handler.register = true

export default handler

let cachedThumb = null
async function getThumbUrl(url) {
  if (cachedThumb) return cachedThumb
  try {
    const localThumb = path.join(process.cwd(), 'assets/quotes-thumb.jpg')
    const raw = fs.existsSync(localThumb) ? fs.readFileSync(localThumb) : Buffer.from(await (await fetch(url, { signal: AbortSignal.timeout(8000) })).arrayBuffer())

    cachedThumb = await sharp(raw)
      .resize(1280, 720, {
        fit: 'cover',
        position: 'center'
      })
      .jpeg({ quality: 90 })
      .toBuffer()
    return cachedThumb
  } catch {
    return Buffer.alloc(0)
  }
}

async function createHighQualityThumbnail(conn, thumb) {
  try {
    if (!thumb || !thumb.length) return null

    const { imageMessage } = await prepareWAMessageMedia(
      { image: thumb },
      {
        upload: conn.waUploadToServer,
        mediaTypeOverride: 'thumbnail-link'
      }
    )

    imageMessage.width = 1280
    imageMessage.height = 720

    return imageMessage
  } catch {
    return null
  }
}