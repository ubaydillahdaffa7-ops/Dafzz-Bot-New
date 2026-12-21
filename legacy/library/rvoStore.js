/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const baileys = require('@whiskeysockets/baileys');
const {
    proto,
    extractMessageContent,
    normalizeMessageContent,
    downloadContentFromMessage,
    downloadMediaMessage
} = baileys;

const STORE_LIMIT = 3000;
const RECENT_LIMIT = 400;
const VIEW_ONCE_KEYS = new Set([
    'viewOnceMessage',
    'viewOnceMessageV2',
    'viewOnceMessageV2Extension'
]);
const CONTAINER_KEYS = new Set([
    'ephemeralMessage',
    'documentWithCaptionMessage',
    'deviceSentMessage',
    'editedMessage',
    'associatedChildMessage',
    'botInvokeMessage'
]);
const MEDIA_TYPE_MAP = {
    imageMessage: 'image',
    videoMessage: 'video',
    ptvMessage: 'video',
    audioMessage: 'audio',
    stickerMessage: 'sticker',
    documentMessage: 'document'
};

const silentLogger = {
    level: 'silent',
    info() {},
    error() {},
    warn() {},
    debug() {},
    trace() {},
    child() {
        return silentLogger;
    }
};

if (!globalThis.__rvoMessageStore) globalThis.__rvoMessageStore = new Map();
if (!globalThis.__rvoHashStore) globalThis.__rvoHashStore = new Map();
if (!globalThis.__rvoThumbStore) globalThis.__rvoThumbStore = new Map();
if (!globalThis.__rvoRecentList) globalThis.__rvoRecentList = [];
if (!globalThis.__rvoBoundSocketsV5) globalThis.__rvoBoundSocketsV5 = new WeakSet();

const rvoStore = globalThis.__rvoMessageStore;
const rvoHashStore = globalThis.__rvoHashStore;
const rvoThumbStore = globalThis.__rvoThumbStore;
const rvoRecentList = globalThis.__rvoRecentList;
const boundSocketsV5 = globalThis.__rvoBoundSocketsV5;

const viewOnceDiskDir = path.join(process.cwd(), 'library', 'database', 'viewonce');
try {
    if (!fs.existsSync(viewOnceDiskDir)) fs.mkdirSync(viewOnceDiskDir, { recursive: true });
} catch (_) {}

function toBuffer(val) {
    if (!val) return undefined;
    if (Buffer.isBuffer(val)) return val.length ? val : undefined;
    if (val instanceof Uint8Array) return val.length ? Buffer.from(val) : undefined;
    if (typeof val === 'string') {
        try {
            const b = Buffer.from(val, 'base64');
            return b.length ? b : undefined;
        } catch {
            return undefined;
        }
    }
    if (val?.type === 'Buffer' && Array.isArray(val.data)) {
        const b = Buffer.from(val.data);
        return b.length ? b : undefined;
    }
    if (typeof val === 'object') {
        const keys = Object.keys(val);
        if (keys.length > 0 && keys.every((k) => /^\d+$/.test(k))) {
            const b = Buffer.from(keys.sort((a, b) => Number(a) - Number(b)).map((k) => Number(val[k])));
            return b.length ? b : undefined;
        }
    }
    return undefined;
}

function hashBuffer(buf) {
    const b = toBuffer(buf);
    if (!b || !b.length) return '';
    return crypto.createHash('sha1').update(b).digest('hex');
}

function cloneProtoValue(val, depth = 0) {
    if (!val || typeof val !== 'object' || depth > 12) return val;
    if (Buffer.isBuffer(val)) return Buffer.from(val);
    if (val instanceof Uint8Array) return Buffer.from(val);
    if (Array.isArray(val)) return val.map((v) => cloneProtoValue(v, depth + 1));

    const out = {};
    for (const k of Object.keys(val)) {
        if (k.startsWith('$') || k === '__rvoRaw') continue;
        out[k] = cloneProtoValue(val[k], depth + 1);
    }
    return out;
}

function normalizeNode(raw) {
    if (!raw || typeof raw !== 'object') return raw;
    if (typeof normalizeMessageContent === 'function') {
        try {
            return normalizeMessageContent(raw) || raw;
        } catch {
            return raw;
        }
    }
    return raw;
}

