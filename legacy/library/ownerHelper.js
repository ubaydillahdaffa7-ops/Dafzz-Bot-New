/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const OWNER_JSON_PATH = path.join(ROOT_DIR, 'library', 'database', 'owner.json');
const SESSION_DIR = path.join(ROOT_DIR, 'session');

let _ownerJsonCache = { mtimeMs: -1, list: [] };

function normalizeDigits(val) {
    if (!val) return '';
    let raw = String(val).trim();
    if (raw.includes('@')) raw = raw.split('@')[0];
    if (raw.includes(':')) raw = raw.split(':')[0];
    let digits = raw.replace(/[^0-9]/g, '');
    if (digits.startsWith('08') && digits.length >= 9) {
        digits = '62' + digits.slice(1);
    }
    return digits;
}

function parseOwnerEntries(input) {
    const out = [];
    const items = Array.isArray(input) ? input : [input];
    for (const item of items) {
        if (!item) continue;
        if (Array.isArray(item)) {
            out.push(...parseOwnerEntries(item));
            continue;
        }
        const parts = String(item).split(/[\s,;]+/).filter(Boolean);
        for (const part of parts) {
            const d = normalizeDigits(part);
            if (d && d.length >= 6) out.push(d);
        }
    }
    return [...new Set(out)];
}

function getSettingsOwners() {
    return parseOwnerEntries([global.owner, global.owners]);
}

function getDbOwners() {
    try {
        if (!fs.existsSync(OWNER_JSON_PATH)) return [];
        const stat = fs.statSync(OWNER_JSON_PATH);
        if (_ownerJsonCache.mtimeMs === stat.mtimeMs) {
            return _ownerJsonCache.list;
        }
        const raw = JSON.parse(fs.readFileSync(OWNER_JSON_PATH, 'utf8'));
        const list = Array.isArray(raw)
            ? raw.map(v => normalizeDigits(typeof v === 'object' ? (v?.jid || v?.number || v?.id) : v)).filter(d => d.length >= 6)
            : [];
        _ownerJsonCache = { mtimeMs: stat.mtimeMs, list: [...new Set(list)] };
        return _ownerJsonCache.list;
    } catch (_) {
        return _ownerJsonCache.list || [];
    }
}

function invalidateOwnerCache() {
    _ownerJsonCache = { mtimeMs: -1, list: [] };
    try {
        if (typeof global.__invalidateJsonCache === 'function') {
            global.__invalidateJsonCache('./library/database/owner.json');
            global.__invalidateJsonCache(OWNER_JSON_PATH);
        }
    } catch (_) {}
}

function getAllOwnerNumbers({ botNumber = '', includeBot = true } = {}) {
    const set = new Set([
        ...getSettingsOwners(),
        ...getDbOwners(),
        ...parseOwnerEntries(global.db?.owners)
    ]);
    if (includeBot) {
        const botDigits = normalizeDigits(
            botNumber || global.botNumber || global.socket?.user?.id || global.dinomd?.user?.id || ''
        );
        if (botDigits && botDigits.length >= 6) set.add(botDigits);
    }
    return [...set];
}

function getAllOwnerJids(opts = {}) {
    return getAllOwnerNumbers(opts).map(num => `${num}@s.whatsapp.net`);
}

function resolveLidDigits(lidOrJid) {
    if (!lidOrJid) return '';
    const raw = String(lidOrJid).trim();
    const bare = raw.split('@')[0].split(':')[0];
    if (!bare) return '';

    const mapped = global.__lidPnMap?.get?.(raw)
        || global.__lidPnMap?.get?.(`${bare}@lid`)
        || global.__lidPnMap?.get?.(bare);
    if (mapped) {
        const d = normalizeDigits(mapped);
        if (d) return d;
    }

    try {
        const revPath = path.join(SESSION_DIR, `lid-mapping-${bare}_reverse.json`);
        if (fs.existsSync(revPath)) {
            const pn = JSON.parse(fs.readFileSync(revPath, 'utf8'));
            const d = normalizeDigits(pn);
            if (d) {
                if (global.__lidPnMap) {
                    global.__lidPnMap.set(`${bare}@lid`, `${d}@s.whatsapp.net`);
                    global.__lidPnMap.set(bare, `${d}@s.whatsapp.net`);
                }
                return d;
            }
        }
    } catch (_) {}

    try {
        const knownOwners = new Set([
            ...getSettingsOwners(),
            ...getDbOwners(),
            ...parseOwnerEntries(global.db?.owners)
        ]);
        for (const ownerNum of knownOwners) {
            const fwdPath = path.join(SESSION_DIR, `lid-mapping-${ownerNum}.json`);
            if (fs.existsSync(fwdPath)) {
                const mappedLid = normalizeDigits(JSON.parse(fs.readFileSync(fwdPath, 'utf8')));
                if (mappedLid && mappedLid === bare) {
                    if (global.__lidPnMap) {
                        global.__lidPnMap.set(`${bare}@lid`, `${ownerNum}@s.whatsapp.net`);
                        global.__lidPnMap.set(bare, `${ownerNum}@s.whatsapp.net`);
                    }
                    return ownerNum;
                }
            }
        }
    } catch (_) {}

    return '';
}

