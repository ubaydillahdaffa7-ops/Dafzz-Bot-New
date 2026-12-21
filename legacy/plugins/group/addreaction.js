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


const fs = require('fs');

const reactionDBPath = './library/database/addreaction.json';

function loadReactionDB() {
    try {
        if (!fs.existsSync(reactionDBPath)) {
            fs.writeFileSync(reactionDBPath, JSON.stringify({}, null, 2));
            return {};
        }
        return JSON.parse(fs.readFileSync(reactionDBPath));
    } catch (e) {
        return {};
    }
}

function saveReactionDB(data) {
    try {
        fs.writeFileSync(reactionDBPath, JSON.stringify(data, null, 2));
    } catch (e) {
        console.log('[ADDREACTION] gagal simpan:', e);
    }
}

let handler = async (m, { dinomd, isCreator, Reply, text, command }) => {
    if (!m.isGroup) return Reply(mess.group);
    if (!isCreator && !m.isAdmin) return Reply(mess.admin);

    if (command === 'addreaction') {
        if (!text || !text.includes('|')) {
            return Reply(
                `✕ *Format salah!*\n\n` +
                `Cara pakai:\n*.addreaction emoji|command*\n\n` +
                `Contoh:\n*.addreaction |menu*\n\n` +
                `Nanti kalau ada yang react ke pesan apapun di grup ini, bot bakal otomatis jalanin command *menu*.`
            );
        }

        const idx = text.indexOf('|');
        const emoji = text.slice(0, idx).trim();
        const cmd = text.slice(idx + 1).trim().replace(/^[.\/!#]/, '');

        if (!emoji) return Reply(`✕ Emoji tidak boleh kosong!`);
        if (!cmd) return Reply(`✕ Command tidak boleh kosong!`);

        const db = loadReactionDB();
        if (!db[m.chat]) db[m.chat] = {};
        db[m.chat][emoji] = cmd;
        saveReactionDB(db);

        return Reply(
            `✓ *Berhasil menambahkan reaction!*\n\n` +
            `Emoji : ${emoji}\n` +
            `Command : *${cmd}*\n\n` +
            `Mulai sekarang, react ${emoji} ke pesan apapun di grup ini akan otomatis menjalankan *.${cmd}*`
        );
    }

    if (command === 'delreaction') {
        if (!text) {
            return Reply(`✕ Masukkan emoji yang ingin dihapus!\n\nContoh: *.delreaction *`);
        }
        const emoji = text.trim();
        const db = loadReactionDB();
        if (!db[m.chat] || !db[m.chat][emoji]) {
            return Reply(`✕ Emoji *${emoji}* belum terdaftar di grup ini.`);
        }
        delete db[m.chat][emoji];
        saveReactionDB(db);
        return Reply(`✓ Reaction ${emoji} berhasil dihapus.`);
    }

    if (command === 'listreaction') {
        const db = loadReactionDB();
        const list = db[m.chat] || {};
        const entries = Object.entries(list);
        if (!entries.length) {
            return Reply(`☰ Belum ada reaction command terdaftar di grup ini.\n\nTambahkan dengan *.addreaction emoji|command*`);
        }
        let teks = `☰ *DAFTAR ADD REACTION*\n\n`;
        for (const [emoji, cmd] of entries) {
            teks += `${emoji} ➜ *${cmd}*\n`;
        }
        return Reply(teks.trim());
    }
};

handler.command = ['addreaction', 'delreaction', 'listreaction'];

module.exports = handler;


export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
