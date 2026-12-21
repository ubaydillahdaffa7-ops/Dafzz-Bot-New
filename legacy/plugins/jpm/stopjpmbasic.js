/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

let handler = async (m, { reply }) => {
    if (!global.__jpmBasicRunning) return reply('✕ Tidak ada JPM Basic yang sedang berjalan.')
    global.__jpmBasicStop = true
    return reply('*▢ STOP JPM BASIC*\n• Status : Menghentikan JPM Basic...')
}

handler.command = ['stopjpmbasic']
handler.tags = ['jpm']
handler.owner = true

export default handler