function collectSenderDigits(senderOrMsg, extraSenderPn = '') {
    const candidates = new Set();
    const pushJid = (val) => {
        if (!val) return;
        const s = String(val).trim();
        const d = normalizeDigits(s);
        if (d) candidates.add(d);
        if (s.endsWith('@lid') || (d && d.length >= 13)) {
            const lidPn = resolveLidDigits(s);
            if (lidPn) candidates.add(lidPn);
        }
    };

    if (typeof senderOrMsg === 'string') {
        pushJid(senderOrMsg);
    } else if (senderOrMsg && typeof senderOrMsg === 'object') {
        pushJid(senderOrMsg.sender);
        pushJid(senderOrMsg.senderPn);
        pushJid(senderOrMsg.senderRaw);
        pushJid(senderOrMsg.senderLid);
        pushJid(senderOrMsg.chatPn);
        pushJid(senderOrMsg.participant);
        pushJid(senderOrMsg.key?.participant);
        pushJid(senderOrMsg.key?.participantAlt);
        pushJid(senderOrMsg.key?.participantPn);
        pushJid(senderOrMsg.key?.senderPn);
        if (!senderOrMsg.isGroup) {
            pushJid(senderOrMsg.chat || senderOrMsg.key?.remoteJid);
            pushJid(senderOrMsg.key?.remoteJidAlt);
        }
    }
    if (extraSenderPn) pushJid(extraSenderPn);
    return [...candidates];
}

function isOwnerCheck(senderOrMsg, opts = {}) {
    if (!senderOrMsg) return false;

    if (typeof senderOrMsg === 'object') {
        if (senderOrMsg.fromMe || senderOrMsg.key?.fromMe) return true;
        if (senderOrMsg.isDeveloper) return true;
    }

    const ownerNumbers = new Set(getAllOwnerNumbers({
        botNumber: opts.botNumber || '',
        includeBot: opts.includeBot !== false
    }));
    const lidOwners = new Set(
        (Array.isArray(global.lidowners) ? global.lidowners : [])
            .map(v => normalizeDigits(v))
            .filter(Boolean)
    );

    const senderCandidates = collectSenderDigits(senderOrMsg, opts.senderPn || '');
    for (const cand of senderCandidates) {
        if (ownerNumbers.has(cand) || lidOwners.has(cand)) return true;
    }
    return false;
}

function isPrimarySettingsOwner(senderOrMsg, opts = {}) {
    if (!senderOrMsg) return false;
    if (typeof senderOrMsg === 'object' && (senderOrMsg.fromMe || senderOrMsg.key?.fromMe)) {
        return true;
    }
    const primarySet = new Set(getSettingsOwners());
    const senderCandidates = collectSenderDigits(senderOrMsg, opts.senderPn || '');
    return senderCandidates.some(cand => primarySet.has(cand));
}

function resolveTargetOwnerJids(m, text = '') {
    const jids = new Set();
    const resolveSingleJid = (rawId) => {
        if (!rawId) return null;
        let id = String(rawId).trim();
        if (id.includes(':')) id = id.replace(/:.*@/, '@');
        if (id.endsWith('@lid')) {
            if (m?.metadata?.participants && Array.isArray(m.metadata.participants)) {
                const part = m.metadata.participants.find(x => x.lid === id || x.id === id);
                const candidate = part?.jid || part?.phoneNumber || part?.pn || '';
                const d = normalizeDigits(candidate);
                if (d && d.length >= 6) return `${d}@s.whatsapp.net`;
            }
            const lidDigits = resolveLidDigits(id);
            if (lidDigits && lidDigits.length >= 6) return `${lidDigits}@s.whatsapp.net`;
            return null;
        }
        const d = normalizeDigits(id);
        return d && d.length >= 6 ? `${d}@s.whatsapp.net` : null;
    };

    if (Array.isArray(m?.mentionedJid) && m.mentionedJid.length > 0) {
        for (const id of m.mentionedJid) {
            const resolved = resolveSingleJid(id);
            if (resolved) jids.add(resolved);
        }
    } else if (text && String(text).trim()) {
        for (const token of String(text).trim().split(/[\s,;]+/)) {
            const d = normalizeDigits(token);
            if (d && d.length >= 6) jids.add(`${d}@s.whatsapp.net`);
        }
    } else if (m?.quoted) {
        const quotedSender = m.quoted.senderPn || m.quoted.sender || m.quoted.participant || m.quoted.key?.participant;
        const resolved = resolveSingleJid(quotedSender);
        if (resolved) jids.add(resolved);
    }

    return [...jids];
}

module.exports = {
    OWNER_JSON_PATH,
    normalizeDigits,
    parseOwnerEntries,
    getSettingsOwners,
    getDbOwners,
    invalidateOwnerCache,
    getAllOwnerNumbers,
    getAllOwnerJids,
    resolveLidDigits,
    collectSenderDigits,
    isOwnerCheck,
    isPrimarySettingsOwner,
    resolveTargetOwnerJids
};
