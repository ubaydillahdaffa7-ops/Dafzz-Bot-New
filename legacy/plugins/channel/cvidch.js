/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

let handler = async (m, { sock, text, prefix, command, reply }) => {
    let raw = text ? text.trim() : ''
    if (!raw && m.quoted) {
        raw = (m.quoted.text || m.quoted.caption || m.quoted.body || '').trim()
    }

    let ref = null
    const linkMatch = raw.match(/whatsapp\.com\/channel\/([A-Za-z0-9_-]+)/i)
    if (linkMatch) {
        ref = { type: 'invite', key: linkMatch[1].replace(/[^A-Za-z0-9_-]/g, '') }
    } else {
        const jidMatch = raw.match(/(\d{10,25}@newsletter)/i)
        if (jidMatch) {
            ref = { type: 'jid', key: jidMatch[1] }
        } else {
            const digitMatch = raw.match(/^(\d{10,25})$/)
            if (digitMatch) {
                ref = { type: 'jid', key: `${digitMatch[1]}@newsletter` }
            }
        }
    }

    if (!ref) {
        return reply(`Contoh penggunaan:\n${prefix || '.'}${command} https://whatsapp.com/channel/xxxx\natau\n${prefix || '.'}${command} 120363xxxxxxxx@newsletter\natau reply pesan yang memuat link/ID saluran`)
    }

    try {
        const meta = await sock.newsletterMetadata(ref.type, ref.key)
        const tm = meta.thread_metadata || {}
        const name = tm.name?.text || meta.name || 'Unknown'
        const subs = Number(tm.subscribers_count ?? meta.subscribers ?? 0).toLocaleString('id-ID')
        const inviteCode = tm.invite || meta.invite || (ref.type === 'invite' ? ref.key : '')
        const url = inviteCode ? `https://whatsapp.com/channel/${inviteCode}` : '-'
        return reply(`*INFO SALURAN*\n\n- Nama: ${name}\n- Pengikut: ${subs}\n- ID: ${meta.id}\n- Link: ${url}`)
    } catch (e) {
        return reply(`*ERROR!*\n\n${e.message || String(e)}`)
    }
}

handler.command = ['cvidch']
handler.help = ['cvidch <link/id@newsletter>']
handler.tags = ['channel']
handler.limit = true

export default handler
