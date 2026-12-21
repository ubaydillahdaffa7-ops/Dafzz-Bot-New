/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = fileURLToPath(new URL('.', import.meta.url));
let module = { exports: {} };
let exports = module.exports;


const axios = require('axios')

let handler = async (m, { dinomd, text, command, isCreator, isPremium, Reply, example }) => {
    if (!isCreator && !isPremium) return Reply(global.mess.prem)

    if (!text) return Reply(`◈ *Contoh penggunaan:*\n.${command} kucing terbang di angkasa`)

    await dinomd.sendMessage(m.chat, { react: { text: '◈', key: m.key } })

    try {
        const apiUrl = `https://api.siputzx.my.id/api/ai/duckaiimage?prompt=${encodeURIComponent(text)}`

        const response = await axios.get(apiUrl, {
            timeout: 60000
        })

        if (!response.data.status || !response.data.data?.url) {
            throw new Error('Gagal mendapatkan gambar')
        }

        const imageUrl = response.data.data.url
        const width = response.data.data.width || 1024
        const height = response.data.data.height || 1536

        await dinomd.sendMessage(m.chat, {
            image: { url: imageUrl },
            caption: `✓ *Gambar Berhasil Dibuat*\n\n *Prompt:* ${text}\n *Ukuran:* ${width}x${height}`
        }, { quoted: m })

        await dinomd.sendMessage(m.chat, { react: { text: '✓', key: m.key } })

    } catch (error) {
        console.error('[DUCKAI ERROR]', error)
        await dinomd.sendMessage(m.chat, { react: { text: '✕', key: m.key } })

        if (error.response?.status === 404) {
            Reply('✕ API tidak ditemukan!')
        } else if (error.code === 'ECONNABORTED') {
            Reply('◷ Timeout, coba lagi nanti!')
        } else {
            Reply(`✕ Gagal: ${error.message}`)
        }
    }
}

handler.command = ['duckai']
handler.help = ['duckai <prompt>']
handler.tags = ['ai', 'maker']
handler.premium = true

module.exports = handler

export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
