// DAFZZ BOT
import '../../lib/dinomd-shim.mjs'
import { saveDB } from '../../../lib/database.js'

export default {
    command: ['restart'],
    category: 'owner',
    execute: async (denn, m, { isOwner }) => {
        if (!isOwner) return m.reply(global.msg.owner)
        await m.reply('🔄 Menyimpan database lalu merestart bot...')
        saveDB(true)
        process.exit(0)
    }
};
