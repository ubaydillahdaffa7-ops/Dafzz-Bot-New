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


const fetch = require("node-fetch");

let handler = async (m, { dinomd, text, command, Reply }) => {
    if (!text) return Reply(`✕ Contoh: *.otakudesu naruto*`);

    await Reply(`⌕ Mencari anime *${text}* di Otakudesu...`);

    try {
        let api = `https://api.siputzx.my.id/api/anime/otakudesu/search?s=${encodeURIComponent(text)}`;
        let res = await fetch(api);
        let data = await res.json();

        if (!data.status || !data.data.length) return Reply(`✕ Anime *${text}* tidak ditemukan.`);

        let anime = data.data[0];
        let hasil = `▣ *${anime.title}*\n\n◈ Status: ${anime.status}\n★ Rating: ${anime.rating}\n Genre: ${anime.genres}\n⌘ Link: ${anime.link}`;

        await dinomd.sendMessage(m.chat, {
            image: { url: anime.imageUrl },
            caption: hasil
        }, { quoted: m });

    } catch (e) {
        console.error(e);
        Reply("✕ Terjadi error saat mencari anime.");
    }
};

handler.command = ['otakudesu'];

module.exports = handler;

export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
