/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const pluginConfig = {
    name: 'calc',
    alias: [],
    category: 'tools',
    description: 'Menghitung operasi matematika',
    usage: '.calc <perhitungan>',
    example: '.calc 2+2*5',
    cooldown: 3,
    energi: 0,
    isEnabled: true
};

function safeEval(expr) {
    if (!/^[0-9+\-*/().%\s^]+$/.test(expr)) {
        throw new Error('Karakter tidak valid! Hanya diperbolehkan angka dan operator matematika (+ - * / % ^ ()).');
    }
    const sanitized = expr.replace(/\^/g, '**');
    return Function(`"use strict"; return (${sanitized})`)();
}

async function handler(m, { args }) {
    let input = args.join(' ').trim();
    if (!input && m.quoted?.text) input = m.quoted.text.trim();

    if (!input) {
        return m.reply(
            `╭┈┈⬡「 *ᴋᴀʟᴋᴜʟᴀᴛᴏʀ* 」\n` +
            `┃ ✧ Masukkan rumus matematika\n` +
            `┃ ✧ Contoh:\n` +
            `┃ \`${m.prefix}calc 25 * 4 + 10\`\n` +
            `┃ \`${m.prefix}calc (100 - 25) / 5\`\n` +
            `╰┈┈┈┈┈┈┈┈⬡`
        );
    }

    try {
        const res = safeEval(input);
        if (typeof res !== 'number' || isNaN(res) || !isFinite(res)) {
            return m.reply('✕ Hasil perhitungan tidak valid (bukan angka terhingga).');
        }

        const card = 
            `╭┈┈⬡「 *ᴋᴀʟᴋᴜʟᴀᴛᴏʀ* 」\n` +
            `┃ ✧ Soal: *${input}*\n` +
            `┃ ✧ Hasil: *${res.toLocaleString('id-ID')}*\n` +
            `╰┈┈┈┈┈┈┈┈⬡`;

        await m.reply(card);
    } catch (e) {
        return m.reply(`✕ Error: ${e.message}`);
    }
}

module.exports = {
    config: pluginConfig,
    handler
};
