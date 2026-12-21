/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const axios = require('axios');
const config = require('../../settings');

const pluginConfig = {
    name: 'ipwho',
    alias: [],
    category: 'tools',
    description: 'Lookup informasi IP address publik',
    usage: '.ipwho <ip>',
    example: '.ipwho 8.8.8.8',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true
};

async function handler(m, { sock, args }) {
    const targetIp = (args[0] || m.text || '').trim();
    if (!targetIp) {
        return m.reply(
            `╭┈┈⬡「 *ɪᴘ ʟᴏᴏᴋᴜᴘ* 」\n` +
            `┃ ✧ Masukkan alamat IP yang ingin dicek\n` +
            `┃ ✧ Contoh: \`${m.prefix}ipwho 8.8.8.8\`\n` +
            `╰┈┈┈┈┈┈┈┈⬡`
        );
    }

    await m.react('◌');

    try {
        const { data } = await axios.get(`http://ip-api.com/json/${encodeURIComponent(targetIp)}?fields=status,message,country,countryCode,region,regionName,city,zip,lat,lon,timezone,isp,org,as,query`, {
            timeout: 10000
        });

        if (data.status !== 'success') {
            await m.react('✕');
            return m.reply(`✕ Gagal lookup IP *${targetIp}*: ${data.message || 'IP tidak valid'}`);
        }

        const card = 
            `╭┈┈⬡「 *ɪᴘ ɪɴғᴏʀᴍᴀᴛɪᴏɴ* 」\n` +
            `┃ ✧ IP: *${data.query}*\n` +
            `┃ ✧ Negara: *${data.country} (${data.countryCode})*\n` +
            `┃ ✧ Wilayah: *${data.regionName} (${data.region})*\n` +
            `┃ ✧ Kota: *${data.city} (${data.zip || '-'})*\n` +
            `┃ ✧ ISP: *${data.isp}*\n` +
            `┃ ✧ Organisasi: *${data.org || '-'}*\n` +
            `┃ ✧ ASN: *${data.as || '-'}*\n` +
            `┃ ✧ Timezone: *${data.timezone}*\n` +
            `┃ ✧ Koordinat: *${data.lat}, ${data.lon}*\n` +
            `╰┈┈┈┈┈┈┈┈⬡`;

        await m.reply(card);
        await m.react('✓');
    } catch (err) {
        await m.react('✕');
        return m.reply(`✕ Error lookup IP: ${err.message}`);
    }
}

module.exports = {
    config: pluginConfig,
    handler
};
