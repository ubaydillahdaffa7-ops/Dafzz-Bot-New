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

const { loadJadwal } = require('../../lib/autogcHelper');

let handler = async (m, { dinomd, isCreator, text, Reply, example, command }) => {
    if (!m.isGroup) return Reply(global.mess.group);

    let dbCek = loadJadwal();
    let data = dbCek[m.chat] || {};

    let close = data.closeTime || '✕ Belum diatur';
    let open = data.openTime || '✕ Belum diatur';
    let status = m.metadata && m.metadata.announce ? '◉ TERTUTUP' : '○ TERBUKA';

    Reply(`╭─❏ *Jadwal Grup*\n│▣ Tutup : ${close}\n│▣ Buka : ${open}\n│▣ Status : ${status}\n╰──────────❏`);
};

handler.help = ['cekjadwal'];
handler.tags = ['group'];
handler.command = ['cekjadwal'];

module.exports = handler;


export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
