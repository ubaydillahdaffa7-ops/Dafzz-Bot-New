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

    if (!text || !text.includes(' '))
        return Reply(`✕ Contoh penggunaan: *.pasangan agus keyla*`);

    let loadingMsg = await Reply("◌ Sedang mencari kecocokan pasangan...");

    try {
        let [cowo, cewe] = text.split` `;
        let url = `${global.api.btc.url}/api/primbon/kecocokanpasangan?apikey=${global.api.btc.key}&cowo=${encodeURIComponent(cowo)}&cewe=${encodeURIComponent(cewe)}`;
        let response = await fetch(url);
        let data = await response.json();

        if (!data.status || !data.result.status)
            return Reply("✕ Data pasangan tidak ditemukan atau terjadi kesalahan API.");

        let result = data.result.message;
        let replyText =
` *Nama Anda:* ${result.nama_anda}
 *Nama Pasangan:* ${result.nama_pasangan}
★ *Sisi Positif:* ${result.sisi_positif}
▲ *Sisi Negatif:* ${result.sisi_negatif}
 *Catatan:* ${result.catatan}`;

        await dinomd.sendMessage(m.chat, {
            image: { url: result.gambar || global.image.menu },
            caption: replyText
        }, { quoted: m });

    } catch (e) {
        console.error(e);
        return Reply("✕ Gagal mengambil data kecocokan pasangan, coba lagi nanti!");
    }
}

handler.command = ['kecocokanpasangan'];

module.exports = handler;

export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