function unwrapViewOncePayload(rawMessage) {
    const base = rawMessage?.__rvoRaw || rawMessage;
    let cur = normalizeNode(base);
    let isViewOnce = false;
    const wrappers = [];

    for (let depth = 0; cur && typeof cur === 'object' && depth < 10; depth++) {
        const voKey = Object.keys(cur).find((k) => VIEW_ONCE_KEYS.has(k));
        if (voKey && cur[voKey]?.message) {
            isViewOnce = true;
            wrappers.push(voKey);
            cur = normalizeNode(cur[voKey].message);
            continue;
        }

        const wrapKey = Object.keys(cur).find((k) => CONTAINER_KEYS.has(k));
        if (wrapKey && cur[wrapKey]?.message) {
            cur = normalizeNode(cur[wrapKey].message);
            continue;
        }

        break;
    }

    let extracted = cur;
    if (typeof extractMessageContent === 'function') {
        try {
            extracted = extractMessageContent(cur) || cur;
        } catch {
            extracted = cur;
        }
    }
    if (!extracted || typeof extracted !== 'object') {
        return { content: null, type: null, body: null, isViewOnce, wrappers, hasKeys: false };
    }

    if (typeof extracted.conversation === 'string') {
        return {
            content: extracted,
            type: 'conversation',
            body: extracted.conversation,
            isViewOnce,
            wrappers,
            hasKeys: true
        };
    }

    const type =
        Object.keys(extracted).find(
            (k) =>
                k.endsWith('Message') &&
                k !== 'senderKeyDistributionMessage' &&
                k !== 'messageContextInfo'
        ) || null;

    const body = type ? extracted[type] : null;
    if (body && typeof body === 'object' && body.viewOnce === true) {
        isViewOnce = true;
    }

    const mediaKeyBuf = body && typeof body === 'object' ? toBuffer(body.mediaKey) : null;
    const hasKeys = Boolean(
        body && typeof body === 'object' && mediaKeyBuf && mediaKeyBuf.length > 0 && (body.directPath || body.url)
    );

    return {
        content: extracted,
        type,
        body,
        isViewOnce,
        wrappers,
        hasKeys
    };
}

function persistViewOnceMsgToDisk(id, key, clonedMessage, timestamp) {
    if (!id || !clonedMessage) return;
    try {
        const safeId = String(id).replace(/[^a-zA-Z0-9_.-]/g, '');
        if (!safeId) return;
        const rawVoPath = path.join(viewOnceDiskDir, `${safeId}.msg.json`);
        if (!fs.existsSync(rawVoPath)) {
            fs.writeFileSync(
                rawVoPath,
                JSON.stringify({
                    id: safeId,
                    key: key || { id: safeId },
                    message: clonedMessage,
                    timestamp: Number(timestamp || Date.now())
                })
            );
        }
    } catch (_) {}
}

function saveRawMessage(id, key, message, timestamp = 0) {
    if (!message || typeof message !== 'object') return;
    const sourceMsg = message.__rvoRaw || message;

    const probe = unwrapViewOncePayload(sourceMsg);
    if (!probe.isViewOnce && !probe.hasKeys) return;

    const cloned = cloneProtoValue(sourceMsg);
    const parsed = unwrapViewOncePayload(cloned);

    const effectiveId = id || key?.id || null;
    const existing = effectiveId ? rvoStore.get(effectiveId) : null;
    if (existing) {
        const existingParsed = unwrapViewOncePayload(existing.message);
        if (existingParsed.hasKeys && !parsed.hasKeys) {
            return;
        }
    }

    const record = {
        id: effectiveId,
        key: key ? cloneProtoValue(key) : effectiveId ? { id: effectiveId } : null,
        message: cloned,
        parsedType: parsed.type,
        isViewOnce: parsed.isViewOnce,
        hasKeys: parsed.hasKeys,
        fileLength: parsed.body?.fileLength ? String(parsed.body.fileLength) : '',
        mediaKeyTimestamp: parsed.body?.mediaKeyTimestamp ? String(parsed.body.mediaKeyTimestamp) : '',
        messageTimestamp: Number(timestamp || Math.floor(Date.now() / 1000))
    };

    if (effectiveId) {
        rvoStore.set(effectiveId, record);
        if (rvoStore.size > STORE_LIMIT) {
            const oldest = rvoStore.keys().next().value;
            rvoStore.delete(oldest);
        }
        if (parsed.isViewOnce && parsed.hasKeys) {
            persistViewOnceMsgToDisk(effectiveId, record.key, cloned, record.messageTimestamp * 1000);
        }
    }

    if (parsed.hasKeys) {
        const shaBuf = toBuffer(parsed.body?.fileSha256);
        if (shaBuf?.length) {
            record.fileSha256Hex = shaBuf.toString('hex');
            rvoHashStore.set(record.fileSha256Hex, record);
            if (rvoHashStore.size > STORE_LIMIT) {
                rvoHashStore.delete(rvoHashStore.keys().next().value);
            }
        }

        const thumbHash = hashBuffer(parsed.body?.jpegThumbnail);
        if (thumbHash) {
            record.thumbHash = thumbHash;
            rvoThumbStore.set(thumbHash, record);
            if (rvoThumbStore.size > STORE_LIMIT) {
                rvoThumbStore.delete(rvoThumbStore.keys().next().value);
            }
        }

        rvoRecentList.push(record);
        if (rvoRecentList.length > RECENT_LIMIT) {
            rvoRecentList.shift();
        }
    }
}

