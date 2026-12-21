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

const fs = require('fs');
const path = require('path');

let handler = async (m, { dinomd, command, isCreator, Reply }) => {
  if (!isRegistered(m.sender) && !isCreator)
    return Reply(global.mess.verifikasi);
  if (checkLimit(m.sender, global.isPrem(m.sender), isCreator))
    return Reply(global.mess.limit);

  addLimit(m.sender, global.isPrem(m.sender), isCreator);
  await dinomd.sendMessage(m.chat, { react: { text: "◌", key: m.key } });

  try {
      const filePath = path.join(__dirname, '../../data/random_image/quotenime.json');
      if (!fs.existsSync(filePath)) throw new Error('Database not found');
      
      const urls = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      const randomUrl = urls[Math.floor(Math.random() * urls.length)];

      await dinomd.sendMessage(m.chat, {
          image: { url: randomUrl },
          caption: "▣ Random Quotenime"
      }, { quoted: m });

      await dinomd.sendMessage(m.chat, { react: { text: "✓", key: m.key } });
  } catch (e) {
      console.error(e);
      await dinomd.sendMessage(m.chat, { react: { text: "✕", key: m.key } });
      Reply("✕ Gagal mengambil gambar.");
  }
}

handler.command = ["randomquotenime"]
module.exports = handler;


export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
