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


'use strict';

const axios = require('axios');
const FormData = require('form-data');

async function uploadCDN(buffer, mimeType = 'image/jpeg') {
    const ext = mimeType.includes('png') ? 'png' : 'jpg';

    const cdnUrls = ['http://127.0.0.1:3005/api/upload', 'https://cdn.yasha.web.id/api/upload'];
    for (const url of cdnUrls) {
        try {
            const res = await axios.post(url, {
                buffer: buffer.toString('base64'),
                mimeType: mimeType,
                filename: `tofire_${Date.now()}.${ext}`
            }, {
                headers: {
                    'Content-Type': 'application/json',
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                },
                timeout: 20000
            });
            if (res.data && res.data.url) {
                return `https://cdn.yasha.web.id${res.data.url}`;
            }
        } catch (e) {
            console.warn('[tofire Personal CDN Error]', e.message);
        }
    }

    try {
        const formUguu = new FormData();
        formUguu.append('files[]', buffer, { filename: `tofire_${Date.now()}.${ext}` });
        const res = await axios.post('https://uguu.se/upload.php', formUguu, {
            headers: {
                ...formUguu.getHeaders(),
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            },
            timeout: 20000
        });
        if (res.data?.files?.[0]?.url) return res.data.files[0].url;
    } catch (e) {
        console.warn('[tofire Uguu Error]', e.message);
    }

    try {
        const formQuax = new FormData();
        formQuax.append('files[]', buffer, { filename: `tofire_${Date.now()}.${ext}` });
        const res = await axios.post('https://qu.ax/upload.php', formQuax, {
            headers: {
                ...formQuax.getHeaders(),
                'referrer': 'https://qu.ax/',
                'User-Agent': 'Mozilla/5.0'
            },
            timeout: 20000
        });
        if (res.data?.files?.[0]?.url) return res.data.files[0].url;
    } catch (e) {
        console.warn('[tofire Quax Error]', e.message);
    }

    try {
        const formTmp = new FormData();
        formTmp.append('file', buffer, { filename: `tofire_${Date.now()}.${ext}` });
        const res = await axios.post('https://tmpfiles.org/api/v1/upload', formTmp, {
            headers: formTmp.getHeaders(),
            timeout: 20000
        });
        if (res.data?.data?.url) {
            return res.data.data.url.replace('tmpfiles.org/', 'tmpfiles.org/dl/');
        }
    } catch (e) {
        console.warn('[tofire tmpfiles Error]', e.message);
    }

    return null;
}

