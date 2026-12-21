/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const axios = require('axios');

const pluginConfig = {
    name: 'txt2qr',
    alias: [],
    category: 'tools',
    description: 'Generate QR code dari teks atau link URL',
    usage: '.txt2qr <text>',
    example: '.txt2qr https://google.com',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true
};

async function handler(m, { sock, args }) {
    const text = (args.join(' ') || m.quoted?.text || '').trim();
    if (!text) {
        return m.reply(
            `╭┈┈⬡「 *ǫʀ ᴄᴏᴅᴇ ɢᴇɴᴇʀᴀᴛᴏʀ* 」\n` +
            `┃ ✧ Masukkan teks atau link URL\n` +
            `┃ ✧ Contoh: \`${m.prefix}txt2qr https://google.com\`\n` +
            `╰┈┈┈┈┈┈┈┈⬡`
        );
    }

    await m.react('◌');

    try {
        const url = `https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(text)}`;
        const { data: buffer } = await axios.get(url, { responseType: 'arraybuffer', timeout: 15000 });

        await sock.sendMessage(m.chat, {
            image: Buffer.from(buffer),
            caption: `╭┈┈⬡「 *ǫʀ ᴄᴏᴅᴇ* 」\n┃ ✧ Isi: *${text.length > 80 ? text.slice(0, 80) + '...' : text}*\n╰┈┈┈┈┈┈┈┈⬡`
        }, { quoted: m });

        await m.react('✓');
    } catch (err) {
        await m.react('✕');
        return m.reply(`✕ Gagal generate QR Code: ${err.message}`);
    }
}

module.exports = {
    config: pluginConfig,
    handler
};
