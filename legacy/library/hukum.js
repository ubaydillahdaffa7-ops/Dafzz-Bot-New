/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const fs = require('fs');
const path = require('path');

const hukumPath = path.join(__dirname, 'database', 'hukum.json');

function ensureFile() {
    const dir = path.dirname(hukumPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    if (!fs.existsSync(hukumPath)) fs.writeFileSync(hukumPath, JSON.stringify({}, null, 2));
}

function loadHukum() {
    try {
        ensureFile();
        const raw = fs.readFileSync(hukumPath, 'utf-8');
        const parsed = raw && raw.trim() ? JSON.parse(raw) : {};
        return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
    } catch (e) {
        console.error('[HUKUM] Gagal load database:', e.message);
        return {};
    }
}

function saveHukum(data) {
    try {
        ensureFile();
        fs.writeFileSync(hukumPath, JSON.stringify(data, null, 2));
        return true;
    } catch (e) {
        console.error('[HUKUM] Gagal simpan database:', e.message);
        return false;
    }
}

function isHukum(chatId, jid) {
    if (!chatId || !jid) return false;
    const data = loadHukum();
    return !!(data[chatId] && data[chatId][jid]);
}

function addHukum(chatId, jid, by) {
    const data = loadHukum();
    if (!data[chatId]) data[chatId] = {};
    if (data[chatId][jid]) return { ...data[chatId][jid], already: true };
    const entry = { by: by || 'system', at: Date.now() };
    data[chatId][jid] = entry;

    if (jid.endsWith('@s.whatsapp.net')) {
        const lidVariant = jid.replace('@s.whatsapp.net', '@lid');
        if (!data[chatId][lidVariant]) data[chatId][lidVariant] = { ...entry, variantOf: jid };
    } else if (jid.endsWith('@lid')) {
        const pnVariant = jid.replace('@lid', '@s.whatsapp.net');
        if (!data[chatId][pnVariant]) data[chatId][pnVariant] = { ...entry, variantOf: jid };
    }

    saveHukum(data);
    return { ...entry, already: false };
}

function removeHukum(chatId, jid) {
    const data = loadHukum();
    if (!data[chatId] || !data[chatId][jid]) return false;
    delete data[chatId][jid];
    for (const key of Object.keys(data[chatId])) {
        if (data[chatId][key] && data[chatId][key].variantOf === jid) delete data[chatId][key];
    }
    if (jid.endsWith('@s.whatsapp.net')) delete data[chatId][jid.replace('@s.whatsapp.net', '@lid')];
    if (jid.endsWith('@lid')) delete data[chatId][jid.replace('@lid', '@s.whatsapp.net')];
    if (Object.keys(data[chatId]).length === 0) delete data[chatId];
    saveHukum(data);
    return true;
}

function listHukum(chatId) {
    const data = loadHukum();
    return Object.keys(data[chatId] || {}).filter(jid => !data[chatId][jid].variantOf);
}

function getJidCandidates(m) {
    const list = new Set();
    if (m.sender) list.add(m.sender);
    if (m.key && m.key.participant) list.add(m.key.participant);
    if (m.sender && m.sender.endsWith('@s.whatsapp.net')) list.add(m.sender.replace('@s.whatsapp.net', '@lid'));
    if (m.sender && m.sender.endsWith('@lid')) list.add(m.sender.replace('@lid', '@s.whatsapp.net'));
    try {
        const parts = m.metadata && m.metadata.participants;
        if (Array.isArray(parts)) {
            const p = parts.find(pp => pp.id === m.sender || pp.jid === m.sender || pp.lid === m.sender);
            if (p) {
                if (p.id) list.add(p.id);
                if (p.jid) list.add(p.jid);
                if (p.lid) list.add(p.lid);
            }
        }
    } catch (e) {}
    return [...list];
}

async function guard(dinomd, m) {
    try {
        if (!m || !m.sender) return false;
        if (m.fromMe) return false;
        if (!m.isGroup) return false;

        const kandidatJid = getJidCandidates(m);
        const dihukum = kandidatJid.some(j => isHukum(m.chat, j));
        if (!dihukum) return false;

        try {
            await dinomd.sendMessage(m.chat, {
                delete: {
                    remoteJid: m.chat,
                    fromMe: false,
                    id: m.key.id,
                    participant: m.key.participant || m.sender
                }
            });
        } catch (e) {
            console.log('[HUKUM] Gagal hapus pesan (mungkin bot bukan admin):', e?.message || e);
        }

        return true;
    } catch (e) {
        console.error('[HUKUM GUARD ERROR]', e);
        return false;
    }
}

module.exports = {
    hukumPath,
    loadHukum,
    saveHukum,
    isHukum,
    addHukum,
    removeHukum,
    listHukum,
    guard,
    getJidCandidates
};

let file = require.resolve(__filename);
if (!global.__hukumWatcherSet) {
    global.__hukumWatcherSet = true;
    fs.unwatchFile(file);
    fs.watchFile(file, { interval: 2000 }, () => {
        try {
            delete require.cache[file];
            require(file);
        } catch (_) {}
    });
}
