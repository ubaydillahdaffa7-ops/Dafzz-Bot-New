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


const { loadJPM, setRunning } = require('../../library/jpm')
const { startJPMScheduler } = require('../../library/jpmScheduler')

let handler = async (m, { dinomd, isCreator, Reply, prefix }) => {
    if (!isCreator) return Reply('✕ Fitur ini khusus untuk Owner Bot!')

    startJPMScheduler(dinomd)

    const pfx = prefix || '.'
    const db = loadJPM()

    if (!db.enabled) return Reply(`✕ Auto JPM belum diaktifkan!\n\nAktifkan dulu dengan: ${pfx}autojpm on`)
    if (!db.jobs || db.jobs.length === 0) return Reply(`✕ Belum ada pesan!\n\nTambahkan dengan: ${pfx}addjpm <pesan>`)

    setRunning(true)
    return Reply('▸ Auto JPM dilanjutkan. Jadwal pesan akan berjalan kembali secara otomatis.')
}

handler.command = ['startjpm']
handler.owner = true

module.exports = handler


export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
