/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const axios = require('axios')
const cheerio = require('cheerio')
const fs = require('fs')
const path = require('path')
const https = require('https')
const { execFile } = require('child_process')
const { promisify } = require('util')

const execFileAsync = promisify(execFile)

const pluginConfig = {
    name: 'bilibili',
    alias: [],
    category: 'downloader',
    description: 'Info dan download video Bilibili / Bstation',
    usage: '.bilibili <url> | .bilibili info <url>',
    example: '.bilibili https://www.bilibili.tv/id/video/4800446786182144',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 15,
    energi: 0,
    isEnabled: true,
}

const UA =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.0.0 Safari/537.36'
const REFERER = 'https://www.bilibili.tv/'
const PLAY_API = 'https://api.bilibili.tv/intl/gateway/web/playurl'
const MAX_MB = Number(process.env.BILI_MAX_MB) || 100
const TMP_DIR = path.join(process.cwd(), 'tmp', 'bilibili')

const httpsAgent = new https.Agent({ rejectUnauthorized: false })

const http = axios.create({
    headers: {
        'User-Agent': UA,
        'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
        Referer: REFERER,
        Origin: 'https://www.bilibili.tv',
    },
    httpsAgent,
    timeout: 15000,
})

function fmtErr(e) {
    return e?.message || String(e)
}

function ensureTmp() {
    fs.mkdirSync(TMP_DIR, { recursive: true })
}

function extractAid(url) {
    const m =
        url.match(/\/video\/(\d+)/i) ||
        url.match(/aid=(\d+)/i) ||
        url.match(/bilibili\.tv\/[a-z]+\/play\/\d+\/(\d+)/i)
    return m ? m[1] : null
}

function fmtDuration(sec) {
    const s = Math.max(0, Math.floor(sec))
    const m = Math.floor(s / 60)
    const r = s % 60
    return `${m}:${String(r).padStart(2, '0')}`
}

async function getVideoInfo(url) {
    const aid = extractAid(url)
    if (!aid) throw new Error('Gagal mengambil ID video dari URL. Pastikan link video Bilibili / Bstation.')

    const pageRes = await http.get(url)
    const html = pageRes.data
    const $ = cheerio.load(html)

    const rawTitle =
        $('meta[property="og:title"]').attr('content') ||
        $('title').text().replace(/ \| bilibili/i, '').replace(/ - Bstation/i, '').trim() ||
        'Video Bilibili'

    let description =
        $('meta[name="description"]').attr('content') ||
        $('meta[property="og:description"]').attr('content') ||
        '-'
    description = description.replace(/,\s*Komunitas anime, komik, dan game[\s\S]*/i, '').trim()

    const cover =
        $('meta[property="og:image"]').attr('content') ||
        $('meta[property="og:image:url"]').attr('content') ||
        null

    const author =
        $('.bstar-meta-up-follow__nickName').text().trim() ||
        $('a[href*="/space/"]').first().text().trim() ||
        'Bilibili Creator'

    const views = (html.match(/views:\s*"([^"]+)"/) || [])[1] || '0'
    const likes = (html.match(/like_count:\s*"([^"]+)"/) || [])[1] || '0'
    const durSec = (html.match(/duration:\s*(\d+)/) || [])[1]

    const { data } = await http.get(PLAY_API, { params: { aid, platform: 'web' } })
    const playData = data?.data?.playurl
    if (!playData) throw new Error('Gagal mengambil stream dari API Bilibili.')

    const streams = []
    const seen = new Set()

    for (const v of playData.video || []) {
        const vr = v.video_resource
        const resolution = v.stream_info?.desc_words || (vr?.height ? `${vr.height}P` : 'HD')
        const videoUrl = vr?.url || vr?.backup_url?.[0]
        if (!videoUrl || seen.has(resolution)) continue
        seen.add(resolution)

        streams.push({
            resolution,
            height: vr?.height || 0,
            sizeMb: vr?.size ? vr.size / (1024 * 1024) : null,
            url: videoUrl,
        })
    }

    const ares = playData.audio_resource?.[0]
    const audioUrl = ares?.url || ares?.backup_url?.[0] || null

    return {
        aid,
        title: rawTitle,
        author: author.replace(/\s+/g, ' ').trim(),
        views,
        likes,
        duration: durSec ? fmtDuration(Number(durSec)) : '-',
        description,
        cover: cover ? (cover.startsWith('//') ? 'https:' + cover : cover) : null,
        streams,
        audioUrl,
        url,
    }
}

function pickStream(streams) {
    const sorted = [...streams].sort((a, b) => b.height - a.height)
    const fit = sorted.find(s => s.sizeMb === null || s.sizeMb <= MAX_MB)
    return fit || sorted[sorted.length - 1] || null
}

