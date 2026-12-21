/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const fs = require('fs')
const path = require('path')
const { execFile } = require('child_process')
const { promisify } = require('util')
const amRender = require('am-render')
const { amConfigureNativeEnv, amEnsureNativeReady } = require('../../lib/jjamHelper')
const { downloadContentFromMessage } = require('@whiskeysockets/baileys')

const execFileAsync = promisify(execFile)

function newAM() {
    amConfigureNativeEnv()
    if (typeof amRender.createAM === 'function') return amRender.createAM()
    return amRender.AM
}

const pluginConfig = {
    name: 'ampreset',
    alias: [],
    category: 'tools',
    description: 'Render preset AM dengan foto dan audio custom',
    usage: '.ampreset render <share link AM>',
    example: '.ampreset render https://alightcreative.com/am/share/...',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 0,
    energi: 0,
    isEnabled: true,
}

const TMP_DIR = path.join(process.cwd(), 'tmp', 'dino-ampreset')
const RENDER_OPTIONS = { height: 480, fps: 30, quality: 'high' }
const LOAD_TIMEOUT = 120000

const sessions = new Map()

function ensureTmp() {
    fs.mkdirSync(TMP_DIR, { recursive: true })
}

function getSenderJid(m) {
    return m?.sender || m?.participant || m?.key?.participant || ''
}

function makeSessionId(chat) {
    return `${String(chat).replace(/\W/g, '')}_${Date.now()}`
}

function mimeToExt(mime = '') {
    if (mime.includes('png')) return 'png'
    if (mime.includes('webp')) return 'webp'
    if (mime.includes('ogg')) return 'ogg'
    if (mime.includes('mpeg') || mime.includes('mp3')) return 'mp3'
    if (mime.includes('mp4') || mime.includes('m4a')) return 'm4a'
    return 'jpg'
}

function cleanupSession(state) {
    if (!state?.id) return
    try {
        for (const file of fs.readdirSync(TMP_DIR)) {
            if (file.startsWith(state.id)) {
                fs.rmSync(path.join(TMP_DIR, file), { force: true })
            }
        }
    } catch {}
}

