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

let handler = async (m, { dinomd, command, isCreator, Reply }) => {
  if (!isRegistered(m.sender) && !isCreator)
    return Reply(global.mess.verifikasi);
if (checkLimit(m.sender, global.isPrem(m.sender), isCreator))
return Reply(global.mess.limit);
addLimit(m.sender, global.isPrem(m.sender), isCreator);

    await Reply("◌ Mengambil berita terbaru CNN...")

    try {
        let api = `${global.api.btc.url}/api/news/cnn?apikey=${global.api.btc.key}`
        let res = await fetch(api)
        let data = await res.json()

        if (!data.status || !data.result) return Reply("✕ Tidak ada berita ditemukan.")

        let berita = data.result.slice(0, 5)
        let list = berita.map((b, i) => `*${i + 1}. ${b.berita}*\n⌘ ${b.berita_url}`).join("\n\n")

        let hasil = ` *BERITA CNN TERBARU*\n\n${list}`

        await dinomd.sendMessage(m.chat, {
            image: { url: berita[0].berita_thumb },
            caption: hasil
        }, { quoted: m })

    } catch (e) {
        console.error(e)
        Reply("✕ Terjadi error saat mengambil berita.")
    }
}

handler.command = ["cnn"]

module.exports = handler

export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
