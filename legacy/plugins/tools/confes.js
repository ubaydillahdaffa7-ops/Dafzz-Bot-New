/*
 * DAFZZ BOT — Anonymous confession sender
 * Category: tools
 * Sends the initial message from the connected bot WhatsApp account.
 */
import { createConfesSession, closeConfesSession } from '../../../lib/confes-relay.js';
let module = { exports: {} };
let exports = module.exports;

const COOLDOWN_MS = 60 * 1000;
const MAX_MESSAGE_LENGTH = 1000;
const MAX_NAME_LENGTH = 40;
const lastSentBy = new Map();

function normalizeNumber(value) {
    let number = String(value || '').trim().replace(/[^0-9]/g, '');
    if (number.startsWith('0')) number = '62' + number.slice(1);
    if (number.length < 10 || number.length > 15) {
        throw new Error('Nomor tujuan tidak valid. Gunakan format 628xxxxxxxxxx.');
    }
    return number;
}

function parseInput(value) {
    let input = String(value || '').trim();
    if (input.startsWith('|')) input = input.slice(1).trim();
    const parts = input.split('|');
    if (parts.length < 3) {
        throw new Error('Format belum lengkap. Gunakan: .confes | nomor | pesan | nama/secret');
    }
    const number = normalizeNumber(parts.shift());
    const name = parts.pop().trim();
    const message = parts.join('|').trim();
    if (!message) throw new Error('Isi pesan confess belum diisi.');
    if (message.length > MAX_MESSAGE_LENGTH) {
        throw new Error('Pesan terlalu panjang. Maksimal ' + MAX_MESSAGE_LENGTH + ' karakter.');
    }
    if (!name) throw new Error('Nama pengirim wajib diisi. Tulis secret jika ingin dirahasiakan.');
    if (name.length > MAX_NAME_LENGTH) {
        throw new Error('Nama pengirim maksimal ' + MAX_NAME_LENGTH + ' karakter.');
    }
    return { number, message, senderName: name };
}

function buildConfessMessage({ senderName, message }) {
    return [
        '╭───「 💌 ᴀɴᴏɴʏᴍᴏᴜs ᴄᴏɴғᴇss 」───╮',
        '│ ᴀᴅᴀ ᴘᴇsᴀɴ ᴜɴᴛᴜᴋᴍᴜ:',
        '│',
        '│ ᴘᴇɴɢɪʀɪᴍ : ' + senderName,
        '│',
        '│ ᴘᴇsᴀɴ :',
        ...String(message).split('\n').map(line => '│   ' + line),
        '│',
        '│  ── ᴀɴᴏɴʏᴍᴏᴜs ──',
        '╰────────────────────────╯'
    ].join('\n');
}

let handler = async (m, { conn, sock, text, prefix, command, isOwner }) => {
    if (command === 'confesstop') {
        const closed = closeConfesSession(m.sender);
        return m.reply(closed ? '✓ Sesi confess berhasil diakhiri.' : 'Tidak ada sesi confess aktif untuk nomor ini.');
    }

    const client = conn || sock;
    const input = String(text || m.text || '').trim();
    if (!input) {
        return m.reply(
            '╭───「 💌 ᴄᴏɴғᴇss ɢᴜɪᴅᴇ 」───╮\n' +
            '│ Kirim pesan confess ke nomor WhatsApp tujuan.\n' +
            '│\n' +
            '│ ғᴏʀᴍᴀᴛ:\n' +
            '│ ' + prefix + command + ' | nomor | pesan | nama\n' +
            '│\n' +
            '│ ᴄᴏɴᴛᴏʜ:\n' +
            '│ ' + prefix + command + ' | 6285743029234 | aku suka kamu ❤ | secret\n' +
            '│\n' +
            '│ Nama ditampilkan persis seperti yang kamu tulis.\n' +
            '│ Balasan masuk ke chat tempat command dijalankan (pribadi/grup).\n' +
            '│ Balas dari chat tersebut untuk meneruskan pesan ke penerima.\n' +
            '│ Sesi aktif 60 menit; owner/developer tanpa batas timer.\n' +
            '│ Akhiri sesi: ' + prefix + 'confesstop\n' +
            '╰────────────────────────╯'
        );
    }

    let data;
    try {
        data = parseInput(input);
    } catch (error) {
        return m.reply('✕ ' + error.message + '\n\nKetik ' + prefix + command + ' untuk melihat panduan.');
    }

    if (!client || typeof client.sendMessage !== 'function') {
        throw new Error('Koneksi WhatsApp tidak tersedia.');
    }

    const botNumber = String(client.user?.id || client.user?.jid || '').split(':')[0].split('@')[0].replace(/\D/g, '');
    if (botNumber && data.number === botNumber) {
        return m.reply('✕ Nomor tujuan tidak boleh sama dengan nomor bot.');
    }

    const sender = String(m.sender || '').split('@')[0];
    const now = Date.now();
    const lastSent = lastSentBy.get(sender) || 0;
    if (now - lastSent < COOLDOWN_MS) {
        const wait = Math.ceil((COOLDOWN_MS - (now - lastSent)) / 1000);
        return m.reply('✕ Tunggu ' + wait + ' detik sebelum mengirim confess berikutnya.');
    }

    const targetJid = data.number + '@s.whatsapp.net';
    let session;
    try {
        session = createConfesSession({
            senderJid: m.sender,
            senderJids: m.senderIds || [m.sender, m.senderPN].filter(Boolean),
            targetJid,
            originChatJid: m.chat,
            originChatJids: [m.chat, m.key?.remoteJidAlt].filter(Boolean),
            ownerExempt: !!isOwner
        });

        if (typeof client.onWhatsApp === 'function') {
            const [target] = await client.onWhatsApp(data.number);
            if (target && target.exists === false) {
                closeConfesSession(m.sender);
                session = null;
                return m.reply('✕ Nomor ' + data.number + ' tidak terdaftar di WhatsApp.');
            }
        }

        await client.sendMessage(targetJid, { text: buildConfessMessage(data) });
        lastSentBy.set(sender, now);
        if (lastSentBy.size > 5000) {
            for (const [key, timestamp] of lastSentBy) {
                if (now - timestamp > COOLDOWN_MS * 10) lastSentBy.delete(key);
            }
        }

        const destination = String(m.chat || '').endsWith('@g.us') ? 'grup asal command' : 'chat pribadi';
        return m.reply(
            '╭───「 💌 ᴄᴏɴғᴇss ʀᴇᴘᴏʀᴛ 」───╮\n' +
            '│ Status : ✓ Pesan awal terkirim\n' +
            '│ Tujuan : ' + data.number + '\n' +
            '│ Nama tampil : ' + data.senderName + '\n' +
            '│ Balasan penerima masuk ke : ' + destination + '\n' +
            '│ Balas dari chat ini untuk membalas penerima.\n' +
            (session.ownerExempt ? '│ Sesi : aktif tanpa batas timer (owner/developer).\n' : '│ Sesi : aktif 60 menit.\n') +
            '│ Akhiri sesi : .confesstop\n' +
            '╰────────────────────────╯'
        );
    } catch (error) {
        if (session) closeConfesSession(m.sender);
        console.error('[CONFES ERROR]', error?.message || error);
        throw new Error('Gagal mengirim confess. Periksa nomor tujuan dan koneksi WhatsApp bot. ' + String(error?.message || error).slice(0, 180));
    }
};

handler.command = ['confes', 'confesstop'];
handler.category = 'tools';
handler.description = 'Kirim pesan anonymous confession';
module.exports = handler;
export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