(function preloadDiskViewOnceRecords() {
    if (globalThis.__rvoDiskPreloaded) return;
    globalThis.__rvoDiskPreloaded = true;
    try {
        if (!fs.existsSync(viewOnceDiskDir)) return;
        const files = fs
            .readdirSync(viewOnceDiskDir)
            .filter((f) => f.endsWith('.msg.json'))
            .slice(-150);
        for (const f of files) {
            try {
                const raw = JSON.parse(fs.readFileSync(path.join(viewOnceDiskDir, f), 'utf8'));
                if (raw?.id && raw?.message && !rvoStore.has(raw.id)) {
                    saveRawMessage(raw.id, raw.key, raw.message, raw.timestamp ? Math.floor(raw.timestamp / 1000) : 0);
                }
            } catch (_) {}
        }
    } catch (_) {}
})();

globalThis.__rvoHooksV5 = {
    onClientPayload(message) {
        if (!message?.userAgent || message.devicePairingData) return;
        const androidPlatform = proto?.ClientPayload?.UserAgent?.Platform?.ANDROID ?? 0;
        message.userAgent.platform = androidPlatform;
        message.userAgent.osVersion = message.userAgent.osVersion || '13';
        if ('webInfo' in message) {
            delete message.webInfo;
        }
    },
    onProtoDecode(decoded) {
        if (!decoded || typeof decoded !== 'object') return;
        const parsed = unwrapViewOncePayload(decoded);
        if (parsed.type && (parsed.isViewOnce || parsed.hasKeys)) {
            const snap = cloneProtoValue(decoded);
            try {
                Object.defineProperty(decoded, '__rvoRaw', {
                    value: snap,
                    enumerable: false,
                    configurable: true
                });
            } catch {}
            if (parsed.hasKeys) {
                saveRawMessage(null, null, snap);
            }
        }
    },
    onUpsert(payload) {
        const messages = Array.isArray(payload?.messages)
            ? payload.messages
            : payload?.key && payload?.message
              ? [payload]
              : [];
        for (const msg of messages) {
            if (msg?.message) {
                saveRawMessage(msg.key?.id, msg.key, msg.message, msg.messageTimestamp);
            }
        }
    },
    onUpdate(updates) {
        if (!Array.isArray(updates)) return;
        for (const item of updates) {
            const id = item?.key?.id;
            const updatedMsg = item?.update?.message;
            if (id && updatedMsg && typeof updatedMsg === 'object') {
                saveRawMessage(id, item.key, updatedMsg);
            }
        }
    }
};

function installGlobalPatches() {
    const wasPatched = Boolean(proto?.ClientPayload?.__rvoV5Patched);
    try {
        const CP = proto?.ClientPayload;
        if (CP && !CP.__rvoV5Patched && typeof CP.encode === 'function') {
            const origEncode = CP.encode;
            CP.encode = function (message, writer) {
                try {
                    globalThis.__rvoHooksV5?.onClientPayload?.(message);
                } catch {}
                return origEncode.call(this, message, writer);
            };
            CP.__rvoV5Patched = true;
        }
    } catch {}

    try {
        const M = proto?.Message;
        if (M && !M.__rvoV5DecodePatched && typeof M.decode === 'function') {
            const origDecode = M.decode;
            M.decode = function (...args) {
                const decoded = origDecode.apply(this, args);
                try {
                    globalThis.__rvoHooksV5?.onProtoDecode?.(decoded);
                } catch {}
                return decoded;
            };
            M.__rvoV5DecodePatched = true;
        }
    } catch {}

    return wasPatched;
}

