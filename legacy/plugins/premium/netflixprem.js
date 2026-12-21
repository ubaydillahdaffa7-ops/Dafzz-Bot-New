/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const netflixJaky = require('../../lib/netflixJaky.js')

const CREATOR = 'DAFZZ BOT'

function buildLinks(token) {
    return {
        browser: `https://www.netflix.com/login?nftoken=${encodeURIComponent(token)}`,
        mobile: `https://netflix.com/unsupported?nftoken=${encodeURIComponent(token)}`,
        tv: `https://netflix.com/tv2?nftoken=${encodeURIComponent(token)}`,
        pc: `https://www.netflix.com/login?nftoken=${encodeURIComponent(token)}`
    }
}

function parseArgs(text) {
    const tokens = String(text || '').trim().split(/\s+/).filter(Boolean)
    let count = 1
    let country = 'US'
    let explicitCountry = false
    let hasInvalidCount = false

    for (const part of tokens) {
        if (/^-?\d+$/.test(part)) {
            count = parseInt(part, 10)
            if (count < 1 || count > 5) hasInvalidCount = true
        } else if (/^[a-z]{2}$/i.test(part)) {
            country = part.toUpperCase()
            explicitCountry = true
        }
    }
    return { count, country, explicitCountry, hasInvalidCount }
}

let handler = async (m, { reply, sock, text, prefix, isCreator, isPrem, isPremium }) => {
    if (!isCreator && !isPrem && !isPremium) {
        return reply(global.mess?.prem || '✕ Fitur ini khusus Premium/Owner.')
    }

    const p = prefix || '.'
    const { count, country, explicitCountry, hasInvalidCount } = parseArgs(text)
    if (hasInvalidCount) {
        return reply(`Contoh: ${p}netflixprem 1 US\n(jumlah 1–5 sekaligus)`)
    }

    await sock.sendMessage(m.chat, { react: { text: '▣', key: m.key } }).catch(() => {})
    await reply(`◌ Generating ${count} token (${country}) via api.jaky.dev...`)

    let result
    try {
        result = await netflixJaky.fetchNetflixWithFallback({ country, count, explicitCountry })
    } catch (e) {
        await sock.sendMessage(m.chat, { react: { text: '✕', key: m.key } }).catch(() => {})
        return reply(`✕ Gagal menghubungi API Netflix (jaky.dev): ${e.message}`)
    }

    const tokens = result?.data || []
    if (!tokens.length) {
        await sock.sendMessage(m.chat, { react: { text: '✕', key: m.key } }).catch(() => {})
        return reply(`✕ Stok habis / API tidak mengembalikan token aktif.`)
    }

    const sukses = tokens.filter(t => t.token || t.ok || t.success).length

    let txt = ` *NETFLIX-TOKEN*\n\n`
    txt += `┌─ *Ringkasan Hasil*\n`
    txt += `│ ◦ Status : true\n`
    txt += `│ ◦ Source : ${result.source || 'api.jaky.dev'}\n`
    txt += `│ ◦ Total : ${sukses} / ${count}\n`
    txt += `└\n\n`
    txt += `┌─ *Daftar Token VIP*\n`

    tokens.forEach((item, idx) => {
        if (!item.token && !item.ok && !item.success) return
        const tkn = item.token || 'active_session'
        const links = item.links || buildLinks(tkn)
        const expiresText = item.expiryFormatted || netflixJaky.formatExpiryWIB(item.expires || item.expiry)

        txt += `│\n`
        txt += `│ ${idx + 1}. Token:\n`
        txt += `│ ${tkn}\n`
        txt += `│\n`
        txt += `│ ◦ Country : ${item.country || country}\n`
        txt += `│ ◦ Plan : ${item.plan || 'Premium UHD (4K HDR)'}\n`
        txt += `│ ◦ Status : ${item.accountStatus || 'Active'}\n`
        txt += `│ ◦ Expires : ${expiresText}\n`
        txt += `│\n`
        txt += `│ ◦ Link Browser: ${links.pc || links.browser}\n`
        txt += `│\n`
        txt += `│ ◦ Link Mobile : ${links.android || links.mobile}\n`
        txt += `│\n`
        txt += `│ ◦ Link TV : ${links.tv}\n`
    })

    txt += `└\n\n`
    txt += `_Creator: ${CREATOR}_`

    await sock.sendMessage(m.chat, { react: { text: '✓', key: m.key } }).catch(() => {})
    return sock.sendMessage(m.chat, { text: txt }, { quoted: m })
}

handler.command = ['netflixprem']
handler.help = ['netflixprem <jumlah> [negara]']
handler.tags = ['premium']
handler.premium = true
handler.limit = true

export default handler
