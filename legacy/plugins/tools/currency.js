/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const axios = require('axios');

const pluginConfig = {
    name: 'currency',
    alias: [],
    category: 'tools',
    description: 'Konversi mata uang real-time (Forex)',
    usage: '.currency <jumlah> <dari> <ke>',
    example: '.currency 100 USD IDR',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true
};

function formatNumber(n) {
    if (n === null || n === undefined || isNaN(n)) return '-';
    const num = Number(n);
    if (Math.abs(num) >= 1) {
        return num.toLocaleString('id-ID', { maximumFractionDigits: 2 });
    }
    return num.toLocaleString('id-ID', { maximumFractionDigits: 6 });
}

async function handler(m, { args }) {
    if (!args || args.length === 0) {
        return m.reply(
            `╭┈┈⬡「 *ᴋᴜʀs ᴍᴀᴛᴀ ᴜᴀɴɢ* 」\n` +
            `┃ ✧ Format:\n` +
            `┃ \`${m.prefix}currency <jumlah> <dari> <ke>\`\n` +
            `┃ \`${m.prefix}currency <dari> <ke>\`\n` +
            `┃ ✧ Contoh:\n` +
            `┃ \`${m.prefix}currency 100 USD IDR\`\n` +
            `┃ \`${m.prefix}currency USD IDR\`\n` +
            `┃ \`${m.prefix}currency 50000 IDR USD\`\n` +
            `╰┈┈┈┈┈┈┈┈⬡`
        );
    }

    let amount = 1;
    let from = 'USD';
    let to = 'IDR';

    if (args.length >= 3) {
        amount = parseFloat(args[0].replace(/,/g, ''));
        from = args[1].toUpperCase();
        to = args[2].toUpperCase();
    } else if (args.length === 2) {
        if (!isNaN(args[0])) {
            amount = parseFloat(args[0]);
            to = args[1].toUpperCase();
            from = 'USD';
        } else {
            amount = 1;
            from = args[0].toUpperCase();
            to = args[1].toUpperCase();
        }
    } else if (args.length === 1) {
        from = args[0].toUpperCase();
        to = 'IDR';
    }

    if (isNaN(amount) || amount <= 0) {
        return m.reply('✕ Jumlah nominal harus berupa angka lebih dari 0.');
    }

    await m.react('◌');

    try {
        const { data } = await axios.get(`https://api.exchangerate-api.com/v4/latest/${encodeURIComponent(from)}`, {
            timeout: 10000
        });

        if (!data || !data.rates) {
            await m.react('✕');
            return m.reply(`✕ Mata uang *${from}* tidak ditemukan.`);
        }

        const rate = data.rates[to];
        if (!rate) {
            await m.react('✕');
            return m.reply(`✕ Mata uang target *${to}* tidak ditemukan.`);
        }

        const result = amount * rate;
        const card = 
            `╭┈┈⬡「 *ᴋᴜʀs ᴍᴀᴛᴀ ᴜᴀɴɢ* 」\n` +
            `┃ ✧ Nominal: *${formatNumber(amount)} ${from}*\n` +
            `┃ ✧ Hasil: *${formatNumber(result)} ${to}*\n` +
            `┃ ✧ Kurs 1 ${from}: *${formatNumber(rate)} ${to}*\n` +
            `┃ ✧ Update: *${data.date || '-'}*\n` +
            `╰┈┈┈┈┈┈┈┈⬡`;

        await m.reply(card);
        await m.react('✓');
    } catch (err) {
        await m.react('✕');
        return m.reply(`✕ Gagal konversi kurs: ${err.message}`);
    }
}

module.exports = {
    config: pluginConfig,
    handler
};
