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

let handler = async (m, { dinomd, command, isCreator, Reply, checkLimit, addLimit }) => {
  if (!isRegistered(m.sender) && !isCreator)
    return Reply(global.mess.verifikasi);
if (checkLimit(m.sender, global.isPrem(m.sender), isCreator))
return Reply(global.mess.limit);
addLimit(m.sender, global.isPrem(m.sender), isCreator);

    let text = String(m.text || '').trim()
    if (!text) return Reply(`✕ Masukkan teks!\nContoh: .${command} DAFZZ BOT`)

    try {
        m.reply("◌ Sedang memproses...")

        let api = `${global.api.btc.url}/api/ephoto/ytsilverbutton?apikey=${global.api.btc.key}&text=${encodeURIComponent(text)}`

        await dinomd.sendMessage(m.chat, {
            image: { url: api },
            caption: `✓ *YOUTUBE SILVER BUTTON*\nText: ${text}`
        }, { quoted: m })

    } catch (e) {
        console.error(e)
        Reply("✕ Terjadi error saat mengambil gambar.")
    }
}

handler.command = ['ytsilverbutton']

module.exports = handler

export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
