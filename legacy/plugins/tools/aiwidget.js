/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

let AIRich;
try {
    ({ AIRich } = require('baileys-mbuilder'));
} catch (_) {
    ({ AIRich } = require('@whiskeysockets/baileys'));
}

const pluginConfig = {
    name: 'aiwidget',
    alias: [],
    category: 'rich',
    description: 'Menampilkan dan mengeksekusi kartu Adaptive UI Widget interaktif dengan tombol aksi & status toast.',
    usage: '.aiwidget [judul]',
    example: '.aiwidget Dashboard DAFZZ BOT',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true
};

async function handler(m, { sock, prefix, args }) {
    const p = prefix || '.';
    const title = args.join(' ') || 'DAFZZ BOT Adaptive Widget';
    const jid = m.chat;

    try {
        const ai = new AIRich(sock)
            .setTitle(`⌁ ${title}`)
            .addText(
                `╭┈┈⬡「 ▣ *ᴀᴅᴀᴘᴛɪᴠᴇ ᴜɪ ᴡɪᴅɢᴇᴛ* 」\n` +
                `┃ ✧ ɴᴀᴍᴇ : ${global.botname || 'DAFZZ BOT'}\n` +
                `┃ ✧ sᴛᴀᴛᴜs : Active (Interactive Mode)\n` +
                `┃ ✧ ᴡɪᴅɢᴇᴛ : A2UI Native Components\n` +
                `╰┈┈┈┈┈┈┈┈⬡\n\n` +
                `_Sentuh salah satu tombol aksi widget di bawah ini untuk berinteraksi langsung:_`
            )
            .addWidget({
                title: `✧ ${title} Control Panel`,
                actions: [
                    {
                        label: `${p}menu`,
                        id: `${p}menu`,
                        kind: 'OTHER',
                        state: 'PENDING',
                        toast: { label: 'Membuka Menu Utama... ' }
                    },
                    {
                        label: `${p}allmenu`,
                        id: `${p}allmenu`,
                        kind: 'OTHER',
                        state: 'PENDING',
                        toast: { label: 'Memuat Semua Fitur... ✦' }
                    },
                    {
                        label: `${p}ping`,
                        id: `${p}ping`,
                        kind: 'OTHER',
                        state: 'PENDING',
                        toast: { label: 'Mengecek Kecepatan Server... ⌁' }
                    }
                ]
            });

        await ai.send(jid, { quoted: m });
    } catch (err) {
        console.error('[AIWidget Error]', err);
        m.reply(
            `╭┈┈⬡「 ▣ *ᴀᴅᴀᴘᴛɪᴠᴇ ᴜɪ ᴡɪᴅɢᴇᴛ* 」\n` +
            `┃ ✧ ɴᴀᴍᴇ : ${title}\n` +
            `┃ ✧ sᴛᴀᴛᴜs : Widget Active\n` +
            `┃ ✧ ɪɴꜰᴏ : Gunakan .menu atau .allmenu\n` +
            `╰┈┈┈┈┈┈┈┈⬡`
        );
    }
}

handler.help = ['aiwidget [judul]', 'widget'];
handler.tags = ['rich', 'tools'];
handler.command = ['aiwidget'];

export { pluginConfig as config, handler };
export default handler;
