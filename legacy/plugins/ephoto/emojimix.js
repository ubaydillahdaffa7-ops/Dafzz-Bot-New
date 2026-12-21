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


const { Sticker } = require('wa-sticker-formatter');
const axios = require('axios');

function toCodePoint(emoji) {
  return Array.from(emoji)
    .filter(e => e.codePointAt(0) !== 0xfe0f)
    .map(e => e.codePointAt(0).toString(16))
    .join('-');
}

let handler = async (m, { dinomd, text, usedPrefix, command, isCreator, isRegistered, isPremium, checkLimit, addLimit, Reply }) => {
  if (!isRegistered(m.sender) && !isCreator) return Reply(global.mess.verifikasi);
  if (checkLimit(m.sender, isPremium, isCreator)) return Reply(global.mess.limit);
  
  if (!text || !text.includes('+')) {
    return Reply(`◈ *Contoh Penggunaan:*\n.${command} +\n.${command} +`);
  }

  const [l, r] = text.split('+').map(v => v.trim());
  if (!l || !r) {
    return Reply('✕ Kedua emoji harus diisi! Contoh: +');
  }

  addLimit(m.sender, isPremium, isCreator);
  await dinomd.sendMessage(m.chat, { react: { text: "◌", key: m.key } });

  try {
    const code1 = toCodePoint(l);
    const code2 = toCodePoint(r);

    let url = `https://emojik.vercel.app/s/${code1}_${code2}`;
    let res = await axios.get(url, { responseType: 'arraybuffer', timeout: 15000 }).catch(() => null);

    if (!res || res.status !== 200) {
      url = `https://emojik.vercel.app/s/${code2}_${code1}`;
      res = await axios.get(url, { responseType: 'arraybuffer', timeout: 15000 }).catch(() => null);
    }

    if (!res || res.status !== 200) {
      await dinomd.sendMessage(m.chat, { react: { text: "✕", key: m.key } });
      return Reply('✕ Kombinasi emoji ini tidak didukung! Coba kombinasi emoji lain.');
    }

    const imageBuffer = Buffer.from(res.data);
    const sticker = new Sticker(imageBuffer, {
      pack: global.packname || 'DAFZZ BOT',
      author: global.namaOwner || 'DAFZZ BOT',
      type: 'full',
      quality: 80
    });

    const stickerBuffer = await sticker.toBuffer();
    await dinomd.sendMessage(m.chat, { sticker: stickerBuffer }, { quoted: m });
    await dinomd.sendMessage(m.chat, { react: { text: "✓", key: m.key } });

  } catch (e) {
    console.error('[EMOJIMIX ERROR]', e);
    await dinomd.sendMessage(m.chat, { react: { text: "✕", key: m.key } });
    return Reply('✕ Terjadi kesalahan saat membuat stiker emoji mix.');
  }
};

handler.command = ['emojimix'];
handler.help = ["emojimix +"];
handler.tags = ["sticker", "tools"];

module.exports = handler;


export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
