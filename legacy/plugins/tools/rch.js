/*
 * DAFZZ BOT — React WhatsApp Channel via Jaky API
 * Keep the original creator credit above this section.
 */
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = fileURLToPath(new URL('.', import.meta.url));
let module = { exports: {} };
let exports = module.exports;
const axios = require('axios');

let handler = async (m, {
    dinomd, lena, Reply, command, text, prefix,
    isCreator, isPremium, isRegistered, checkLimit, addLimit
}) => {
    const sock = dinomd || lena;
    const mess = global.mess || {};
    const botname = global.botname || 'DAFZZ BOT';

    if (typeof isRegistered === 'function' && !isRegistered(m.sender) && !isCreator) {
        return Reply(mess.verifikasi || '✕ Kamu belum terdaftar.');
    }
    if (typeof checkLimit === 'function' && checkLimit(m.sender, isPremium, isCreator)) {
        return Reply(mess.limit || '✕ Limit kamu habis.');
    }
    if (!text) {
        return Reply(
            '⌜ REACT CHANNEL ⌟\n' +
            'Format: ' + prefix + command + ' <link_post> <emoji>\n' +
            'Contoh: ' + prefix + command + ' https://whatsapp.com/channel/0029Vb.../123 👍,❤️\n' +
            'Gunakan link postingan Channel yang memiliki ID post.'
        );
    }

    const parts = text.trim().split(/\s+/);
    const channelUrl = parts[0];
    const reactionInput = parts.slice(1).join(' ');
    if (!channelUrl || !reactionInput) {
        return Reply('⌜ FORMAT SALAH ⌟\nLink postingan dan emoji wajib diisi.');
    }
    if (!/^https?:\/\/(?:www\.)?whatsapp\.com\/channel\/[a-zA-Z0-9_-]+\/[0-9]+(?:\?.*)?$/i.test(channelUrl)) {
        return Reply('⌜ URL TIDAK VALID ⌟\nKirim link postingan Channel, bukan link utama saluran.');
    }

    const rawTokens = reactionInput.split(/[\s,]+/).filter(Boolean);
    let formattedReaction = rawTokens.join(',');
    if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
        const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' });
        const segments = [];
        for (const token of rawTokens) {
            for (const item of segmenter.segment(token)) {
                if (item.segment.trim()) segments.push(item.segment);
            }
        }
        if (segments.length) formattedReaction = segments.join(',');
    }
    if (!formattedReaction) return Reply('Emoji reaksi belum diisi.');

    const apiKey = String(process.env.JAKY_API_KEY || '').trim();
    if (!apiKey) {
        return Reply('⌜ API KEY BELUM DIATUR ⌟\nTambahkan JAKY_API_KEY di file .env, lalu restart bot.');
    }

    if (typeof addLimit === 'function') addLimit(m.sender, isPremium, isCreator);
    await sock.sendMessage(m.chat, { react: { text: '◌', key: m.key } }).catch(() => {});
    const waitMsg = await Reply(
        '⌜ REACT CHANNEL ⌟\n' +
        'Status: Mengirim permintaan ke Jaky API...\n' +
        'Target: ' + channelUrl.slice(0, 65) + (channelUrl.length > 65 ? '...' : '') + '\n' +
        'Emoji: ' + formattedReaction
    );

    try {
        const response = await axios.get('https://api.jaky.dev/v1/smm/whatsapp', {
            params: {
                action: 'react-ch',
                url: channelUrl,
                reactions: formattedReaction,
                count: 1
            },
            headers: {
                'x-jaky-key': apiKey,
                'Accept': 'application/json',
                'User-Agent': 'DAFZZ-BOT/1.0'
            },
            timeout: 30000
        });

        const data = response && response.data ? response.data : {};
        const result = data.result && typeof data.result === 'object' ? data.result : {};
        const success = data.status === true || data.success === true || Number(data.code) === 200;
        if (!success) {
            let message = result.message || data.message || data.msg || data.error || 'Jaky API menolak permintaan.';
            if (typeof message !== 'string') message = JSON.stringify(message);
            throw new Error(message);
        }

        const detail = result.message || result.status || data.message || 'Permintaan diterima oleh Jaky API.';
        const requestId = result.id || result.order_id || result.request_id || data.request_id || '-';
        const resultText =
            '⌜ REACT CHANNEL ⌟\n' +
            'Status: ✓ Permintaan diterima API\n' +
            'Info: ' + String(detail).slice(0, 180) + '\n' +
            'Request ID: ' + requestId + '\n' +
            'Target: ' + channelUrl + '\n' +
            'Emoji: ' + formattedReaction + '\n' +
            'Provider: Jaky API\n\n' +
            'Catatan: respons diterima API belum selalu berarti emoji sudah terlihat di postingan. Periksa postingan target untuk memastikan.\n' +
            '© ' + botname;

        try {
            await sock.sendMessage(m.chat, { text: resultText, edit: waitMsg && waitMsg.key });
        } catch {
            await Reply(resultText);
        }
        await sock.sendMessage(m.chat, { react: { text: '✓', key: m.key } }).catch(() => {});
    } catch (error) {
        const responseData = error && error.response && error.response.data ? error.response.data : {};
        console.error('[RCH JAKY ERROR]', responseData || error.message);
        await sock.sendMessage(m.chat, { react: { text: '✕', key: m.key } }).catch(() => {});

        let errorMessage = responseData.message || responseData.msg || responseData.error || error.message || 'Gagal mengirim permintaan ke Jaky API.';
        if (typeof errorMessage !== 'string') errorMessage = JSON.stringify(errorMessage);
        const statusCode = error && error.response && error.response.status;
        const statusInfo = statusCode ? 'HTTP ' + statusCode + ' — ' : '';
        const errText =
            '⌜ REACT CHANNEL GAGAL ⌟\n' +
            'Pesan: ' + statusInfo + String(errorMessage).slice(0, 240) + '\n' +
            'Tips: Periksa JAKY_API_KEY, kuota akun, dan URL postingan Channel.\n' +
            'Docs: https://api.jaky.dev/playground/smm/whatsapp';

        try {
            await sock.sendMessage(m.chat, { text: errText, edit: waitMsg && waitMsg.key });
        } catch {
            await Reply(errText);
        }
    }
};

handler.command = ['rch'];
handler.category = 'tools';
handler.description = 'React WhatsApp Channel via Jaky API';
handler.limit = true;
module.exports = handler;
export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