function attachSocketHooks(client) {
    const wasAlreadyPatched = installGlobalPatches();
    if (!client || typeof client !== 'object' || !client.ev) return;

    if (!global.mainSock) global.mainSock = client;

    if (!boundSocketsV5.has(client)) {
        boundSocketsV5.add(client);

        const upsertHandler = (payload) => globalThis.__rvoHooksV5?.onUpsert?.(payload);
        const updateHandler = (updates) => globalThis.__rvoHooksV5?.onUpdate?.(updates);

        if (typeof client.ev.prependListener === 'function') {
            client.ev.prependListener('messages.upsert', upsertHandler);
            client.ev.prependListener('messages.update', updateHandler);
        } else {
            client.ev.on('messages.upsert', upsertHandler);
            client.ev.on('messages.update', updateHandler);
        }
    }

    if (
        !wasAlreadyPatched &&
        (client === global.mainSock || client === global.socket || client === global.dinomd) &&
        client.authState?.creds?.registered &&
        !globalThis.__rvoReconnectedV5
    ) {
        globalThis.__rvoReconnectedV5 = true;
        setTimeout(() => {
            try {
                client.ws?.close();
            } catch {}
        }, 600);
    }
}

installGlobalPatches();
if (global.mainSock) attachSocketHooks(global.mainSock);

function findDeepContextInfo(obj, visited = new Set(), depth = 0) {
    if (!obj || typeof obj !== 'object' || depth > 8 || visited.has(obj)) return null;
    visited.add(obj);

    if (
        obj.contextInfo &&
        typeof obj.contextInfo === 'object' &&
        (obj.contextInfo.stanzaId || obj.contextInfo.quotedMessage)
    ) {
        return obj.contextInfo;
    }

    for (const k of Object.keys(obj)) {
        if (k.startsWith('$') || k === 'quoted' || k === 'conn' || k === 'sock' || k === 'dinomd') continue;
        const val = obj[k];
        if (val && typeof val === 'object') {
            const found = findDeepContextInfo(val, visited, depth + 1);
            if (found) return found;
        }
    }
    return null;
}

function extractContextInfo(m) {
    return (
        m?.msg?.contextInfo ||
        m?.contextInfo ||
        findDeepContextInfo(m?.message) ||
        findDeepContextInfo(m?.quoted?.fakeObj?.message) ||
        null
    );
}

function getStanzaId(m, ctx) {
    return m?.quoted?.id || m?.quoted?.key?.id || m?.quoted?.fakeObj?.key?.id || ctx?.stanzaId || '';
}

function jidVariants(jid) {
    if (!jid || typeof jid !== 'string') return [];
    const [user, server] = jid.split('@');
    if (!server) return [jid];
    if (server === 'g.us' || server === 'broadcast' || server === 'newsletter') return [jid];
    const num = user.split(':')[0];
    return [...new Set([jid, `${num}@s.whatsapp.net`, `${num}@lid`])];
}

async function searchExternalStores(stanzaId, jids, passedStore) {
    const results = [];
    const push = (item) => {
        if (item && typeof item === 'object' && typeof item.then !== 'function') results.push(item);
    };

    if (stanzaId) {
        if (global.__waMessageStore?.has(stanzaId)) push(global.__waMessageStore.get(stanzaId));
        if (global.__mediaStore?.has(stanzaId)) push(global.__mediaStore.get(stanzaId));
        try {
            const safeId = String(stanzaId).replace(/[^a-zA-Z0-9_.-]/g, '');
            const msgJsonPath = path.join(viewOnceDiskDir, `${safeId}.msg.json`);
            if (safeId && fs.existsSync(msgJsonPath)) {
                const diskRaw = JSON.parse(fs.readFileSync(msgJsonPath, 'utf8'));
                if (diskRaw?.message) push(diskRaw);
            }
        } catch (_) {}
    }

    const activeStore = passedStore || global.store;
    for (const jid of jids) {
        if (activeStore && typeof activeStore.loadMessage === 'function') {
            try {
                const loaded = await activeStore.loadMessage(jid, stanzaId);
                push(loaded);
            } catch {}
        }
        if (global.crmstore && typeof global.crmstore.loadMessage === 'function') {
            try {
                const loaded = await global.crmstore.loadMessage(stanzaId, jid);
                push(loaded);
            } catch {}
        }
    }

    if (global.crmstore && typeof global.crmstore.loadMessageById === 'function') {
        try {
            const loaded = await global.crmstore.loadMessageById(stanzaId);
            push(loaded);
        } catch {}
    }

    return results;
}

function prepareMediaForDecrypt(mediaObj) {
    const clean = { ...mediaObj };
    const mediaKey = toBuffer(mediaObj.mediaKey);
    const fileEncSha256 = toBuffer(mediaObj.fileEncSha256);
    const fileSha256 = toBuffer(mediaObj.fileSha256);

    if (mediaKey) clean.mediaKey = mediaKey;
    if (fileEncSha256) clean.fileEncSha256 = fileEncSha256;
    if (fileSha256) clean.fileSha256 = fileSha256;

    return clean;
}

