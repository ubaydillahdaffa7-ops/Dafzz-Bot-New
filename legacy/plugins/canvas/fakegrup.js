/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import axios from 'axios'
import fs from 'fs'
import path from 'path'
import { toJidSync } from '../../lib/core/lid.js'

function isCleanName(name) {
    if (!name || typeof name !== 'string') return false
    const s = name.trim()
    if (!s || s === 'null' || s === 'undefined' || s === '.' || s === '..' || s === '...') return false
    if (s.includes('@s.whatsapp.net') || s.includes('@lid') || s.includes('@g.us')) return false
    const digitsOnly = s.replace(/\D/g, '')
    const nonDigits = s.replace(/[\d\s+\-()~.]/g, '')
    if (nonDigits.length === 0 && digitsOnly.length >= 6) return false
    return true
}

function formatIndoPhone(num) {
    if (!num) return ''
    let digits = String(num).replace(/\D/g, '')
    if (digits.startsWith('08')) digits = '62' + digits.slice(1)
    if (digits.startsWith('628')) {
        const pfx = digits.slice(2, 5)
        const mid = digits.slice(5, 9)
        const end = digits.slice(9, 13)
        return end ? `+62 ${pfx}-${mid}-${end}` : `+62 ${pfx}-${mid}`
    }
    if (digits.length >= 10) {
        return `+${digits.slice(0, 2)} ${digits.slice(2, 6)}-${digits.slice(6, 10)}`
    }
    return `+${digits}`
}

