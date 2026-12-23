// DAFZZ BOT
import '../../lib/dinomd-shim.mjs'

const MAX_IMAGE_BYTES = 15 * 1024 * 1024
const MAX_PIXELS = 16_000_000
const MAX_TEXT_LENGTH = 90
const OUTPUT_SIZE = 1080
const BRAT_GREEN = { r: 138, g: 206, b: 0 }

function escapeXml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;'
    })[char])
}

function wrapText(value, maxChars = 22) {
    const words = String(value || '').trim().split(/\s+/).filter(Boolean)
    const lines = []
    let line = ''

    for (const word of words) {
        const next = line ? `${line} ${word}` : word
        if (next.length > maxChars && line) {
            lines.push(line)
            line = word
        } else {
            line = next
        }
    }
    if (line) lines.push(line)
    return lines.slice(0, 3)
}

function makeTextOverlay(value) {
    const lines = wrapText(value)
    if (!lines.length) return null

    const fontSize = lines.length === 1 ? 82 : 68
    const lineHeight = fontSize * 1.08
    const startY = 850 - ((lines.length - 1) * lineHeight) / 2
    const text = lines.map((line, index) =>
        `<text x="540" y="${startY + index * lineHeight}" text-anchor="middle" dominant-baseline="middle" fill="#101500" font-family="Arial, Helvetica, sans-serif" font-size="${fontSize}" font-weight="700" filter="url(#soft)">${escapeXml(line)}</text>`
    ).join('')

    return Buffer.from(`<svg width="1080" height="1080" viewBox="0 0 1080 1080">
      <defs><filter id="soft"><feGaussianBlur stdDeviation="1.1"/></filter></defs>
      ${text}
    </svg>`)
}

async function getImageSource(m) {
    const source = m.quoted || m
    const mime = source.mimetype || source.msg?.mimetype || source.mediaType || ''
    if (!/^image\//i.test(mime) && !source.isImage && source.type !== 'imageMessage' && !m.isImage) {
        return { error: 'Kirim foto dengan caption perintah atau reply foto, lalu ketik *.bratfoto*.' }
    }

    try {
        const download = typeof source.download === 'function' ? source.download.bind(source)
            : typeof m.download === 'function' ? m.download.bind(m) : null
        if (!download) return { error: 'Fungsi unduh foto tidak tersedia. Coba kirim ulang fotonya.' }
        const buffer = await download()
        if (!Buffer.isBuffer(buffer) || !buffer.length) {
            return { error: 'Foto gagal diunduh. Coba kirim ulang sebagai gambar.' }
        }
        if (buffer.length > MAX_IMAGE_BYTES) {
            return { error: 'Ukuran foto terlalu besar. Maksimal 15 MB.' }
        }
        return { buffer, mime }
    } catch (error) {
        return { error: `Gagal mengunduh foto: ${error.message}` }
    }
}

export default {
    name: 'bratfoto',
    command: ['bratfoto'],
    category: 'maker',
    desc: 'Ubah foto menjadi efek Brat hijau.',
    usage: '.bratfoto (reply/kirim foto) [teks opsional]',
    example: '.bratfoto DAFZZ BOT',

    execute: async (denn, m, { prefix, text }) => {
        const query = String(text || '').trim()
        if (query.length > MAX_TEXT_LENGTH) {
            return m.reply(`Teks terlalu panjang. Maksimal ${MAX_TEXT_LENGTH} karakter.`)
        }

        const source = await getImageSource(m)
        if (source.error) {
            return m.reply(
                `📸 *BRAT FOTO*\n\n${source.error}\n\n` +
                `Contoh: reply foto lalu ketik *${prefix}bratfoto DAFZZ BOT*\n` +
                `Teks bersifat opsional.`
            )
        }

        try {
            await m.reply('⏳ Sedang mengubah foto ke gaya Brat...')
            const sharpModule = await import('sharp')
            const sharp = sharpModule.default || sharpModule
            const metadata = await sharp(source.buffer, { limitInputPixels: MAX_PIXELS }).metadata()

            if (!metadata.width || !metadata.height) {
                throw new Error('Format foto tidak dapat dibaca.')
            }
            if (metadata.width * metadata.height > MAX_PIXELS) {
                throw new Error('Resolusi foto terlalu besar. Maksimal 16 megapiksel.')
            }

            const pipeline = sharp(source.buffer, { limitInputPixels: MAX_PIXELS })
                .rotate()
                .resize(OUTPUT_SIZE, OUTPUT_SIZE, {
                    fit: 'cover',
                    position: 'attention',
                    withoutEnlargement: false
                })
                .greyscale()
                .tint(BRAT_GREEN)
                .modulate({ brightness: 1.08 })
                .png({ compressionLevel: 8 })

            const overlay = makeTextOverlay(query)
            if (overlay) pipeline.composite([{ input: overlay }])

            const output = await pipeline.jpeg({ quality: 88, mozjpeg: true }).toBuffer()
            if (!output.length) throw new Error('Hasil gambar kosong.')

            await denn.sendMessage(m.chat, {
                image: output,
                mimetype: 'image/jpeg',
                caption: `🟩 *BRAT FOTO BERHASIL*\n${query ? `✦ Teks: ${query}\n` : ''}✦ Efek: Brat Green Duotone`
            }, { quoted: m.raw || m })
        } catch (error) {
            console.error('[BRATFOTO ERROR]', error)
            return m.reply(`✕ Gagal memproses foto Brat: ${error.message || 'Kesalahan tidak diketahui.'}`)
        }
    }
}
