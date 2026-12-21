/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const axios = require('axios')
const fs = require('fs')
const path = require('path')

const AM_SESSION_PATH = path.resolve(__dirname, '../../library/database/am_session.json')
function saveAmSession(jid, email) {
    try {
        let db = {}
        if (fs.existsSync(AM_SESSION_PATH)) db = JSON.parse(fs.readFileSync(AM_SESSION_PATH, 'utf8'))
        db[jid] = { email, timestamp: Date.now() }
        fs.writeFileSync(AM_SESSION_PATH, JSON.stringify(db, null, 2))
    } catch (_) {}
}

const pluginConfig = {
    name: 'amprem',
    alias: [],
    category: 'premium',
    description: 'Kirim link verifikasi Alight Motion Premium ke email',
    usage: '.amprem <email>',
    example: '.amprem mbaak@gmail.com',
    isOwner: false,
    isPremium: true,
    isGroup: false,
    isPrivate: false,
    cooldown: 15,
    energi: 0,
    isEnabled: true
}

const getClutchBases = () => {
    const pub = String(global.api?.dinomd?.url || 'https://api-diezy.clutch.ai.id').replace(/\/$/, '')
    return [...new Set(['http://127.0.0.1:3000', pub])]
}
const getClutchKey = () => String(global.api?.dinomd?.key || global.AmPremApikey || 'diezyaiapikeybaru').trim()

async function callClutchAmSend(email) {
    const apikey = getClutchKey()
    let lastRes = null
    let lastErr = null

    for (const baseUrl of getClutchBases()) {
        for (const ep of [
            { url: `${baseUrl}/api/amprem/send`, params: { apikey, email } },
            { url: `${baseUrl}/apkprem/amprem-v2`, params: { apikey, action: 'send', email } }
        ]) {
            try {
                const res = await axios.get(ep.url, {
                    params: ep.params,
                    headers: { Accept: 'application/json' },
                    timeout: 35000,
                    validateStatus: () => true
                })
                const d = res.data || {}
                if (res.status >= 200 && res.status < 300 && (d.status === true || d.success === true || d.ok === true)) {
                    return { ok: true, status: res.status, data: d }
                }
                lastRes = { status: res.status, data: d }
                // If API explicitly returned a clear 400 (like QUOTA_EXCEEDED or invalid email), stop trying duplicate fallback on same host
                if (res.status === 400 && (d.error || d.message)) {
                    return { ok: false, status: res.status, data: d }
                }
            } catch (err) {
                lastErr = err
            }
        }
    }

    if (lastRes) return { ok: false, status: lastRes.status, data: lastRes.data }
    throw lastErr || new Error('Gagal menghubungi Clutch API')
}

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

async function handler(m, { sock }) {
    const email = (m.args[0] || '').trim().toLowerCase()

    if (!email) {
        m.react('✕')
        return m.reply(
            `╭┈┈⬡「 ▣ *ᴀʟɪɢʜᴛ ᴍᴏᴛɪᴏɴ* 」\n` +
            `┃\n` +
            `┃ *Format salah!*\n` +
            `┃\n` +
            `┃ ◈ Cara pakai:\n` +
            `┃ \`${m.prefix}amprem <email>\`\n` +
            `┃\n` +
            `┃ Contoh:\n` +
            `┃ \`${m.prefix}amprem kamu@gmail.com\`\n` +
            `┃\n` +
            `╰┈┈⬡\n\n` +
            `> Link verifikasi akan dikirim ke email kamu`
        )
    }

    if (!isValidEmail(email)) {
        m.react('✕')
        return m.reply(
            `✕ *ᴀᴍᴘʀᴇᴍ*\n\n` +
            `> Email tidak valid: \`${email}\`\n` +
            `> Pastikan formatnya benar ya~`
        )
    }

    m.react('')

    try {
        const res = await callClutchAmSend(email)
        const data = res.data || {}

        if (!res.ok) {
            m.react('✕')
            const detail = String(data.error || data.message || data.msg || JSON.stringify(data))
            const isQuota = /QUOTA_EXCEEDED|Exceeded daily quota|kuota harian/i.test(detail)
            const extraHint = isQuota
                ? `\n> _Info: Limit ini datang langsung dari server Firebase Alight Motion (berlaku global di semua bot/API) dan reset otomatis setiap hari._\n> _Jika sudah punya magic link email, langsung verifikasi pakai \`${m.prefix}amverify ${email} <link>\`._`
                : `\n> _Coba lagi nanti._`
            return m.reply(
                `✕ *ᴀᴍᴘʀᴇᴍ*\n\n` +
                `> Status : \`${res.status}\`\n` +
                `> Pesan : ${detail.slice(0, 350)}\n` +
                extraHint
            )
        }

        m.react('✓')

        const inner = data.result || data.data || {}
        const successMsg = data.message || inner.message || data.msg || 'Link verifikasi berhasil dikirim'
        const orderId = data.orderId || data.orderid || inner.orderId || inner.order_id || 'ARAA'

        global.ampremSessions = global.ampremSessions || {}
        global.ampremSessions[m.sender] = email
        global.amOrderCache = global.amOrderCache || {}
        global.amOrderCache[m.sender] = { email, orderId, time: Date.now() }
        saveAmSession(m.sender, email)

        const caption =
            `✓ *ᴀʟɪɢʜᴛ ᴍᴏᴛɪᴏɴ ᴘʀᴇᴍɪᴜᴍ*\n\n` +
            `╭┈┈⬡「 *ᴅᴇᴛᴀɪʟ ᴘᴇɴɢɪʀɪᴍᴀɴ* 」\n` +
            `┃ Email : \`${email}\`\n` +
            `┃ ◈ Order ID: \`${orderId}\`\n` +
            `┃ Status : ✓ ${successMsg}\n` +
            `╰┈┈⬡\n\n` +
            `╭┈┈⬡「 ☰ *ʟᴀɴɢᴋᴀʜ sᴇʟᴀɴᴊᴜᴛɴʏᴀ* 」\n` +
            `┃ 1 Buka inbox email kamu (Inbox / Spam)\n` +
            `┃ 2 Tahan & salin link dari Alight Creative (JANGAN dibuka!)\n` +
            `┃ 3 Kembali ke chat & kirim:\n` +
            `┃ \`${m.prefix}amverify ${email} <link>\`\n` +
            `┃ _(atau kirim link langsung ke chat untuk Auto Verif)_\n` +
            `╰┈┈⬡\n\n` +
            `> ◷ Link berlaku terbatas, segera verifikasi!`

        await m.reply(caption)

    } catch (e) {
        m.react('✕')

        let errMsg = e.message || 'Unknown error'
        if (e.code === 'ECONNABORTED' || /timeout/i.test(errMsg)) {
            errMsg = 'Request timeout (>30 detik)'
        } else if (e.code === 'ENOTFOUND') {
            errMsg = 'Domain tidak ditemukan'
        } else if (e.response?.data) {
            const d = e.response.data
            errMsg = typeof d === 'object'
                ? (d.error || d.message || JSON.stringify(d))
                : String(d)
        }

        return m.reply(
            `✕ *ᴀᴍᴘʀᴇᴍ*\n\n` +
            `> Gagal mengirim link\n` +
            `> \`${String(errMsg).slice(0, 300)}\``
        )
    }
}

module.exports = { config: pluginConfig, handler }
handler.help = ['amprem <email>']
handler.tags = ['premium', 'alightmotion']
handler.command = ['amprem']