async function attemptDownloadOnce(cleanNode, hkdfType, targetProtoKey, msgKey, client) {
    try {
        const stream = await downloadContentFromMessage(cleanNode, hkdfType);
        const chunks = [];
        for await (const chunk of stream) chunks.push(chunk);
        const buf = Buffer.concat(chunks);
        if (buf.length > 0) return buf;
    } catch {}

    const syntheticMsg = {
        key: msgKey || { remoteJid: 'status@broadcast', id: 'rvo', fromMe: false },
        message: { [targetProtoKey]: cleanNode }
    };

    const buf = await downloadMediaMessage(
        syntheticMsg,
        'buffer',
        {},
        {
            logger: silentLogger,
            reuploadRequest: client?.updateMediaMessage
        }
    );
    if (Buffer.isBuffer(buf) && buf.length > 0) return buf;

    throw new Error('Buffer hasil dekripsi kosong.');
}

async function decryptMediaBuffer(mediaObj, msgType, msgKey, client) {
    const hkdfType = MEDIA_TYPE_MAP[msgType];
    if (!hkdfType) throw new Error(`Tipe media tidak didukung: ${msgType}`);

    const targetProtoKey = msgType === 'ptvMessage' ? 'videoMessage' : msgType;
    const cleanNode = prepareMediaForDecrypt(mediaObj);

    try {
        return await attemptDownloadOnce(cleanNode, hkdfType, targetProtoKey, msgKey, client);
    } catch (firstErr) {
        if (typeof client?.updateMediaMessage === 'function' && msgKey?.id) {
            try {
                const retryInput = {
                    key: msgKey,
                    message: { [targetProtoKey]: cleanNode }
                };
                const refreshed = await client.updateMediaMessage(retryInput);
                const refreshedBody = refreshed?.message?.[targetProtoKey];
                if (refreshedBody) {
                    return await attemptDownloadOnce(
                        prepareMediaForDecrypt(refreshedBody),
                        hkdfType,
                        targetProtoKey,
                        msgKey,
                        client
                    );
                }
            } catch {}
        }
        throw firstErr;
    }
}

async function collectCandidateSources(m, ctx, stanzaId, passedStore) {
    const sources = [];
    const seen = new Set();

    const pushSource = (label, msgObj, keyObj = null) => {
        if (!msgObj || typeof msgObj !== 'object') return;
        const rawContainer = msgObj.message ? msgObj.message : msgObj;
        const effectiveKey = keyObj || msgObj.key || null;

        if (rawContainer?.__rvoRaw && !seen.has(rawContainer.__rvoRaw)) {
            seen.add(rawContainer.__rvoRaw);
            sources.push({
                label: `${label}:ProtoRaw`,
                message: rawContainer.__rvoRaw,
                key: effectiveKey
            });
        }
        if (rawContainer && typeof rawContainer === 'object' && !seen.has(rawContainer)) {
            seen.add(rawContainer);
            sources.push({ label, message: rawContainer, key: effectiveKey });
        }
    };

    if (stanzaId) {
        const memCached = rvoStore.get(stanzaId);
        if (memCached) pushSource('RawUpsertStore', memCached.message, memCached.key);

        const chatJids = [
            ...new Set(
                [
                    m.chat,
                    m?.quoted?.chat,
                    m?.quoted?.key?.remoteJid,
                    ctx?.remoteJid,
                    m.sender,
                    m?.quoted?.sender
                ].flatMap(jidVariants)
            )
        ];
        const extList = await searchExternalStores(stanzaId, chatJids, passedStore);
        for (const ext of extList) {
            pushSource('ExternalStore', ext, ext.key);
        }
    }

    const quotePreviews = [m?.quoted?.fakeObj?.message, ctx?.quotedMessage, m?.quoted?.message].filter(Boolean);

    let quotedType = null;
    let quotedShaHex = '';
    let quotedThumbHash = '';
    let quotedFileLen = '';
    let quotedMediaTs = '';
    for (const qp of quotePreviews) {
        const p = unwrapViewOncePayload(qp);
        if (p.type && !quotedType) quotedType = p.type;
        if (p.body?.fileLength && !quotedFileLen) quotedFileLen = String(p.body.fileLength);
        if (p.body?.mediaKeyTimestamp && !quotedMediaTs) quotedMediaTs = String(p.body.mediaKeyTimestamp);

        const shaBuf = toBuffer(p.body?.fileSha256);
        if (shaBuf?.length) {
            const shaHex = shaBuf.toString('hex');
            if (!quotedShaHex) quotedShaHex = shaHex;
            const byHash = rvoHashStore.get(shaHex);
            if (byHash) pushSource('ProtoHashStore', byHash.message, byHash.key);
        }

        const tHash = hashBuffer(p.body?.jpegThumbnail);
        if (tHash) {
            if (!quotedThumbHash) quotedThumbHash = tHash;
            const byThumb = rvoThumbStore.get(tHash);
            if (byThumb) pushSource('ThumbHashStore', byThumb.message, byThumb.key);
        }
    }

    if (quotedType) {
        const hasQuoteFingerprint = Boolean(quotedShaHex || quotedThumbHash || quotedFileLen || quotedMediaTs);
        let matched = false;
        if (hasQuoteFingerprint) {
            for (let i = rvoRecentList.length - 1; i >= 0; i--) {
                const rec = rvoRecentList[i];
                if (rec.parsedType !== quotedType || !rec.hasKeys) continue;
                if (rec.id && stanzaId && rec.id !== stanzaId) continue;
                if (rec.key?.remoteJid && rec.key.remoteJid !== m.chat && rec.id !== stanzaId) continue;
                const fpMatch =
                    (quotedShaHex && rec.fileSha256Hex && rec.fileSha256Hex === quotedShaHex) ||
                    (quotedThumbHash && rec.thumbHash && rec.thumbHash === quotedThumbHash) ||
                    (quotedFileLen && rec.fileLength && rec.fileLength === quotedFileLen) ||
                    (quotedMediaTs && rec.mediaKeyTimestamp && rec.mediaKeyTimestamp === quotedMediaTs);
                if (!fpMatch) continue;
                pushSource('RecentProtoBuffer', rec.message, rec.key);
                matched = true;
                break;
            }
        }
        if (!matched) {
            for (let i = rvoRecentList.length - 1; i >= 0; i--) {
                const rec = rvoRecentList[i];
                if (rec.parsedType !== quotedType || !rec.hasKeys) continue;
                if (rec.id && stanzaId && rec.id !== stanzaId) continue;
                if (!rec.key?.remoteJid || rec.key.remoteJid === m.chat || rec.id === stanzaId) {
                    pushSource('RecentProtoBuffer', rec.message, rec.key);
                    break;
                }
            }
        }
    }

    if (m?.quoted?.fakeObj?.message) {
        pushSource('QuotedFakeObj', m.quoted.fakeObj.message, m.quoted.fakeObj.key || m.quoted.key);
    }
    if (ctx?.quotedMessage) {
        pushSource('ContextQuoted', ctx.quotedMessage, m?.quoted?.fakeObj?.key || m?.quoted?.key);
    }
    if (m?.quoted?.message) {
        pushSource('QuotedMessage', m.quoted.message, m.quoted.key);
    }

    return sources;
}

