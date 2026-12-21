/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const axios = require('axios')
const config = require('../../settings')

const pluginConfig = {
    name: 'bratvermeil',
    alias: [],
    category: 'sticker',
    description: 'Membuat sticker brat versi Vermeil',
    usage: '.bratvermeil <text>',
    example: '.bratvermeil Jangan lupa makan',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 10,
    energi: 2,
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
    const text = (rawArgText || fallbackRaw || '').trim()
    
    if (!text) {
        return m.reply(
            ` *ʙʀᴀᴛ ᴠᴇʀᴍᴇɪʟ*\n\n` +
            `> Masukkan teks untuk dijadikan sticker.\n\n` +
            `> Contoh: \`${m.prefix}bratvermeil Jangan lupa makan\``
        )
    }
    
    m.react('◈')
    
    try {
        const apikey = 'cuki-x'
        const baseUrl = `https://api.cuki.biz.id/api/canvas/brat/bratnime-vermeil?text=${encodeURIComponent(text)}&apikey=${apikey}`
        await sock.sendImageAsSticker(m.chat, baseUrl, m, {
            packname: config.sticker?.packname || 'DAFZZ BOT',
            author: config.sticker?.author || 'Brat Vermeil'
        })
        
        m.react('✓')
        
    } catch (err) {
        console.error('[Brat Vermeil]', err)
        m.react('✕')
        m.reply(`✕ *ɢᴀɢᴀʟ*\n\n> Maaf, sedang ada gangguan pada server.\n> ${err.message}`)
    }
}

module.exports = {
    config: pluginConfig,
    handler
}
