/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const pluginConfig = {
  name: 'hitungwrmlbb',
  alias: [],
  category: 'tools',
  description: 'Hitung kebutuhan win tanpa lose untuk mencapai target win rate di Mobile Legends.',
  usage: '.hitungwrmlbb <total_match> <wr_sekarang> <wr_target>',
  example: '.hitungwrmlbb 4242 22 88',
  cooldown: 5,
  energi: 1,
  isEnabled: true,
};

function calculateWR(total, currentWR, targetWR) {
  const t = parseInt(total);
  const c = parseFloat(currentWR);
  const w = parseFloat(targetWR);

  if (w <= c) return { possible: true, needed: 0, text: 'Target Win Rate sudah tercapai atau lebih rendah dari saat ini!' };
  if (w >= 100) return { possible: false, needed: 0, text: 'Target 100% mustahil dicapai jika sudah pernah kalah!' };

  const needed = Math.ceil((t * (w - c)) / (100 - w));
  return {
    possible: true,
    needed: Math.max(0, needed),
    estimatedTotal: t + Math.max(0, needed)
  };
}

async function handler(m, { sock, args }) {
  if (args.length < 3) {
    return m.reply(
      `╭┈┈⬡「 *ᴍʟʙʙ ᴡɪɴʀᴀᴛᴇ ᴄᴀʟᴄ* 」\n` +
      `┃ ✧ Format:\n` +
      `┃ \`${m.prefix}hitungwrmlbb <match> <wr_skrg> <wr_target>\`\n` +
      `┃ ✧ Contoh:\n` +
      `┃ \`${m.prefix}hitungwrmlbb 500 52 65\`\n` +
      `╰┈┈┈┈┈┈┈┈⬡`
    );
  }

  const [totalMatch, wrNow, wrTarget] = args;

  if (isNaN(totalMatch) || isNaN(wrNow) || isNaN(wrTarget)) {
    return m.reply('✕ Angka tidak valid. Masukkan angka bulat/desimal tanpa simbol %.\nContoh: `.hitungwrmlbb 500 52 65`');
  }

  const t = parseInt(totalMatch);
  const c = parseFloat(wrNow);
  const w = parseFloat(wrTarget);

  if (t <= 0 || c < 0 || c > 100 || w <= 0 || w > 100) {
    return m.reply('✕ Nilai tidak masuk akal. Match harus > 0 dan Win Rate berada di rentang 0 - 100%.');
  }

  await m.react('◌');

  try {
    const res = calculateWR(t, c, w);
    let hasilText = '';

    if (!res.possible) {
      hasilText = `┃ ▲ ${res.text}`;
    } else if (res.needed === 0) {
      hasilText = `┃ ✦ Target win rate ${w}% sudah tercapai!`;
    } else {
      hasilText = 
        `┃ ✧ Butuh: *${res.needed} Win Beruntun*\n` +
        `┃ ✧ Estimasi Total Match: *${res.estimatedTotal} Match*`;
    }

    const card = 
      `╭┈┈⬡「 *ᴍʟʙʙ ᴡɪɴʀᴀᴛᴇ ᴄᴀʟᴄ* 」\n` +
      `┃ ✧ Total Match: *${t}*\n` +
      `┃ ✧ WR Saat Ini: *${c}%*\n` +
      `┃ ✧ WR Target: *${w}%*\n` +
      `┃ ┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈\n` +
      hasilText + `\n` +
      `╰┈┈┈┈┈┈┈┈⬡`;

    await m.reply(card);
    await m.react('✓');
  } catch (error) {
    console.error('[WR MLBB Error]', error);
    await m.react('✕');
    m.reply('✕ Terjadi kesalahan saat menghitung Win Rate.');
  }
}

module.exports = { config: pluginConfig, handler };