function recordBeforeMessage(m, client) {
    attachSocketHooks(client);
    if (!m) return;
    const id = m.key?.id || m.id;
    const raw = m.message || m.fakeObj?.message;
    if (id && raw) {
        saveRawMessage(id, m.key, raw, m.messageTimestamp);
    }
}

function loadCachedViewOnce(stanzaId) {
    if (!stanzaId) return null;
    if (global.__viewOnceBufferCache && global.__viewOnceBufferCache.has(stanzaId)) {
        const mem = global.__viewOnceBufferCache.get(stanzaId);
        if (mem && ((mem.mediaType === 'text' && mem.text) || (mem.buffer && mem.buffer.length > 0))) {
            return mem;
        }
    }
    try {
        const safeId = String(stanzaId).replace(/[^a-zA-Z0-9_.-]/g, '');
        const jsonPath = path.join(viewOnceDiskDir, `${safeId}.json`);
        const binPath = path.join(viewOnceDiskDir, `${safeId}.bin`);
        if (fs.existsSync(jsonPath)) {
            const meta = JSON.parse(fs.readFileSync(jsonPath, 'utf8') || '{}');
            if (meta?.mediaType === 'text' && meta.text) {
                return meta;
            }
            if (fs.existsSync(binPath)) {
                const buf = fs.readFileSync(binPath);
                if (buf && buf.length > 0) {
                    return { ...meta, buffer: buf };
                }
            }
        } else if (fs.existsSync(binPath)) {
            const buf = fs.readFileSync(binPath);
            if (buf && buf.length > 0) {
                return { mediaType: 'image', buffer: buf };
            }
        }
    } catch (_) {}
    return null;
}

