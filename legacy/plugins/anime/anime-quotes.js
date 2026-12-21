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

    try {
        let api = `https://api.siputzx.my.id/api/r/quotesanime`
        let res = await fetch(api)
        let data = await res.json()

        if (!data.status || !data.data) return Reply("✕ Tidak ada quotes ditemukan.")

        let q = data.data[Math.floor(Math.random() * data.data.length)]
        let hasil = `▣ *ANIME QUOTES*\n\n` +
                    `◈ *Quote:* ${q.quotes}\n\n` +
                    `◉ *Karakter:* ${q.karakter}\n` +
                    ` *Anime:* ${q.anime}\n` +
                    ` *Episode:* ${q.episode}\n` +
                    `⌘ *Link:* ${q.link}`

        await dinomd.sendMessage(m.chat, {
            image: { url: q.gambar },
            caption: hasil
        }, { quoted: m })

    } catch (e) {
        console.error(e)
        Reply("✕ Terjadi error saat mengambil quotes anime.")
    }
}

handler.command = ['quotesanime']
module.exports = handler

export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
