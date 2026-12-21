const { getDatabase } = require("../../../src/lib/database.js")

const pluginConfig = {
    name: 'whitelistgc',
    alias: ['wlgc', 'unwhitelistgc', 'unwlgc', 'listwhitelistgc', 'listwlgc', 'whitelistmode'],
    category: 'owner',
    description: 'Mode whitelist — bot hanya aktif di grup yang didaftarkan',
    usage: '.whitelistgc <id> | .unwhitelistgc <id> | .listwlgc | .whitelistmode on/off',
    example: '.whitelistgc 1203xxxxxx@g.us',
    isOwner: true,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 3,
    energi: 0,
    isEnabled: true
}

const AI = {
    warn: (msg) => `[bunga] *Hmm~ Perhatiin dulu ya!*\n\n> ${msg}`,
}

// ── Export untuk dipakai handler.js ───────────────────────────────────────────
function isWhitelistModeActive(db) {
    return db.setting('whitelistGcMode') === true
}

function getWhitelistedGroups(db) {
    return db.setting('whitelistedGroups') || []
}

function isGroupWhitelisted(jid, db) {
    return getWhitelistedGroups(db).includes(jid)
}

module.exports.isWhitelistModeActive = isWhitelistModeActive
module.exports.getWhitelistedGroups  = getWhitelistedGroups
module.exports.isGroupWhitelisted    = isGroupWhitelisted

function resolveGcJid(input) {
    if (!input) return null
    if (input.endsWith('@g.us')) return input
    if (/^\d+$/.test(input)) return input + '@g.us'
    return null
}

