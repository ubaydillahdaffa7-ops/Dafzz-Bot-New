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


const axios = require('axios');

async function uploadCDN(buffer, mimeType = 'image/jpeg') {
    const urls = ['http://127.0.0.1:3005/api/upload', 'https://cdn.yasha.web.id/api/upload'];
    for (const url of urls) {
        try {
            const response = await axios.post(url, {
                buffer: buffer.toString('base64'),
                mimeType: mimeType
            }, {
                headers: {
                    'Content-Type': 'application/json',
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                },
                timeout: 20000
            });
            if (response.data && response.data.url) {
                return `https://cdn.yasha.web.id${response.data.url}`;
            }
        } catch (e) {
            console.warn('[CDN Upload Error]', e.message);
        }
    }
    return null;
}

let handler = async (m, { dinomd, lena, text, command, isCreator, isPremium, Reply, isRegistered, checkLimit, addLimit }) => {
    const sock = dinomd || lena;
    if (typeof isRegistered === 'function' && !isRegistered(m.sender) && !isCreator) {
        return Reply(global.mess?.verifikasi || '✕ Anda belum terdaftar!');
    }
    if (typeof checkLimit === 'function' && checkLimit(m.sender, isPremium, isCreator)) {
        return Reply(global.mess?.limit || '✕ Limit Anda telah habis!');
    }

    const q = m.quoted ? m.quoted : m;
    const mime = (q.msg || q).mimetype || '';

    if (!/image/.test(mime)) {
        return Reply(`◈ *Cara Pakai:*\nKirim atau reply gambar dengan caption *.${command}* [2x/4x]\n\n*Contoh:*\n• .${command}\n• .${command} 2x\n• .${command} 4x`);
    }

    let scale = '4x';
    if (text) {
        const clean = text.trim().toLowerCase();
        if (clean === '2' || clean === '2x') scale = '2x';
        else if (clean === '4' || clean === '4x') scale = '4x';
    }

    await sock.sendMessage(m.chat, { react: { text: '◌', key: m.key } });
    if (global.mess?.wait) Reply(global.mess.wait);

    try {
        const media = await q.download();
        if (!media) throw new Error('Gagal mengunduh gambar dari WhatsApp');

        const cdnUrl = await uploadCDN(media, mime);
        const imageUrl = cdnUrl || `data:${mime};base64,${media.toString('base64')}`;

        const baseUrl = (global.api?.dinomd?.url || global.api.dinomd.url || "https://api-diezy.clutch.ai.id").replace(/\/$/, "");
        const apikey = global.api?.dinomd?.key || global.api.dinomd.key || global.api.dinomd.key || "alipaiapikeybaru";

        const apiUrl = `${baseUrl}/tools/imageupscaler?apikey=${encodeURIComponent(apikey)}&url=${encodeURIComponent(imageUrl)}&scale=${scale}&raw=true`;

        const response = await axios.get(apiUrl, {
            responseType: 'arraybuffer',
            timeout: 90000
        });

        const contentType = response.headers['content-type'] || '';
        if (contentType.includes('application/json')) {
            const errJson = JSON.parse(Buffer.from(response.data).toString('utf-8'));
            throw new Error(errJson.error || 'Gagal memproses peningkatan resolusi gambar');
        }

        const upscaledBuffer = Buffer.from(response.data);

        await sock.sendMessage(m.chat, {
            image: upscaledBuffer,
            caption: `> ◦ *Image Upscaler AI*\n\n⌕ *Skala:* ${scale}\n✦ *Kualitas:* Ultra Clear High Definition\n© DAFZZ BOT`
        }, { quoted: m });

        await sock.sendMessage(m.chat, { react: { text: '✓', key: m.key } });
        if (typeof addLimit === 'function') addLimit(m.sender, isPremium, isCreator);

    } catch (e) {
        console.error('[ImageUpscaler Plugin Error]', e);
        await sock.sendMessage(m.chat, { react: { text: '✕', key: m.key } });
        Reply(`✕ *Gagal upscale gambar:* ${e.message}`);
    }
};

handler.command = ['imageupscaler'];
module.exports = handler;


export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
