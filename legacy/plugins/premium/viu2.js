/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const axios = require('axios')
const { randomBytes } = require('crypto')

const pluginConfig = {
    name: 'viu2',
    alias: [],
    category: 'premium',
    description: 'Ambil akun Viu premium gratis',
    usage: '.viu2',
    example: '.viu2',
    isOwner: false,
    isPremium: true,
    isGroup: false,
    isPrivate: false,
    cooldown: 10,
    energi: 0,
    isEnabled: true
}

const THERESAV_URL = 'https://api.theresav.eu/api/premium/viu'
const THERESAV_KEY = 'AOgoh'
const INTERFLAZZ_URL = 'https://viu.interflazz.my.id/?action=account'

function formatSingle(item, index = null) {
    if (item == null) return '> _(null)_'
    if (typeof item === 'string') {
        return index ? `*#${index}* — \`${item}\`` : `\`${item}\``
    }

    const lines = []
    const header = index
        ? `╭┈┈⬡「 ▣ *ᴀᴋᴜɴ #${index}* 」`
        : `╭┈┈⬡「 ▣ *ᴀᴋᴜɴ ᴠɪᴜ* 」`
    lines.push(header)

    const fieldMap = {
        email: ' Email',
        mail: ' Email',
        username: '◉ Username',
        user: '◉ Username',
        password: '⌗ Password',
        pass: '⌗ Password',
        plan: '◆ Plan',
        package: '◆ Package',
        type: ' Tipe',
        status: ' Status',
        expiry: '◌ Expired',
        expired: '◌ Expired',
        expires: '◌ Expired',
        expire: '◌ Expired',
        duration: '◷ Durasi',
        profile: '◉ Profile',
        device_id: '◈ Device ID',
        is_new: ' Status'
    }

    for (const [k, label] of Object.entries(fieldMap)) {
        if (item[k] != null && item[k] !== '') {
            lines.push(`┃ ${label} : \`${item[k]}\``)
        }
    }
    lines.push('╰┈┈┈┈┈┈┈┈⬡')
    return lines.join('\n')
}

function formatResult(data) {
    if (data == null) return '> _(respons kosong)_'
    if (typeof data === 'string') return data
    if (Array.isArray(data)) {
        return data.map((item, i) => formatSingle(item, i + 1)).join('\n\n')
    }
    const wrapperKeys = ['result', 'results', 'data', 'accounts', 'account', 'akun', 'viu', 'list', 'items']
    for (const key of wrapperKeys) {
        if (data[key] != null) {
            const inner = data[key]
            if (Array.isArray(inner)) {
                return inner.map((item, i) => formatSingle(item, i + 1)).join('\n\n')
            }
            return formatSingle(inner)
        }
    }
    return formatSingle(data)
}

async function fetchFromInterflazz() {
    const deviceId = randomBytes(16).toString('hex')
    const res = await axios.post(INTERFLAZZ_URL, { device_id: deviceId }, {
        headers: {
            'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36',
            'Accept': 'application/json',
            'Content-Type': 'application/json',
            'Origin': 'https://viu.interflazz.my.id',
            'Referer': 'https://viu.interflazz.my.id/'
        },
        timeout: 20000
    })
    if (res.data && res.data.success && res.data.account) {
        return {
            email: res.data.account.email,
            password: res.data.account.password,
            device_id: res.data.device_id || deviceId,
            status: res.data.is_new ? 'Akun Baru' : 'Akun Existing'
        }
    }
    throw new Error(res.data?.message || 'Gagal dari server VIU')
}

async function handler(m, { sock }) {
    if (typeof m.react === 'function') await m.react('◌').catch(() => {})

    try {
        let res = null
        try {
            res = await axios.get(THERESAV_URL, {
                headers: {
                    'x-apikey': THERESAV_KEY,
                    'Accept': 'application/json'
                },
                timeout: 6000,
                validateStatus: () => true
            })
        } catch (_) {}

        if (res && res.status >= 200 && res.status < 300 && res.data && res.data.status !== false) {
            if (typeof m.react === 'function') await m.react('✓').catch(() => {})
            const body = formatResult(res.data)
            return m.reply(
                `╭┈┈⬡「 ▣ *ᴠɪᴜ ᴘʀᴇᴍɪᴜᴍ 2* 」\n` +
                body + '\n\n' +
                `> ▣ Login di: https://viu.com\n` +
                `> ▲ Jangan ubah password agar dapat digunakan bersama.`
            )
        }

        const acc = await fetchFromInterflazz()
        if (typeof m.react === 'function') await m.react('✓').catch(() => {})
        const body = formatSingle(acc)
        return m.reply(
            `╭┈┈⬡「 ▣ *ᴠɪᴜ ᴘʀᴇᴍɪᴜᴍ 2* 」\n` +
            body + '\n\n' +
            `> ▣ Login di: https://viu.com (pilih Login via Email)\n` +
            `> ▲ Jangan ubah password agar dapat digunakan bersama.`
        )

    } catch (e) {
        if (typeof m.react === 'function') await m.react('✕').catch(() => {})
        return m.reply(
            `╭┈┈⬡「 ▣ *ᴠɪᴜ ᴘʀᴇᴍɪᴜᴍ 2* 」\n` +
            `┃ ✧ Status : Gagal\n` +
            `┃ ✧ Pesan : ${e.message || 'Server sedang gangguan'}\n` +
            `╰┈┈┈┈┈┈┈┈⬡\n` +
            `> Silakan coba lagi beberapa saat.`
        )
    }
}

module.exports = { config: pluginConfig, handler }
