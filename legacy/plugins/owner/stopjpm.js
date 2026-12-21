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

    if (!db.jobs || db.jobs.length === 0) return Reply('✕ Belum ada jadwal Auto JPM yang berjalan.')

    setRunning(false)
    return Reply(` Auto JPM dijeda. Jadwal pesan berhenti sementara.\n\nGunakan *${pfx}startjpm* atau *${pfx}autojpm start* untuk melanjutkan.`)
}

handler.command = ['stopjpm']
handler.owner = true

module.exports = handler


export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
