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


const fetch = require('node-fetch');

let handler = async (m, { dinomd, text, usedPrefix, command, isCreator, Reply }) => {
  if (!isRegistered(m.sender) && !isCreator)
    return Reply(global.mess.verifikasi);
if (checkLimit(m.sender, global.isPrem(m.sender), isCreator))
return Reply(global.mess.limit);
addLimit(m.sender, global.isPrem(m.sender), isCreator);

    if (!text) return Reply(`✕ Contoh penggunaan: *${usedPrefix}artinama Alif Alfarel*`);

    let loadingMsg = await Reply("◌ Sedang mencari arti nama...");

    try {
        let nama = encodeURIComponent(text);
        let url = `${global.api.btc.url}/api/primbon/artinama?apikey=${global.api.btc.key}&nama=${nama}`;
        let response = await fetch(url);
        let data = await response.json();

        if (!data.status || !data.result.status)
            return Reply("✕ Nama tidak ditemukan atau terjadi kesalahan API.");

        let result = data.result.message;
        let replyText =
` *Nama:* ${result.nama}
 *Arti:* ${result.arti}
 *Catatan:* ${result.catatan}`;

        await dinomd.sendMessage(m.chat, {
            image: { url: global.image.menu },
            caption: replyText
        }, { quoted: m });

    } catch (e) {
        console.error(e);
        return Reply("✕ Gagal mengambil data arti nama, coba lagi nanti!");
    }
}

handler.command = ['artinama'];

module.exports = handler;

export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
