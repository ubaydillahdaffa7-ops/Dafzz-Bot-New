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
const REQUEST_TIMEOUT_MS = 30000;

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
    const match = /^https?:\\/\\/(?:www\\.)?whatsapp\\.com\\/channel\\/([A-Za-z0-9_-]+)\\/(\\d+)(?:[/?#].*)?$/i.exec(String(value || '').trim());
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
    let timer;
    let timeoutReject;
    const timeout = new Promise((_, reject) => {
        timeoutReject = reject;
        timer = setTimeout(() => {
            controller.abort();
            const error = new Error('Rin API tidak merespons dalam 30 detik. Permintaan dihentikan agar proses tidak menggantung.');
            error.code = 'TIMEOUT';
            reject(error);
        }, REQUEST_TIMEOUT_MS);
    });

    const request = (async () => {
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
    })();

    try {
        return await Promise.race([request, timeout]);
    } catch (error) {
        if (error?.name === 'AbortError' || error?.code === 'ABORT_ERR') {
            const timeoutError = new Error('Rin API melewati batas waktu 30 detik.');
            timeoutError.code = 'TIMEOUT';
            throw timeoutError;
        }
        throw error;
    } finally {
        clearTimeout(timer);
    }
}

function getErrorMessage(error) {
    const status = Number(error?.status || 0);
    const raw = String(error?.message || 'Permintaan ditolak Rin API.').trim();
    if (status === 429) return 'Kuota reaction perangkat sedang habis (HTTP 429). Tunggu sampai kuota direset oleh Rin API.';
    if (status === 401 || status === 403) return 'API key ditolak atau tidak memiliki akses RCH (HTTP ' + status + ').';
    if (error?.code === 'TIMEOUT') return raw;
    if (status >= 500) return 'Server Rin API sedang bermasalah (HTTP ' + status + '). ' + raw;
    return (status ? 'HTTP ' + status + ' — ' : '') + raw;
}

function makeReport({ target, emojis, sentCount, success, reason }) {
    const header = '-\\\\~~~~~~⌜ `ʀᴇᴀᴄᴛ ᴄʜᴀɴɴᴇ` ⌟~~~~~~~//-';
    const countLine = '┃ › ' + target.messageId + ' 💬';
    const emojiLine = '┃ › ' + emojis.join(' ');
    const requestedLine = '┃ › ' + emojis.length + ' Reaction ✨';
    const sentLine = success
        ? '┃ › ' + (sentCount !== null ? sentCount + ' Reaction' : 'Berhasil dikonfirmasi API') + ' ✅'
        : '┃ › 0 Reaction ✕';
    const statusLine = success
        ? '📊 sᴛᴀᴛᴜs : ʙᴇʀʜᴀsɪʟ ᴛᴇʀᴋɪʀɪᴍ ✅'
        : '📊 sᴛᴀᴛᴜs : ɢᴀɢᴀʟ ᴅɪᴋɪʀɪᴍ ❌';

    return [
        header,
        '╭━⬡',
        '┃ 📌 ᴄʜᴀɴɴᴇʟ',
        '┃ › ' + target.channelId,
        '┃',
        '┃✧ ᴊᴜᴍʟᴀʜ ᴘᴇsᴀɴ',
        countLine,
        '┃',
        '┃✧ ᴇᴍᴏᴊɪ',
        emojiLine,
        '┃',
        '┃✧ ᴅɪᴍɪɴᴛᴀ',
        requestedLine,
        '┃',
        '┃ ✧ ᴛᴇʀᴋɪʀɪᴍ',
        sentLine,
        '╰━━━━━━━━━━━━━━━━━━━⬡',
        '𖤐━━━━━━━━━━━━━━━━━━━𖤐',
        statusLine,
        ...(success ? [] : ['✎ ᴋᴇᴛᴇʀᴀɴɢᴀɴ : ' + String(reason || 'Terjadi kesalahan.').slice(0, 250)]),
        '𖤐━━━━━━━━━━━━━━━━━━𖤐'
    ].join('\\n');
}

async function updateStatus(sock, chat, waitMsg, text, Reply) {
    if (waitMsg?.key) {
        try {
            await sock.sendMessage(chat, { text, edit: waitMsg.key });
            return;
        } catch (error) {
            console.error('[RCH] Gagal mengedit pesan status:', error?.message || error);
        }
    }
    await Reply(text);
}

let handler = async (m, {
    dinomd, lena, Reply, command, text, prefix,
    isCreator, isRegistered
}) => {
    const sock = dinomd || lena;
    const mess = global.mess || {};

    if (typeof isRegistered === 'function' && !isRegistered(m.sender) && !isCreator) {
        return Reply(mess.verifikasi || '✕ Kamu belum terdaftar.');
    }
    if (!text) {
        return Reply(
            '⌜ REACT CHANNEL ⌟\\n' +
            'Format: ' + prefix + command + ' <link_post> <emoji>\\n' +
            'Contoh: ' + prefix + command + ' https://whatsapp.com/channel/ID/123 ❤️\\n' +
            'Maksimal 4 emoji per permintaan.'
        );
    }

    const parts = text.trim().split(/\\s+/);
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
        return Reply('⌜ API KEY BELUM DIATUR ⌟\\nTambahkan RIN_API_KEY=API_KEY_KAMU di file .env, lalu restart bot.');
    }

    await sock.sendMessage(m.chat, { react: { text: '◌', key: m.key } }).catch(() => {});
    const waitMsg = await Reply(
        '⌜ ʀᴇᴀᴄᴛ ᴄʜᴀɴɴᴇ ⌟\\n' +
        'Status: Mengirim permintaan ke Rin API...\\n' +
        'Target: ' + target.channelId + '/' + target.messageId + '\\n' +
        'Emoji: ' + emojis.join(' ')
    );

    try {
        const { data } = await callRin({ url: target.url, emojis, apiKey });
        const result = data.data || {};
        const candidates = [
            result.reactionsSent, result.sentCount, result.successCount,
            result.reactionCount, result.count,
            data.reactionsSent, data.sentCount, data.successCount,
            data.reactionCount, data.count
        ];
        const reportedSent = candidates.find(value =>
            (typeof value === 'number' && Number.isFinite(value) && value >= 0) ||
            (typeof value === 'string' && /^\\d+$/.test(value.trim()))
        );
        const sentCount = reportedSent === undefined ? null : Number(reportedSent);
        const resultText = makeReport({ target, emojis, sentCount, success: true });
        await updateStatus(sock, m.chat, waitMsg, resultText, Reply);
        await sock.sendMessage(m.chat, { react: { text: '✓', key: m.key } }).catch(() => {});
    } catch (error) {
        const reason = getErrorMessage(error);
        console.error('[RCH RIN ERROR]', reason.slice(0, 300));
        const errText = makeReport({ target, emojis, sentCount: 0, success: false, reason });
        await updateStatus(sock, m.chat, waitMsg, errText, Reply);
        await sock.sendMessage(m.chat, { react: { text: '✕', key: m.key } }).catch(() => {});
    }
};

handler.command = ['rch'];
handler.category = 'tools';
handler.description = 'React WhatsApp Channel via Rin API';
module.exports = handler;
export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
