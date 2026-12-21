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
const { ImageUploadService } = require('node-upload-images')
const {
    prepareWAMessageMedia,
    generateWAMessageFromContent,
    proto
} = require('@whiskeysockets/baileys')

async function uploadPixhost(buffer, filename = "file.jpg") {
    try {
        const service = new ImageUploadService('pixhost.to');
        const { directLink } = await service.uploadFromBinary(buffer, filename);
        return directLink;
    } catch (e) {
        console.error('Pixhost Upload Error:', e.message);
        return null;
    }
}

let handler = async (m, { dinomd, command, isCreator, isPremium, Reply, prefix }) => {
    if (!isCreator && !isPremium) return Reply(global.mess.prem)

    const q = m.quoted ? m.quoted : m
    const mime = (q.msg || q).mimetype || ''

    if (!/image/.test(mime)) return Reply(`✕ Reply gambar yang ingin diubah menjadi prompt dengan caption *.${command}*`)

    await dinomd.sendMessage(m.chat, { react: { text: '◌', key: m.key } })

    try {
        const media = await q.download()
        if (!media) throw new Error('Gagal mengunduh gambar')

        const imageUrl = await uploadPixhost(media, 'image.jpg')
        if (!imageUrl) throw new Error('Gagal mengunggah gambar ke server uploader')

        const apiBase = global.api.dinomd.url || 'https://api-diezy.clutch.ai.id'
        const apiKey = global.api.dinomd.key || 'alipaiapikeybaru'
        const apiUrl = `${apiBase}/ai/toprompt?apikey=${apiKey}&url=${encodeURIComponent(imageUrl)}&model=flux`

        const response = await axios.get(apiUrl, { timeout: 60000 })

        if (!response.data || response.data.status !== true) {
            throw new Error(response.data?.message || response.data?.error || 'Gagal memproses gambar')
        }

        const promptText = response.data.result?.prompt
        if (!promptText) throw new Error('Prompt tidak ditemukan dalam response API')

        const model = response.data.result?.model || 'flux'
        const lang = response.data.result?.language || 'en'

        await dinomd.sendMessage(m.chat, { react: { text: '✓', key: m.key } })

        const caption =
`⌜ ᴀɪ ɪᴍᴀɢᴇ ᴛᴏ ᴘʀᴏᴍᴘᴛ ⌟
> ◦ ᴍᴏᴅᴇʟ : ${model}
> ◦ ʟᴀɴɢᴜᴀɢᴇ : ${lang}
> ◦ sᴛᴀᴛᴜs : sᴜᴄᴄᴇss
> ◦ ᴛʏᴘᴇ : ᴛᴇxᴛ
⌞ ───────────────── ⌟

 *Prompt:*
\`\`\`${promptText}\`\`\``

        const headerImage = await prepareWAMessageMedia(
            { image: { url: imageUrl } },
            { upload: dinomd.waUploadToServer }
        )

        const msgCopy = await generateWAMessageFromContent(
            m.chat,
            {
                viewOnceMessage: {
                    message: {
                        messageContextInfo: {
                            deviceListMetadata: {},
                            deviceListMetadataVersion: 2,
                            stanzaId: m.key.id,
                            participant: m.sender
                        },
                        interactiveMessage: proto.Message.InteractiveMessage.create({
                            body: proto.Message.InteractiveMessage.Body.create({
                                text: caption
                            }),
                            footer: proto.Message.InteractiveMessage.Footer.create({
                                text: `© ${global.botname || 'DAFZZ-BOT'}`
                            }),
                            header: proto.Message.InteractiveMessage.Header.create({
                                hasMediaAttachment: true,
                                ...headerImage
                            }),
                            nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.create({
                                buttons: [
                                    {
                                        name: 'cta_copy',
                                        buttonParamsJson: JSON.stringify({
                                            display_text: '☰ Copy Prompt',
                                            id: 'copy_prompt',
                                            copy_code: promptText
                                        })
                                    },
                                    {
                                        name: 'quick_reply',
                                        buttonParamsJson: JSON.stringify({
                                            display_text: ' Menu',
                                            id: `${prefix}menu`
                                        })
                                    }
                                ]
                            }),
                            contextInfo: {
                                stanzaId: m.key.id,
                                participant: m.sender
                            }
                        })
                    }
                }
            },
            { userJid: m.sender, quoted: m }
        )

        await dinomd.relayMessage(m.chat, msgCopy.message, { messageId: msgCopy.key.id })

    } catch (error) {
        console.error('[TOPROMPT ERROR]', error)
        await dinomd.sendMessage(m.chat, { react: { text: '✕', key: m.key } })

        if (error.response?.status === 404) {
            Reply('✕ API tidak ditemukan!')
        } else if (error.response?.status === 401 || error.response?.status === 403) {
            Reply('✕ API Key tidak valid atau limit habis!')
        } else if (error.code === 'ECONNABORTED') {
            Reply('◷ Request timeout, silakan coba lagi nanti!')
        } else {
            Reply(`✕ Gagal: ${error.message}`)
        }
    }
}

handler.command = ['toprompt']
handler.help = ['toprompt (reply gambar)']
handler.tags = ['ai', 'maker']
handler.premium = true

module.exports = handler

export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
