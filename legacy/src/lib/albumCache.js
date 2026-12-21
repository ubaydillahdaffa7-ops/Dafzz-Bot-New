/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

let proto;
try {
    proto = require('@whiskeysockets/baileys').proto || require('itsukilib').proto;
} catch (_) {
    try {
        proto = require('itsukilib').proto;
    } catch (e) {
        proto = require('@whiskeysockets/baileys').proto;
    }
}

const ALBUM_ASSOCIATION_TYPE = 1
const ALBUM_CACHE_TTL_MS = 15 * 60 * 1000
const ALBUM_CACHE_MAX_PER_CHAT = 200

if (!global.__albumMessageCache) global.__albumMessageCache = new Map()
const albumMessageCache = global.__albumMessageCache

function normalizeMessage(rmsg) {
    return proto.WebMessageInfo.toObject(
        proto.WebMessageInfo.fromObject(rmsg),
        {
            enums: Number,
            longs: Number,
            bytes: String,
            defaults: false,
        },
    )
}

function getSenderId(key) {
    if (!key) return null
    if (key.fromMe) return 'me'
    return key.participant || key.remoteJid || null
}

function unwrapAssociatedChild(msg) {
    const contextInfo = msg.message?.messageContextInfo
    const inner = msg.message?.associatedChildMessage?.message
    if (!inner) return msg

    return {
        ...msg,
        message: {
            ...inner,
            messageContextInfo: contextInfo,
        },
    }
}

function pruneAlbumCacheEntry(list) {
    const cutoff = Date.now() - ALBUM_CACHE_TTL_MS
    let start = 0
    while (start < list.length && list[start].timestamp < cutoff) start++
    if (start > 0) list.splice(0, start)
    if (list.length > ALBUM_CACHE_MAX_PER_CHAT) list.splice(0, list.length - ALBUM_CACHE_MAX_PER_CHAT)
}

function cacheAlbumCandidate(rawMsg) {
    if (!rawMsg) return

    const chat = rawMsg.key?.remoteJid
    if (!chat || !rawMsg.message) return

    let normalized
    try {
        normalized = normalizeMessage(rawMsg)
    } catch (e) {
        console.log('[albumCache] DEBUG cacheAlbumCandidate normalize gagal:', e.message)
        return
    }

    const assoc = normalized?.message?.messageContextInfo?.messageAssociation
    const hasAssocChild = normalized?.message?.associatedChildMessage

    if (!assoc?.parentMessageKey && !hasAssocChild) return

    if (!albumMessageCache.has(chat)) albumMessageCache.set(chat, [])
    const list = albumMessageCache.get(chat)

    list.push({
        id: normalized.key?.id,
        timestamp: Date.now(),
        normalized,
    })

    pruneAlbumCacheEntry(list)
}

function findAlbumChildren(chat, parentId, parentSender) {
    const list = albumMessageCache.get(chat)
    if (!list?.length) return []

    const children = []

    for (const entry of list) {
        if (entry.id === parentId) continue

        const normalized = entry.normalized
        const assoc = normalized?.message?.messageContextInfo?.messageAssociation
        if (!assoc?.parentMessageKey) continue
        if (assoc.parentMessageKey.id !== parentId) continue
        if (assoc.parentMessageKey.remoteJid && assoc.parentMessageKey.remoteJid !== chat) continue
        if (assoc.associationType !== ALBUM_ASSOCIATION_TYPE) continue

        if (getSenderId(normalized.key) !== parentSender) continue

        children.push(normalized)
    }

    return children
}

module.exports = {
    ALBUM_ASSOCIATION_TYPE,
    normalizeMessage,
    getSenderId,
    unwrapAssociatedChild,
    cacheAlbumCandidate,
    findAlbumChildren,
}