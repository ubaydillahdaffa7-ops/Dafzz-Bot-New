/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import fs from 'fs'
import path from 'path'

const dbDir = path.resolve(process.cwd(), 'library/database')
const limitUsagePath = path.join(dbDir, 'limit_usage.json')

export function useLimit(m, cost = 1) {
    const isPrem = !!(m.isPremium || m.isOwner || (typeof global.isPrem === 'function' && global.isPrem(m.sender)))
    if (isPrem) return true

    if (typeof global.checkLimit === 'function' && global.checkLimit(m.sender, false, false)) {
        m.reply?.(global.mess?.limit || '✕ Limit harian kamu sudah habis! Tunggu reset pukul 00:00 WIB atau upgrade ke Premium.')
        return false
    }

    if (typeof global.addLimit === 'function') {
        global.addLimit(m.sender, false, false)
    }
    return true
}

export function refundLimit(sender, amount = 1) {
    try {
        if (!fs.existsSync(limitUsagePath)) return
        const usageDB = JSON.parse(fs.readFileSync(limitUsagePath, 'utf8') || '[]')
        const user = usageDB.find(v => v.jid === sender)
        if (user && user.count > 0) {
            user.count = Math.max(0, user.count - amount)
            fs.writeFileSync(limitUsagePath, JSON.stringify(usageDB, null, 2))
        }
    } catch (e) {
        console.error('[refundLimit Error]', e.message)
    }
}

export default { useLimit, refundLimit }
