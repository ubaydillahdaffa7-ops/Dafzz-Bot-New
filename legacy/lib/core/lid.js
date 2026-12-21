/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const PN = 's.whatsapp.net'
const LID = 'lid'

const serverOf = (jid) => String(jid || '').split('@')[1] || ''
export const isLid = (jid) => serverOf(jid) === LID
export const isPn = (jid) => serverOf(jid) === PN

export function cleanJid(jid) {
    if (!jid || typeof jid !== 'string') return jid
    const [user, server] = jid.split('@')
    if (!server) return jid
    return `${user.split(':')[0]}@${server}`
}

export const lidEnabled = () => global.autoLidToJid !== false

const MAX = 5000
const lidToPn = new Map()
const pnToLid = new Map()

function put(map, k, v) {
    if (map.size >= MAX) map.delete(map.keys().next().value)
    map.set(k, v)
}

export function rememberPair(lid, pn) {
    lid = cleanJid(lid)
    pn = cleanJid(pn)
    if (!isLid(lid) || !isPn(pn)) return false
    put(lidToPn, lid, pn)
    put(pnToLid, pn, lid)
    return true
}

export const clearLidCache = () => { lidToPn.clear(); pnToLid.clear() }

export function toJidSync(jid, alt) {
    if (!lidEnabled() || !jid) return jid
    jid = cleanJid(jid)
    if (!isLid(jid)) return jid
    if (alt && isPn(alt)) { rememberPair(jid, alt); return cleanJid(alt) }
    return lidToPn.get(jid) || jid
}

export function toLidSync(jid) {
    jid = cleanJid(jid)
    if (!jid || isLid(jid)) return jid
    return pnToLid.get(jid) || jid
}

export async function toJid(sock, jid, alt) {
    if (!lidEnabled() || !jid) return jid
    const quick = toJidSync(jid, alt)
    if (!isLid(quick)) return quick
    try {
        const pn = await sock?.signalRepository?.lidMapping?.getPNForLID(quick)
        if (pn) { rememberPair(quick, pn); return cleanJid(pn) }
    } catch { }
    return quick
}

export async function toLid(sock, jid) {
    jid = cleanJid(jid)
    if (!jid || isLid(jid)) return jid
    const hit = pnToLid.get(jid)
    if (hit) return hit
    try {
        const lid = await sock?.signalRepository?.lidMapping?.getLIDForPN(jid)
        if (lid) { rememberPair(lid, jid); return cleanJid(lid) }
    } catch { }
    return jid
}

function contextOf(message, depth = 0) {
    if (!message || typeof message !== 'object' || depth > 4) return null
    for (const v of Object.values(message)) {
        if (!v || typeof v !== 'object') continue
        if (v.contextInfo) return v.contextInfo
        if (v.message) {
            const c = contextOf(v.message, depth + 1)
            if (c) return c
        }
    }
    return null
}

export async function warmLid(sock, raw) {
    if (!lidEnabled() || !raw?.key) return
    try {
        const k = raw.key
        if (k.remoteJidAlt) rememberPair(k.remoteJid, k.remoteJidAlt)
        if (k.participantAlt) rememberPair(k.participant, k.participantAlt)

        const ctx = contextOf(raw.message)
        const todo = new Set()
        for (const j of [k.remoteJid, k.participant, ctx?.participant, ...(ctx?.mentionedJid || [])]) {
            const c = cleanJid(j)
            if (isLid(c) && !lidToPn.has(c)) todo.add(c)
        }
        if (!todo.size) return

        await Promise.all([...todo].slice(0, 20).map(j => toJid(sock, j)))

        const left = [...todo].filter(j => !lidToPn.has(j))
        if (left.length && String(k.remoteJid || '').endsWith('@g.us')) {
            const meta = await sock?.groupMetadata?.(k.remoteJid).catch(() => null)
            for (const p of meta?.participants || []) {
                const lid = p.lid || (isLid(p.id) ? p.id : null)
                const pn = p.phoneNumber || p.jid || (isPn(p.id) ? p.id : null)
                if (lid && pn) rememberPair(lid, pn)
            }
        }
    } catch { }
}

export function installLidListeners(sock) {
    try {
        sock.toJid = (jid, alt) => toJid(sock, jid, alt)
        sock.toLid = (jid) => toLid(sock, jid)
        sock.toJidSync = toJidSync
        sock.toLidSync = toLidSync

        sock.ev.on('lid-mapping.update', (u) => {
            const list = Array.isArray(u) ? u : [u]
            for (const x of list) rememberPair(x?.lid, x?.pn || x?.jid)
        })
        sock.ev.on('chats.phoneNumberShare', ({ lid, jid } = {}) => rememberPair(lid, jid))
        sock.ev.on('contacts.upsert', (list) => {
            for (const c of list || []) rememberPair(c?.lid || c?.id, c?.phoneNumber || c?.jid || c?.id)
        })
        sock.ev.on('groups.upsert', (list) => {
            for (const g of list || []) for (const p of g?.participants || []) rememberPair(p?.lid || p?.id, p?.phoneNumber || p?.jid || p?.id)
        })
    } catch { }
    return sock
}

export function installMentionFix(sock, getMeta) {
    if (!sock?.sendMessage || sock.__mentionFix) return sock
    sock.__mentionFix = true
    const rawSend = sock.sendMessage.bind(sock)
    const digits = (j) => String(j).split('@')[0]

    sock.sendMessage = async (jid, content, ...rest) => {
        try {
            const list = content?.mentions
            const ctxList = content?.contextInfo?.mentionedJid
            if (lidEnabled() && typeof jid === 'string' && jid.endsWith('@g.us') && (Array.isArray(list) || Array.isArray(ctxList))) {
                const meta = await getMeta?.(jid)
                if (meta?.addressingMode === 'lid') {
                    const swaps = new Map()
                    const conv = (arr) => arr.map((j) => {
                        const lid = toLidSync(j)
                        if (lid !== cleanJid(j) && isLid(lid)) swaps.set(digits(j), digits(lid))
                        return lid
                    })
                    const next = { ...content }
                    if (Array.isArray(list)) next.mentions = conv(list)
                    if (Array.isArray(ctxList)) next.contextInfo = { ...content.contextInfo, mentionedJid: conv(ctxList) }
                    if (swaps.size) {
                        for (const key of ['text', 'caption']) {
                            if (typeof next[key] !== 'string') continue
                            for (const [pn, lid] of swaps) next[key] = next[key].split(`@${pn}`).join(`@${lid}`)
                        }
                    }
                    content = next
                }
            }
        } catch { }
        return rawSend(jid, content, ...rest)
    }
    return sock
}
