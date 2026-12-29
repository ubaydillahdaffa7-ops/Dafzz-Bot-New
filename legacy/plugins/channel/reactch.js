/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
*/

import axios from 'axios'

const API_URL = 'https://api.izzxd.com/api/whatsapp/reactch'
const POST_RE = /^https?:\/\/(?:www\.)?whatsapp\.com\/channel\/[\w-]+\/\d+(?:[/?#].*)?$/i

let handler = async (m, { text, prefix, reply, config }) => {
    const p = prefix || '.'
    const input = String(text || '').trim()
    const match = input.match(/^(https?:\/\/\S+)\s+(\S+)$/)

    if (!match) {
        return reply(
            `Format: \n${p}reactch <link postingan saluran> <emoji>\n\nContoh:\n${p}reactch https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b/123 ❤️`
        )
    }

    const url = match[1].replace(/[.,!?]+$/, '')
    const reaction = match[2]

    if (!POST_RE.test(url)) {
        return reply('✕ Link harus berupa link postingan Channel WhatsApp yang memiliki nomor postingan.')
    }

    if ([...reaction].length > 16 || /\s/.test(reaction)) {
        return reply('✕ Reaksi harus berupa satu emoji atau satu karakter reaksi.')
    }

    const apiKey = config?.apiKeys?.izzxd || process.env.IZZXD_API_KEY || ''
    if (!apiKey) {
        return reply('✕ API key belum diatur. Isi IZZXD_API_KEY di file .env, lalu restart bot.')
    }

    try {
        const { data } = await axios.get(API_URL, {
            params: { url, reaction },
            headers: {
                'X-API-Key': apiKey,
                Accept: 'application/json'
            },
            timeout: 30000
        })

        if (data?.status === false || data?.success === false || data?.error) {
            throw new Error(data?.message || data?.error || 'Provider menolak permintaan.')
        }

        const message = data?.message || data?.result?.message || 'Permintaan reaksi diterima oleh IZZXD API.'
        return reply(
            `✓ *React Channel Berhasil Diproses*\n\n• Postingan: ${url}\n• Reaksi: ${reaction}\n• Provider: IZZXD API\n• Status: ${message}`
        )
    } catch (error) {
        const detail = error?.response?.data?.message || error?.response?.data?.error || error?.message || String(error)
        console.error('[REACTCH]', detail)
        return reply(`✕ Gagal mengirim reaksi: ${String(detail).slice(0, 250)}`)
    }
}

handler.command = ['reactch']
handler.help = ['reactch <link postingan> <emoji>']
handler.tags = ['channel']
handler.owner = true

export default handler
