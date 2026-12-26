/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = fileURLToPath(new URL('.', import.meta.url));
let module = { exports: {} };
let exports = module.exports;

const fetch = require('node-fetch');

const zodiacSigns = new Set([
  'aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo',
  'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'
]);

let handler = async (m, { dinomd, text, command, isCreator, Reply }) => {
  if (!isRegistered(m.sender) && !isCreator)
    return Reply(global.mess.verifikasi);

  if (checkLimit(m.sender, global.isPrem(m.sender), isCreator))
    return Reply(global.mess.limit);

  if (!text) return Reply(`✕ Contoh penggunaan:\n\n*.${command} pisces*\n\nZodiak tersedia: Aries, Taurus, Gemini, Cancer, Leo, Virgo, Libra, Scorpio, Sagittarius, Capricorn, Aquarius, Pisces.`);

  const sign = text.trim().toLowerCase();
  if (!zodiacSigns.has(sign))
    return Reply('✕ Nama zodiak tidak valid. Gunakan salah satu dari 12 zodiak yang tersedia.');

  addLimit(m.sender, global.isPrem(m.sender), isCreator);
  await Reply('◌ Sedang membaca ramalan zodiak lu...');

  try {
    const url = `https://freehoroscopeapi.com/api/v1/get-horoscope/daily?sign=${encodeURIComponent(sign)}`;
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      timeout: 12000
    });

    if (!res.ok)
      throw new Error(`FreeHoroscopeAPI HTTP ${res.status}`);

    const payload = await res.json();
    const reading = payload?.data;

    if (
      !reading ||
      typeof reading.horoscope !== 'string' ||
      !reading.horoscope.trim() ||
      typeof reading.sign !== 'string'
    ) {
      throw new Error('Format respons FreeHoroscopeAPI tidak sesuai');
    }

    const hasil =
` *ZODIAK ${reading.sign.toUpperCase()}*

✦ *Tanggal:* ${reading.date || '-'}
◈ *Periode:* Harian

${reading.horoscope.trim()}

_{Powered by FreeHoroscopeAPI}_\nhttps://freehoroscopeapi.com`;

    await dinomd.sendMessage(m.chat, {
      image: { url: global.image.menu },
      caption: hasil
    }, { quoted: m });

  } catch (e) {
    console.error('[ZODIAK_API]', e);
    return Reply('✕ Gagal mengambil ramalan zodiak. Server API mungkin sedang bermasalah, coba lagi nanti.');
  }
};

handler.command = ['zodiak'];

module.exports = handler;

export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
