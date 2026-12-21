/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const sharp = require('sharp');

const pluginConfig = {
    name: 'toimg',
    alias: [],
    category: 'tools',
    description: 'Mengubah sticker menjadi gambar',
    usage: '.toimg (reply/caption sticker)',
    example: '.toimg',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true
};

async function handler(m, { sock }) {
    let mediaSource = null;
    let downloadFn = null;
    const selfIsSticker = m.isSticker || m.type === 'stickerMessage' || m.message?.stickerMessage;
    const quotedIsSticker = m.quoted && (
        m.quoted.isSticker || 
        m.quoted.type === 'stickerMessage' || 
        m.quoted.mtype === 'stickerMessage' ||
        m.quoted.message?.stickerMessage
    );
    
    if (selfIsSticker) {
        mediaSource = 'self';
        downloadFn = m.download;
    } else if (quotedIsSticker) {
        mediaSource = 'quoted';
        downloadFn = m.quoted.download;
    }
    
    if (!mediaSource) {
        return m.reply(
            `╭┈┈⬡「 *sᴛɪᴄᴋᴇʀ ᴛᴏ ɪᴍᴀɢᴇ* 」\n` +
            `┃ ✧ Reply sticker dengan \`${m.prefix}toimg\`\n` +
            `┃ ✧ Atau kirim sticker + caption \`${m.prefix}toimg\`\n` +
            `╰┈┈┈┈┈┈┈┈⬡`
        );
    }

    const stickerMsg = mediaSource === 'self' 
        ? m.message?.stickerMessage 
        : m.quoted?.message?.stickerMessage;
    const isAnimated = stickerMsg?.isAnimated;

    if (isAnimated) {
        return m.reply(
            `╭┈┈⬡「 *sᴛɪᴄᴋᴇʀ ᴀɴɪᴍᴀsɪ* 」\n` +
            `┃ ▲ Sticker ini bergerak (GIF/Animasi).\n` +
            `┃ Gunakan \`${m.prefix}tovideo\` untuk mengubahnya.\n` +
            `╰┈┈┈┈┈┈┈┈⬡`
        );
    }

    await m.react('◌');

    try {
        const rawBuffer = await downloadFn();

        if (!rawBuffer || rawBuffer.length < 100) {
            await m.react('✕');
            return m.reply('✕ Tidak dapat mengunduh sticker atau sticker korup.');
        }

        const pngBuffer = await sharp(rawBuffer).png().toBuffer();

        await sock.sendMessage(m.chat, {
            image: pngBuffer,
            caption: `╭┈┈⬡「 *sᴛɪᴄᴋᴇʀ ᴛᴏ ɪᴍᴀɢᴇ* 」\n┃ ✧ Berhasil diubah menjadi gambar!\n╰┈┈┈┈┈┈┈┈⬡`
        }, { quoted: m });

        await m.react('✓');
    } catch (error) {
        await m.react('✕');
        return m.reply(`✕ Gagal konversi sticker ke gambar: ${error.message}`);
    }
}

module.exports = {
    config: pluginConfig,
    handler
};
