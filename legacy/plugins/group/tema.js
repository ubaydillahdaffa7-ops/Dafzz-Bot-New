/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import { applyGroupTheme, COLOR_PRESETS } from '../../library/groupTheme.js';

let handler = async (m, ctx) => {
    const { sock, text = '', command, prefix = '.', isOwner, reply } = ctx || {};
    const client = sock || global.conn;

    if (!m.isGroup) {
        return reply(global.mess?.group || '✕ Perintah ini hanya bisa digunakan di dalam grup!');
    }

    if (!m.isAdmin && !isOwner) {
        return reply(global.mess?.admin || '✕ Fitur ini khusus untuk Admin Grup atau Owner Bot!');
    }

    if (!m.isBotAdmin && typeof m.refreshAdminStatus === 'function') {
        await m.refreshAdminStatus();
    }
    if (!m.isBotAdmin) {
        return reply(global.mess?.botAdmin || '✕ Bot harus menjadi Admin Grup untuk mengubah tema grup!');
    }

    const isReset = /^(temareset|resettema|cleartheme|hapustema)$/i.test(command) || /^(reset|hapus|clear|default)$/i.test(text.trim());
    const senderNum = String(m.sender || m.key?.participant || '').split('@')[0].split(':')[0];

    if (!isReset && !text.trim() && !m.quoted && !m.message?.imageMessage && !m.message?.documentMessage) {
        const presetsList = Object.keys(COLOR_PRESETS).join(', ');
        return reply(
`╭─❏ *PANDUAN TEMA GRUP*
│▣ *Fitur:* Ubah tema & wallpaper grup otomatis untuk semua anggota
│
│▣ *Cara Penggunaan:*
│ • *Preset Warna:* ${prefix}tema <warna>
│ _Contoh: ${prefix}tema pink atau ${prefix}tema biru_
│ • *Kode Hex:* ${prefix}tema #ff69b4
│ • *Wallpaper Foto:* Reply foto/gambar dengan *${prefix}tema*
│ • *Reset Tema:* *${prefix}temareset* atau *${prefix}tema reset*
│
│▣ *Pilihan Warna:*
│ • _${presetsList}_
│
│▣ *Catatan:* Khusus Admin Grup atau Owner Bot
╰──────────❏`
        );
    }

    await client.sendMessage(m.chat, { react: { text: '◌', key: m.key } }).catch(() => {});

    try {
        const result = await applyGroupTheme(client, m, {
            isReset,
            query: text
        });

        if (result.showGuide) {
            const presetsList = Object.keys(COLOR_PRESETS).join(', ');
            return reply(
`╭─❏ *PANDUAN TEMA GRUP*
│▣ *Fitur:* Ubah tema & wallpaper grup otomatis untuk semua anggota
│
│▣ *Cara Penggunaan:*
│ • *Preset Warna:* ${prefix}tema <warna>
│ • *Kode Hex:* ${prefix}tema #ff69b4
│ • *Wallpaper Foto:* Reply foto/gambar dengan *${prefix}tema*
│ • *Reset Tema:* *${prefix}temareset* atau *${prefix}tema reset*
│
│▣ *Pilihan Warna:*
│ • _${presetsList}_
╰──────────❏`
            );
        }

        await client.sendMessage(m.chat, { react: { text: '✓', key: m.key } }).catch(() => {});

        if (result.isReset) {
            return reply(
`╭─❏ *SUKSES RESET TEMA GRUP*
│▣ *Grup:* ${result.groupName}
│▣ *Admin:* @${senderNum}
│▣ *Status:* Tema & wallpaper dikembalikan ke bawaan WhatsApp
│▣ *Info:* Berlaku otomatis untuk semua anggota grup
╰──────────❏`,
                [m.sender]
            );
        } else {
            return reply(
`╭─❏ *SUKSES GANTI TEMA GRUP*
│▣ *Grup:* ${result.groupName}
│▣ *Admin:* @${senderNum}
│▣ *Tipe Tema:* ${result.mode}
│▣ *Sinkronisasi:* Otomatis di seluruh anggota grup
╰──────────❏`,
                [m.sender]
            );
        }
    } catch (err) {
        await client.sendMessage(m.chat, { react: { text: '✕', key: m.key } }).catch(() => {});
        return reply(
`╭─❏ *GAGAL UBAH TEMA GRUP*
│▣ *Alasan:* ${err.message || 'Terjadi kesalahan saat memproses tema grup.'}
╰──────────❏`
        );
    }
};

handler.command = ['tema', 'resettema'];
handler.tags = ['group'];
handler.group = true;
handler.admin = true;

export default handler;
