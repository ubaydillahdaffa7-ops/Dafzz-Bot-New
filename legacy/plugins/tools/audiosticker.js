/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const { prepareWAMessageMedia, proto, downloadMediaMessage, downloadContentFromMessage } = require('@whiskeysockets/baileys')
const { randomBytes } = require('node:crypto')
const { execFile } = require('node:child_process')
const { promisify } = require('node:util')
const fs = require('node:fs/promises')
const path = require('node:path')
const os = require('node:os')
const execFileAsync = promisify(execFile)

const {
    MAX_SMUSIK_SECONDS,
    parseCropRatio,
    probeMediaInfo,
    cropAndResizeWebpBuffer,
    convertVideoToAnimatedStickerWebp,
    convertImageToStaticStickerWebp
} = require('../../lib/smusikHelper')
const { parseChannelRef, resolveChannelMetadata } = require('../../lib/playchHelper')

const MAX_DURATION = MAX_SMUSIK_SECONDS
const SESSION_SECONDS = 60

if (!globalThis.__audioStickerSessions) {
    globalThis.__audioStickerSessions = new Map()
}
const sessions = globalThis.__audioStickerSessions

const pluginConfig = {
    name: 'audiosticker',
    alias: ['smusik', 'chsmusik', 'smusikch'],
    category: 'tools',
    description: 'Membuat stiker gambar/GIF/video bersuara maks 1 menit, support crop ratio (1:1) & channel',
    usage: '.smusik [ratio 1:1] [ch/link_ch] [pack|author] (reply/kirim foto/video/audio)',
    example: '.smusik 1:1',
    isOwner: false,
    isPremium: true,
    isGroup: false,
    isPrivate: false,
    cooldown: 10,
    energi: 2,
    isEnabled: true
}

function patchProtoInstance(p) {
    const M = p?.Message
    if (!M || M.__audioStickerPatchedV3) return

    if (M.StickerMessage) {
        const prevStickerEncode = M.StickerMessage.encode
        M.StickerMessage.encode = function (message, writer) {
            const audio = message?.audioMessage
            if (audio && Object.prototype.hasOwnProperty.call(message, 'audioMessage')) {
                delete message.audioMessage
            }
            const w = prevStickerEncode.call(this, message, writer)
            if (audio && M.AudioMessage) {
                message.audioMessage = audio
                M.AudioMessage.encode(audio, w.uint32(210).fork()).ldelim()
            }
            return w
        }

        if (typeof M.StickerMessage.fromObject === 'function') {
            const prevStickerFromObj = M.StickerMessage.fromObject
            M.StickerMessage.fromObject = function (object) {
                const msg = prevStickerFromObj.call(this, object)
                if (object?.audioMessage) {
                    msg.audioMessage = M.AudioMessage?.fromObject
                        ? M.AudioMessage.fromObject(object.audioMessage)
                        : object.audioMessage
                }
                return msg
            }
        }
    }

    const prevMsgEncode = M.encode
    M.encode = function (message, writer) {
        const asm = message?.audioStickerMessage
        if (asm) {
            if (Object.prototype.hasOwnProperty.call(message, 'stickerMessage')) {
                delete message.stickerMessage
            }
            if (Object.prototype.hasOwnProperty.call(message, 'audioStickerMessage')) {
                delete message.audioStickerMessage
            }
        }
        const w = prevMsgEncode.call(this, message, writer)
        if (asm && M.FutureProofMessage) {
            message.audioStickerMessage = asm
            M.FutureProofMessage.encode(asm, w.uint32(1074).fork()).ldelim()
        }
        return w
    }

    if (typeof M.fromObject === 'function') {
        const prevMsgFromObj = M.fromObject
        M.fromObject = function (object) {
            const msg = prevMsgFromObj.call(this, object)
            if (object?.audioStickerMessage) {
                const inner = object.audioStickerMessage.message || object.audioStickerMessage
                if (inner?.stickerMessage && object.audioStickerMessage.message?.stickerMessage?.audioMessage) {
                    inner.stickerMessage.audioMessage = object.audioStickerMessage.message.stickerMessage.audioMessage
                }
                msg.audioStickerMessage = { message: inner }
                delete msg.stickerMessage
                if (inner) {
                    Object.setPrototypeOf(msg, inner)
                }
            }
            return msg
        }
    }
    M.__audioStickerPatchedV3 = true
}

