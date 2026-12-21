/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

let handler = async (m, { sock }) => {
    await sock.sendMessage(m.chat, { text: m.chat }, { quoted: m })
}
handler.command = ['idgrup']
handler.tags = ['group']
handler.owner = true
export default handler
