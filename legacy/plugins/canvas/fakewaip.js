/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import axios from 'axios'

function getJakartaTime() {
    return new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Jakarta',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
    }).format(new Date()).replace(':', '.')
}

const processedMsgIds = new Set()
const activeJobs = new Set()

let handler = async (m, { conn, sock, text, command, prefix, Reply }) => {
    const client = conn || sock || global.conn
    const replyFn = typeof Reply === 'function' ? Reply : (typeof m.reply === 'function' ? m.reply.bind(m) : null)

    const msgId = m?.key?.id
    if (msgId) {
        if (processedMsgIds.has(msgId)) return
        processedMsgIds.add(msgId)
        setTimeout(() => processedMsgIds.delete(msgId), 60000)
    }

    const jobKey = `${m.sender || ''}_${m.chat || ''}`
    if (activeJobs.has(jobKey)) {
        if (replyFn) await replyFn('◌ Pembuatan Fake WA iPhone kamu sedang diproses, mohon tunggu sebentar ya...')
        return
    }

    activeJobs.add(jobKey)

    try {
        const q = m.quoted ? m.quoted : null
        let avatarBase64 = null

        const targetM = q || m
        const mime = (targetM.msg || targetM).mimetype || targetM.mtype || ''
        if (/image/i.test(mime) || Boolean(targetM.isImage)) {
            try {
                const buf = typeof targetM.download === 'function' ? await targetM.download() : null
                if (buf && buf.length > 0) {
                    avatarBase64 = 'data:image/png;base64,' + buf.toString('base64')
                }
            } catch (e) {
                console.error('[fakewaip] Gagal download avatar:', e.message)
            }
        }

        if (!avatarBase64) {
            try {
                const ppUrl = await client.profilePictureUrl(m.sender, 'image').catch(() => null)
                if (ppUrl) {
                    avatarBase64 = ppUrl
                }
            } catch (_) {}
        }

        const raw = String(text || '').trim()
        if (!raw) {
            if (replyFn) await replyFn(`▲ *Parameter Wajib Diisi!*\n\nContoh penggunaan:\n\`${prefix + command} <nama | nama kedua>\`\n\nContoh:\n\`${prefix + command} adetya holicé | adetyaholic\`\nAtau dengan custom jam:\n\`${prefix + command} adetya holicé | adetyaholic | 20.45\`\n\n_ Tips: Balas atau kirim foto untuk thumbnail profil WhatsApp iPhone!_`)
            return
        }

        let name = ''
        let namaKedua = ''
        let customJam = ''

        if (raw.includes('|')) {
            const parts = raw.split('|').map(s => s.trim())
            if (parts[0]) name = parts[0]
            if (parts[1]) namaKedua = parts[1]
            if (parts[2]) customJam = parts[2]
        } else if (raw.startsWith('@')) {
            name = 'adetya holicé'
            namaKedua = raw.replace(/^@/, '')
        } else {
            name = raw
            namaKedua = raw.toLowerCase().replace(/[^a-z0-9_]/g, '')
        }

        if (!name) name = 'adetya holicé'
        if (!namaKedua) namaKedua = 'adetyaholic'

        namaKedua = namaKedua.replace(/^@/, '')
        if (name.length > 60 || namaKedua.length > 40) throw new Error('Nama maksimal 60 karakter dan nama kedua maksimal 40 karakter.')
        if (customJam && !/^(?:[01]?\d|2[0-3])[.:][0-5]\d$/.test(customJam)) throw new Error('Format jam tidak valid. Gunakan HH.MM atau HH:MM.')

        const jamOtomatis = customJam || getJakartaTime()

        if (client && client.sendMessage && m.key) {
            await client.sendMessage(m.chat, { react: { text: "◌", key: m.key } }).catch(() => {})
        }

        const apiKey = global.api?.dinomd?.key || global.api?.clutch?.key || ''
        const apiBase = String(global.api?.dinomd?.url || 'https://api-diezy.clutch.ai.id').replace(/\/$/, '')
        if (!apiKey) throw new Error('API key Canvas belum dikonfigurasi. Isi DINOMD_API_KEY pada environment server.')
        const candidateBases = [apiBase]

        let imageBuffer = null
        let lastErr = null

        for (const base of candidateBases) {
            try {
                const res = await axios.post(`${base}/canvas/fakewaip`, {
                    apikey: apiKey,
                    type: 'business',
                    name: name,
                    username: namaKedua,
                    avatar: avatarBase64,
                    verified: true,
                    time: jamOtomatis
                }, {
                    responseType: 'arraybuffer',
                    timeout: 30000,
                    headers: { 'Content-Type': 'application/json' },
                    validateStatus: status => status === 200
                })

                if (res.data && res.data.length > 500) {
                    imageBuffer = Buffer.from(res.data)
                    break
                }
            } catch (err) {
                lastErr = err
            }
        }

        if (!imageBuffer) {
            if (client && client.sendMessage && m.key) {
                await client.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {})
            }
            throw new Error(lastErr?.message || 'Gagal generate Fake WA iPhone dari server API.')
        }

        if (!client || typeof client.sendMessage !== 'function') throw new Error('Koneksi WhatsApp tidak tersedia.')
        await client.sendMessage(m.chat, { 
            image: imageBuffer,
            caption: `\`⌜ ꜰᴀᴋᴇ ᴡᴀ ɪᴘʜᴏɴᴇ • ᴄᴀɴᴠᴀꜱ ⌟\`\n> ◦ *Nama:* ${name}\n> ◦ *Nama Kedua:* @${namaKedua}\n> ◦ *Jam:* ${jamOtomatis} WIB`
        }, { quoted: m })

        if (client && client.sendMessage && m.key) {
            await client.sendMessage(m.chat, { react: { text: "✓", key: m.key } }).catch(() => {})
        }
    } finally {
        activeJobs.delete(jobKey)
    }
}

handler.command = ['fakewaip']
handler.help = ['fakewaip <nama|nama kedua> (reply foto)']
handler.tags = ['canvas']
handler.limit = true

export default handler
