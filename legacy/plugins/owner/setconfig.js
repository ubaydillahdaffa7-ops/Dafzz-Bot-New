/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import { updateConfigValue } from '../../lib/core/file.js'

let handler = async (m, { command, text, reply, example }) => {
    if (!text) return example('Nama Baru')

    if (command === 'setnamaowner') {
        global.namaOwner = text.trim()
        updateConfigValue('ownername', text.trim())
        return reply(`Nama owner berhasil diubah jadi *${text.trim()}*.`)
    }

    if (command === 'setnamabot') {
        global.botname = text.trim()
        updateConfigValue('namebot', text.trim())
        return reply(`Nama bot berhasil diubah jadi *${text.trim()}*.`)
    }
}

handler.command = ['setconfig', 'setnamaowner', 'setnamabot']
handler.as = 'setnamaowner'
handler.tags = ['owner']
handler.owner = true

export default handler
