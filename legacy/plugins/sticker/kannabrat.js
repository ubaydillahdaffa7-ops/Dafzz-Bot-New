/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const axios = require('axios')
const config = require('../../settings')

const pluginConfig = {
    name: 'kannabrat',
    alias: [],
    category: 'sticker',
    description: 'Membuat sticker Kanna dengan teks',
    usage: '.kannabrat <teks>',
    example: '.kannabrat Hello World',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 10,
    energi: 1,
    isEnabled: true
}

async function handler(m, extra = {}) {
    const { sock } = extra
    const rawArgText = typeof extra.text === 'string'
        ? extra.text
        : (Array.isArray(m.args) && m.args.length ? m.args.join(' ') : '')
    const escPfx = String(m.prefix || extra.prefix || '.').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const escCmd = String(m.command || extra.command || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const fallbackRaw = escCmd
        ? String(m.text || '').replace(new RegExp(`^\\s*(?:${escPfx})?${escCmd}\\b\\s*`, 'i'), '').trim()
        : ''
    let text = (rawArgText || fallbackRaw || '').trim()
    
    if (!text && m.quoted?.text) {
        text = m.quoted.text.trim()
    }
    
    if (!text) {
        return m.reply(
            ` *ᴋᴀɴɴᴀ ʙʀᴀᴛ*\n\n` +
            `> Masukkan teks untuk sticker\n\n` +
            `> Contoh: \`${m.prefix}kannabrat Hello World\``
        )
    }
    
    if (text.length > 50) {
        return m.reply(`✕ *Ehh~* Teks terlalu panjang! Maksimal 50 karakter~ `)
    }
    
    const apikey = config.APIkey?.lolhuman
    if (!apikey) {
        return m.reply(`✕ *Ehh~* API key lolhuman tidak dikonfigurasi~ `)
    }
    
    m.react('')
    
    try {
        const apiUrl = `https://api.lolhuman.xyz/api/creator/kannagen?apikey=${apikey}&text=${encodeURIComponent(text)}`
        await sock.sendImageAsSticker(m.chat, apiUrl, m, {
            packname: config.sticker.packname,
            author: config.sticker.author
        })
        m.react('✓')
    } catch (err) {
        m.react('✕')
        m.reply(`✕ *Gomen ne~* ✦\n\n> ${err.message}\n\n_Ai udah coba yang terbaik tapi gagal juga... coba lagi nanti ya~ ❖_`)
    }
}

module.exports = {
    config: pluginConfig,
    handler
}