async function mergeToMp4(videoUrl, audioUrl, outPath) {
    const headerArg = `User-Agent: ${UA}\r\nReferer: ${REFERER}\r\n`

    const args = ['-y', '-headers', headerArg, '-i', videoUrl]
    if (audioUrl) args.push('-headers', headerArg, '-i', audioUrl)

    args.push('-c', 'copy', '-movflags', '+faststart', outPath)

    try {
        await execFileAsync('ffmpeg', args, { maxBuffer: 10 * 1024 * 1024 })
    } catch (e) {
        throw new Error(`ffmpeg gagal menggabungkan video: ${fmtErr(e).slice(0, 200)}`)
    }

    if (!fs.existsSync(outPath) || fs.statSync(outPath).size === 0) {
        throw new Error('File hasil merge kosong.')
    }
    return outPath
}

function safeName(s) {
    return String(s).replace(/[/\\?%*:|"<>]/g, '_').substring(0, 60)
}

function formatInfo(info) {
    const resList = info.streams.map(s => {
        const size = s.sizeMb ? ` (${s.sizeMb.toFixed(1)} MB)` : ''
        return `• ${s.resolution}${size}`
    })

    return (
`▣ *${info.title}*

◉ Publisher: ${info.author}
 Penonton: ${info.views}
♡ Suka: ${info.likes}
⏱ Durasi: ${info.duration}

 *Resolusi tersedia:*
${resList.join('\n') || '-'}

 ${info.description.slice(0, 300)}

━━━━━━━━━━━━━━━━━━
Download: \`.bilibili ${info.url}\``
    )
}

const HELP_TEXT =
`╭─〔 *BILIBILI / BSTATION* 〕
│
│ .bilibili <url>
│ .bilibili info <url>
│
╰─ ❀ ɪᴛsᴜᴋɪ ɴᴀᴋᴀɴᴏ ᴍᴅ ❀

 Kirim link video Bilibili / Bstation.
▲ Video dikirim maksimal ${MAX_MB} MB.`

function parseInput(m, text, extraArgs) {
    if (Array.isArray(extraArgs) && extraArgs.length) {
        const list = extraArgs.map(String)
        if (/^(bilibili|bstation|bili)$/i.test(list[0])) list.shift()
        return list
    }

    const raw = [text, m?.text, m?.body, m?.message?.conversation, m?.message?.extendedTextMessage?.text]
        .find(v => typeof v === 'string' && v.trim()) || ''

    const cleaned = raw.trim().replace(/^[.!#\/]?(bilibili|bstation|bili)\s*/i, '').trim()
    return cleaned ? cleaned.split(/\s+/) : []
}

async function handler(m, { sock, text, args: extraArgs }) {
    const args = parseInput(m, text, extraArgs)
    const first = (args.shift() || 'help').toLowerCase()

    try {
        if (first === 'help' || first === 'menu') return m.reply(HELP_TEXT)

        if (first === 'info') {
            const url = args.join(' ').match(/https?:\/\/[^\s]+/)?.[0]
            if (!url) return m.reply('Contoh: `.bilibili info https://www.bilibili.tv/id/video/...`')

            await m.reply('◌ Mengambil info video...')
            const info = await getVideoInfo(url)

            if (info.cover) {
                try {
                    return await sock.sendMessage(
                        m.chat,
                        { image: { url: info.cover }, caption: formatInfo(info) },
                        { quoted: m }
                    )
                } catch {}
            }
            return m.reply(formatInfo(info))
        }

        const url = [first, ...args].join(' ').match(/https?:\/\/[^\s]+/)?.[0]
        if (!url) return m.reply(HELP_TEXT)

        await m.reply('◌ Menyiapkan video... Proses bisa memakan beberapa menit.')

        const info = await getVideoInfo(url)
        const pick = pickStream(info.streams)
        if (!pick) throw new Error('Tidak ada stream video yang bisa diunduh.')

        ensureTmp()
        const base = path.join(TMP_DIR, `${safeName(info.aid)}_${Date.now()}`)
        const outPath = `${base}.mp4`

        try {
            await mergeToMp4(pick.url, info.audioUrl, outPath)

            const size = fs.statSync(outPath).size
            const sizeMb = size / (1024 * 1024)
            if (sizeMb > MAX_MB) {
                throw new Error(`Ukuran video ${sizeMb.toFixed(1)} MB melebihi batas ${MAX_MB} MB.`)
            }

            await sock.sendMessage(
                m.chat,
                {
                    video: fs.readFileSync(outPath),
                    mimetype: 'video/mp4',
                    caption:
`▣ *${info.title}*
◉ ${info.author}
 ${pick.resolution} | ▣ ${sizeMb.toFixed(2)} MB`,
                },
                { quoted: m }
            )
        } finally {
            fs.rmSync(outPath, { force: true })
        }
        return
    } catch (e) {
        console.error('[BILIBILI]', e)
        return m.reply(`✕ *Bilibili Error*\n\n${fmtErr(e)}`)
    }
}

module.exports = {
    config: pluginConfig,
    handler,
}
handler.help = ['bilibili <url>']
handler.tags = ['download']
handler.command = ['bilibili']
