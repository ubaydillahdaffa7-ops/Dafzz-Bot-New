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


let handler = async (m, { text, command, Reply, example }) => {
    if (!text) return Reply(example("text awal|test readmore"));

    let parts = text.split('|');
    let left = parts[0].trim();
    let right = parts.slice(1).join('|').trim();

    if (!right) return Reply("✕ Format salah! Gunakan: `teks awal|teks selengkapnya`\n\n*Contoh:*\n.readmore Halo|Ini teks tersembunyi");

    const readmoreChar = '\u200e'.repeat(4000);
    const result = `${left}${readmoreChar}\n${right}`;

    await Reply(result);
}

handler.command = ['readmore']
handler.help = ['readmore text awal|text selengkapnya']
handler.tags = ['tools']

module.exports = handler;


export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
