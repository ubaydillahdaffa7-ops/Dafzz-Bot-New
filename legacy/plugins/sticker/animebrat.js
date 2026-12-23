/*
 * Anime Brat Sticker — renderer lokal berbasis Jimp.
 * Tidak memakai sharp, wa-sticker-formatter, atau native Canvas.
 */
const fs = require('node:fs')
const path = require('node:path')
const JimpModule = require('jimp')
const Jimp = JimpModule.default || JimpModule
const config = require('../../settings')

const pluginConfig = {
    name: 'animebrat',
    alias: [],
    category: 'sticker',
    description: 'Membuat sticker anime brat dari aset lokal',
    usage: '.animebrat <text>',
    example: '.animebrat Hai semua',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 10,
    energi: 1,
    isEnabled: true
}

const ASSET_DIR = path.resolve(__dirname, '../../assets/brat')
const TEMPLATES = [
    { file: 'bratanime.jpeg', paper: { x: .193, y: .449, w: .622, h: .368 } },
    { file: 'bratchika.jpeg', paper: { x: .163, y: .532, w: .575, h: .405 } },
    { file: 'bratkobato.jpeg', paper: { x: .433, y: .430, w: .500, h: .338 } },
    { file: 'bratmenhera.jpeg', paper: { x: .289, y: .025, w: .456, h: .326 } },
    { file: 'bratnezuko.jpeg', paper: { x: .118, y: .449, w: .733, h: .376 } },
    { file: 'bratruromiya.jpeg', paper: { x: .201, y: .520, w: .318, h: .300 } },
    { file: 'bratumaru.jpeg', paper: { x: .166, y: .468, w: .548, h: .350 } }
]

const FONT_OPTIONS = [
    Jimp.FONT_SANS_64_BLACK,
    Jimp.FONT_SANS_32_BLACK,
    Jimp.FONT_SANS_16_BLACK,
    Jimp.FONT_SANS_8_BLACK
]

function wrapText(font, value, maxWidth) {
    const words = value.split(/\s+/).filter(Boolean)
    const lines = []
    let line = ''

    for (const word of words) {
        const candidate = line ? line + ' ' + word : word
        if (Jimp.measureText(font, candidate) <= maxWidth) {
            line = candidate
            continue
        }

        if (line) lines.push(line)
        if (Jimp.measureText(font, word) <= maxWidth) {
            line = word
            continue
        }

        let part = ''
        for (const char of [...word]) {
            if (part && Jimp.measureText(font, part + char) > maxWidth) {
                lines.push(part)
                part = char
            } else {
                part += char
            }
        }
        line = part
    }

    if (line) lines.push(line)
    return lines
}

async function createAnimeBratImage(value) {
    const available = TEMPLATES.filter(item => fs.existsSync(path.join(ASSET_DIR, item.file)))
    if (!available.length) {
        throw new Error('Aset Anime Brat tidak ditemukan di legacy/assets/brat')
    }

    const selected = available[Math.floor(Math.random() * available.length)]
    const image = await Jimp.read(path.join(ASSET_DIR, selected.file))
    const paper = {
        x: Math.round(selected.paper.x * image.bitmap.width),
        y: Math.round(selected.paper.y * image.bitmap.height),
        w: Math.round(selected.paper.w * image.bitmap.width),
        h: Math.round(selected.paper.h * image.bitmap.height)
    }
    const paddingX = Math.max(8, Math.round(paper.w * .065))
    const paddingY = Math.max(8, Math.round(paper.h * .09))
    const maxWidth = paper.w - paddingX * 2
    const maxHeight = paper.h - paddingY * 2

    let fitted = null
    for (const fontPath of FONT_OPTIONS) {
        const font = await Jimp.loadFont(fontPath)
        const lines = wrapText(font, value, maxWidth)
        const lineHeight = font.common.lineHeight || 64
        if (lines.length <= 7 && lines.length * lineHeight <= maxHeight) {
            fitted = { font, lines, lineHeight }
            break
        }
    }

    if (!fitted) {
        const font = await Jimp.loadFont(Jimp.FONT_SANS_8_BLACK)
        fitted = {
            font,
            lines: wrapText(font, value, maxWidth).slice(0, 7),
            lineHeight: font.common.lineHeight || 8
        }
    }

    const totalHeight = fitted.lines.length * fitted.lineHeight
    let y = paper.y + Math.max(0, (paper.h - totalHeight) / 2)
    for (const line of fitted.lines) {
        const lineWidth = Jimp.measureText(fitted.font, line)
        const x = paper.x + Math.max(0, (paper.w - lineWidth) / 2)
        image.print(fitted.font, x, y, line)
        y += fitted.lineHeight
    }

    return image.getBufferAsync(Jimp.MIME_PNG)
}

async function handler(m, { sock }) {
    const value = (m.args || []).join(' ').trim()
    if (!value) {
        return m.reply(`▣ *ʙʀᴀᴛ ᴀɴɪᴍᴇ sᴛɪᴄᴋᴇʀ*

> Masukkan teks yang ingin ditampilkan.

\`Contoh: ${m.prefix}animebrat Hai semua\``)
    }
    if (value.length > 180) {
        return m.reply('Teks terlalu panjang. Maksimal 180 karakter agar muat pada template.')
    }

    m.react('⏳')
    try {
        const imageBuffer = await createAnimeBratImage(value)
        if (typeof sock.sendImageAsSticker !== 'function') {
            throw new Error('Fungsi konversi sticker DAFZZ tidak tersedia pada koneksi ini.')
        }

        await sock.sendImageAsSticker(m.chat, imageBuffer, m, {
            packname: config.sticker?.packname,
            author: config.sticker?.author
        })
        m.react('✓')
    } catch (error) {
        console.error('[animebrat] Gagal membuat sticker:', error)
        m.react('✕')
        return m.reply(
            '✕ *Gagal membuat Anime Brat Sticker*\n\n> ' +
            String(error.message || error).slice(0, 220)
        )
    }
}

module.exports = { config: pluginConfig, handler }
