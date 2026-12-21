/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

let handler = async (m, { sock, text, reply, example }) => {
    if (!text) return example('<teks>')

    try {
        await sock.sendMessage(m.chat, {
            image: { url: `https://quickchart.io/qr?text=${encodeURIComponent(text)}` },
            caption: '¯\\_(ツ)_/¯'
        }, { quoted: m })
    } catch (e) {
        reply('Gagal membuat QR code.')
    }
}

handler.command = ['qrcode']
handler.help = ['qrcode']
handler.tags = ['tools']

export default handler
