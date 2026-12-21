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
    addBlacklist,
    removeBlacklist,
    listBlacklist,
    getBlacklistDetail,
    normalizeJid
} = require('../../library/database/blacklistmem.js');

const KICK_MESSAGE = 'Orang sampah kayak lu gak pantes ada di group ini';
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

function matchParticipant(p, targetJid) {
    const candidates = [p.id, p.jid, p.lid].filter(Boolean).map(v => String(v).replace(/:\d+@/, '@'));
    return candidates.includes(targetJid);
}

async function getTarget(m, text) {
    if (m.mentionedJid && m.mentionedJid[0]) return normalizeJid(m.mentionedJid[0]);
    if (m.quoted && m.quoted.sender) return normalizeJid(m.quoted.sender);
    if (text && text.trim()) return normalizeJid(text.trim().split(/\s+/)[0]);
    return '';
}

async function sweepAndKick(dinomd, targetJid) {
    const result = { kicked: [], skippedNotAdmin: [], failed: [] };

    let allGroups;
    try {
        allGroups = await dinomd.groupFetchAllParticipating();
    } catch (e) {
        return result;
    }
    if (!allGroups) return result;

    const botNumber = dinomd.decodeJid ? dinomd.decodeJid(dinomd.user.id) : dinomd.user.id;

    for (const groupId of Object.keys(allGroups)) {
        try {
            const metadata = await dinomd.groupMetadata(groupId).catch(() => null);
            if (!metadata || !Array.isArray(metadata.participants)) continue;

            const target = metadata.participants.find(p => matchParticipant(p, targetJid));
            if (!target) continue;

            const botIsAdmin = metadata.participants.some(p =>
                p.admin !== null &&
                [p.id, p.jid, p.lid].filter(Boolean).map(v => String(v).replace(/:\d+@/, '@')).includes(botNumber)
            );

            if (!botIsAdmin) {
                result.skippedNotAdmin.push(metadata.subject || groupId);
                continue;
            }

            await dinomd.sendMessage(groupId, {
                text: `@${targetJid.split('@')[0]} ${KICK_MESSAGE}`,
                mentions: [targetJid]
            }).catch(() => {});

            await sleep(1500);
            await dinomd.groupParticipantsUpdate(groupId, [targetJid], 'remove');
            result.kicked.push(metadata.subject || groupId);
        } catch (e) {
            result.failed.push(groupId);
        }
    }

    return result;
}

let handler = async (m, { dinomd, command, text, isCreator, Reply }) => {
    const cmd = String(command || '').toLowerCase();

    if (cmd === 'blacklistmem') {
        if (!isCreator) return Reply('✕ Fitur ini hanya untuk owner!');

        const target = await getTarget(m, text);
        if (!target) {
            return Reply(
                ` *TAMBAH BLACKLIST MEMBER*\n\n` +
                `Tag, reply, atau masukkan nomor target.\n` +
                `Contoh: .blacklistmem @user\n` +
                `Contoh: .blacklistmem 628123456789`
            );
        }

        const result = addBlacklist(target);
        if (!result.ok) return Reply(`▲ ${result.msg}`, [target]);

        await Reply(
            `✓ *BERHASIL DITAMBAHKAN KE BLACKLIST*\n\n` +
            `◉ Target: @${target.split('@')[0]}\n\n` +
            `◌ Menyisir semua grup, jika target ditemukan akan langsung dikick...`,
            [target]
        );

        const sweep = await sweepAndKick(dinomd, target);

        let laporan = `⊘ *LAPORAN BLACKLIST*\n\n◉ Target: @${target.split('@')[0]}\n\n`;
        if (sweep.kicked.length) {
            laporan += `✓ Dikick dari ${sweep.kicked.length} grup:\n`;
            sweep.kicked.forEach(g => laporan += `• ${g}\n`);
            laporan += `\n`;
        }
        if (sweep.skippedNotAdmin.length) {
            laporan += `▲ Gagal kick (bot bukan admin) di ${sweep.skippedNotAdmin.length} grup:\n`;
            sweep.skippedNotAdmin.forEach(g => laporan += `• ${g}\n`);
            laporan += `\n`;
        }
        if (!sweep.kicked.length && !sweep.skippedNotAdmin.length) {
            laporan += ` Target belum terdeteksi di grup manapun. Akan otomatis dikick jika bergabung ke grup manapun yang ada bot ini.`;
        } else {
            laporan += ` Target akan tetap otomatis dikick jika mencoba join grup lain yang ada bot ini.`;
        }

        return Reply(laporan, [target]);
    }

    if (cmd === 'unblacklistmem') {
        if (!isCreator) return Reply('✕ Fitur ini hanya untuk owner!');

        const target = await getTarget(m, text);
        if (!target) {
            return Reply(
                ` *HAPUS BLACKLIST MEMBER*\n\n` +
                `Tag, reply, atau masukkan nomor target.\n` +
                `Contoh: .unblacklistmem @user\n` +
                `Contoh: .unblacklistmem 628123456789`
            );
        }

        const result = removeBlacklist(target);
        if (!result.ok) return Reply(`▲ ${result.msg}`, [target]);

        return Reply(`✓ @${target.split('@')[0]} berhasil dihapus dari blacklist.`, [target]);
    }

    if (cmd === 'listblacklistmem') {
        if (!isCreator) return Reply('✕ Fitur ini hanya untuk owner!');

        const list = listBlacklist();
        if (!list.length) return Reply('☰ Belum ada member yang di-blacklist.');

        let teks = `╭─⬣「 *DAFTAR BLACKLIST MEMBER* 」⬣\n│\n`;
        list.forEach((jid, i) => {
            const detail = getBlacklistDetail(jid);
            teks += `├─ ${i + 1}. @${jid.split('@')[0]}\n`;
            if (detail?.reason) {
                teks += `│ ├ ▲ Alasan: ${detail.reason}\n`;
                teks += `│ └ ◷ Waktu : ${detail.addedAt || '-'}\n`;
            }
        });
        teks += `│\n╰─⬣ Total: ${list.length} member`;

        return Reply(teks, list);
    }
};

handler.command = ['blacklistmem', 'unblacklistmem', 'listblacklistmem'];
module.exports = handler;


export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