const handler = async (m, extra = {}) => {
    const sock = extra.dinomd || extra.lena || global.dinomd;
    const text = extra.text !== undefined ? extra.text : (typeof extra === 'string' ? extra : '');
    const prefix = extra.prefix || '.';
    const command = extra.command || 'tofire';
    const Reply = extra.Reply;
    const isCreator = extra.isCreator;
    const isPremium = extra.isPremium;
    const isRegistered = extra.isRegistered;
    const checkLimit = extra.checkLimit;
    const addLimit = extra.addLimit;

    const reply = async (msg) => {
        if (typeof Reply === 'function') return Reply(msg);
        if (typeof m?.reply === 'function') return m.reply(msg);
        if (sock?.sendMessage && m?.chat) return sock.sendMessage(m.chat, { text: String(msg) }, { quoted: m });
    };

    if (typeof isRegistered === 'function' && !isRegistered(m.sender) && !isCreator) {
        return reply(global.mess?.verifikasi || '✕ Kamu belum terdaftar. Ketik *.daftar* dulu.');
    }
    if (typeof checkLimit === 'function' && checkLimit(m.sender, isPremium, isCreator)) {
        return reply(global.mess?.limit || '✕ Limit harianmu sudah habis.');
    }

    const q = m.quoted ? m.quoted : m;
    const mime = (q.msg || q).mimetype || '';
    const trimmedText = String(text || '').trim();
    const isDirectUrl = /^https?:\/\/.+/i.test(trimmedText);

    if (!/image/.test(mime) && !isDirectUrl) {
        return reply(
`╭─❏ *✦ TO FIRE EXPLOSION*
│▣ Kirim atau reply foto dengan command :
│▣ • *${prefix}${command}*
│▣
│▣ *Opsi Tambahan :*
│▣ • *${prefix}${command} portrait* (Template 9:16)
│▣ • *${prefix}${command} square* (Template 1:1)
│▣ • Atau kirim link: *${prefix}${command} <url-foto>*
╰──────────❏`
        );
    }

    let reacted = false;
    try {
        if (sock?.sendMessage && m?.chat && m?.key) {
            await sock.sendMessage(m.chat, { react: { text: '◷', key: m.key } }).catch(() => {});
            reacted = true;
        }

        let imageUrl = '';
        if (isDirectUrl) {
            imageUrl = trimmedText.split(' ')[0];
        } else {
            const mediaBuffer = await q.download?.().catch(() => null);
            if (!mediaBuffer || !mediaBuffer.length) {
                return reply('✕ Gagal mengunduh gambar dari WhatsApp. Pastikan media dapat diakses.');
            }

            const cdnUrl = await uploadCDN(mediaBuffer, mime || 'image/jpeg');
            if (!cdnUrl) {
                return reply('✕ Gagal mengunggah foto ke cloud server. Silakan coba kirim ulang foto.');
            }
            imageUrl = cdnUrl;
        }

        const apikey = global.api.dinomd.key || global.api?.dinomd?.key || global.api.dinomd.key || 'diezyaiapikeybaru';

        let ratioParam = '';
        if (/portrait|9:16|vertical/i.test(trimmedText)) {
            ratioParam = '&ratio=portrait';
        } else if (/square|1:1|landscape/i.test(trimmedText)) {
            ratioParam = '&ratio=square';
        }

        const urlsToTry = [
            `http://127.0.0.1:4000/imagecreator/tofire?apikey=${encodeURIComponent(apikey)}&url=${encodeURIComponent(imageUrl)}${ratioParam}`,
            `https://api-diezy.clutch.ai.id/imagecreator/tofire?apikey=${encodeURIComponent(apikey)}&url=${encodeURIComponent(imageUrl)}${ratioParam}`
        ];

        let apiRes = null;
        let lastErr = null;
        for (const apiUrl of urlsToTry) {
            try {
                apiRes = await axios.get(apiUrl, {
                    responseType: 'arraybuffer',
                    timeout: 90000,
                    headers: { 'User-Agent': 'DinoMD/1.0' }
                });
                const contentType = apiRes.headers['content-type'] || '';
                if (contentType.includes('application/json')) {
                    const errJson = JSON.parse(Buffer.from(apiRes.data).toString('utf-8'));
                    throw new Error(errJson.error || 'Gagal memproses gambar dari API');
                }
                if (apiRes.data && apiRes.data.length > 5000) {
                    break;
                }
            } catch (err) {
                lastErr = err;
            }
        }

        if (!apiRes || !apiRes.data || apiRes.data.length < 5000) {
            throw new Error(lastErr?.message || 'Gagal memproses gambar dari API');
        }

        const resultBuffer = Buffer.from(apiRes.data);

        await sock.sendMessage(m.chat, {
            image: resultBuffer,
            caption:
`╭─❏ *✦ TO FIRE MEME (ULTRA HD)*
│▣ *Efek* : Ledakan Mobil Terbakar
│▣ *Kualitas* : Ultra HD Clear & Sharp ✦
│▣ *Status* : Sukses ✓
│▣ *Owner* : ${global.namaOwner || 'DAFZZ BOT'}
╰──────────❏`
        }, { quoted: m });

        if (sock?.sendMessage && m?.chat && m?.key) {
            await sock.sendMessage(m.chat, { react: { text: '✓', key: m.key } }).catch(() => {});
        }

        if (typeof addLimit === 'function') {
            addLimit(m.sender, isPremium, isCreator);
        }

    } catch (err) {
        console.error('[tofire Error]:', err);
        if (sock?.sendMessage && m?.chat && m?.key) {
            await sock.sendMessage(m.chat, { react: { text: '✕', key: m.key } }).catch(() => {});
        }
        await reply(`✕ *Gagal membuat foto To Fire:*\n${err?.response?.data?.error || err?.message || err}`);
    } finally {
        if (reacted) {
        }
    }
};

handler.help = ['tofire <reply/kirim foto>', 'fire <reply/kirim foto>'];
handler.tags = ['tools', 'imagecreator'];
handler.command = ['tofire'];
handler.limit = true;

module.exports = handler;

export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