async function ensurePatched() {
    patchProtoInstance(proto)
    for (const pkg of ['@whiskeysockets/baileys', 'baileys', '@rexxhayanasi/elaina-baileys']) {
        try {
            const mod = require(pkg)
            if (mod?.proto) patchProtoInstance(mod.proto)
            if (mod?.default?.proto) patchProtoInstance(mod.default.proto)
        } catch {}
    }
}

function getSessionKey(m) { return `${m.chat}:${m.sender}` }
function clearUserSession(key) {
    const existing = sessions.get(key)
    if (existing?.timer) clearTimeout(existing.timer)
    sessions.delete(key)
}

function unwrapMessageContainer(raw) {
    let cur = raw
    for (let i = 0; i < 6 && cur; i++) {
        const next = cur.ephemeralMessage?.message || cur.viewOnceMessageV2?.message || cur.viewOnceMessage?.message || cur.documentWithCaptionMessage?.message || cur.editedMessage?.message
        if (!next) break
        cur = next
    }
    return cur || {}
}

function detectMediaInfo(node) {
    if (!node) return { kind: null, mime: '', seconds: 0, mediaObj: null, dlType: null }
    const container = unwrapMessageContainer(node.message || node.fakeObj?.message || {})
    const mtype = node.mtype || node.type || Object.keys(container).find(k => /imageMessage|videoMessage|stickerMessage|audioMessage|documentMessage/i.test(k)) || ''
    const directMsg = node.msg && typeof node.msg === 'object' && (node.msg.mediaKey || node.msg.url || node.msg.directPath || node.msg.mimetype) ? node.msg : null
    const mediaObj = directMsg || container[mtype] || container.videoMessage || container.imageMessage || container.stickerMessage || container.audioMessage || container.documentMessage || (node.mediaKey || node.url || node.directPath ? node : null)
    const mime = String(node.mimetype || mediaObj?.mimetype || '').toLowerCase()
    const seconds = Number(mediaObj?.seconds || node.seconds || node.msg?.seconds || 0)

    if (/video/i.test(mime) || /videoMessage/i.test(mtype)) return { kind: 'video', mime: mime || 'video/mp4', seconds, mediaObj, dlType: /documentMessage/i.test(mtype) ? 'document' : 'video' }
    if (/webp/i.test(mime) || /stickerMessage/i.test(mtype)) return { kind: 'webp', mime: 'image/webp', seconds, mediaObj, dlType: 'sticker', isAnimated: Boolean(mediaObj?.isAnimated) }
    if (/image/i.test(mime) || /imageMessage/i.test(mtype)) return { kind: 'image', mime: mime || 'image/jpeg', seconds: 0, mediaObj, dlType: /documentMessage/i.test(mtype) ? 'document' : 'image' }
    if (/audio|ogg|opus|mpeg|mp3|wav|m4a|aac/i.test(mime) || /audioMessage/i.test(mtype)) return { kind: 'audio', mime: mime || 'audio/mpeg', seconds, mediaObj, dlType: /documentMessage/i.test(mtype) ? 'document' : 'audio' }
    return { kind: null, mime: '', seconds: 0, mediaObj: null, dlType: null }
}

async function downloadBuffer(node, info, client) {
    if (!node) return null
    if (info?.mediaObj && info?.dlType && (info.mediaObj.mediaKey || info.mediaObj.directPath || info.mediaObj.url)) {
        try {
            const stream = await downloadContentFromMessage(info.mediaObj, info.dlType)
            const chunks = []
            for await (const chunk of stream) chunks.push(chunk)
            const buf = Buffer.concat(chunks)
            if (buf.length) return buf
        } catch {}
    }
    if (node.fakeObj?.message || node.message) {
        try {
            const buf = await downloadMediaMessage(node.fakeObj || node, 'buffer', {}, { logger: { info: () => {}, error: () => {}, warn: () => {} }, reuploadRequest: client?.updateMediaMessage })
            if (buf?.length) return buf
        } catch {}
    }
    if (typeof node.download === 'function') {
        try { const buf = await node.download(); if (buf?.length) return buf } catch {}
    }
    return null
}

