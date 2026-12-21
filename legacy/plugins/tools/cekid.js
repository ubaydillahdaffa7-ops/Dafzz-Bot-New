/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const GROUP_RE = /(?:https?:\/\/)?chat\.whatsapp\.com\/([0-9A-Za-z]+)/i
const CHANNEL_RE = /whatsapp\.com\/channel\/([0-9A-Za-z_-]+)/i

async function sendWithCopy(sock, m, jid, reply, text, label, code) {
    try {
        const { generateWAMessageFromContent, proto } = require('@whiskeysockets/baileys')
        const interactiveMessage = proto.Message.InteractiveMessage.create({
            header: proto.Message.InteractiveMessage.Header.create({
                hasMediaAttachment: false
            }),
            body: proto.Message.InteractiveMessage.Body.create({
                text
            }),
            footer: proto.Message.InteractiveMessage.Footer.create({
                text: global.botname || 'DAFZZ BOT'
            }),
            nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.create({
                messageParamsJson: '',
                messageVersion: 1,
                buttons: [
                    {
                        name: 'cta_copy',
                        buttonParamsJson: JSON.stringify({
                            display_text: label,
                            copy_code: String(code)
                        })
                    }
                ]
            }),
            contextInfo: {
                ...(m?.sender ? { mentionedJid: [m.sender] } : {})
            }
        })

        const waMsg = generateWAMessageFromContent(
            jid,
            {
                viewOnceMessage: {
                    message: {
                        messageContextInfo: {
                            deviceListMetadata: {},
                            deviceListMetadataVersion: 2
                        },
                        interactiveMessage
                    }
                }
            },
            { userJid: sock?.user?.id, quoted: m }
        )

        return await sock.relayMessage(jid, waMsg.message, {
            messageId: waMsg.key.id,
            additionalNodes: [
                {
                    tag: 'biz',
                    attrs: {},
                    content: [
                        {
                            tag: 'interactive',
                            attrs: { type: 'native_flow', v: '1' },
                            content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }]
                        }
                    ]
                }
            ]
        })
    } catch (e) {
        console.error('[cekid] copy button gagal:', e?.message || e)
        return reply(text)
    }
}

async function groupInfo(sock, m, jid, reply, code) {
    try {
        const info = await sock.groupGetInviteInfo(code)
        const created = info.creation ? new Date(info.creation * 1000).toLocaleString('id-ID') : '-'
        const text = `
— INFO GRUP —

❀ Nama: ${info.subject}
❀ ID Grup: ${info.id}
❀ Member: ${info.size || 0}
❀ Dibuat: ${created}
`.trim()
        return sendWithCopy(sock, m, jid, reply, text, 'Salin ID Grup', info.id)
    } catch (e) {
        console.error(e)
        return reply('Gagal mengambil info grup. Pastikan link invite masih valid.')
    }
}

async function channelInfo(sock, m, jid, reply, code) {
    try {
        const result = await sock.newsletterMetadata('invite', code)
        if (!result || !result.id) return reply('Gagal mengambil data channel.')
        const meta = result.thread_metadata || {}
        const createdTime = meta.creation_time || result.creation_time
        const created = createdTime ? new Date(Number(createdTime) * 1000).toLocaleString('id-ID') : '-'
        const name = meta.name?.text || (typeof result.name === 'object' ? result.name?.text : result.name) || '-'
        const subs = Number(meta.subscribers_count ?? result.subscribers ?? 0)
        const verified = meta.verification || result.verification || '-'
        const text =
            `╭─▣「 *INFORMASI CHANNEL* 」▣─╮\n` +
            `┃ ✦ Nama       : ${name}\n` +
            `┃ ✦ ID Channel : ${result.id}\n` +
            `┃ ✦ Subscriber : ${subs.toLocaleString('id-ID')}\n` +
            `┃ ✦ Verifikasi : ${verified}\n` +
            `┃ ✦ Status     : ${result.state?.type || result.state || '-'}\n` +
            `┃ ✦ Dibuat     : ${created}\n` +
            `╰─────────────➤`
        return sendWithCopy(sock, m, jid, reply, text, 'Salin ID Channel', result.id)
    } catch (e) {
        console.error(e)
        return reply('Gagal mengambil data channel.')
    }
}

let handler = async (m, { sock, text, reply, jid, prefix }) => {
    const input = String(text || '').trim()
    const chat = jid || m.chat
    if (!input) {
        return reply(
            `Masukkan link grup atau channel WhatsApp.\n\n` +
            `Contoh:\n${prefix}cekid https://chat.whatsapp.com/xxxx\n${prefix}cekid https://whatsapp.com/channel/xxxx`
        )
    }

    const ch = input.match(CHANNEL_RE)
    if (ch) return channelInfo(sock, m, chat, reply, ch[1])

    const gc = input.match(GROUP_RE)
    if (gc) return groupInfo(sock, m, chat, reply, gc[1])

    return reply('Link tidak valid. Gunakan link grup (chat.whatsapp.com) atau channel (whatsapp.com/channel).')
}

handler.command = ['cekid']
handler.help = ['cekid <link>']
handler.tags = ['tools']

export default handler