async function handleRvoCase({ m, sock, store, reply, example, usedPrefix = '.', command = 'rvo' }) {
    const client = sock || global.mainSock || global.socket || global.dinomd;
    attachSocketHooks(client);

    const sendText = (text) =>
        typeof reply === 'function' ? reply(text) : client.sendMessage(m.chat, { text }, { quoted: m });

    const ctx = extractContextInfo(m);
    const stanzaId = getStanzaId(m, ctx);

    if (!m.quoted && !ctx?.quotedMessage) {
        await sendText(
            typeof example === 'function'
                ? example('reply pesan viewOnce nya!')
                : `Cara pengguna:\n*${usedPrefix}${command}* reply pesan viewOnce nya!`
        );
        return false;
    }

    const cachedVo = stanzaId ? loadCachedViewOnce(stanzaId) : null;
    const candidates = await collectCandidateSources(m, ctx, stanzaId, store);

    const parsedCandidates = candidates.map((src) => ({
        ...src,
        parsed: unwrapViewOncePayload(src.message)
    }));

    const hasAnyViewOnceFlag =
        parsedCandidates.some((x) => x.parsed.isViewOnce) ||
        Boolean(cachedVo) ||
        Boolean(stanzaId && rvoStore.get(stanzaId)?.isViewOnce);
    const validItems = parsedCandidates.filter((x) => x.parsed.type);

    if (!validItems.length && !cachedVo) {
        await sendText('Payload View-Once kosong, kirim ulang pesan sekali lihat yang baru.');
        return false;
    }

    if (!hasAnyViewOnceFlag) {
        await sendText('Pesan itu bukan *View-Once!*');
        return false;
    }

    const keyedMediaItems = validItems.filter((x) => x.parsed.type in MEDIA_TYPE_MAP && x.parsed.hasKeys);
    const exactKeyedMediaItems = keyedMediaItems.filter((x) => !String(x.label || '').startsWith('RecentProtoBuffer'));
    const heuristicKeyedMediaItems = keyedMediaItems.filter((x) => String(x.label || '').startsWith('RecentProtoBuffer'));
    const unkeyedMediaItems = validItems.filter(
        (x) => x.parsed.type in MEDIA_TYPE_MAP && !x.parsed.hasKeys
    );
    const nonMediaItems = validItems.filter((x) => !(x.parsed.type in MEDIA_TYPE_MAP));

    const rawBotName = global.botname || 'DAFZZ BOT';
    const rvoBotName = typeof global.toSmallCaps === 'function' ? global.toSmallCaps(rawBotName) : rawBotName;
    const rvoHeader =
        `\`⌜ ᴠɪᴇᴡ ᴏɴᴄᴇ ʙᴇʀʜᴀsɪʟ ⌟\`\n` +
        `> ◦ sᴛᴀᴛᴜs : *ᴘʀᴏsᴇs ʀᴠᴏ ᴛᴇʟᴀʜ ᴅɪ sᴇʟᴇsᴀɪᴋᴀɴ*\n` +
        `> ◦ ɪɴғᴏ : _*ᴘʀɪᴠᴀsɪ ʟᴜ ɢᴀᴋ ᴀᴅᴀ ᴀᴘᴀ-ᴀᴘᴀ ɴʏᴀ ᴅɪ ᴅᴇᴘᴀɴ ${rvoBotName} *_`;

    const buildCaption = (rawCap) => {
        const cleanCap = String(rawCap || '').trim();
        return cleanCap ? `${rvoHeader}\n\n> ◦ ᴄᴀᴘᴛɪᴏɴ : ${cleanCap}` : rvoHeader;
    };

    let lastError = null;

    const trySendKeyedItems = async (items) => {
        for (const item of items) {
            const { type, body } = item.parsed;
            try {
                const buffer = await decryptMediaBuffer(body, type, item.key, client);
                const rawCaption = body.caption || '';
                const caption = buildCaption(rawCaption);

                const payload =
                    type === 'imageMessage'
                        ? { image: buffer, caption }
                        : type === 'ptvMessage'
                          ? { video: buffer, ptv: true, mimetype: body.mimetype || 'video/mp4' }
                          : type === 'videoMessage'
                            ? { video: buffer, caption, mimetype: body.mimetype || 'video/mp4' }
                            : type === 'audioMessage'
                              ? {
                                    audio: buffer,
                                    mimetype: body.mimetype || 'audio/ogg; codecs=opus',
                                    ptt: Boolean(body.ptt)
                                }
                              : type === 'stickerMessage'
                                ? { sticker: buffer }
                                : {
                                      document: buffer,
                                      mimetype: body.mimetype || 'application/octet-stream',
                                      fileName: body.fileName || `viewonce-${Date.now()}`,
                                      caption
                                  };

                await client.sendMessage(m.chat, payload, { quoted: m });
                if (type === 'audioMessage' || type === 'stickerMessage' || type === 'ptvMessage') {
                    await client.sendMessage(m.chat, { text: caption }, { quoted: m });
                }
                return true;
            } catch (err) {
                lastError = err;
            }
        }
        return false;
    };

    if (await trySendKeyedItems(exactKeyedMediaItems)) {
        return true;
    }

    if (cachedVo) {
        try {
            if (cachedVo.mediaType === 'text' && cachedVo.text) {
                await client.sendMessage(
                    m.chat,
                    { text: `${rvoHeader}\n\n${cachedVo.text}` },
                    { quoted: m }
                );
                return true;
            }
            if (cachedVo.buffer && cachedVo.buffer.length > 0) {
                const caption = buildCaption(cachedVo.caption || '');
                const payload =
                    cachedVo.mediaType === 'ptv'
                        ? { video: cachedVo.buffer, ptv: true, mimetype: cachedVo.mimetype || 'video/mp4' }
                        : cachedVo.mediaType === 'video'
                          ? { video: cachedVo.buffer, caption, mimetype: cachedVo.mimetype || 'video/mp4' }
                          : cachedVo.mediaType === 'audio'
                            ? {
                                  audio: cachedVo.buffer,
                                  mimetype: cachedVo.mimetype || 'audio/ogg; codecs=opus',
                                  ptt: Boolean(cachedVo.ptt || cachedVo.isPtt)
                              }
                            : cachedVo.mediaType === 'sticker'
                              ? { sticker: cachedVo.buffer }
                              : cachedVo.mediaType === 'document'
                                ? {
                                      document: cachedVo.buffer,
                                      mimetype: cachedVo.mimetype || 'application/octet-stream',
                                      fileName: cachedVo.fileName || `viewonce-${Date.now()}`,
                                      caption
                                  }
                                : { image: cachedVo.buffer, caption };
                await client.sendMessage(m.chat, payload, { quoted: m });
                if (cachedVo.mediaType === 'audio' || cachedVo.mediaType === 'sticker' || cachedVo.mediaType === 'ptv') {
                    await client.sendMessage(m.chat, { text: caption }, { quoted: m });
                }
                return true;
            }
        } catch (err) {
            lastError = err;
        }
    }

    if (!keyedMediaItems.length && !unkeyedMediaItems.length) {
        for (const item of nonMediaItems) {
            const { type, body, content } = item.parsed;
            if (type === 'conversation' || type === 'extendedTextMessage') {
                const textVal = type === 'conversation' ? body : body?.text || body?.caption || '';
                if (!textVal) continue;
                await client.sendMessage(m.chat, { text: `${rvoHeader}\n\n${textVal}` }, { quoted: m });
                return true;
            }

            if (content && typeof content === 'object') {
                try {
                    const cloned = JSON.parse(JSON.stringify(content));
                    if (cloned[type] && typeof cloned[type] === 'object') {
                        delete cloned[type].viewOnce;
                    }
                    await client.relayMessage(m.chat, cloned, {});
                    await client.sendMessage(m.chat, { text: rvoHeader }, { quoted: m });
                    return true;
                } catch (err) {
                    lastError = err;
                }
            }
        }
    }

    if (await trySendKeyedItems(heuristicKeyedMediaItems)) {
        return true;
    }

    if (!keyedMediaItems.length && unkeyedMediaItems.length) {
        const checkedLabels = validItems
            .map((x) => `${x.label}(keys:${x.parsed.hasKeys ? 'yes' : 'no'})`)
            .join(', ');
        const inRvoStore = stanzaId ? rvoStore.has(stanzaId) : false;
        lastError = new Error(
            `Pesan asli belum terekam di store saat dikirim (stanzaId: ${stanzaId || 'none'}, inStore: ${inRvoStore}, sumber: ${checkedLabels}). ` +
                `Kirim pesan View-Once BARU sekarang lalu reply dengan ${usedPrefix}${command}.`
        );
    }

    const thumbCandidate = validItems.find((x) => x.parsed.body?.jpegThumbnail)?.parsed.body?.jpegThumbnail;
    if (thumbCandidate) {
        const thumbBuf = toBuffer(thumbCandidate);
        if (thumbBuf?.length) {
            await client.sendMessage(
                m.chat,
                {
                    image: thumbBuf,
                    caption: `*Thumbnail Fallback*\n> _${lastError?.message || 'Media penuh tidak tersedia.'}_`
                },
                { quoted: m }
            );
            return false;
        }
    }

    await sendText(
        `Gagal membongkar View-Once: ${lastError?.message || 'Media sudah kedaluwarsa atau belum terekam.'}`
    );
    return false;
}

module.exports = {
    installGlobalPatches,
    attachSocketHooks,
    recordBeforeMessage,
    handleRvoCase,
    saveRawMessage,
    unwrapViewOncePayload
};