function buildExifPayload(packname, author) {
    const json = { 
        'sticker-pack-id': 'com.dinomd.audiosticker',
        'sticker-pack-name': String(packname ?? ''), 
        'sticker-pack-publisher': String(author ?? ''), 
        emojis: [''] 
    }
    const exifAttr = Buffer.from([0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00])
    const jsonBuff = Buffer.from(JSON.stringify(json), 'utf-8')
    const exif = Buffer.concat([exifAttr, jsonBuff])
    exif.writeUIntLE(jsonBuff.length, 14, 4)
    return exif
}

async function addStickerExif(webpBuffer, packname, author) {
    const exifData = buildExifPayload(packname, author)
    try {
        const { Image } = require('node-webpmux')
        const img = new Image()
        await img.load(webpBuffer)
        img.exif = exifData
        return await img.save(null)
    } catch {
        return webpBuffer
    }
}

function isWebpAnimated(buf) {
    if (!Buffer.isBuffer(buf) || buf.length < 22) return false
    if (buf.toString('ascii', 12, 16) === 'VP8X' && (buf[20] & 0x02) !== 0) return true
    return buf.includes(Buffer.from('ANIM'))
}

async function videoBufferToAnimatedWebp(buffer, targetDuration = 15, cropRatio = null, { packname = '', author = '' } = {}) {
    const tmpId = randomBytes(6).toString('hex')
    const inPath = path.join(os.tmpdir(), `as_vid_${tmpId}.mp4`)
    try {
        await fs.writeFile(inPath, buffer)
        const probed = await probeMediaInfo(inPath)
        const actualDur = probed.duration || targetDuration || 15
        if (Math.round(actualDur) > MAX_DURATION + 1) {
            throw new Error(`Durasi video maksimal *1 menit (${MAX_DURATION} detik)*.`)
        }
        const dur = Math.min(Math.max(actualDur, 1), MAX_DURATION)
        return await convertVideoToAnimatedStickerWebp(inPath, dur, { cropRatio, packname, author })
    } finally {
        await fs.unlink(inPath).catch(() => {})
    }
}

async function imageBufferToWebp(buffer, cropRatio = null, { packname = '', author = '' } = {}) {
    const tmpId = randomBytes(6).toString('hex')
    const inPath = path.join(os.tmpdir(), `as_img_${tmpId}.bin`)
    try {
        await fs.writeFile(inPath, buffer)
        return await convertImageToStaticStickerWebp(inPath, { cropRatio, packname, author })
    } finally {
        await fs.unlink(inPath).catch(() => {})
    }
}

async function buildStickerWithExif(buffer, kind, packname, author, { targetDuration = 15, cropRatio = null, isAnimatedHint = false } = {}) {
    let rawWebp = buffer
    if (kind === 'video') {
        rawWebp = await videoBufferToAnimatedWebp(buffer, targetDuration, cropRatio, { packname, author })
    } else if (kind === 'image') {
        rawWebp = await imageBufferToWebp(buffer, cropRatio, { packname, author })
    } else if (kind === 'webp' && cropRatio) {
        const anim = Boolean(isAnimatedHint || isWebpAnimated(buffer))
        rawWebp = await cropAndResizeWebpBuffer(buffer, cropRatio, { size: anim ? 288 : 512, isAnimated: anim, quality: anim ? 68 : 82 })
    }
    return await addStickerExif(rawWebp, packname, author)
}

async function convertToOggOpus(buffer, ext = 'mp3') {
    const tmpId = randomBytes(6).toString('hex')
    const inPath = path.join(os.tmpdir(), `ptt_in_${tmpId}.${ext}`)
    const outPath = path.join(os.tmpdir(), `ptt_out_${tmpId}.ogg`)
    try {
        await fs.writeFile(inPath, buffer)
        const info = await probeMediaInfo(inPath)
        if (!info.hasAudio && !info.duration) {
            throw new Error('File tidak memiliki audio.')
        }
        const rawDuration = info.duration || 15
        const targetDuration = Math.min(Math.max(rawDuration, 1), MAX_DURATION)
        const seconds = Math.max(1, Math.round(targetDuration))
        await execFileAsync('ffmpeg', ['-y', '-i', inPath, '-vn', '-map', '0:a:0', '-t', String(targetDuration), '-af', 'aresample=48000:async=1:first_pts=0', '-c:a', 'libopus', '-b:a', '48k', '-vbr', 'on', '-compression_level', '10', '-ac', '1', '-ar', '48000', '-application', 'audio', '-avoid_negative_ts', 'make_zero', '-f', 'ogg', outPath], { timeout: 120000 })
        const oggBuffer = await fs.readFile(outPath)
        if (!oggBuffer || oggBuffer.length < 200) throw new Error('Audio kosong.')
        return { oggBuffer, seconds }
    } finally {
        await fs.unlink(inPath).catch(() => {}); await fs.unlink(outPath).catch(() => {})
    }
}

