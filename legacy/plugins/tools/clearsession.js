/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
let module = { exports: {} };

let handler = async (m, { isCreator, Reply }) => {
    if (!isCreator) return Reply(global.mess?.owner || 'Fitur ini khusus Owner!');

    const sessionDir = path.resolve(process.cwd(), 'session');
    const sampahDir = path.resolve(process.cwd(), 'library', 'database', 'sampah');
    const tmpDir = path.resolve(process.cwd(), 'tmp');

    let deletedSession = 0;
    let deletedSampah = 0;

    if (fs.existsSync(sessionDir)) {
        try {
            const files = fs.readdirSync(sessionDir);
            for (const file of files) {
                if (file.endsWith('.json') || file.startsWith('creds') || file.startsWith('pre-key') || file.startsWith('session') || file.startsWith('sender-key') || file.startsWith('app-state')) {
                    continue;
                }
                if (file.endsWith('.tmp') || (file.endsWith('.bak') && !file.includes('creds')) || file.endsWith('.old')) {
                    try {
                        fs.unlinkSync(path.join(sessionDir, file));
                        deletedSession++;
                    } catch (_) {}
                }
            }
        } catch (e) {
            console.error('[ClearSession] Error reading session dir:', e);
        }
    }

    if (fs.existsSync(sampahDir)) {
        try {
            const files = fs.readdirSync(sampahDir);
            for (const file of files) {
                if (file === 'A' || file === '.gitkeep') continue;
                try {
                    fs.unlinkSync(path.join(sampahDir, file));
                    deletedSampah++;
                } catch (_) {}
            }
        } catch (_) {}
    }

    if (fs.existsSync(tmpDir)) {
        try {
            const files = fs.readdirSync(tmpDir);
            for (const file of files) {
                if (file === '.gitkeep') continue;
                try {
                    fs.unlinkSync(path.join(tmpDir, file));
                    deletedSampah++;
                } catch (_) {}
            }
        } catch (_) {}
    }

    return Reply(`*Berhasil Membersihkan Cache & Temp ✓*

 *Rincian Pembersihan:*
 ├ ✕ File Temp Session : *${deletedSession}* file
 ├ ☰ File Sampah/Tmp : *${deletedSampah}* file
 └ ◈ Status Kunci Sesi : *AMAN & TERLINDUNGI*

_Kunci enkripsi session WhatsApp dijaga tetap utuh untuk mencegah terjadinya badSession / Bad MAC._`);
};

handler.help = ['clearsession', 'boost', 'clsesi'];
handler.tags = ['tools'];
handler.command = ['boost'];
handler.owner = true;

module.exports = handler;
export default handler;
