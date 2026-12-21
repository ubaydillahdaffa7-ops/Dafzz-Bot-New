/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

let handler = async (m, { sock, text, reply, example }) => {
    if (!text) return example('8991234567890')

    try {
        await sock.sendMessage(m.chat, {
            image: { url: `https://barcodeapi.org/api/128/${encodeURIComponent(text)}` },
            caption: `▣ Barcode:\n${text}`
        }, { quoted: m })
    } catch (e) {
        reply('Gagal membuat barcode.')
    }
}

handler.command = ['barcode']
handler.help = ['barcode <teks>']
handler.tags = ['tools']

export default handler
