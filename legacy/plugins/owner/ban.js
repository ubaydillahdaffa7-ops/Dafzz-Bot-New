// DAFZZ BOT
export default {
    command: ['ban'],
    category: 'owner',
    execute: async (denn, m, { isOwner, getTarget }) => {
        if (!isOwner) return m.reply(global.msg?.owner || 'Khusus owner.')
        const target = getTarget()
        if (!target) return m.reply('Tag/reply target atau masukkan nomor')
        const num = String(target).split('@')[0]
        const u = (global.db.users[num] ||= {})
        if (u.banned) return m.reply('User sudah di-ban.')
        u.banned = true
        m.reply(`Berhasil mem-ban @${num}`, { mentions: [target] })
    }
};