let handler = async (m, { conn, sock, text, command, prefix, isGroup, groupMetadata, participants }) => {
    const client = conn || sock || global.conn
    const isGc = Boolean(isGroup || m.isGroup || (m.chat && m.chat.endsWith('@g.us')))

    if (!client || typeof client.sendMessage !== 'function') {
        return m.reply('Koneksi bot belum siap. Coba lagi setelah bot terhubung.')
    }
    if (!isGc) {
        return m.reply('Perintah .fakegrup hanya dapat digunakan di dalam grup agar data anggota tidak diambil dari grup lain.')
    }

    const q = m.quoted ? m.quoted : m
    const mime = (q.msg || q).mimetype || q.mtype || ''
    let avatarBase64 = null

    if (/image/.test(mime)) {
        try {
            const mediaBuf = typeof q.download === 'function' 
                ? await q.download() 
                : (typeof m.download === 'function' ? await m.download() : null)
            if (mediaBuf && mediaBuf.length > 0) {
                avatarBase64 = 'data:image/jpeg;base64,' + mediaBuf.toString('base64')
            }
        } catch (e) {
            console.error('[fakegrup] Gagal download media quoted:', e.message)
        }
    }

    const raw = String(text || '').trim()
    const formatHelp = (catatanTambahan) => {
        return `\`⌜ ꜰᴀᴋᴇ ɢʀᴜᴘ ⌟\`
> ◦ ʜᴀʀᴀᴘ ɪꜱɪ ᴋᴏɴꜰɪɢᴜʀᴀꜱɪ ᴘᴀʀᴀᴍᴇᴛᴇʀ!
> ◦ ғᴏʀᴍᴀᴛ : ${prefix + command} <nama|member|jam|desc>
> ◦ ᴄᴏɴᴛᴏʜ : ${prefix + command} Komunitas Gamers|120|14.30|Grup diskusi & mabar
> ◦ ᴄᴀᴛᴀᴛᴀɴ :
> - Parameter nama, member, dan jam wajib diisi.${catatanTambahan ? `\n> - ▲ ${catatanTambahan}` : ''}
> - Parameter deskripsi bersifat opsional (kosongkan jika tanpa deskripsi).
> - Kirim / reply gambar jika ingin menggunakan foto profil grup kustom.`
    }

    if (!raw) {
        return m.reply(formatHelp('Wajib mengisi parameter konfigurasi terlebih dahulu.'))
    }

    const parts = raw.split('|').map(s => s.trim())
    const nama = parts[0]
    const member = parts[1]
    const jam = parts[2]
    const desc = parts.length > 3 ? parts.slice(3).join('|').trim() : ''

    if (!nama) {
        return m.reply(formatHelp('Nama grup wajib diisi.'))
    }
    if (!member) {
        return m.reply(formatHelp('Jumlah member/anggota wajib diisi (contoh: 120 atau 999).'))
    }
    if (!jam) {
        return m.reply(formatHelp('Jam/waktu wajib diisi (contoh: 14.30 atau 14:30).'))
    }
    if (!/^\d{1,5}$/.test(member) || Number(member) < 1 || Number(member) > 99999) {
        return m.reply(formatHelp('Jumlah anggota harus berupa angka 1–99999.'))
    }
    if (!/^(?:[01]?\d|2[0-3])[.:][0-5]\d$/.test(jam)) {
        return m.reply(formatHelp('Format jam tidak valid. Gunakan HH.MM atau HH:MM.'))
    }
    if (nama.length > 80 || desc.length > 300) {
        return m.reply(formatHelp('Nama maksimal 80 karakter dan deskripsi maksimal 300 karakter.'))
    }

    const senderClean = String(m.sender || '').split('@')[0].split(':')[0].replace(/\D/g, '')

    if (typeof m.react === 'function') {
        await m.react('◌')
    } else if (client?.sendMessage) {
        await client.sendMessage(m.chat, { react: { text: "◌", key: m.key } })
    }

    let meta = null
    let targetGroupId = null

    if (isGc) {
        targetGroupId = m.chat
        try {
            meta = groupMetadata || (typeof client.groupMetadata === 'function' ? await client.groupMetadata(m.chat).catch(() => null) : null)
        } catch (_) {}
    } else {
        try {
            const botJsonPath = path.join(process.cwd(), 'database/bot.json')
            let botData = null
            if (fs.existsSync(botJsonPath)) {
                try {
                    botData = JSON.parse(fs.readFileSync(botJsonPath, 'utf8'))
                } catch (_) {}
            }

            const matchedGroups = []

            if (botData?.groups) {
                for (const [gid, gdata] of Object.entries(botData.groups)) {
                    const uKeys = Object.keys(gdata.users || {})
                    const found = uKeys.some(u => {
                        const unum = u.split('@')[0].split(':')[0].replace(/\D/g, '')
                        return (unum && unum === senderClean) || u === m.sender
                    })
                    if (found) {
                        const msgCount = gdata.users?.[m.sender]?.messages || 0
                        matchedGroups.push({ gid, msgCount, userCount: uKeys.length })
                    }
                }
            }

            if (global.db?.data?.groups) {
                for (const [gid, gdata] of Object.entries(global.db.data.groups)) {
                    if (matchedGroups.some(x => x.gid === gid)) continue
                    const uKeys = Object.keys(gdata.users || {})
                    const found = uKeys.some(u => {
                        const unum = u.split('@')[0].split(':')[0].replace(/\D/g, '')
                        return (unum && unum === senderClean) || u === m.sender
                    })
                    if (found) {
                        matchedGroups.push({ gid, msgCount: gdata.users?.[m.sender]?.messages || 0, userCount: uKeys.length })
                    }
                }
            }

            if (matchedGroups.length === 0 && typeof client.groupFetchAllParticipating === 'function') {
                const allParticipating = await client.groupFetchAllParticipating().catch(() => ({}))
                for (const [gid, gmeta] of Object.entries(allParticipating || {})) {
                    const hasUser = (gmeta.participants || []).some(p => {
                        const pNum = String(p.phoneNumber || p.jid || p.id || '').split('@')[0].split(':')[0].replace(/\D/g, '')
                        return (pNum && pNum === senderClean) || p.id === m.sender || p.jid === m.sender || p.lid === m.sender
                    })
                    if (hasUser) {
                        matchedGroups.push({ gid, msgCount: 1, userCount: gmeta.participants?.length || 0, meta: gmeta })
                    }
                }
            }

            matchedGroups.sort((a, b) => (b.msgCount || 0) - (a.msgCount || 0) || (b.userCount || 0) - (a.userCount || 0))

            if (matchedGroups.length > 0) {
                targetGroupId = matchedGroups[0].gid
                if (matchedGroups[0].meta) meta = matchedGroups[0].meta
            } else {
                if (botData?.groups) {
                    const sorted = Object.entries(botData.groups)
                        .map(([gid, g]) => ({ gid, count: Object.keys(g.users || {}).length }))
                        .sort((a, b) => b.count - a.count)
                    if (sorted.length > 0) targetGroupId = sorted[0].gid
                }
            }

            if (targetGroupId && !meta && typeof client.groupMetadata === 'function') {
                meta = await client.groupMetadata(targetGroupId).catch(() => null)
            }
        } catch (e) {
            console.error('[fakegrup] Gagal resolve grup lokal bersama:', e.message)
        }
    }

    if (!avatarBase64 && targetGroupId && typeof client.profilePictureUrl === 'function') {
        try {
            const gpp = await client.profilePictureUrl(targetGroupId, 'image').catch(() => null)
            if (gpp) avatarBase64 = gpp
        } catch (_) {}
    }

    async function fetchPp(target) {
        if (!client || typeof client.profilePictureUrl !== 'function' || !target) return null
        try {
            let digits = String(target).split('@')[0].split(':')[0].replace(/\D/g, '')
            if (!digits || digits.length < 8) return null
            const targetJid = `${digits}@s.whatsapp.net`
            return await Promise.race([
                client.profilePictureUrl(targetJid, 'image'),
                new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 4000))
            ]).catch(() => null)
        } catch (_) {
            return null
        }
    }

    let userAvatar = null
    if (senderClean) {
        userAvatar = await fetchPp(senderClean)
    }

    let memberList = (meta?.participants && Array.isArray(meta.participants)) ? meta.participants : (Array.isArray(participants) ? participants : [])

    let groupUsers = {}
    try {
        const botJsonPath = path.join(process.cwd(), 'database/bot.json')
        if (targetGroupId && fs.existsSync(botJsonPath)) {
            const botData = JSON.parse(fs.readFileSync(botJsonPath, 'utf8'))
            groupUsers = botData.groups?.[targetGroupId]?.users || {}
        }
    } catch (_) {}
    if (targetGroupId && global.db?.data?.groups?.[targetGroupId]?.users) {
        groupUsers = { ...groupUsers, ...global.db.data.groups[targetGroupId].users }
    }

    if (memberList.length === 0 && Object.keys(groupUsers).length > 0) {
        memberList = Object.keys(groupUsers).map(u => ({
            id: u,
            jid: u,
            name: groupUsers[u]?.name,
            admin: null
        }))
    }

    let userIsAdmin = false
    if (memberList.length > 0) {
        const userP = memberList.find(p => {
            const pNum = String(p.phoneNumber || p.jid || p.id || '').split('@')[0].split(':')[0].replace(/\D/g, '')
            return (pNum && pNum === senderClean) || p.id === m.sender || p.jid === m.sender || p.lid === m.sender
        })
        if (userP && (userP.admin === 'admin' || userP.admin === 'superadmin')) {
            userIsAdmin = true
        }
    }

    const botNum = (client.user?.id || '').split('@')[0].split(':')[0].replace(/\D/g, '')
    const candidateList = []

    for (const p of memberList) {
        const pNumRaw = String(p.phoneNumber || p.jid || p.id || '').split('@')[0].split(':')[0].replace(/\D/g, '')
        if (!pNumRaw || pNumRaw === senderClean || p.id === m.sender || p.jid === m.sender || p.lid === m.sender) continue
        if (botNum && pNumRaw === botNum) continue

        let realNum = pNumRaw
        if (p.jid && p.jid.includes('@s.whatsapp.net')) {
            realNum = p.jid.split('@')[0].split(':')[0].replace(/\D/g, '')
        } else if (p.id && p.id.includes('@s.whatsapp.net')) {
            realNum = p.id.split('@')[0].split(':')[0].replace(/\D/g, '')
        } else if (p.phoneNumber || p.phone) {
            realNum = String(p.phoneNumber || p.phone).split('@')[0].replace(/\D/g, '')
        } else {
            try {
                const conv = toJidSync(p.id || p.lid)
                if (conv && conv.includes('@s.whatsapp.net')) {
                    realNum = conv.split('@')[0].split(':')[0].replace(/\D/g, '')
                }
            } catch (_) {}
        }

        if (!realNum || realNum.length < 8) continue

        const formattedNumber = formatIndoPhone(realNum)
        const fullJid = `${realNum}@s.whatsapp.net`

        let name = ''
        if (isCleanName(p.notify)) name = p.notify
        else if (isCleanName(p.name)) name = p.name
        else if (isCleanName(p.pushName)) name = p.pushName

        if (!name && groupUsers) {
            const u = groupUsers[fullJid]?.name || groupUsers[p.jid]?.name || groupUsers[p.id]?.name
            if (isCleanName(u)) name = u
        }

        if (!name && global.db?.data?.users) {
            const u = global.db.data.users[fullJid]?.name || global.db.data.users[p.jid]?.name || global.db.data.users[p.id]?.name
            if (isCleanName(u)) name = u
        }

        const isAdmin = p.admin === 'admin' || p.admin === 'superadmin'

        candidateList.push({
            id: p.id,
            jid: fullJid,
            rawNumber: realNum,
            number: formattedNumber,
            name: name ? (name.startsWith('~') ? name : `~${name}`) : '',
            isAdmin: isAdmin,
            avatar: null
        })
    }

    const adminCandidates = candidateList.filter(c => c.isAdmin)
    const regularCandidates = candidateList.filter(c => !c.isAdmin)
    const orderedCandidates = [...adminCandidates, ...regularCandidates]

    await Promise.allSettled(
        orderedCandidates.slice(0, 16).map(async (item) => {
            if (!item.name && typeof client.getName === 'function') {
                try {
                    const fetched = await client.getName(item.jid).catch(() => null)
                    if (isCleanName(fetched)) {
                        item.name = fetched.startsWith('~') ? fetched : `~${fetched}`
                    }
                } catch (_) {}
            }

            const pp = await fetchPp(item.rawNumber)
            if (pp) item.avatar = pp
        })
    )

    const adminsWithPic = adminCandidates.filter(c => c.avatar)
    const adminsNoPic = adminCandidates.filter(c => !c.avatar)
    const regularsWithPic = regularCandidates.filter(c => c.avatar)
    const regularsNoPic = regularCandidates.filter(c => !c.avatar)

    let selectedMembers = [
        ...adminsWithPic,
        ...regularsWithPic,
        ...adminsNoPic,
        ...regularsNoPic
    ].slice(0, 7)

    if (!userAvatar) {
        const localPic = selectedMembers.find(m => m.avatar)?.avatar || orderedCandidates.find(c => c.avatar)?.avatar
        if (localPic) userAvatar = localPic
    }

    const apiKey = global.api?.dinomd?.key || ''
    const apiBase = String(global.api?.dinomd?.url || '').replace(/\/$/, '')
    if (!apiKey || !apiBase) throw new Error('Konfigurasi DINOMD_API_KEY atau DINOMD_API_URL belum tersedia.')
    const candidateBases = [apiBase]

    let imageBuffer = null
    let lastErr = null

    for (const base of candidateBases) {
        try {
            const payload = {
                apikey: apiKey,
                nama,
                member,
                jam,
                desc: desc || '',
                ...(avatarBase64 ? { avatar: avatarBase64 } : {}),
                ...(userAvatar ? { userAvatar } : {}),
                userIsAdmin,
                members: selectedMembers
            }

            const res = await axios.post(`${base}/canvas/fake-group-ios`, payload, {
                responseType: 'arraybuffer',
                timeout: 35000,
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
        if (typeof m.react === 'function') await m.react('✕')
        throw new Error(lastErr?.message || 'Gagal menghasilkan gambar Fake Grup iOS.')
    }

    const captionTxt =
`\`⌜ ꜰᴀᴋᴇ ɢʀᴜᴘ ɪᴏꜱ ⌟\`
> ◦ ɴᴀᴍᴀ : ${nama.replace(/\n/g, ' ')}
> ◦ ᴍᴇᴍʙᴇʀ : ${member} Anggota
> ◦ ᴡᴀᴋᴛᴜ : ${jam}
> ◦ ꜱᴛʏʟᴇ : iPhone Dark Mode
> ◦ © ${global.botname || 'DAFZZ BOT'}`

    await client.sendMessage(m.chat, { image: imageBuffer, caption: captionTxt }, { quoted: m })
    if (typeof m.react === 'function') await m.react('✓')
}

handler.command = ['fakegrup']
handler.help = ['fakegrup <nama|member|jam|desc>']
handler.tags = ['canvas']
handler.limit = true

export default handler
