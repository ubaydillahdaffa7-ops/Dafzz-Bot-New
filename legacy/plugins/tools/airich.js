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
    name: 'airich',
    alias: [],
    category: 'rich',
    description: 'Kirim pesan dengan format modern AIRich: Card, Codeblock, Table, Tips, Suggestion, Widget & Combo.',
    usage: '.airich <text|table|code|tip|suggest|widget|combo> [isi]',
    example: '.airich table',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true
};

async function handler(m, { sock, prefix, args, text }) {
    const p = prefix || '.';
    const sub = (args[0] || '').toLowerCase();
    const query = args.slice(1).join(' ');
    const jid = m.chat;

    if (!sub) {
        return m.reply(
            `╭┈┈⬡「 *ᴀɪʀɪᴄʜ ᴍᴇssᴀɢᴇ ʙᴜɪʟᴅᴇʀ* 」\n` +
            `┃ ✧ *${p}airich text <pesan>*\n` +
            `┃ ✧ *${p}airich table* (Kirim tabel interaktif)\n` +
            `┃ ✧ *${p}airich code <lang> <code>*\n` +
            `┃ ✧ *${p}airich tip <judul> | <isi>*\n` +
            `┃ ✧ *${p}airich suggest <pertanyaan>*\n` +
            `┃ ✧ *${p}airich widget <judul>*\n` +
            `┃ ✧ *${p}airich combo* (Semua elemen sekaligus)\n` +
            `╰┈┈┈┈┈┈┈┈⬡`
        );
    }

    try {
        switch (sub) {
            case 'text': {
                const msg = query || 'Halo! Ini adalah pesan AIRich interaktif dari DAFZZ BOT.';
                const ai = new AIRich(sock)
                    .setTitle('⌁ DAFZZ BOT — Rich Card')
                    .addText(msg);
                await ai.send(jid, { quoted: m });
                break;
            }

            case 'table': {
                const ai = new AIRich(sock)
                    .setTitle(' DAFZZ BOT — Native Table')
                    .addText('Data Statistik Server & Bot:\n')
                    .addTable([
                        ['Komponen', 'Status', 'Performa'],
                        ['Server Host', 'ONLINE', '99.9%'],
                        ['WhatsApp Core', 'CONNECTED', 'v1.5.0'],
                        ['A2UI Protocol', 'ACTIVE', 'Native'],
                        ['AIRich Cards', 'READY', '100%']
                    ]);
                await ai.send(jid, { quoted: m });
                break;
            }

            case 'code': {
                const lang = args[1] || 'javascript';
                const codeBody = args.slice(2).join(' ') || `const dinomd = require('@whiskeysockets/baileys')\nconsole.log('DAFZZ BOT Baileys Online!')`;
                const ai = new AIRich(sock)
                    .setTitle(`▣ Syntax Highlight — ${lang.toUpperCase()}`)
                    .addCode(lang, codeBody);
                await ai.send(jid, { quoted: m });
                break;
            }

            case 'tip': {
                const [tipTitle, tipBody] = query.split('|').map(s => s?.trim());
                const ai = new AIRich(sock)
                    .setTitle(' DAFZZ BOT — Tips & Trik')
                    .addTip(
                        tipTitle || 'Tips Performa Bot',
                        tipBody || 'Gunakan perintah .allmenu untuk melihat seluruh daftar modul dan fitur otomatisasi bot.'
                    );
                await ai.send(jid, { quoted: m });
                break;
            }

            case 'suggest': {
                const ai = new AIRich(sock)
                    .setTitle('⌕ DAFZZ BOT — Rekomendasi Fitur')
                    .addText(`Pencarian fitur cerdas: *"${query || 'Fitur Populer'}"*\n`)
                    .addSuggest([
                        `${p}menu`,
                        `${p}allmenu`,
                        `${p}pingui`,
                        `${p}aiwidget`,
                        `${p}ampreset`
                    ]);
                await ai.send(jid, { quoted: m });
                break;
            }

            case 'widget': {
                const ai = new AIRich(sock)
                    .setTitle('⌬ DAFZZ BOT — Action Widget')
                    .addText('Pusat Navigasi Interaktif:')
                    .addWidget({
                        title: query || 'Menu & Service Actions',
                        actions: [
                            { label: `${p}menu`, id: `${p}menu`, kind: 'OTHER', state: 'PENDING', toast: { label: 'Buka Menu Utama' } },
                            { label: `${p}pingui`, id: `${p}pingui`, kind: 'OTHER', state: 'PENDING', toast: { label: 'Cek Dashboard UI' } }
                        ]
                    });
                await ai.send(jid, { quoted: m });
                break;
            }

            case 'combo':
            default: {
                const ai = new AIRich(sock)
                    .setTitle(' DAFZZ BOT — Full AIRich Suite')
                    .addText('⌁ *DAFZZ BOT Automation PRO* - Kompatibilitas Rich Message penuh:\n')
                    .addTable([
                        ['Layanan', 'Protokol', 'Versi'],
                        ['A2UI Widget', 'Native Flow', 'v1.5.0'],
                        ['AIRich Card', 'Rich Response', 'Latest']
                    ])
                    .addCode('javascript', `const { AIRich } = require('@whiskeysockets/baileys')\nawait new AIRich(sock).send(jid)`)
                    .addTip('Kemudahan Akses', 'Semua fitur modern dapat dijalankan langsung di ruang chat.')
                    .addWidget({
                        title: 'Tindakan Cepat',
                        actions: [
                            { label: `${p}allmenu`, id: `${p}allmenu`, kind: 'OTHER', state: 'PENDING', toast: { label: 'Menampilkan Semua Fitur' } }
                        ]
                    });
                await ai.send(jid, { quoted: m });
                break;
            }
        }
    } catch (e) {
        console.error('[AIRich Error]', e);
        m.reply(`✕ Gagal mengirim pesan AIRich: ${e.message}`);
    }
}

handler.help = ['airich <text|table|code|tip|suggest|widget|combo>'];
handler.tags = ['rich', 'tools'];
handler.command = ['airich'];

export { pluginConfig as config, handler };
export default handler;
