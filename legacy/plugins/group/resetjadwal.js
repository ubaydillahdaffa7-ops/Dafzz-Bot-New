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

const { loadJadwal, saveJadwal } = require('../../lib/autogcHelper');

let handler = async (m, { dinomd, isCreator, text, Reply, example, command }) => {
    if (!m.isGroup) return Reply(global.mess.group);
    if (!m.isAdmin && !isCreator) return Reply(global.mess.admin);

    let dbReset = loadJadwal();
    if (!dbReset[m.chat]) return Reply('✕ Tidak ada jadwal untuk grup ini');

    delete dbReset[m.chat];
    saveJadwal(dbReset);
    Reply(global.mess.done || '✓ Berhasil mereset jadwal grup.');
};

handler.help = ['resetjadwal'];
handler.tags = ['group'];
handler.command = ['resetjadwal'];

module.exports = handler;


export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
