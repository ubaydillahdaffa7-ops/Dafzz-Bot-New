// DAFZZ BOT
export default {
    command: ['unban'],
    category: 'owner',
    execute: async (denn, m, { isOwner, getTarget }) => {
        if (!isOwner) return m.reply(global.msg?.owner || 'Khusus owner.')
        const target = getTarget()
        if (!target) return m.reply('Tag/reply target atau masukkan nomor')
        const num = String(target).split('@')[0]
        const u = global.db.users[num]
        if (!u || !u.banned) return m.reply('User tidak ada di list ban.')
        u.banned = false
        m.reply(`Berhasil unban @${num}`, { mentions: [target] })
    }
};
