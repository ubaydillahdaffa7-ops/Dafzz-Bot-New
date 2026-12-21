/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const pluginConfig = {
    name: 'carbon',
    alias: [],
    category: 'tools',
    description: 'Membuat gambar kode dengan tampilan carbon style',
    usage: '.carbon <kode>',
    example: '.carbon console.log("Hello World")',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 10,
    energi: 1,
    isEnabled: true
};

const { generateCarbon } = require('../../src/lib/carbon');

async function handler(m, { sock }) {
    const text = m.text || m.quoted?.text;
    
    if (!text) {
        return m.reply(
            `╭┈┈⬡「 *ᴄᴀʀʙᴏɴ ᴄᴏᴅᴇ* 」\n` +
            `┃ ✧ Gunakan: \`${m.prefix}carbon <kode>\`\n` +
            `┃ ✧ Atau balas pesan teks kode\n` +
            `┃ ✧ Contoh: \`${m.prefix}carbon console.log("Hello")\`\n` +
            `╰┈┈┈┈┈┈┈┈⬡`
        );
    }
    
    await m.react('◌');
    
    try {
        const buffer = await generateCarbon(text);
        
        await sock.sendMessage(m.chat, {
            image: buffer,
            caption: `╭┈┈⬡「 *ᴄᴀʀʙᴏɴ ᴄᴏᴅᴇ* 」\n┃ ✧ By: *${m.pushName || 'User'}*\n╰┈┈┈┈┈┈┈┈⬡`
        }, { quoted: m });
        
        await m.react('✓');
    } catch (err) {
        await m.react('✕');
        return m.reply(`✕ Gagal generate carbon code: ${err.message}`);
    }
}

module.exports = {
    config: pluginConfig,
    handler
};
