/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const fs = require('fs')
const crypto = require('crypto')
const { join } = require('path')
const { tmpdir } = require('os')
const { execFileSync } = require('child_process')

const pluginConfig = {
    name: 'storymusic',
    alias: [],
    category: 'tools',
    description: 'Posting status WhatsApp dengan musik',
    usage: '.storymusic <link audio>|<judul>|<artis>',
    example: '.storymusic https://example.com/song.mp3|Date a Live|sweet ARMS',
    isOwner: true,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 10,
    energi: 1,
    isEnabled: true
}

const CONFIG = {
    target: 'status@broadcast',
    audience: ['isisendiri@s.whatsapp.net'],
    coverPath: '/home/container/media/menu.jpg',
    defaultTitle: 'Date a Live',
    defaultArtist: 'sweet ARMS',
    songId: '712910459726731',
    maxSeconds: 25
}

const sleep = ms => new Promise(r => setTimeout(r, ms))

let baileysModule = null
const getBaileys = async () => {
    if (!baileysModule) {
        const mod = await import('baileys')
        baileysModule = mod.generateWAMessage ? mod : mod.default
    }
    return baileysModule
}

const findTag = (node, tag) => {
    if (!node || typeof node !== 'object') return null
    if (Array.isArray(node)) {
        for (const child of node) {
            const hit = findTag(child, tag)
            if (hit) return hit
        }
        return null
    }
    if (node.tag === tag) return node
    return findTag(node.content, tag)
}

const withTempDir = (prefix, fn) => {
    const dir = fs.mkdtempSync(join(tmpdir(), prefix))
    try {
        return fn(dir)
    } finally {
        fs.rmSync(dir, { recursive: true, force: true })
    }
}

const makeCoverArt = cover => withTempDir('raw-c-', dir => {
    const src = join(dir, 'in.img')
    const out = join(dir, 'art.jpg')
    fs.writeFileSync(src, cover)
    execFileSync('ffmpeg', ['-y', '-i', src, '-vf', 'scale=480:480:force_original_aspect_ratio=increase,crop=480:480', '-frames:v', '1', '-q:v', '3', out], { stdio: 'ignore' })
    return fs.readFileSync(out)
})

const encryptArtwork = plain => {
    const mediaKey = crypto.randomBytes(32)
    const expanded = Buffer.from(crypto.hkdfSync('sha256', mediaKey, Buffer.alloc(32), Buffer.from('WhatsApp Music Artwork Keys'), 112))
    const iv = expanded.subarray(0, 16)
    const cipherKey = expanded.subarray(16, 48)
    const macKey = expanded.subarray(48, 80)
    const cipher = crypto.createCipheriv('aes-256-cbc', cipherKey, iv)
    const enc = Buffer.concat([cipher.update(plain), cipher.final()])
    const mac = crypto.createHmac('sha256', macKey).update(iv).update(enc).digest().subarray(0, 10)
    const ciphertext = Buffer.concat([enc, mac])
    return {
        mediaKey,
        ciphertext,
        artToken: crypto.createHash('sha256').update(ciphertext).digest().toString('base64'),
        shaPlain: crypto.createHash('sha256').update(plain).digest(),
        shaEnc: crypto.createHash('sha256').update(ciphertext).digest()
    }
}

const audioSeconds = audio => withTempDir('raw-a-', dir => {
    const f = join(dir, 'a.bin')
    fs.writeFileSync(f, audio)
    const dur = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim()
    return Math.min(CONFIG.maxSeconds, Math.max(1, Math.floor(parseFloat(dur) || CONFIG.maxSeconds)))
})

const makeVideo = (cover, audio, seconds) => withTempDir('raw-v-', dir => {
    const img = join(dir, 'v.jpg')
    const aud = join(dir, 'a.bin')
    const out = join(dir, 'clip.mp4')
    fs.writeFileSync(img, cover)
    fs.writeFileSync(aud, audio)
    execFileSync('ffmpeg', ['-y', '-loop', '1', '-i', img, '-i', aud, '-filter_complex', '[0:v]scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,fps=25,format=yuv420p[v]', '-map', '[v]', '-map', '1:a', '-t', String(seconds), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '27', '-c:a', 'aac', '-b:a', '96k', '-ar', '44100', '-movflags', '+faststart', out], { stdio: 'ignore' })
    return fs.readFileSync(out)
})

