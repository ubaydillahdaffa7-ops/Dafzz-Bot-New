/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = fileURLToPath(new URL('.', import.meta.url));
let module = { exports: {} };
let exports = module.exports;


const fetch = require('node-fetch')

let handler = async (m, { text, command, isCreator, Reply }) => {
  if (!isRegistered(m.sender) && !isCreator)
    return Reply(global.mess.verifikasi);
if (checkLimit(m.sender, global.isPrem(m.sender), isCreator))
return Reply(global.mess.limit);
addLimit(m.sender, global.isPrem(m.sender), isCreator);

    if (!text) return Reply(`✕ Contoh penggunaan:\n\n*.${command} https://fgsi.koyeb.app/pastebin/TwjPCAgq|password*`)

    let [url, password] = text.split("|")
    if (!url) return Reply("✕ Link pastebin tidak valid!")

    await Reply("◌ Sedang mengambil data pastebin...")

    try {
        let api = `${global.api.btc.url}/api/download/pastebin?apikey=${global.api.btc.key}&url=${encodeURIComponent(url)}${password ? `&password=${encodeURIComponent(password)}` : ''}`
        let res = await fetch(api)
        let data = await res.json()

        if (!data.status) return Reply("✕ Gagal ambil data. Cek link/password!")

        let hasil = data.result || "✕ Tidak ada hasil."

        if (hasil.length > 4000) {
            await dinomd.sendMessage(m.chat, {
                document: Buffer.from(hasil),
                mimetype: "text/plain",
                fileName: "pastebin.txt"
            }, { quoted: m })
        } else {
            Reply(`☰ *Hasil Pastebin:*\n\n${hasil}`)
        }
    } catch (e) {
        console.error(e)
        Reply("✕ Terjadi error saat mengambil data pastebin.")
    }
}

handler.command = ['pastebin']

module.exports = handler

export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
