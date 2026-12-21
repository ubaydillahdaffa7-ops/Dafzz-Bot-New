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


const {
    addHukum,
    removeHukum,
    listHukum,
    isHukum
} = require('../../library/hukum.js');

function normalizeJid(v) {
    if (!v) return '';
    v = String(v).trim();
    if (v.includes('@')) return v.replace(/:\d+@/, '@');
    const digits = v.replace(/[^0-9]/g, '');
    return digits ? `${digits}@s.whatsapp.net` : '';
}

async function getTarget(m, text) {
    if (m.mentionedJid && m.mentionedJid[0]) return normalizeJid(m.mentionedJid[0]);
    if (m.quoted && m.quoted.sender) return normalizeJid(m.quoted.sender);
    if (text && text.trim()) return normalizeJid(text.trim().split(/\s+/)[0]);
    return '';
}

let handler = async (m, { dinomd, command, text, isCreator, Reply, botNumber }) => {
    const cmd = String(command || '').toLowerCase();

    if (cmd === 'hukum') {
        if (!m.isGroup) return Reply('✕ Fitur ini cuma bisa dipakai di dalam grup!');
        if (!isCreator && !m.isAdmin) return Reply('✕ Fitur ini khusus admin/owner grup!');
        if (!m.isBotAdmin) return Reply('✕ Bot harus jadi admin dulu supaya bisa hapus pesan otomatis!');

        const target = await getTarget(m, text);
        if (!target) {
            return Reply(
                ` *HUKUM USER*\n\n` +
                `Reply pesan, tag, atau masukkan nomor target.\n` +
                `Contoh: .hukum @user\n` +
                `Contoh: .hukum 628123456789`
            );
        }
        if (target === m.sender) return Reply('✕ Gak bisa menghukum diri sendiri!');
        if (target === botNumber) return Reply('✕ Gak bisa menghukum bot sendiri ');

        if (isHukum(m.chat, target)) {
            return Reply(`▲ @${target.split('@')[0]} sudah dihukum di grup ini.`, [target]);
        }

        addHukum(m.chat, target, m.sender);
        return Reply(
            `⌥ @${target.split('@')[0]} telah *dihukum*!\n\n` +
            `Semua pesan dari user ini di grup ini akan otomatis dihapus bot secara diam-diam sampai di-*unhukum*.`,
            [target]
        );
    }

    if (cmd === 'unhukum') {
        if (!m.isGroup) return Reply('✕ Fitur ini cuma bisa dipakai di dalam grup!');
        if (!isCreator && !m.isAdmin) return Reply('✕ Fitur ini khusus admin/owner grup!');

        const target = await getTarget(m, text);
        if (!target) {
            return Reply(
                ` *UNHUKUM USER*\n\n` +
                `Reply pesan, tag, atau masukkan nomor target.\n` +
                `Contoh: .unhukum @user\n` +
                `Contoh: .unhukum 628123456789`
            );
        }

        const ok = removeHukum(m.chat, target);
        if (!ok) return Reply(` @${target.split('@')[0]} memang tidak sedang dihukum.`, [target]);

        return Reply(`✓ @${target.split('@')[0]} telah bebas dari hukuman.`, [target]);
    }

    if (cmd === 'listhukum') {
        if (!m.isGroup) return Reply('✕ Fitur ini cuma bisa dipakai di dalam grup!');
        if (!isCreator && !m.isAdmin) return Reply('✕ Fitur ini khusus admin/owner grup!');

        const list = listHukum(m.chat);
        if (!list.length) return Reply('☰ Belum ada yang dihukum di grup ini.');

        let teks = `╭─⬣「 DAFTAR HUKUMAN 」⬣\n│\n`;
        list.forEach((jid, i) => {
            teks += `├─ ${i + 1}. @${jid.split('@')[0]}\n`;
        });
        teks += `│\n╰─⬣ Total: ${list.length} user`;

        return Reply(teks, list);
    }
};

handler.command = ['hukum', 'unhukum', 'listhukum'];
module.exports = handler;


export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