const uploadArtwork = async (sock, ciphertext, artToken) => {
    let lastStatus = 0
    for (let i = 0; i < 8; i++) {
        const mcRes = await sock.query({ tag: 'iq', attrs: { type: 'set', xmlns: 'w:m', to: 's.whatsapp.net' }, content: [{ tag: 'media_conn', attrs: {} }] })
        const mc = findTag(mcRes, 'media_conn')
        const hosts = (mc?.content || []).filter(n => n?.tag === 'host').map(n => n.attrs.hostname)
        if (!hosts.length) {
            await sleep(1500)
            continue
        }
        const host = hosts[i % hosts.length]
        const url = `https://${host}/newsletter/newsletter-music-artwork/${artToken}?auth=${encodeURIComponent(mc.attrs.auth)}&token=${artToken}`
        const up = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: ciphertext })
        const text = await up.text()
        lastStatus = up.status
        if (up.status === 200) {
            try {
                const d = JSON.parse(text)
                if (d?.direct_path) return d
            } catch {}
        }
        await sleep(1500)
    }
    throw new Error(`upload artwork gagal (status ${lastStatus})`)
}

const postMusicStatus = async (sock, { audioUrl, title, artist }) => {
    const { generateWAMessage } = await getBaileys()

    const res = await fetch(audioUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } })
    if (!res.ok) throw new Error(`download audio gagal (status ${res.status})`)
    const audio = Buffer.from(await res.arrayBuffer())

    const cover = fs.readFileSync(CONFIG.coverPath)
    const plain = makeCoverArt(cover)
    const { mediaKey, ciphertext, artToken, shaPlain, shaEnc } = encryptArtwork(plain)
    const seconds = audioSeconds(audio)
    const video = makeVideo(cover, audio, seconds)
    const art = await uploadArtwork(sock, ciphertext, artToken)

    const messageId = '3EB0' + crypto.randomBytes(9).toString('hex').toUpperCase()
    const msg = await generateWAMessage(CONFIG.target, { video, caption: '' }, {
        upload: sock.waUploadToServer,
        userJid: sock.user?.id,
        messageId
    })
    const node = msg.message.videoMessage

    node.contextInfo = {
        statusSourceType: 1,
        statusAttributions: [{
            type: 3,
            music: { authorName: artist, songId: CONFIG.songId, title, author: artist, artistAttribution: '', isExplicit: false }
        }]
    }
    node.annotations = [{
        embeddedContent: {
            embeddedMusic: {
                songId: CONFIG.songId,
                author: artist,
                title,
                artistAttribution: '',
                isExplicit: false,
                musicSongStartTimeInMs: 0,
                derivedContentStartTimeInMs: 0,
                overlapDurationInMs: seconds * 1000,
                artworkDirectPath: art.direct_path,
                artworkUrl: art.url,
                artworkSha256: shaPlain,
                artworkEncSha256: shaEnc,
                artworkMediaKey: mediaKey
            }
        },
        embeddedAction: true
    }]

    await sock.relayMessage(CONFIG.target, msg.message, { messageId, statusJidList: CONFIG.audience })
    return { messageId, seconds }
}

async function handler(m, { sock }) {
    const [audioUrl, title, artist] = (m.text?.trim() || '').split('|').map(s => s.trim())

    if (!audioUrl) {
        return m.reply(
            `▣ *ꜱᴛᴀᴛᴜꜱ ᴍᴜꜱɪᴄ* ♪

` +
            `> いつき〜なかの✦ kirim link audio-nya dulu dong~ ✦

` +
            `> ${m.prefix}storymusic <link audio>|<judul>|<artis>

` +
            `*ᴄᴏɴᴛᴏʜ:*
` +
            `> ${m.prefix}storymusic https://example.com/song.mp3|Date a Live|sweet ARMS`
        )
    }

    if (!/^https?:\/\//i.test(audioUrl)) {
        return m.reply(`✕ *ᴀᴅᴜʜ, ɢᴀɢᴀʟ*

> Link audio harus diawali http:// atau https://`)
    }

    await m.react('')

    try {
        const r = await postMusicStatus(sock, {
            audioUrl,
            title: title || CONFIG.defaultTitle,
            artist: artist || CONFIG.defaultArtist
        })

        await m.react('✓')
        return m.reply(`✓ *ʙᴇʀʜᴀsɪʟ~* ♪✦

> Status music udah kekirim, いつき〜なかの✦
> ID: ${r.messageId}
> Durasi: ${r.seconds}s`)
    } catch (error) {
        console.error('[storymusic] Error:', error)
        await m.react('✕')
        return m.reply(`✕ *ᴀᴅᴜʜ, ɢᴀɢᴀʟ*

> ${error.message}

> Coba lagi ya, いつき〜なかの✦ janji next take bakal lebih bagus~`)
    }
}

module.exports = {
    config: pluginConfig,
    handler
}
handler.help = ['storymusic']
handler.tags = ['tools']
handler.command = ['storymusic']
