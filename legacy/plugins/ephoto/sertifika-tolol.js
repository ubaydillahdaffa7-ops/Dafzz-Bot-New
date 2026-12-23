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

let handler = async (m, { dinomd, command, isCreator, Reply, text, checkLimit, addLimit }) => {
  if (!isRegistered(m.sender) && !isCreator)
    return Reply(global.mess.verifikasi);
if (checkLimit(m.sender, global.isPrem(m.sender), isCreator))
return Reply(global.mess.limit);
addLimit(m.sender, global.isPrem(m.sender), isCreator);

    if (!text) return Reply(`✕ Contoh penggunaan:\n\n*.${command} dino*`)

    try {
        const api = `https://api.siputzx.my.id/api/canvas/sertifikat-tolol?text=${encodeURIComponent(text)}`
        const response = await fetch(api, {
            method: 'GET',
            headers: { Accept: 'image/*' },
            timeout: 30000
        })

        if (!response.ok) {
            const detail = await response.text().catch(() => '')
            throw new Error(`Siputzx API HTTP ${response.status}: ${detail.slice(0, 200)}`)
        }

        const contentType = response.headers.get('content-type') || ''
        if (!contentType.startsWith('image/')) {
            const detail = await response.text().catch(() => '')
            throw new Error(`Respons API bukan gambar (${contentType || 'content-type tidak ada'}): ${detail.slice(0, 200)}`)
        }

        const imageBuffer = await response.buffer()
        if (!imageBuffer?.length) throw new Error('API mengembalikan gambar kosong')

        await dinomd.sendMessage(m.chat, {
            image: imageBuffer,
            mimetype: contentType,
            caption: `▣ *SERTIFIKAT*\n\n${text}`
        }, { quoted: m })
    } catch (e) {
        console.error('[SERTIFIKATTolol ERROR]', e)
        Reply(`✕ Gagal membuat sertifikat. ${e.message || 'Periksa koneksi atau layanan API.'}`)
    }
}

handler.command = ['sertifikattolol']
module.exports = handler

export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
