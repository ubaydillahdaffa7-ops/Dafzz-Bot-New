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
function loadAmSessionEmail(jid) {
    try {
        if (!fs.existsSync(AM_SESSION_PATH)) return ''
        const db = JSON.parse(fs.readFileSync(AM_SESSION_PATH, 'utf8'))
        const s = db[jid]
        if (s && s.email) return String(s.email).trim().toLowerCase()
    } catch (_) {}
    return ''
}

const pluginConfig = {
    name: 'amverify',
    alias: [],
    category: 'premium',
    description: 'Verifikasi link Alight Motion Premium',
    usage: '.amverify <email> <link> [orderid]',
    example: '.amverify mbaak@gmail.com https://alight-creative.firebaseapp.com/... 60',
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

async function callClutchAmVerify(email, link, orderid) {
    const apikey = getClutchKey()
    let lastRes = null
    let lastErr = null

    for (const baseUrl of getClutchBases()) {
        for (const ep of [
            { url: `${baseUrl}/api/amprem/verify`, params: { apikey, email, link, orderid } },
            { url: `${baseUrl}/apkprem/amprem-v2`, params: { apikey, action: 'verify', email, link } }
        ]) {
            try {
                const res = await axios.get(ep.url, {
                    params: ep.params,
                    headers: { Accept: 'application/json' },
                    timeout: 55000,
                    validateStatus: () => true
                })
                const d = res.data || {}
                if (res.status >= 200 && res.status < 300 && (d.status === true || d.success === true || d.ok === true)) {
                    return { ok: true, status: res.status, data: d }
                }
                lastRes = { status: res.status, data: d }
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

function isValidUrl(str) {
    try {
        const u = new URL(str)
        return u.protocol === 'http:' || u.protocol === 'https:'
    } catch { return false }
}

async function handler(m, { sock }) {
    const args = m.args || []
    let email = (args[0] || '').trim().toLowerCase()
    let link = (args[1] || '').trim()
    let orderid = (args[2] || '').trim() || ''

    // Support `.amverify <link>` using cached session email
    if (isValidUrl(email) && !link) {
        link = args[0].trim()
        orderid = (args[1] || '').trim() || ''
        email = (global.ampremSessions?.[m.sender] || global.amOrderCache?.[m.sender]?.email || loadAmSessionEmail(m.sender) || '').trim().toLowerCase()
    }
    if (!orderid) {
        orderid = global.amOrderCache?.[m.sender]?.orderId || 'ARAA'
    }

    if (!email || !link) {
        m.react('✕')
        return m.reply(
            `╭┈┈⬡「 *ᴀᴍᴠᴇʀɪꜰʏ* 」\n` +
            `┃\n` +
            `┃ *Format salah!*\n` +
            `┃\n` +
            `┃ ◈ Cara pakai:\n` +
            `┃ \`${m.prefix}amverify <email> <link> [orderid]\`\n` +
            `┃\n` +
            `┃ Contoh:\n` +
            `┃ \`${m.prefix}amverify kamu@gmail.com https://alight-creative.firebaseapp.com/... 60\`\n` +
            `┃\n` +
            `┃ Tips:\n` +
            `┃ Link diambil dari email verifikasi\n` +
            `┃ yang dikirim oleh \`${m.prefix}amprem\`\n` +
            `┃\n` +
            `╰┈┈⬡`
        )
    }

    if (!isValidEmail(email)) {
        m.react('✕')
        return m.reply(`✕ *ᴀᴍᴠᴇʀɪꜰʏ*\n\n> Email tidak valid: \`${email}\``)
    }

    if (!isValidUrl(link)) {
        m.react('✕')
        return m.reply(
            `✕ *ᴀᴍᴠᴇʀɪꜰʏ*\n\n` +
            `> Link tidak valid\n` +
            `> Pastikan link diawali \`http://\` atau \`https://\``
        )
    }

    m.react('')

    try {
        const res = await callClutchAmVerify(email, link, orderid)
        const data = res.data || {}

        if (!res.ok) {
            m.react('✕')
            const detail = data.error || data.message || data.msg || JSON.stringify(data)
            return m.reply(
                `✕ *ᴀᴍᴠᴇʀɪꜰʏ*\n\n` +
                `> Status : \`${res.status}\`\n` +
                `> Pesan : ${String(detail).slice(0, 350)}\n\n` +
                `> _Link mungkin sudah kadaluarsa atau sudah dipakai._`
            )
        }

        m.react('✓')

        const inner = data.data || data.result?.data || data.result || {}
        const successMsg = data.message || inner.message || data.msg || 'Verifikasi berhasil'
        const plan = inner.planName || data.plan || data.package || data.type || 'Alight Motion VIP Pro'
        const expiry = inner.validUntil || data.expiryDate || data.expired || data.expiry || '1 Tahun (Aktif)'
        const username = inner.email || data.email || data.username || email
        const finalOrderId = inner.orderId || data.orderId || data.order || orderid

        const caption =
            `✦ *ᴠᴇʀɪꜰɪᴋᴀsɪ ʙᴇʀʜᴀsɪʟ*\n\n` +
            `╭┈┈⬡「 ✓ *ᴅᴇᴛᴀɪʟ ᴀᴋᴜɴ* 」\n` +
            `┃ Email : \`${username}\`\n` +
            `┃ ◆ Plan : \`${plan}\`\n` +
            `┃ ◌ Expired : \`${expiry}\`\n` +
            `┃ ◈ Order ID : \`${finalOrderId}\`\n` +
            `┃ Status : ✓ ${successMsg}\n` +
            `╰┈┈⬡\n\n` +
            `╭┈┈⬡「 ▣ *ʟᴀɴɢᴋᴀʜ sᴇʟᴀɴᴊᴜᴛɴʏᴀ* 」\n` +
            `┃ 1 Download Alight Motion\n` +
            `┃ 2 Login pakai email di atas\n` +
            `┃ 3 Nikmati fitur premium ✦\n` +
            `╰┈┈⬡\n\n` +
            `> ▣ Selamat berkarya!`

        await m.reply(caption)

    } catch (e) {
        m.react('✕')

        let errMsg = e.message || 'Unknown error'
        if (e.code === 'ECONNABORTED' || /timeout/i.test(errMsg)) {
            errMsg = 'Request timeout (>45 detik)'
        } else if (e.code === 'ENOTFOUND') {
            errMsg = 'Domain tidak ditemukan'
        } else if (e.response?.data) {
            const d = e.response.data
            errMsg = typeof d === 'object'
                ? (d.error || d.message || JSON.stringify(d))
                : String(d)
        }

        return m.reply(
            `✕ *ᴀᴍᴠᴇʀɪꜰʏ*\n\n` +
            `> Gagal verifikasi\n` +
            `> \`${String(errMsg).slice(0, 300)}\``
        )
    }
}

module.exports = { config: pluginConfig, handler }
handler.help = ['amverify <email> <link> [orderid]']
handler.tags = ['premium', 'alightmotion']
handler.command = ['amverify']
