/*
 * DAFZZ BOT — React WhatsApp Channel via Rin API
 * API reference: https://github.com/Neaterry6/broken-rch
 */
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = fileURLToPath(new URL('.', import.meta.url));
let module = { exports: {} };
let exports = module.exports;

const MAX_EMOJI = 4;
const API_BASE = 'https://apiii-xrina.my.id';

function splitEmoji(input) {
    const raw = String(input || '').trim();
    if (!raw) return [];
    if (raw.includes(',')) return raw.split(',').map(x => x.trim()).filter(Boolean);
    if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
        const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
        return Array.from(segmenter.segment(raw), x => x.segment).filter(x => x.trim());
    }
    return Array.from(raw).filter(x => x.trim());
}

function parseChannelLink(value) {
    const match = /^https?:\/\/(?:www\.)?whatsapp\.com\/channel\/([A-Za-z0-9_-]+)\/(\d+)(?:[/?#].*)?$/i.exec(String(value || '').trim());
    if (!match) throw new Error('Link harus berupa link postingan Channel dan memiliki ID pesan di bagian akhir.');
    return { url: String(value).trim(), channelId: match[1], messageId: match[2] };
}

async function callRin({ url, emojis, apiKey }) {
    const query = new URLSearchParams({
        url,
        reaction: emojis.join(','),
        apikey: apiKey
    });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
        const response = await fetch(API_BASE + '/tools/rch?' + query.toString(), {
            method: 'GET',
            headers: { Accept: 'application/json' },
            signal: controller.signal
        });
        const raw = await response.text();
        let data;
        try { data = raw ? JSON.parse(raw) : null; } catch { data = null; }

        if (!response.ok || !data || data.status !== true) {
            const message = data?.message || data?.msg || data?.error ||
                (!data ? 'API mengembalikan respons yang bukan JSON.' : 'Permintaan ditolak API.');
            const error = new Error(String(message));
            error.status = response.status;
            error.responseData = data;
            throw error;
        }
        return { data, status: response.status };
    } finally {
        clearTimeout(timer);
    }
}

let handler = async (m, {
    dinomd, lena, Reply, command, text, prefix,
    isCreator, isRegistered
}) => {
    const sock = dinomd || lena;
    const mess = global.mess || {};
    const botname = global.botname || 'DAFZZ BOT';

    if (typeof isRegistered === 'function' && !isRegistered(m.sender) && !isCreator) {
        return Reply(mess.verifikasi || '✕ Kamu belum terdaftar.');
    }
    if (!text) {
        return Reply(
            '⌜ REACT CHANNEL ⌟\n' +
            'Format: ' + prefix + command + ' <link_post> <emoji>\n' +
            'Contoh: ' + prefix + command + ' https://whatsapp.com/channel/ID/123 ❤️\n' +
            'Maksimal 4 emoji per permintaan.'
        );
    }

    const parts = text.trim().split(/\s+/);
    const channelUrl = parts.shift();
    const emojiInput = parts.join(' ');
    if (!emojiInput) return Reply('Masukkan minimal satu emoji setelah link postingan.');

    let target;
    let emojis;
    try {
        target = parseChannelLink(channelUrl);
        emojis = splitEmoji(emojiInput);
    } catch (error) {
        return Reply('✕ ' + error.message);
    }

    if (!emojis.length) return Reply('Masukkan minimal satu emoji yang valid.');
    if (emojis.length > MAX_EMOJI) {
        return Reply('✕ Maksimal 4 emoji per pemanggilan Rin API. Emoji terdeteksi: ' + emojis.length + '.');
    }

    const apiKey = String(process.env.RIN_API_KEY || '').trim();
    if (!apiKey) {
        return Reply('⌜ API KEY BELUM DIATUR ⌟\nTambahkan RIN_API_KEY=API_KEY_KAMU di file .env, lalu restart bot.');
    }

    await sock.sendMessage(m.chat, { react: { text: '◌', key: m.key } }).catch(() => {});
    const waitMsg = await Reply(
        '⌜ REACT CHANNEL ⌟\n' +
        'Status: Mengirim permintaan ke Rin API...\n' +
        'Target: ' + target.channelId + '/' + target.messageId + '\n' +
        'Emoji: ' + emojis.join(' ')
    );

    try {
        const { data } = await callRin({ url: target.url, emojis, apiKey });
        const result = data.data || {};
        const message = data.message || result.message || 'Berhasil mengirim reaction ke pesan channel.';
        const limit = data.limit || result.limit || {};
        const limitLine = limit.remaining !== undefined
            ? '\nSisa kuota perangkat: ' + limit.remaining
            : '';
        // Do not invent a sent count: use it only when the API explicitly returns one.
        const countCandidates = [
            result.reactionsSent, result.sentCount, result.successCount,
            result.reactionCount, result.count,
            data.reactionsSent, data.sentCount, data.successCount,
            data.reactionCount, data.count
        ];
        const reportedSent = countCandidates.find(value =>
            (typeof value === 'number' && Number.isFinite(value) && value >= 0) ||
            (typeof value === 'string' && /^\\d+$/.test(value.trim()))
        );
        const sentLine = reportedSent !== undefined
            ? String(reportedSent) + ' Reaction'
            : 'Dikonfirmasi berhasil oleh API';

        const resultText =
            '-\\\\~~~~~~⌜ `ʀᴇᴀᴄᴛ ᴄʜᴀɴɴᴇ` ⌟~~~~~~~//-\\n' +
            '╭━⬡\\n' +
            '┃ 📌 ᴄʜᴀɴɴᴇʟ\\n' +
            '┃ › ' + target.channelId + '\\n' +
            '┃\\n' +
            '┃✧ ɪᴅ ᴘᴇsᴀɴ\\n' +
            '┃ › ' + target.messageId + ' 💬\\n' +
            '┃\\n' +
            '┃✧ ᴇᴍᴏᴊɪ\\n' +
            '┃ › ' + emojis.join(' ') + '\\n' +
            '┃\\n' +
            '┃✧ ᴅɪᴍɪɴᴛᴀ\\n' +
            '┃ › ' + emojis.length + ' Reaction ✨\\n' +
            '┃\\n' +
            '┃ ✧ ᴛᴇʀᴋɪʀɪᴍ\\n' +
            '┃ › ' + sentLine + ' ✅\\n' +
            '╰━━━━━━━━━━━━━━━━━━━⬡\\n' +
            '𖤐━━━━━━━━━━━━━━━━━━━𖤐\\n' +
            '📊 sᴛᴀᴛᴜs : ʙᴇʀʜᴀsɪʟ ᴅɪᴘʀᴏsᴇs ᴏʟᴇʜ ʀɪɴ ᴀᴘɪ ✅\\n' +
            '𖤐━━━━━━━━━━━━━━━━━━𖤐';

        try {
            await sock.sendMessage(m.chat, { text: resultText, edit: waitMsg && waitMsg.key });
        } catch {
            await Reply(resultText);
        }
        await sock.sendMessage(m.chat, { react: { text: '✓', key: m.key } }).catch(() => {});
    } catch (error) {
        const statusCode = error?.status;
        const statusInfo = statusCode ? 'HTTP ' + statusCode + ' — ' : '';
        console.error('[RCH RIN ERROR]', statusInfo + String(error?.message || error).slice(0, 250));
        const errText =
            '⌜ REACT CHANNEL GAGAL ⌟\n' +
            'Pesan: ' + statusInfo + String(error?.message || 'Permintaan ditolak Rin API.').slice(0, 220) + '\n' +
            'Tips: Pastikan RIN_API_KEY benar, key memiliki akses RCH, dan kuota perangkat tersedia.\n' +
            'Catatan: Rin membatasi maksimal 4 emoji per pemanggilan dan 1 reaksi per perangkat per 24 jam.';
        try {
            await sock.sendMessage(m.chat, { text: errText, edit: waitMsg && waitMsg.key });
        } catch {
            await Reply(errText);
        }
        await sock.sendMessage(m.chat, { react: { text: '✕', key: m.key } }).catch(() => {});
    }
};

handler.command = ['rch'];
handler.category = 'tools';
handler.description = 'React WhatsApp Channel via Rin API';
module.exports = handler;
export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