async function buildAudioMessageFromBuffer(client, buffer, ext, targetJid = '') {
    const { oggBuffer, seconds } = await convertToOggOpus(buffer, ext)
    const { audioMessage } = await prepareWAMessageMedia({ audio: oggBuffer, mimetype: 'audio/ogg; codecs=opus', ptt: true }, { upload: client.waUploadToServer, jid: targetJid })
    audioMessage.seconds = seconds
    audioMessage.ptt = true
    return audioMessage
}

async function sendCombinedAudioSticker(client, chat, stickerBuffer, isAnimated, audioMsg) {
    await ensurePatched()
    const isNewsletter = typeof chat === 'string' && chat.endsWith('@newsletter')
    const prepared = await prepareWAMessageMedia({ sticker: stickerBuffer, isAnimated }, { upload: client.waUploadToServer, jid: chat })
    prepared.stickerMessage.isAnimated = Boolean(isAnimated)
    prepared.stickerMessage.audioMessage = audioMsg
    const payload = isNewsletter
        ? { __proto__: prepared, audioStickerMessage: { message: prepared } }
        : { __proto__: prepared, audioStickerMessage: { message: prepared }, messageContextInfo: { messageSecret: randomBytes(32) } }
    await client.relayMessage(chat, payload, {})
}

const KNOWN_SMUSIK_COMMANDS = ['audiosticker', 'smusik', 'chsmusik', 'smusikch']