async function handler(m, { sock }) {
    const db  = getDatabase()
    const cmd = m.command.toLowerCase()

    const isAdd    = ['whitelistgc', 'wlgc'].includes(cmd)
    const isDel    = ['unwhitelistgc', 'unwlgc'].includes(cmd)
    const isList   = ['listwhitelistgc', 'listwlgc'].includes(cmd)
    const isToggle = cmd === 'whitelistmode'

    // ── TOGGLE MODE ──────────────────────────────────────────────────────────
    if (isToggle) {
        const sub = m.args?.[0]?.toLowerCase()
        const active = isWhitelistModeActive(db)

        if (!sub || !['on', 'off'].includes(sub)) {
            const list = getWhitelistedGroups(db)
            return m.reply(
                `[perisai] *ᴡʜɪᴛᴇʟɪsᴛ ᴍᴏᴅᴇ*\n\n` +
                `╭┈┈⬡「 [doc] *sᴛᴀᴛᴜs* 」\n` +
                `┃ [perisai] ᴍᴏᴅᴇ: *${active ? '[hijau] AKTIF' : '[merah] NONAKTIF'}*\n` +
                `┃ [doc] ᴛᴇʀᴅᴀꜰᴛᴀʀ: *${list.length}* grup\n` +
                `╰┈┈⬡\n\n` +
                `╭┈┈⬡「 [doc] *ᴄᴀʀᴀ ᴘᴀᴋᴀɪ* 」\n` +
                `┃ ◦ \`${m.prefix}whitelistmode on\` — Aktifkan\n` +
                `┃ ◦ \`${m.prefix}whitelistmode off\` — Nonaktifkan\n` +
                `┃ ◦ \`${m.prefix}whitelistgc <id>\` — Tambah grup\n` +
                `┃ ◦ \`${m.prefix}listwlgc\` — Lihat daftar\n` +
                `╰┈┈⬡\n\n` +
                `> _Saat aktif, hanya grup terdaftar yang bisa pakai bot~\n` +
                `> Chat pribadi (PM) tetap bebas, tidak terpengaruh [bunga]_`
            )
        }

        if (sub === 'on') {
            if (active) return m.reply(AI.warn('Mode whitelist sudah aktif nih~'))

            const list = getWhitelistedGroups(db)
            if (list.length === 0) {
                return m.reply(
                    `✕ *ɢᴀɢᴀʟ*\n\n` +
                    `> Belum ada grup yang di-whitelist~\n` +
                    `> Tambah dulu pakai \`${m.prefix}whitelistgc <id>\` ya! [bunga]`
                )
            }

            db.setting('whitelistGcMode', true)
            m.react('[perisai]')
            return m.reply(
                `[perisai] *ᴡʜɪᴛᴇʟɪsᴛ ᴍᴏᴅᴇ ᴅɪᴀᴋᴛɪꜰᴋᴀɴ* [bunga]\n\n` +
                `╭┈┈⬡「 [doc] *ᴅᴇᴛᴀɪʟ* 」\n` +
                `┃ [perisai] sᴛᴀᴛᴜs: *[hijau] AKTIF*\n` +
                `┃ [doc] ɢʀᴜᴘ ᴛᴇʀᴅᴀꜰᴛᴀʀ: *${list.length}*\n` +
                `╰┈┈⬡\n\n` +
                `> _Sekarang bot hanya bisa dipakai di grup yang terdaftar~ <3_\n` +
                `> _PM tetap bebas seperti biasa~_`
            )
        }

        if (sub === 'off') {
            if (!active) return m.reply(AI.warn('Mode whitelist sudah tidak aktif nih~'))

            db.setting('whitelistGcMode', false)
            m.react('✓')
            return m.reply(
                `✓ *ᴡʜɪᴛᴇʟɪsᴛ ᴍᴏᴅᴇ ᴅɪɴᴏɴᴀᴋᴛɪꜰᴋᴀɴ* [bunga]\n\n` +
                `> Bot bisa dipakai di semua grup lagi~ <3`
            )
        }
    }

    // ── LIST ──────────────────────────────────────────────────────────────────
    if (isList) {
        const list = getWhitelistedGroups(db)
        const active = isWhitelistModeActive(db)

        if (list.length === 0) {
            return m.reply(
                `[perisai] *ʟɪsᴛ ᴡʜɪᴛᴇʟɪsᴛ ɢʀᴜᴘ*\n\n` +
                `> Belum ada grup yang di-whitelist~\n\n` +
                `> Gunakan \`${m.prefix}whitelistgc <id>\` untuk menambahkan`
            )
        }

        let txt = `[perisai] *ʟɪsᴛ ᴡʜɪᴛᴇʟɪsᴛ ɢʀᴜᴘ*\n\n`
        txt += `╭┈┈⬡「 ✓ *ɢʀᴜᴘ* 」\n`
        for (const [i, jid] of list.entries()) {
            const meta = await sock.groupMetadata(jid).catch(() => null)
            const name = meta?.subject || 'Unknown Group'
            txt += `┃ ${i + 1}. *${name}*\n`
            txt += `┃    \`${jid}\`\n`
        }
        txt += `╰┈┈⬡\n\n`
        txt += `> ᴍᴏᴅᴇ: *${active ? '[hijau] AKTIF' : '[merah] NONAKTIF'}*\n`
        txt += `> ᴛᴏᴛᴀʟ: \`${list.length}\` grup terdaftar`

        return m.reply(txt)
    }

    // ── RESOLVE TARGET GC ─────────────────────────────────────────────────────
    const rawInput = m.args?.[0] || ''

    let targetJid = null
    if (!rawInput && m.isGroup) {
        targetJid = m.chat
    } else {
        targetJid = resolveGcJid(rawInput)
    }

    if (!targetJid) {
        return m.reply(
            `[perisai] *ᴡʜɪᴛᴇʟɪsᴛ ɢʀᴜᴘ*\n\n` +
            `╭┈┈⬡「 [doc] *ᴄᴀʀᴀ ᴘᴀᴋᴀɪ* 」\n` +
            `┃ ◦ \`${m.prefix}whitelistgc <id>\` — Tambah grup\n` +
            `┃ ◦ \`${m.prefix}whitelistgc\` (di grup) — Whitelist grup ini\n` +
            `┃ ◦ \`${m.prefix}unwhitelistgc <id>\` — Hapus dari whitelist\n` +
            `┃ ◦ \`${m.prefix}listwlgc\` — Lihat daftar\n` +
            `┃ ◦ \`${m.prefix}whitelistmode on/off\` — Toggle mode\n` +
            `╰┈┈⬡\n\n` +
            `> _Format ID: \`120363xxxxxx@g.us\`_\n` +
            `> _Atau jalankan di dalam grup target tanpa argumen~_ [bunga]`
        )
    }

    const list = getWhitelistedGroups(db)
    const meta = await sock.groupMetadata(targetJid).catch(() => null)
    const groupName = meta?.subject || targetJid

    // ── ADD ke whitelist ──────────────────────────────────────────────────────
    if (isAdd) {
        if (list.includes(targetJid)) {
            return m.reply(AI.warn(`Grup *${groupName}* sudah ada di whitelist nih~`))
        }

        list.push(targetJid)
        db.setting('whitelistedGroups', list)

        m.react('[perisai]')
        return m.reply(
            `[perisai] *ɢʀᴜᴘ ᴅɪᴛᴀᴍʙᴀʜᴋᴀɴ ᴋᴇ ᴡʜɪᴛᴇʟɪsᴛ* [bunga]\n\n` +
            `╭┈┈⬡「 [doc] *ᴅᴇᴛᴀɪʟ* 」\n` +
            `┃ [label] ɴᴀᴍᴀ: *${groupName}*\n` +
            `┃ [ID] ɪᴅ: \`${targetJid}\`\n` +
            `┃ [doc] ᴛᴏᴛᴀʟ: *${list.length}* grup\n` +
            `╰┈┈⬡\n\n` +
            `> _${isWhitelistModeActive(db)
                ? 'Mode whitelist sedang aktif, grup ini langsung bisa pakai bot~'
                : `Mode whitelist belum aktif. Nyalakan dengan \`${m.prefix}whitelistmode on\``} <3_`
        )
    }

    // ── DEL dari whitelist ────────────────────────────────────────────────────
    if (isDel) {
        if (!list.includes(targetJid)) {
            return m.reply(AI.warn(`Grup *${groupName}* tidak ada di whitelist nih~`))
        }

        const updated = list.filter(j => j !== targetJid)
        db.setting('whitelistedGroups', updated)

        m.react('✓')
        return m.reply(
            `✓ *ɢʀᴜᴘ ᴅɪʜᴀᴘᴜs ᴅᴀʀɪ ᴡʜɪᴛᴇʟɪsᴛ* [bunga]\n\n` +
            `╭┈┈⬡「 [doc] *ᴅᴇᴛᴀɪʟ* 」\n` +
            `┃ [label] ɴᴀᴍᴀ: *${groupName}*\n` +
            `┃ [ID] ɪᴅ: \`${targetJid}\`\n` +
            `┃ [doc] sɪsᴀ: *${updated.length}* grup\n` +
            `╰┈┈⬡\n\n` +
            `${updated.length === 0 && isWhitelistModeActive(db)
                ? `> [!] _Whitelist kosong tapi mode masih aktif — semua grup akan ditolak! Matikan mode atau tambah grup lagi~_`
                : `> _Grup ini tidak bisa pakai bot lagi (jika mode aktif)~ <3_`}`
        )
    }
}

module.exports = {
    config: pluginConfig,
    handler,
    isWhitelistModeActive,
    getWhitelistedGroups,
    isGroupWhitelisted
}