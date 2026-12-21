/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const config = { bot: { name: global.botname || 'DAFZZ-BOT' } }
const chatgot = require('../../library/nakano-scraper/chatgot')

const MODELS = ['gpt41mini', 'gpt4omini', 'gemini', 'deepseek']

const pluginConfig = {
    name: 'chatgot',
    alias: [],
    category: 'ai',
    description: 'Chat AI via ChatGot (multi model)',
    usage: '.chatgot [model] <pertanyaan>',
    example: '.chatgot gemini apa itu node.js',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true
}

async function handler(m, { sock }) {
    let text = m.text?.trim()

    if (!text) {
        return m.reply(
            `▣ *ᴄʜᴀᴛɢᴏᴛ* ♪

` +
            `> いつき〜なかの✦ butuh input dulu dong~ ✦

` +
            `> ${m.prefix}chatgot [model] <pertanyaan>

` +
            `*ᴍᴏᴅᴇʟ:*
` +
            `> ${MODELS.join(', ')}

` +
            `*ᴄᴏɴᴛᴏʜ:*
` +
            `> ${m.prefix}chatgot gemini halo`
        )
    }

    let model = 'gpt4omini'
    const [first, ...rest] = text.split(/\s+/)
    if (MODELS.includes(first.toLowerCase())) {
        model = first.toLowerCase()
        text = rest.join(' ').trim()
        if (!text) return m.reply(`✕ Pertanyaannya mana? Contoh: ${m.prefix}chatgot ${model} halo`)
    }

    await m.react('')

    try {
        const result = await chatgot(text, model)
        if (!result) throw new Error('Respon kosong dari ChatGot')

        await m.react('✓')
        return m.reply(`✓ *ᴄʜᴀᴛɢᴏᴛ* ♪✦

> ${result}`)
    } catch (error) {
        console.error('[chatgot] Error:', error)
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
handler.help = ['chatgot <pertanyaan>']
handler.tags = ['ai']
handler.command = ['chatgot']