function stripLeadingCommand(rawText, usedPrefix = '', usedCommand = '', { requirePrefix = false } = {}) {
    const cleaned = String(rawText || '').replace(/[\u200B-\u200D\uFEFF]/g, '').trim()
    if (!cleaned) return ''

    const cmds = Array.from(new Set([
        ...KNOWN_SMUSIK_COMMANDS,
        String(usedCommand || '').toLowerCase()
    ].filter(Boolean))).sort((a, b) => b.length - a.length)

    const escapedCmds = cmds.map(c => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
    const escapedPrefix = usedPrefix ? usedPrefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : ''
    const prefixClass = escapedPrefix ? `(?:${escapedPrefix}|[.!/#$?])` : `[.!/#$?]`
    const prefixPart = requirePrefix ? prefixClass : `${prefixClass}?`
    const re = new RegExp(`^${prefixPart}(?:${escapedCmds})(?=\\s|$|\\|)`, 'i')
    return cleaned.replace(re, '').trim()
}

function parseSmusikArgs(rawText, usedCommand = '', usedPrefix = '') {
    const cmdLower = String(usedCommand || '').toLowerCase()
    const forceChannel = cmdLower === 'chsmusik' || cmdLower === 'smusikch'
    let remaining = stripLeadingCommand(rawText, usedPrefix, usedCommand, { requirePrefix: true })
    let channelInput = ''
    let useDefaultChannel = forceChannel
    let cropRatio = null

    const chUrlMatch = remaining.match(/https?:\/\/(?:www\.)?whatsapp\.com\/channel\/[A-Za-z0-9_-]+(?:\/\d+)?/i)
    if (chUrlMatch) {
        channelInput = chUrlMatch[0]
        useDefaultChannel = true
        remaining = remaining.replace(chUrlMatch[0], ' ').trim()
    } else {
        const chJidMatch = remaining.match(/\b\d{8,25}@newsletter\b/i)
        if (chJidMatch) {
            channelInput = chJidMatch[0]
            useDefaultChannel = true
            remaining = remaining.replace(chJidMatch[0], ' ').trim()
        }
    }

    remaining = remaining
        .replace(/：/g, ':')
        .replace(/(?:^|(?<=\s|\|))(\d+(?:\.\d+)?)\s*:\s*(\d+(?:\.\d+)?)(?=\s|$|\|)/g, '$1:$2')

    const initialPipeParts = remaining.split('|')
    if (initialPipeParts.length >= 3) {
        const firstRatio = parseCropRatio(initialPipeParts[0].trim())
        if (firstRatio) {
            cropRatio = firstRatio
            remaining = initialPipeParts.slice(1).join('|').trim()
        }
    }

    const keptTokens = []
    for (const token of remaining.split(/\s+/).filter(Boolean)) {
        const lower = token.toLowerCase()
        if (!channelInput && (lower === 'ch' || lower === 'channel')) {
            useDefaultChannel = true
            continue
        }
        if (!cropRatio) {
            const parsed = parseCropRatio(token)
            if (parsed) {
                cropRatio = parsed
                continue
            }
        }
        keptTokens.push(token)
    }

    let cleanMetaText = keptTokens.join(' ').trim()
    if (!cropRatio && cleanMetaText.includes('|')) {
        const parts = cleanMetaText.split('|')
        if (parts.length >= 3) {
            const headRatio = parseCropRatio(parts[0].trim())
            if (headRatio) {
                cropRatio = headRatio
                cleanMetaText = parts.slice(1).join('|').trim()
            } else {
                const tailRatio = parseCropRatio(parts[parts.length - 1].trim())
                if (tailRatio) {
                    cropRatio = tailRatio
                    cleanMetaText = parts.slice(0, -1).join('|').trim()
                }
            }
        }
    }

    return {
        isChannelRequested: useDefaultChannel || Boolean(channelInput),
        channelInput,
        cropRatio,
        cleanMetaText
    }
}

async function resolveTargetDestination(client, m, { isChannelRequested, channelInput, isOwner, usedPrefix, usedCommand }) {
    if (m.chat && m.chat.endsWith('@newsletter') && !isChannelRequested) {
        return { targetChat: m.chat, targetLabel: m.chat, isChannel: true }
    }
    if (!isChannelRequested) {
        return { targetChat: m.chat, targetLabel: '', isChannel: false }
    }
    if (!isOwner && !m.fromMe) {
        throw new Error(global.mess?.owner || 'Khusus Owner Bot untuk mengirim smusik ke channel.')
    }
    if (channelInput) {
        const ref = parseChannelRef(channelInput)
        if (!ref) {
            throw new Error('Link/ID channel tidak valid. Gunakan `https://whatsapp.com/channel/...` atau `120363xxxx@newsletter`.')
        }
        const md = await resolveChannelMetadata(client, ref)
        if (!md?.id) {
            throw new Error('Saluran tidak ditemukan. Periksa link atau ID-nya.')
        }
        const role = String(md?.viewer_metadata?.role || md?.viewer_metadata?.view_role || '').toUpperCase()
        if (role && role !== 'OWNER' && role !== 'ADMIN') {
            throw new Error(`Akun bot hanya "${role.toLowerCase()}" di saluran tersebut, bukan admin/pemilik.`)
        }
        const name = md.thread_metadata?.name?.text || md.name?.text || (typeof md.name === 'string' ? md.name : '') || md.id
        return { targetChat: md.id, targetLabel: name, isChannel: true }
    }

    const cur = global.db?.channelKit?.current
    if (!cur?.id) {
        throw new Error(`Belum ada saluran tujuan.\nAtur dulu dengan \`${usedPrefix}setch <link saluran>\`, atau tulis langsung link/ID saluran:\n\`${usedPrefix}${usedCommand} 1:1 https://whatsapp.com/channel/...\``)
    }
    if (cur.role && cur.role !== 'OWNER' && cur.role !== 'ADMIN') {
        throw new Error(`Akun bot hanya "${cur.role.toLowerCase()}" di saluran *${cur.name}*, bukan admin/pemilik.`)
    }
    return { targetChat: cur.id, targetLabel: cur.name || cur.id, isChannel: true }
}

function startStickerSession({ m, client, send, stickerBuffer, isAnimated, packname, author, usedPrefix, command, targetChat, targetLabel, isChannel, cropLabel }) {
    const key = getSessionKey(m)
    clearUserSession(key)
    const timer = setTimeout(() => {
        if (sessions.has(key)) {
            sessions.delete(key)
            client.sendMessage(m.chat, { text: `◷ *SESI BERAKHIR*\n> _Waktu ${SESSION_SECONDS} detik habis._` }, { quoted: m }).catch(() => {})
        }
    }, SESSION_SECONDS * 1000)

    sessions.set(key, { stickerBuffer, isAnimated, packname, author, targetChat, targetLabel, isChannel, cropLabel, expiresAt: Date.now() + SESSION_SECONDS * 1000, processing: false, timer })
    return send(`✦ *SESI AUDIO STICKER AKTIF* ✦\n> _Media disimpan. Kirim Audio sekarang (maks ${MAX_DURATION} detik)._\n\n╭─「 *DETAIL* 」\n│ ◦ *Pack* : *${packname}*\n│ ◦ *Author* : *${author}*\n│ ◦ *Tipe* : \`${isAnimated ? 'Animated GIF' : 'Static Image'}\`${cropLabel ? `\n│ ◦ *Ratio* : \`${cropLabel}\`` : ''}${isChannel ? `\n│ ◦ *Channel* : *${targetLabel}*` : ''}\n│ ◦ *Sisa Waktu* : \`${SESSION_SECONDS} Detik\`\n╰───────────────\n\n> Ketik \`${usedPrefix}${command} batal\` untuk batal.`)
}

