// DAFZZ BOT
import '../../lib/dinomd-shim.mjs'

const MAX_IMAGE_BYTES = 15 * 1024 * 1024
const MAX_PIXELS = 16_000_000
const MAX_TEXT_LENGTH = 90
const OUTPUT_SIZE = 1080
const BRAT_GREEN = { r: 138, g: 206, b: 0 }

function wrapText(value, maxChars = 22) {
    const words = String(value || '').trim().split(/\\s+/).filter(Boolean)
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

async function getImageSource(m) {
    const source = m.quoted || m
    const mime = source.mimetype || source.msg?.mimetype || source.mediaType || ''
    if (!/^image\\//i.test(mime) && !source.isImage && source.type !== 'imageMessage' && !m.isImage) {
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

// Proses piksel secara lokal dengan Jimp agar kompatibel dengan Android/Termux.
// Tidak memakai Sharp atau modul native libvips.
async function makeBratImage(buffer, text) {
    const jimpModule = await import('jimp')
    const Jimp = jimpModule.Jimp || jimpModule.default || jimpModule
    const image = await Jimp.read(buffer)

    if (!image.bitmap?.width || !image.bitmap?.height) {
        throw new Error('Format foto tidak dapat dibaca.')
    }
    if (image.bitmap.width * image.bitmap.height > MAX_PIXELS) {
        throw new Error('Resolusi foto terlalu besar. Maksimal 16 megapiksel.')
    }

    image.cover(OUTPUT_SIZE, OUTPUT_SIZE)

    const pixels = image.bitmap.data
    for (let i = 0; i < pixels.length; i += 4) {
        const luminance = Math.round(
            pixels[i] * 0.299 + pixels[i + 1] * 0.587 + pixels[i + 2] * 0.114
        )
        // Duotone hijau: area gelap tetap gelap, area terang menjadi hijau Brat.
        const shade = Math.max(0, Math.min(255, Math.round(luminance * 1.08)))
        pixels[i] = Math.round(shade * (BRAT_GREEN.r / 255) * 0.72)
        pixels[i + 1] = Math.min(255, shade)
        pixels[i + 2] = Math.round(shade * (BRAT_GREEN.b / 255))
    }

    if (text) {
        try {
            const font = await Jimp.loadFont(Jimp.FONT_SANS_64_BLACK)
            const lines = wrapText(text)
            const lineHeight = 76
            const startY = 820 - ((lines.length - 1) * lineHeight) / 2
            for (let i = 0; i < lines.length; i++) {
                image.print(
                    font,
                    0,
                    startY + i * lineHeight,
                    {
                        text: lines[i],
                        alignmentX: Jimp.HORIZONTAL_ALIGN_CENTER ?? 2,
                        alignmentY: Jimp.VERTICAL_ALIGN_MIDDLE ?? 2
                    },
                    OUTPUT_SIZE,
                    lineHeight
                )
            }
        } catch (error) {
            throw new Error(`Gagal menambahkan teks: ${error.message}`)
        }
    }

    return image.getBufferAsync(Jimp.MIME_JPEG)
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
                `📸 *BRAT FOTO*\\n\\n${source.error}\\n\\n` +
                `Contoh: reply foto lalu ketik *${prefix}bratfoto DAFZZ BOT*\\n` +
                `Teks bersifat opsional.`
            )
        }

        try {
            await m.reply('⏳ Sedang mengubah foto ke gaya Brat...')
            const output = await makeBratImage(source.buffer, query)
            if (!output?.length) throw new Error('Hasil gambar kosong.')

            await denn.sendMessage(m.chat, {
                image: output,
                mimetype: 'image/jpeg',
                caption: `🟩 *BRAT FOTO BERHASIL*\\n${query ? `✦ Teks: ${query}\\n` : ''}✦ Efek: Brat Green Duotone`
            }, { quoted: m.raw || m })
        } catch (error) {
            console.error('[BRATFOTO ERROR]', error)
            return m.reply(`✕ Gagal memproses foto Brat: ${error.message || 'Kesalahan tidak diketahui.'}`)
        }
    }
}