function parseInput(m, text, extraArgs) {
    if (Array.isArray(extraArgs) && extraArgs.length) {
        const list = extraArgs.map(String)
        if (list[0].toLowerCase() === 'ampreset') list.shift()
        return list
    }

    const candidates = [
        text,
        m?.text,
        m?.body,
        m?.message?.conversation,
        m?.message?.extendedTextMessage?.text
    ]

    const raw = candidates.find(v => typeof v === 'string' && v.trim()) || ''
    console.log('[ARAA AM PRESET] input:', JSON.stringify(raw))

    const cleaned = raw.trim().replace(/^[.!#\/]?ampreset\s*/i, '').trim()
    return cleaned ? cleaned.split(/\s+/) : []
}

async function streamToBuffer(stream) {
    const chunks = []
    for await (const chunk of stream) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
    }
    return Buffer.concat(chunks)
}

async function toMp3(inputPath, outputPath) {
    await execFileAsync('ffmpeg', [
        '-y', '-i', inputPath,
        '-vn', '-ac', '2', '-ar', '44100',
        '-c:a', 'libmp3lame', '-q:a', '2',
        outputPath
    ])
    if (!fs.existsSync(outputPath) || fs.statSync(outputPath).size === 0) {
        throw new Error('Konversi audio ke MP3 gagal.')
    }
    return outputPath
}

function unwrapMessage(message) {
    if (!message) return null
    let msg = message
    if (msg.ephemeralMessage?.message) msg = msg.ephemeralMessage.message
    if (msg.viewOnceMessage?.message) msg = msg.viewOnceMessage.message
    if (msg.viewOnceMessageV2?.message) msg = msg.viewOnceMessageV2.message
    if (msg.viewOnceMessageV2Extension?.message) msg = msg.viewOnceMessageV2Extension.message
    if (msg.documentWithCaptionMessage?.message) msg = msg.documentWithCaptionMessage.message
    return msg
}

function getRawQuotedMessage(m) {
    const message = m?.message
    if (!message) return m?.quoted?.message || m?.quoted?.msg || null

    const extended = message.extendedTextMessage
    if (extended?.contextInfo?.quotedMessage) return extended.contextInfo.quotedMessage

    for (const key of Object.keys(message)) {
        const node = message[key]
        if (node?.contextInfo?.quotedMessage) return node.contextInfo.quotedMessage
    }

    if (message.contextInfo?.quotedMessage) return message.contextInfo.quotedMessage
    if (m?.quoted?.message) return m.quoted.message
    if (m?.quoted?.msg) return m.quoted.msg
    return null
}

function getQuotedMediaNode(raw, type) {
    const msg = unwrapMessage(raw)
    if (!msg) return null

    if (type === 'image') {
        return msg.imageMessage
            || msg.viewOnceMessage?.message?.imageMessage
            || msg.viewOnceMessageV2?.message?.imageMessage
            || null
    }

    if (msg.audioMessage) return msg.audioMessage
    if (msg.documentMessage?.mimetype?.startsWith('audio/')) return msg.documentMessage
    return null
}

async function downloadQuotedMedia(m, type) {
    const raw = getRawQuotedMessage(m)
    if (!raw) throw new Error('Pesan yang di-reply tidak ditemukan.')

    const node = getQuotedMediaNode(raw, type)
    if (!node) {
        throw new Error(type === 'image'
            ? 'Yang direply harus berupa foto.'
            : 'Yang direply harus berupa audio/VN.')
    }
    if (!node.mediaKey && !node.url && !node.directPath) {
        throw new Error('Data media WhatsApp tidak lengkap.')
    }

    let stream
    try {
        stream = await downloadContentFromMessage(node, type === 'image' ? 'image' : 'audio')
    } catch (e) {
        console.error(`[ARAA AM PRESET] Download ${type} error:`, e)
        throw new Error(`Gagal mendownload ${type} dari WhatsApp.`)
    }

    const buffer = await streamToBuffer(stream)
    if (!buffer.length) throw new Error(`${type} hasil download kosong.`)

    return {
        buffer,
        mime: node.mimetype || (type === 'image' ? 'image/jpeg' : 'audio/ogg')
    }
}

async function inspectPreset(presetUrl) {
    await amEnsureNativeReady()
    const am = newAM()
    try {
        await am.loadPreset(presetUrl)
        await am.waitReady(LOAD_TIMEOUT)

        const slots = am.getMediaSlots() || []
        const tracks = am.getAudioTracks() || []

        return {
            totalSlots: slots.length,
            hasAudio: Array.isArray(tracks) ? tracks.length > 0 : !!tracks
        }
    } finally {
        await am.close().catch(() => {})
    }
}

const HELP_TEXT =
`╭─〔 *DAFZZ BOT — ALIGHT MOTION PRESET* 〕
│
│ .ampreset render <share link AM>
│ .ampreset confirm
│ .ampreset cancel
│
╰─ © ᴅᴀꜰᴢᴢ ʙᴏᴛ • ᴀʟɪɢʜᴛ ᴍᴏᴛɪᴏɴ

*Cara pakai:*

1. Ketik:
.ampreset render <share link AM>

2. Reply foto lalu ketik:
add

3. (Opsional) Reply audio/VN lalu ketik:
add audio

4. Jika semua lengkap:
.ampreset confirm`

async function handler(m, { sock, text, args: extraArgs }) {
    const conn = sock
    const args = parseInput(m, text, extraArgs)
    const action = (args.shift() || 'help').toLowerCase()

    if (action === 'cancel') {
        const state = sessions.get(m.chat)
        if (!state) return m.reply('Tidak ada render AM Preset yang aktif.')

        if (state.am) {
            try { state.am.cancelRender() } catch {}
        }

        cleanupSession(state)
        sessions.delete(m.chat)
        return m.reply('✓ Render AM Preset dibatalkan.')
    }

    if (action === 'help' || action === 'menu') {
        return m.reply(HELP_TEXT)
    }

    if (action === 'render') {
        const presetUrl = args.join(' ').trim()

        if (!presetUrl) {
            return m.reply(
`Contoh:

.ampreset render https://alightcreative.com/am/share/...

Gunakan share link AM atau URL XML preset.`
            )
        }

        if (sessions.has(m.chat)) {
            return m.reply(
`▲ Masih ada sesi AM Preset aktif.

Gunakan:
*.ampreset cancel*`
            )
        }

        try {
            await m.reply(`◌ *Mengecek AM Preset...*\n\nSumber: ${presetUrl}`)

            const info = await inspectPreset(presetUrl)

            if (!info.totalSlots) {
                return m.reply('✕ Tidak ada photo slot yang terdeteksi di preset ini.')
            }

            ensureTmp()

            sessions.set(m.chat, {
                id: makeSessionId(m.chat),
                preset: presetUrl,
                totalSlots: info.totalSlots,
                hasAudio: info.hasAudio,
                photos: [],
                audioPath: null,
                sender: getSenderJid(m),
                isRendering: false,
                am: null
            })

            return m.reply(
`▣ *SESI PRESET DIBUKA*

Sumber:
${presetUrl}

Dibutuhkan:
*${info.totalSlots} foto*

Audio Bawaan:
*${info.hasAudio ? 'Ada ✓' : 'Tidak Ada ✕'}*

━━━━━━━━━━━━━━━━━━

▣ Reply foto lalu ketik:
\`add\`

♪ Reply audio/VN lalu ketik:
\`add audio\`

${info.hasAudio
    ? 'Audio bawaan preset dipakai kalau tidak mengirim audio sendiri.'
    : '▲ Preset ini tidak punya audio bawaan. Disarankan kirim audio dengan `add audio`.'}

Setelah semua lengkap:
*.ampreset confirm*`
            )

        } catch (e) {
            console.error('[ARAA AM PRESET INIT]', e)
            sessions.delete(m.chat)
            return m.reply(`✕ *AM Preset Error*\n\n${e.message || e}`)
        }
    }

    if (action === 'confirm') {
        const state = sessions.get(m.chat)

        if (!state) {
            return m.reply(
                'Tidak ada sesi render yang sedang berjalan.\n\nMulai dengan `.ampreset render <share link>`'
            )
        }

        if (state.sender !== getSenderJid(m)) {
            return m.reply('Hanya pembuat sesi yang bisa melakukan confirm.')
        }

        if (state.isRendering) {
            return m.reply('◌ Sedang merender, mohon tunggu...')
        }

        if (state.photos.length < state.totalSlots) {
            return m.reply(
`▲ Slot foto belum lengkap!

Foto: ${state.photos.length}/${state.totalSlots}

Reply foto lagi dengan \`add\`.`
            )
        }

        state.isRendering = true

        const outFile = path.join(TMP_DIR, `${state.id}_out.mp4`)
        let audioWarning = null
        let am = null

        try {
            await amEnsureNativeReady()
            am = newAM()
            state.am = am

            await m.reply(
`◌ *Mempersiapkan Render...*

▣ Sumber: ${state.preset}
▣ Foto: ${state.photos.length}/${state.totalSlots}
♪ Audio: ${state.audioPath ? 'Custom' : (state.hasAudio ? 'Bawaan Preset' : 'Tidak ada')}

◷ Render cukup berat, mohon tunggu.`
            )

            if (typeof am.onLog === 'function') {
                am.onLog(msg => console.log('[ARAA AM PRESET]', msg))
            }

            await am.loadPreset(state.preset)
            await am.waitReady(LOAD_TIMEOUT)

            const slots = am.getMediaSlots() || []

            if (slots.length < state.photos.length) {
                throw new Error(`Slot preset (${slots.length}) lebih sedikit dari foto (${state.photos.length}).`)
            }

            for (let i = 0; i < state.photos.length; i++) {
                const slot = slots[i]
                console.log(`[ARAA AM PRESET] Foto ${i + 1}/${state.totalSlots} → slot ${slot.id}`)
                await am.applyMedia(slot.id, state.photos[i])
            }

            if (state.audioPath) {
                await am.setAudio(state.audioPath)

                const tracks = am.getAudioTracks() || []
                const count = Array.isArray(tracks) ? tracks.length : (tracks ? 1 : 0)

                if (count === 0) {
                    throw new Error('Audio gagal dipasang ke preset. Kirim ulang audio lalu ketik `add audio`.')
                }
            } else if (!state.hasAudio) {
                audioWarning = '▲ Preset tidak punya audio dan tidak ada audio custom. Video dibuat tanpa audio.'
            }

            console.log('[ARAA AM PRESET] Mulai render...')

            const report = await am.renderVideo({
                ...RENDER_OPTIONS,
                outputFile: outFile,
                overwrite: true,
                onProgress: p => {
                    if (p?.progressPct !== undefined) {
                        console.log(`[ARAA AM PRESET] Progress ${p.progressPct}%`)
                    }
                }
            })

            if (report && report.success === false) {
                throw new Error('Render tidak berhasil.')
            }

            if (!fs.existsSync(outFile)) {
                throw new Error('File video hasil render tidak ditemukan.')
            }

            const videoBuffer = fs.readFileSync(outFile)
            if (!videoBuffer.length) throw new Error('Video hasil render kosong.')

            console.log(`[ARAA AM PRESET] Video size: ${(videoBuffer.length / 1024 / 1024).toFixed(2)} MB`)

            await conn.sendMessage(
                m.chat,
                {
                    video: videoBuffer,
                    mimetype: 'video/mp4',
                    caption:
`▣ *AM PRESET SELESAI*

▣ Foto: ${state.photos.length}/${state.totalSlots}
♪ Audio: ${state.audioPath ? 'Custom Audio' : (state.hasAudio ? 'Audio Bawaan Preset' : 'Tanpa Audio')}
${audioWarning ? `\n${audioWarning}\n` : ''}
© ᴅᴀꜰᴢᴢ ʙᴏᴛ • ᴀʟɪɢʜᴛ ᴍᴏᴛɪᴏɴ`
                },
                { quoted: m }
            )

            return true

        } catch (e) {
            console.error('[ARAA AM PRESET RENDER]', e)
            return m.reply(`✕ *Render Gagal*\n\n${e.message || e}`)

        } finally {
            if (am) await am.close().catch(() => {})
            cleanupSession(state)
            sessions.delete(m.chat)
        }
    }

    return m.reply(
`✕ Command tidak dikenal.

Gunakan:
*.ampreset help*`
    )
}

async function before(m, { sock }) {
    try {
        if (m.fromMe === true || m.key?.fromMe === true) return false

        const textNormal = String(m.text || m.body || '')
            .toLowerCase()
            .trim()
            .replace(/^[.!#\/]/, '')

        const isAddPhoto = textNormal === 'add' || textNormal === 'jj add'
        const isAddAudio = textNormal === 'add audio' || textNormal === 'jj audio'

        if (!isAddPhoto && !isAddAudio) return false

        const state = sessions.get(m.chat)
        if (!state || state.isRendering) return false
        if (getSenderJid(m) !== state.sender) return false

        if (!m.quoted) {
            await m.reply(
                isAddPhoto
                    ? '▲ Reply foto lalu ketik `add`.'
                    : '▲ Reply audio/VN lalu ketik `add audio`.'
            )
            return true
        }

        if (isAddPhoto) {
            if (state.photos.length >= state.totalSlots) {
                await m.reply(
`✓ Semua slot foto sudah penuh!

▣ ${state.photos.length}/${state.totalSlots}

Ketik:
*.ampreset confirm*`
                )
                return true
            }

            try {
                ensureTmp()

                const image = await downloadQuotedMedia(m, 'image')
                const index = state.photos.length
                const filePath = path.join(
                    TMP_DIR,
                    `${state.id}_photo_${index}.${mimeToExt(image.mime)}`
                )

                fs.writeFileSync(filePath, image.buffer)
                state.photos.push(filePath)

                const remaining = state.totalSlots - state.photos.length
                let balasan = `▣ *Foto ${index + 1}/${state.totalSlots} ditambahkan!*`

                if (remaining > 0) {
                    balasan += `\n\nSisa: ${remaining} foto lagi.`
                } else {
                    balasan += `\n\n✦ *SEMUA SLOT FOTO LENGKAP!*\n\nKetik:\n*.ampreset confirm*`
                }

                await m.reply(balasan)
                return true

            } catch (e) {
                console.error('[ARAA AM PRESET] Add photo error:', e)
                await m.reply(`✕ Gagal menambahkan foto:\n\n${e.message || e}`)
                return true
            }
        }

        if (isAddAudio) {
            try {
                ensureTmp()

                const audio = await downloadQuotedMedia(m, 'audio')
                if (!audio.buffer.length) throw new Error('Audio kosong.')

                const rawPath = path.join(TMP_DIR, `${state.id}_audio_raw.${mimeToExt(audio.mime)}`)
                const mp3Path = path.join(TMP_DIR, `${state.id}_audio.mp3`)

                fs.writeFileSync(rawPath, audio.buffer)
                await toMp3(rawPath, mp3Path)
                fs.rmSync(rawPath, { force: true })

                state.audioPath = mp3Path

                const sizeMb = (audio.buffer.length / 1024 / 1024).toFixed(2)

                let balasanAudio =
`♪ *Audio berhasil ditambahkan!*

Format: \`${audio.mime}\` → MP3
Ukuran: ${sizeMb} MB`

                if (state.photos.length === state.totalSlots) {
                    balasanAudio += `\n\n✦ *SEMUA BAHAN LENGKAP!*\n\nKetik:\n*.ampreset confirm*`
                } else {
                    const remaining = state.totalSlots - state.photos.length
                    balasanAudio += `\n\n▣ Foto masih kurang: ${remaining} foto lagi.`
                }

                await m.reply(balasanAudio)
                return true

            } catch (e) {
                console.error('[ARAA AM PRESET] Add audio error:', e)
                await m.reply(`✕ Gagal menambahkan audio:\n\n${e.message || e}`)
                return true
            }
        }

    } catch (e) {
        console.error('[ARAA AM PRESET BEFORE]', e)
        return false
    }
}

module.exports = {
    config: pluginConfig,
    handler,
    before
}
handler.help = ['ampreset render <url>', 'ampreset confirm', 'ampreset cancel']
handler.tags = ['tools', 'alightmotion']
handler.command = ['ampreset']
handler.before = before