async function handler(m, ctx = {}) {
    const { sock, isOwner, isCreator } = ctx
    const usedPrefix = ctx.usedPrefix ?? ctx.prefix ?? m.usedPrefix ?? m.prefix ?? '.'
    const command = ctx.command || m.command || pluginConfig.name
    const rawArgText = typeof ctx.text === 'string'
        ? ctx.text
        : typeof ctx.q === 'string'
            ? ctx.q
            : Array.isArray(ctx.args)
                ? ctx.args.join(' ')
                : stripLeadingCommand(m.text || m.body || '', usedPrefix, command)
    const text = stripLeadingCommand(rawArgText, usedPrefix, command, { requirePrefix: true })
    const key = getSessionKey(m)
    const activeSession = sessions.get(key)
    const client = sock

    const send = (t) => m.reply(t)
    const react = async (emoji) => { try { await m.react(emoji) } catch {} }

    if (/^(batal|cancel|stop)$/i.test(text)) {
        if (!activeSession) return send('▲ Tidak ada sesi aktif.')
        clearUserSession(key)
        await react('✓')
        return send('✓ Sesi dibatalkan.')
    }

    const ownInfo = detectMediaInfo(m)
    const quotedInfo = detectMediaInfo(m.quoted)

    const hasOwnVisual = ['video', 'image', 'webp'].includes(ownInfo.kind)
    const hasQuotedVisual = ['video', 'image', 'webp'].includes(quotedInfo.kind)
    const hasOwnAudio = ownInfo.kind === 'audio'
    const hasQuotedAudio = quotedInfo.kind === 'audio'

    if (activeSession && !activeSession.processing && (hasOwnAudio || hasQuotedAudio) && !hasOwnVisual) {
        const targetAudioNode = hasOwnAudio ? m : m.quoted
        const targetAudioInfo = hasOwnAudio ? ownInfo : quotedInfo
        const destChat = activeSession.targetChat || m.chat

        activeSession.processing = true
        await react('◌')
        try {
            const audioBuf = await downloadBuffer(targetAudioNode, targetAudioInfo, client)
            const ext = targetAudioInfo.kind === 'video' ? 'mp4' : /ogg|opus/i.test(targetAudioInfo.mime) ? 'ogg' : /mp4|m4a|aac/i.test(targetAudioInfo.mime) ? 'm4a' : 'mp3'
            const audioMsg = await buildAudioMessageFromBuffer(client, audioBuf, ext, destChat)
            await sendCombinedAudioSticker(client, destChat, activeSession.stickerBuffer, activeSession.isAnimated, audioMsg)
            const { isChannel, targetLabel, cropLabel } = activeSession
            clearUserSession(key)
            await react('✓')
            if (isChannel && destChat !== m.chat) {
                await send(`✓ *SMUSIK TERKIRIM KE CHANNEL*\n> ◦ *Channel* : *${targetLabel}*${cropLabel ? `\n> ◦ *Ratio* : \`${cropLabel}\`` : ''}\n> ◦ *Durasi* : \`${audioMsg.seconds} detik\``)
            }
        } catch (err) {
            activeSession.processing = false
            await react('✕')
            await send(`✕ Gagal: ${err.message}`)
        }
        return
    }

    if (!hasOwnVisual && !hasQuotedVisual && (hasOwnAudio || hasQuotedAudio)) {
        return send(`▲ *FOTO/VIDEO BELUM ADA*\n\nKirim/Reply foto atau video dulu pakai \`${usedPrefix}${command}\`, baru kirim audio.`)
    }

    if (!hasOwnVisual && !hasQuotedVisual) {
        return send(
            `✦ *SMUSIK / AUDIO STICKER* ✦\n` +
            `> Support durasi hingga *1 menit (${MAX_DURATION} detik)*, crop rasio, & kirim ke Channel!\n\n` +
            `╭─「 *CARA PAKAI* 」\n` +
            `│ ◦ \`${usedPrefix}${command}\` (reply foto/video/stiker)\n` +
            `│ ◦ \`${usedPrefix}${command} 1:1\` (crop rasio 1:1, 16:9, 9:16, 4:3)\n` +
            `│ ◦ \`${usedPrefix}${command} ch\` (kirim ke channel .setch)\n` +
            `│ ◦ \`${usedPrefix}${command} 1:1 https://whatsapp.com/channel/...\`\n` +
            `│ ◦ \`${usedPrefix}${command} 1:1 Pack|Author\`\n` +
            `╰───────────────`
        )
    }

    await react('◌')
    try {
        await ensurePatched()
        const parsedArgs = parseSmusikArgs(text, command, usedPrefix)
        const dest = await resolveTargetDestination(client, m, {
            isChannelRequested: parsedArgs.isChannelRequested,
            channelInput: parsedArgs.channelInput,
            isOwner: Boolean(isOwner || isCreator),
            usedPrefix,
            usedCommand: command
        })

        const metaText = parsedArgs.cleanMetaText
        const pipeIdx = metaText.indexOf('|')
        const customPack = pipeIdx >= 0 ? metaText.slice(0, pipeIdx).trim() : metaText.trim()
        const customAuth = pipeIdx >= 0 ? metaText.slice(pipeIdx + 1).trim() : ''

        const packname = customPack || global.packname || global.botname || 'DAFZZ BOT'
        const author = customAuth || m.pushName || 'Sticker'

        const visualNode = hasOwnVisual ? m : m.quoted
        const visualInfo = hasOwnVisual ? ownInfo : quotedInfo
        const isVideo = visualInfo.kind === 'video'

        if (isVideo && visualInfo.seconds > MAX_DURATION + 1) {
            await react('✕')
            return send(`▲ Durasi video maksimal *1 menit (${MAX_DURATION} detik)*.`)
        }

        const visualData = await downloadBuffer(visualNode, visualInfo, client)
        if (!visualData || !visualData.length) {
            throw new Error('Gagal mengunduh media.')
        }

        const stickerBuffer = await buildStickerWithExif(visualData, visualInfo.kind, packname, author, {
            targetDuration: visualInfo.seconds || 15,
            cropRatio: parsedArgs.cropRatio,
            isAnimatedHint: visualInfo.isAnimated
        })
        const isAnimated = isVideo || isWebpAnimated(stickerBuffer)
        const cropLabel = parsedArgs.cropRatio?.label || ''

        if (hasOwnVisual && hasQuotedAudio) {
            const audioBuf = await downloadBuffer(m.quoted, quotedInfo, client)
            const ext = /ogg|opus/i.test(quotedInfo.mime) ? 'ogg' : /mp4|m4a|aac/i.test(quotedInfo.mime) ? 'm4a' : 'mp3'
            const audioMsg = await buildAudioMessageFromBuffer(client, audioBuf, ext, dest.targetChat)
            await sendCombinedAudioSticker(client, dest.targetChat, stickerBuffer, isAnimated, audioMsg)
            clearUserSession(key)
            await react('✓')
            if (dest.isChannel && dest.targetChat !== m.chat) {
                await send(`✓ *SMUSIK TERKIRIM KE CHANNEL*\n> ◦ *Channel* : *${dest.targetLabel}*${cropLabel ? `\n> ◦ *Ratio* : \`${cropLabel}\`` : ''}\n> ◦ *Durasi* : \`${audioMsg.seconds} detik\``)
            }
            return
        }

        if (isVideo) {
            try {
                const audioMsg = await buildAudioMessageFromBuffer(client, visualData, 'mp4', dest.targetChat)
                await sendCombinedAudioSticker(client, dest.targetChat, stickerBuffer, true, audioMsg)
                clearUserSession(key)
                await react('✓')
                if (dest.isChannel && dest.targetChat !== m.chat) {
                    await send(`✓ *SMUSIK TERKIRIM KE CHANNEL*\n> ◦ *Channel* : *${dest.targetLabel}*${cropLabel ? `\n> ◦ *Ratio* : \`${cropLabel}\`` : ''}\n> ◦ *Durasi* : \`${audioMsg.seconds} detik\``)
                }
                return
            } catch (e) {
                await startStickerSession({
                    m, client, send, stickerBuffer, isAnimated: true, packname, author, usedPrefix, command,
                    targetChat: dest.targetChat, targetLabel: dest.targetLabel, isChannel: dest.isChannel, cropLabel
                })
                return
            }
        }

        return await startStickerSession({
            m, client, send, stickerBuffer, isAnimated, packname, author, usedPrefix, command,
            targetChat: dest.targetChat, targetLabel: dest.targetLabel, isChannel: dest.isChannel, cropLabel
        })

    } catch (e) {
        await react('✕')
        await send(`✕ Gagal memproses: ${e.message}`)
    }
}

