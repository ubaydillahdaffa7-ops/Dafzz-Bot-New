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
                timeout: 15000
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

    let username = '';
    let quoteText = '';
    let replyText = 'SEPAKATTT';
    let avatarUrl = null;
    let time = 'Now';

    const q = m.quoted ? m.quoted : m;
    const mime = (q.msg || q).mimetype || '';
    const isImage = /image/.test(mime);

    if (m.quoted && m.quoted.text && !text) {
        quoteText = m.quoted.text.trim();
        username = m.quoted.pushName || m.quoted.name || m.quoted.sender?.split('@')[0] || 'ayacllys';
    } else if (text) {
        const parts = text.split('|').map(s => s.trim());
        if (parts.length >= 3) {
            username = parts[0];
            quoteText = parts[1];
            replyText = parts[2];
        } else if (parts.length === 2) {
            username = parts[0];
            quoteText = parts[1];
        } else {
            quoteText = text.trim();
            username = m.pushName || m.sender?.split('@')[0] || 'ayacllys';
        }
    }

    if (!quoteText) {
        return Reply(`◈ *Cara Pakai:*\n• .${command} <teks quote>\n• .${command} <username> | <teks quote>\n• .${command} <username> | <teks quote> | <teks balasan>\n\n*Contoh:*\n.${command} ayacllys | ga perlu nunggu di post, kita cantik posting sendiri\n\n_ Tips: Reply foto untuk kustom foto profil avatar!_`);
    }

    await sock.sendMessage(m.chat, { react: { text: '◌', key: m.key } });
    if (global.mess?.wait) Reply(global.mess.wait);

    try {
        if (isImage) {
            try {
                const media = await q.download();
                if (media) {
                    const cdnUrl = await uploadCDN(media, mime);
                    if (cdnUrl) {
                        avatarUrl = cdnUrl;
                    } else {
                        avatarUrl = `data:${mime};base64,${media.toString('base64')}`;
                    }
                }
            } catch (err) {
                console.warn('[Avatar Download Error]', err.message);
            }
        } else {
            try {
                const targetJid = m.quoted ? m.quoted.sender : m.sender;
                avatarUrl = await sock.profilePictureUrl(targetJid, 'image');
            } catch (_) {}
        }

        const baseUrl = (global.api?.dinomd?.url || global.api.dinomd.url || "https://api-diezy.clutch.ai.id").replace(/\/$/, "");
        const apikey = global.api?.dinomd?.key || global.api.dinomd.key || global.api.dinomd.key || "alipaiapikeybaru";

        let response;
        if (avatarUrl && avatarUrl.startsWith('data:')) {
            response = await axios.post(`${baseUrl}/canvas/igquote`, {
                apikey,
                username,
                text: quoteText,
                reply: replyText,
                time,
                avatar: avatarUrl
            }, {
                responseType: 'arraybuffer',
                timeout: 30000
            });
        } else {
            let apiUrl = `${baseUrl}/canvas/igquote?apikey=${encodeURIComponent(apikey)}&text=${encodeURIComponent(quoteText)}&username=${encodeURIComponent(username)}&time=${encodeURIComponent(time)}&reply=${encodeURIComponent(replyText)}`;
            if (avatarUrl) {
                apiUrl += `&avatar=${encodeURIComponent(avatarUrl)}`;
            }
            response = await axios.get(apiUrl, {
                responseType: 'arraybuffer',
                timeout: 30000
            });
        }

        const contentType = response.headers['content-type'] || '';
        if (contentType.includes('application/json')) {
            const errJson = JSON.parse(Buffer.from(response.data).toString('utf-8'));
            throw new Error(errJson.error || 'Gagal memproses gambar');
        }

        const caption = `> ◦ *Instagram Note Quote*\n\n◉ *Username:* ${username}\n◈ *Quote:* ${quoteText}\n◷ *Waktu:* ${time}\n *Balasan:* ${replyText}`;

        await sock.sendMessage(m.chat, {
            image: Buffer.from(response.data),
            caption: caption
        }, { quoted: m });

        await sock.sendMessage(m.chat, { react: { text: '✓', key: m.key } });
        if (typeof addLimit === 'function') addLimit(m.sender, isPremium, isCreator);

    } catch (e) {
        console.error('[IGQuote Plugin Error]', e);
        await sock.sendMessage(m.chat, { react: { text: '✕', key: m.key } });
        Reply(`✕ *Gagal membuat IG Quote:* ${e.message}`);
    }
};

handler.command = ['igquote'];
module.exports = handler;

export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