async function before(m, { sock }) {
    if (!m || m.fromMe || m.isCommand || m.isCmd) return false
    const key = getSessionKey(m)
    const session = sessions.get(key)
    if (!session || session.processing) return false

    if (Date.now() > session.expiresAt) {
        clearUserSession(key)
        return false
    }

    const bodyText = String(m.text || m.body || '').trim()
    const ownInfo = detectMediaInfo(m)
    const quotedInfo = detectMediaInfo(m.quoted)

    const isDirectAudio = ownInfo.kind === 'audio'
    const isReplyToAudio = !bodyText && quotedInfo.kind === 'audio'

    if (!isDirectAudio && !isReplyToAudio) return false

    const targetNode = isDirectAudio ? m : m.quoted
    const targetInfo = isDirectAudio ? ownInfo : quotedInfo
    const destChat = session.targetChat || m.chat

    session.processing = true
    try { await m.react('◌') } catch {}

    try {
        const audioBuf = await downloadBuffer(targetNode, targetInfo, sock)
        const ext = targetInfo.kind === 'video' ? 'mp4' : /ogg|opus/i.test(targetInfo.mime) ? 'ogg' : /mp4|m4a|aac/i.test(targetInfo.mime) ? 'm4a' : 'mp3'
        const audioMsg = await buildAudioMessageFromBuffer(sock, audioBuf, ext, destChat)

        await sendCombinedAudioSticker(sock, destChat, session.stickerBuffer, session.isAnimated, audioMsg)
        const { isChannel, targetLabel, cropLabel } = session
        clearUserSession(key)
        try { await m.react('✓') } catch {}
        if (isChannel && destChat !== m.chat) {
            await m.reply(`✓ *SMUSIK TERKIRIM KE CHANNEL*\n> ◦ *Channel* : *${targetLabel}*${cropLabel ? `\n> ◦ *Ratio* : \`${cropLabel}\`` : ''}\n> ◦ *Durasi* : \`${audioMsg.seconds} detik\``)
        }
    } catch (err) {
        session.processing = false
        try { await m.react('✕') } catch {}
        await m.reply(`✕ Gagal menggabungkan suara: ${err.message}`)
    }
    return true
}

module.exports = {
    config: pluginConfig,
    handler,
    before
}
handler.help = [
    'audiosticker [ratio] [ch] (reply media)',
    'smusik [ratio 1:1] [ch/link] (reply media)',
    'chsmusik [ratio 1:1] [link] (kirim ke channel)'
]
handler.tags = ['tools', 'sticker', 'channel']
handler.command = ['audiosticker', 'smusik', 'chsmusik', 'smusikch']
