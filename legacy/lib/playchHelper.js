/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const axios = require('axios');
const { execFile } = require('child_process');
const { promisify } = require('util');

const execFilePromise = promisify(execFile);
const DEFAULT_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

let _cachedCanvasLib = null;
let _fontsRegistered = false;

function getCanvasLib() {
    if (!_cachedCanvasLib) {
        try {
            _cachedCanvasLib = require('@napi-rs/canvas');
        } catch (_) {
            _cachedCanvasLib = require('canvas');
        }
    }
    if (!_fontsRegistered && _cachedCanvasLib?.GlobalFonts) {
        _fontsRegistered = true;
        const fontFiles = [
            { file: '../assets/fonts/Poppins-Bold.ttf', name: 'PoppinsBold' },
            { file: '../assets/fonts/Poppins-Regular.ttf', name: 'PoppinsReg' },
            { file: '../assets/fonts/Inter-Bold.ttf', name: 'InterBold' },
            { file: '../assets/fonts/Inter-Regular.ttf', name: 'InterReg' }
        ];
        for (const f of fontFiles) {
            const fullPath = path.resolve(__dirname, f.file);
            if (fs.existsSync(fullPath)) {
                try { _cachedCanvasLib.GlobalFonts.registerFromPath(fullPath, f.name); } catch (_) {}
            }
        }
    }
    return _cachedCanvasLib;
}

function formatDuration(dur) {
    if (typeof dur === 'number' && Number.isFinite(dur) && dur > 0) {
        const mins = Math.floor(dur / 60);
        const secs = Math.floor(dur % 60);
        return `${mins}:${String(secs).padStart(2, '0')}`;
    }
    if (typeof dur === 'string' && dur.trim()) {
        const trimmed = dur.trim();
        if (/^\d+$/.test(trimmed)) return formatDuration(Number(trimmed));
        return trimmed;
    }
    return '3:30';
}

function parseDurationToSeconds(dur) {
    if (typeof dur === 'number' && Number.isFinite(dur) && dur > 0) return Math.round(dur);
    if (typeof dur === 'string') {
        const parts = dur.trim().split(':').map(Number);
        if (parts.length === 2 && parts.every(Number.isFinite)) return parts[0] * 60 + parts[1];
        if (parts.length === 3 && parts.every(Number.isFinite)) return parts[0] * 3600 + parts[1] * 60 + parts[2];
        if (/^\d+$/.test(dur.trim())) return Number(dur.trim());
    }
    return 0;
}

function parseChannelRef(input) {
    const s = String(input || '').trim();
    if (!s) return null;
    const linkMatch = s.match(/whatsapp\.com\/channel\/([A-Za-z0-9_-]+)/i);
    if (linkMatch?.[1]) return { type: 'invite', code: linkMatch[1] };
    const jidMatch = s.match(/^(\d{8,25})@newsletter$/i);
    if (jidMatch?.[1]) return { type: 'jid', jid: `${jidMatch[1]}@newsletter` };
    return null;
}

function extractChannelInviteCode(channelLink) {
    const ref = parseChannelRef(channelLink);
    return ref?.type === 'invite' ? ref.code : null;
}

function extractChannelFromMexNode(node, type, key) {
    const contentArr = Array.isArray(node?.content) ? node.content : [];
    const resultChild = contentArr.find(c => c?.tag === 'result') || contentArr[0] || node;
    const raw = resultChild?.content;
    if (!raw) return null;

    const buf = Buffer.isBuffer(raw)
        ? raw
        : (raw instanceof Uint8Array
            ? Buffer.from(raw)
            : typeof raw === 'string'
                ? Buffer.from(raw, 'utf8')
                : null);
    if (!buf || !buf.length) return null;

    for (const fn of [null, zlib.inflateSync, zlib.inflateRawSync, zlib.gunzipSync]) {
        try {
            const out = fn ? fn(buf) : buf;
            const str = out.toString('utf8');
            const idx = str.indexOf('{');
            if (idx !== -1) {
                const parsed = JSON.parse(str.slice(idx));
                const metaObj = parsed?.data?.xwa2_newsletter_metadata
                    || parsed?.data?.xwa2_newsletter
                    || (parsed?.data && Object.values(parsed.data).find(v => v && typeof v === 'object' && 'id' in v));
                if (metaObj?.id) return metaObj;
            }
        } catch (_) {}
    }

    const latin = buf.toString('latin1');
    const jidMatch = latin.match(/(\d{12,25}@newsletter)/) || latin.match(/(120363\d{10,20})/);
    if (!jidMatch?.[1]) return null;
    const id = jidMatch[1].includes('@newsletter') ? jidMatch[1] : `${jidMatch[1]}@newsletter`;
    return {
        id,
        invite: type === 'invite' ? key : '',
        state: { type: 'ACTIVE' },
        thread_metadata: {
            invite: type === 'invite' ? key : '',
            name: { text: id }
        }
    };
}

function decodeBasicHtmlEntities(str) {
    return String(str || '')
        .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
            const cp = parseInt(hex, 16);
            return Number.isFinite(cp) ? String.fromCodePoint(cp) : _;
        })
        .replace(/&#(\d+);/g, (_, dec) => {
            const cp = parseInt(dec, 10);
            return Number.isFinite(cp) ? String.fromCodePoint(cp) : _;
        })
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;|&apos;/g, "'");
}

function parseFollowerNumber(rawCount) {
    const clean = String(rawCount || '').trim().toUpperCase();
    const m = clean.match(/^([\d.,]+)\s*([KMB])?$/);
    if (!m) return 0;
    let num = parseFloat(m[1].replace(/,/g, ''));
    if (!Number.isFinite(num)) return 0;
    if (m[2] === 'K') num *= 1e3;
    else if (m[2] === 'M') num *= 1e6;
    else if (m[2] === 'B') num *= 1e9;
    return Math.round(num);
}

async function fetchPublicChannelOg(inviteCode) {
    if (!inviteCode) return null;
    try {
        const { data } = await axios.get(`https://whatsapp.com/channel/${encodeURIComponent(inviteCode)}`, {
            headers: { 'User-Agent': DEFAULT_UA },
            timeout: 6000,
            maxContentLength: 2 * 1024 * 1024,
            responseType: 'text'
        });
        const html = String(data || '');
        const titleMatch = html.match(/property=["']og:title["'][^>]*content=["']([^"']*)["']/i)
            || html.match(/content=["']([^"']*)["'][^>]*property=["']og:title["']/i);
        const descMatch = html.match(/property=["']og:description["'][^>]*content=["']([^"']*)["']/i)
            || html.match(/content=["']([^"']*)["'][^>]*property=["']og:description["']/i);
        const rawTitle = titleMatch?.[1] ? decodeBasicHtmlEntities(titleMatch[1]).trim() : '';
        const rawDesc = descMatch?.[1] ? decodeBasicHtmlEntities(descMatch[1]).trim() : '';
        const name = rawTitle && !/^whatsapp\b/i.test(rawTitle) ? rawTitle : '';
        let subs = 0;
        let description = rawDesc;
        const head = rawDesc.match(/^(?:Channel|Community|Group)\s*[•·]\s*([\d.,]+\s?[KMB]?)\s*(?:followers?|pengikut)/i);
        if (head) {
            subs = parseFollowerNumber(head[1]);
            description = rawDesc.slice(head[0].length).replace(/^[\s•·\-–—]+/, '').trim();
        }
        const verified = /verified_badge|"is_verified":true|"verified":true/i.test(html);
        if (!name && !subs && !description) return null;
        return { name, subs, description, verified };
    } catch (_) {
        return null;
    }
}

async function findSubscribedChannel(sock, id, inviteCode) {
    let list = null;
    if (typeof sock?.newsletterSubscribed === 'function') {
        try {
            const res = await sock.newsletterSubscribed();
            if (Array.isArray(res)) list = res;
            else if (Array.isArray(res?.xwa2_newsletter_subscribed)) list = res.xwa2_newsletter_subscribed;
            else if (Array.isArray(res?.newsletter_subscribed)) list = res.newsletter_subscribed;
        } catch (_) {}
    }
    if (!list && typeof sock?.query === 'function') {
        try {
            const tag = typeof sock.generateMessageTag === 'function' ? sock.generateMessageTag() : `${Date.now()}`;
            const rawResult = await sock.query({
                tag: 'iq',
                attrs: { id: tag, type: 'get', xmlns: 'w:mex', to: 's.whatsapp.net' },
                content: [{
                    tag: 'query',
                    attrs: { query_id: '6388546374527196' },
                    content: Buffer.from(JSON.stringify({ variables: { fetch_status_metadata: false, fetch_wamo_sub: false } }), 'utf8')
                }]
            });
            const contentArr = Array.isArray(rawResult?.content) ? rawResult.content : [];
            const resultChild = contentArr.find(c => c?.tag === 'result') || contentArr[0];
            const rawBuf = resultChild?.content;
            const buf = Buffer.isBuffer(rawBuf)
                ? rawBuf
                : (rawBuf instanceof Uint8Array
                    ? Buffer.from(rawBuf)
                    : typeof rawBuf === 'string'
                        ? Buffer.from(rawBuf, 'utf8')
                        : null);
            if (buf && buf.length) {
                for (const fn of [null, zlib.inflateSync, zlib.inflateRawSync, zlib.gunzipSync]) {
                    try {
                        const out = fn ? fn(buf) : buf;
                        const str = out.toString('utf8');
                        const idx = str.indexOf('{');
                        if (idx !== -1) {
                            const parsed = JSON.parse(str.slice(idx));
                            const candidate = parsed?.data?.xwa2_newsletter_subscribed || parsed?.data?.newsletter_subscribed;
                            if (Array.isArray(candidate)) {
                                list = candidate;
                                break;
                            }
                        }
                    } catch (_) {}
                }
            }
        } catch (_) {}
    }
    if (!Array.isArray(list)) return null;
    return list.find(ch => (id && ch?.id === id) || (inviteCode && ch?.thread_metadata?.invite === inviteCode)) || null;
}

async function resolveChannelMetadata(sock, ref, options = {}) {
    const allowJidFallback = options.allowJidFallback !== false;
    const key = ref?.type === 'jid' ? ref.jid : ref?.code;
    const type = ref?.type === 'jid' ? 'jid' : 'invite';
    if (!key) throw new Error('Referensi channel tidak valid');

    let lastErr = null;
    let resolved = null;

    const nativeNewsletterMetadata = typeof sock?._rawNewsletterMetadata === 'function'
        ? sock._rawNewsletterMetadata
        : (!sock?._isNewsletterPatched && typeof sock?.newsletterMetadata === 'function'
            ? sock.newsletterMetadata.bind(sock)
            : null);

    if (typeof nativeNewsletterMetadata === 'function') {
        try {
            const md = await nativeNewsletterMetadata(type, key);
            if (md?.id) resolved = md;
        } catch (err) {
            lastErr = err;
            if (err?.data) {
                resolved = extractChannelFromMexNode(err.data, type, key);
            }
        }
    }

    if (!resolved?.id && typeof sock?.query === 'function') {
        const inputType = type.toUpperCase();
        const payloads = [
            {
                queryId: '6620195908089573',
                variables: {
                    input: { key, type: inputType },
                    fetch_viewer_metadata: true,
                    fetch_full_image: true,
                    fetch_creation_time: true
                }
            },
            {
                queryId: '6620195908089573',
                variables: {
                    input: { key, type: inputType, view_role: 'GUEST' },
                    fetch_viewer_metadata: true,
                    fetch_full_image: true,
                    fetch_creation_time: true
                }
            },
            {
                queryId: '27456920720571478',
                variables: {
                    input: { key, type: inputType, view_role: 'GUEST' },
                    fetch_viewer_metadata: true,
                    fetch_full_image: true,
                    fetch_creation_time: true
                }
            }
        ];
        for (const p of payloads) {
            try {
                const tag = typeof sock.generateMessageTag === 'function' ? sock.generateMessageTag() : `${Date.now()}`;
                const rawResult = await sock.query({
                    tag: 'iq',
                    attrs: { id: tag, type: 'get', xmlns: 'w:mex', to: 's.whatsapp.net' },
                    content: [{
                        tag: 'query',
                        attrs: { query_id: p.queryId },
                        content: Buffer.from(JSON.stringify({ variables: p.variables }), 'utf8')
                    }]
                });
                const candidate = extractChannelFromMexNode(rawResult, type, key);
                if (candidate?.id) {
                    resolved = candidate;
                    break;
                }
            } catch (err) {
                lastErr = err;
                if (err?.data) {
                    const candidate = extractChannelFromMexNode(err.data, type, key);
                    if (candidate?.id) {
                        resolved = candidate;
                        break;
                    }
                }
            }
        }
    }

    if (!resolved?.id && typeof sock?.query === 'function') {
        try {
            const tag = typeof sock.generateMessageTag === 'function' ? sock.generateMessageTag() : `${Date.now()}`;
            const iqResult = await sock.query({
                tag: 'iq',
                attrs: { id: tag, type: 'get', xmlns: 'newsletter', to: 's.whatsapp.net' },
                content: [{
                    tag: 'messages',
                    attrs: {
                        count: '1',
                        type,
                        [type === 'jid' ? 'jid' : 'key']: key
                    }
                }]
            });
            const contentArr = Array.isArray(iqResult?.content) ? iqResult.content : [];
            const msgNode = contentArr.find(c => c?.tag === 'messages');
            const jid = msgNode?.attrs?.jid || (msgNode && type === 'jid' ? key : null);
            if (jid) {
                resolved = {
                    id: jid,
                    invite: type === 'invite' ? key : '',
                    state: { type: 'ACTIVE' },
                    thread_metadata: {
                        invite: type === 'invite' ? key : '',
                        name: { text: jid }
                    }
                };
            }
        } catch (err) {
            lastErr = err;
        }
    }

    if (!resolved?.id) {
        const subHit = await findSubscribedChannel(sock, type === 'jid' ? key : null, type === 'invite' ? key : null);
        if (subHit?.id) resolved = subHit;
    }

    if (!resolved?.id && type === 'jid' && allowJidFallback) {
        resolved = {
            id: key,
            state: { type: 'ACTIVE' },
            thread_metadata: { name: { text: key } }
        };
    }

    if (!resolved?.id) {
        if (lastErr) throw lastErr;
        throw new Error('Gagal mengambil data channel');
    }

    const currentName = resolved.thread_metadata?.name?.text
        || resolved.name?.text
        || (typeof resolved.name === 'string' ? resolved.name : '');
    if (!currentName || currentName === resolved.id) {
        const subHit = await findSubscribedChannel(sock, resolved.id, type === 'invite' ? key : null);
        if (subHit?.id) {
            resolved = {
                ...resolved,
                ...subHit,
                thread_metadata: { ...(resolved.thread_metadata || {}), ...(subHit.thread_metadata || {}) }
            };
        }
    }

    const finalName = resolved.thread_metadata?.name?.text
        || resolved.name?.text
        || (typeof resolved.name === 'string' ? resolved.name : '');
    const inviteForOg = (type === 'invite' ? key : '') || resolved.invite || resolved.thread_metadata?.invite || '';
    if ((!finalName || finalName === resolved.id) && inviteForOg) {
        const og = await fetchPublicChannelOg(inviteForOg);
        if (og) {
            resolved.thread_metadata = {
                ...(resolved.thread_metadata || {}),
                ...(og.name ? { name: { text: og.name } } : {}),
                ...(og.description ? { description: { text: og.description } } : {}),
                ...(og.subs ? { subscribers_count: og.subs } : {}),
                ...(og.verified ? { verification: 'VERIFIED' } : {}),
                invite: inviteForOg
            };
            if (og.name) resolved.name = og.name;
            if (og.subs) resolved.subscribers = og.subs;
            if (og.description) resolved.description = og.description;
            if (og.verified) resolved.verification = 'VERIFIED';
        }
    }

    return resolved;
}

/**
 * Patch a Baileys socket instance so sock.newsletterMetadata works reliably
 * even when @whiskeysockets/baileys was freshly installed without node_modules edits.
 */
function patchNewsletterSocket(sock) {
    if (!sock || typeof sock !== 'object') return sock;
    if (sock._isNewsletterPatched) return sock;

    const rawFn = typeof sock.newsletterMetadata === 'function'
        ? sock.newsletterMetadata.bind(sock)
        : null;
    sock._rawNewsletterMetadata = rawFn;
    sock._isNewsletterPatched = true;

    sock.newsletterMetadata = async (type, key, options = {}) => {
        const rawType = String(type || '').trim().toLowerCase();
        const rawKey = String(key || '').trim();
        let ref = null;

        if (rawType === 'jid' || /^\d{8,25}@newsletter$/i.test(rawKey)) {
            const jid = rawKey.includes('@') ? rawKey : `${rawKey}@newsletter`;
            ref = { type: 'jid', jid };
        } else {
            const parsed = parseChannelRef(rawKey);
            if (parsed) {
                ref = parsed;
            } else if (rawKey) {
                ref = { type: 'invite', code: rawKey };
            }
        }

        if (!ref) {
            throw new Error('Referensi channel tidak valid');
        }

        let nativeResult = null;
        let nativeErr = null;
        if (rawFn) {
            try {
                const targetType = ref.type === 'jid' ? 'jid' : 'invite';
                const targetKey = ref.type === 'jid' ? ref.jid : ref.code;
                nativeResult = await rawFn(targetType, targetKey, options);
            } catch (err) {
                nativeErr = err;
            }
        }

        const nativeName = nativeResult?.thread_metadata?.name?.text
            || nativeResult?.name?.text
            || (typeof nativeResult?.name === 'string' ? nativeResult.name : '');
        if (nativeResult?.id && nativeName && nativeName !== nativeResult.id) {
            return nativeResult;
        }

        try {
            const resolved = await resolveChannelMetadata(sock, ref, {
                allowJidFallback: Boolean(options?.allowJidFallback)
            });
            if (resolved?.id) return resolved;
        } catch (err) {
            if (nativeResult?.id) return nativeResult;
            throw err || nativeErr || new Error('Gagal mengambil data channel');
        }

        if (nativeResult?.id) return nativeResult;
        if (nativeErr) throw nativeErr;
        return null;
    };

    return sock;
}

function isValidDirectAudioUrl(url) {
    if (!url || typeof url !== 'string' || !/^https?:\/\//i.test(url)) return false;
    if (/open\.spotify\.com\/track\//i.test(url)) return false;
    return true;
}

async function resolvePlaychTrack(songTitle, fallbacks = {}) {
    const baseUrl = (global.api?.dinomd?.url || 'https://api-diezy.clutch.ai.id').replace(/\/$/, '');
    const apiKey = global.api?.dinomd?.key || 'diezyaiapikeybaru';
    const cleanQuery = String(songTitle || '').trim();
    let lastError = null;

    if (/^https?:\/\/open\.spotify\.com\/track\//i.test(cleanQuery)) {
        try {
            const dlRes = await axios.get(
                `${baseUrl}/download/spotify?apikey=${encodeURIComponent(apiKey)}&url=${encodeURIComponent(cleanQuery)}`,
                { timeout: 50000 }
            );
            const d = dlRes.data?.result;
            const candidate = d?.download_url || d?.download || d?.audio;
            if (dlRes.data?.status && isValidDirectAudioUrl(candidate)) {
                return {
                    title: String(d.title || 'Spotify Track'),
                    artist: String(d.artist || 'Unknown Artist'),
                    duration: formatDuration(d.duration),
                    thumbnail: d.thumbnail || d.image || null,
                    audioUrl: candidate,
                    audioBuffer: null
                };
            }
        } catch (err) {
            lastError = err.response?.data?.error || err.response?.data?.message || err.message;
        }
    }

    try {
        const res = await axios.get(
            `${baseUrl}/api/download/spotify-play?apikey=${encodeURIComponent(apiKey)}&query=${encodeURIComponent(cleanQuery)}`,
            { timeout: 45000 }
        );
        const r = res.data?.result;
        if (res.data?.status && r && isValidDirectAudioUrl(r.download_url || r.download || r.audio)) {
            return {
                title: String(r.title || cleanQuery),
                artist: String(r.artist || 'Unknown Artist'),
                duration: formatDuration(r.duration),
                thumbnail: r.thumbnail || r.image || null,
                audioUrl: r.download_url || r.download || r.audio,
                audioBuffer: null
            };
        }
    } catch (err) {
        lastError = err.response?.data?.error || err.response?.data?.message || err.message;
    }

    let searchedTrack = null;
    try {
        const searchRes = await axios.get(
            `${baseUrl}/api/search/spotify?apikey=${encodeURIComponent(apiKey)}&query=${encodeURIComponent(cleanQuery)}`,
            { timeout: 30000 }
        );
        const list = searchRes.data?.result?.data;
        if (searchRes.data?.status && Array.isArray(list) && list.length > 0) {
            const t = list[0];
            searchedTrack = {
                title: String(t.name || t.title || cleanQuery),
                artist: String(t.artist || (Array.isArray(t.artists) ? t.artists.join(', ') : '') || 'Unknown Artist'),
                duration: formatDuration(t.duration),
                thumbnail: t.cover_url || t.thumbnail || null,
                url: t.url || null
            };
            if (searchedTrack.url) {
                const dlRes = await axios.get(
                    `${baseUrl}/download/spotify?apikey=${encodeURIComponent(apiKey)}&url=${encodeURIComponent(searchedTrack.url)}`,
                    { timeout: 50000 }
                );
                const d = dlRes.data?.result;
                const candidate = d?.download || d?.audio;
                if (dlRes.data?.status && isValidDirectAudioUrl(candidate)) {
                    return {
                        title: searchedTrack.title,
                        artist: searchedTrack.artist,
                        duration: searchedTrack.duration,
                        thumbnail: searchedTrack.thumbnail || d?.thumbnail || null,
                        audioUrl: candidate,
                        audioBuffer: null
                    };
                }
            }
        }
    } catch (err) {
        lastError = err.response?.data?.error || err.response?.data?.message || err.message;
    }

    try {
        const ytQuery = searchedTrack ? `${searchedTrack.title} ${searchedTrack.artist}` : cleanQuery;
        const playRes = await axios.get(
            `${baseUrl}/download/play?apikey=${encodeURIComponent(apiKey)}&query=${encodeURIComponent(ytQuery)}`,
            { timeout: 60000 }
        );
        const p = playRes.data?.result;
        const candidate = p?.download || p?.audio;
        if (playRes.data?.status && isValidDirectAudioUrl(candidate)) {
            return {
                title: searchedTrack?.title || String(p.title || cleanQuery),
                artist: searchedTrack?.artist || String(p.author?.name || 'Unknown Artist'),
                duration: searchedTrack?.duration || formatDuration(p.duration),
                thumbnail: searchedTrack?.thumbnail || p.thumbnail || null,
                audioUrl: candidate,
                audioBuffer: null
            };
        }
    } catch (err) {
        lastError = err.response?.data?.error || err.response?.data?.message || err.message;
    }

    if (typeof fallbacks.searchYoutubeSafe === 'function' && typeof fallbacks.smGetDownloadUrl === 'function') {
        const ytQuery = searchedTrack ? `${searchedTrack.title} ${searchedTrack.artist}` : cleanQuery;
        const videos = await fallbacks.searchYoutubeSafe(ytQuery);
        const vid = videos?.[0];
        if (vid?.url) {
            const info = await fallbacks.smGetDownloadUrl(vid.url, 'audio');
            if (info?.buffer || isValidDirectAudioUrl(info?.url)) {
                return {
                    title: searchedTrack?.title || String(info.title || vid.title || cleanQuery),
                    artist: searchedTrack?.artist || String(vid.channel || vid.author?.name || 'Unknown Artist'),
                    duration: searchedTrack?.duration || formatDuration(vid.timestamp || vid.duration),
                    thumbnail: searchedTrack?.thumbnail || vid.thumbnail || null,
                    audioUrl: info.url || null,
                    audioBuffer: info.buffer || null
                };
            }
        }
    }

    throw new Error(lastError || `Lagu "${cleanQuery}" tidak ditemukan atau gagal diunduh`);
}

async function downloadAndConvertToOpus(track, tmpDir) {
    if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });
    const fileId = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const inputPath = path.join(tmpDir, `dl_${fileId}.mp3`);
    const outputPath = path.join(tmpDir, `dl_${fileId}.opus`);

    try {
        if (track.audioBuffer && Buffer.isBuffer(track.audioBuffer)) {
            fs.writeFileSync(inputPath, track.audioBuffer);
        } else if (track.audioUrl) {
            const audioResponse = await axios({
                url: track.audioUrl,
                method: 'GET',
                responseType: 'stream',
                maxRedirects: 5,
                timeout: 180000,
                headers: { 'User-Agent': DEFAULT_UA }
            });
            const writer = fs.createWriteStream(inputPath);
            audioResponse.data.pipe(writer);
            await new Promise((resolve, reject) => {
                writer.on('finish', resolve);
                writer.on('error', reject);
                audioResponse.data.on('error', reject);
            });
        } else {
            throw new Error('URL audio tidak tersedia');
        }

        const stats = fs.statSync(inputPath);
        if (stats.size < 1000) {
            throw new Error('File audio kosong atau rusak');
        }
        if (stats.size > 50 * 1024 * 1024) {
            throw new Error('File terlalu besar (di atas 50MB)');
        }

        const headBuf = Buffer.alloc(64);
        const fd = fs.openSync(inputPath, 'r');
        try {
            fs.readSync(fd, headBuf, 0, 64, 0);
        } finally {
            fs.closeSync(fd);
        }
        const headStr = headBuf.toString('utf8').trimStart().toLowerCase();
        if (headStr.startsWith('<!doctype') || headStr.startsWith('<html') || headStr.startsWith('{"status":false')) {
            throw new Error('Server mengembalikan respons bukan audio');
        }

        await execFilePromise('ffmpeg', [
            '-i', inputPath,
            '-vn',
            '-c:a', 'libopus',
            '-ac', '1',
            '-ar', '48000',
            '-b:a', '32k',
            '-application', 'voip',
            '-map_metadata', '-1',
            outputPath,
            '-y'
        ], { timeout: 120000 });

        const opusBuffer = fs.readFileSync(outputPath);
        if (!opusBuffer || opusBuffer.length < 500) {
            throw new Error('Hasil konversi audio kosong atau rusak');
        }

        let durationSeconds = parseDurationToSeconds(track?.duration);
        try {
            const { stdout } = await execFilePromise('ffmpeg', [
                '-v', 'error',
                '-i', outputPath,
                '-vn',
                '-ac', '1',
                '-ar', '8000',
                '-f', 's16le',
                'pipe:1'
            ], { encoding: 'buffer', maxBuffer: 64 * 1024 * 1024, timeout: 30000 });
            const computed = Math.max(1, Math.round(Math.floor(stdout.length / 2) / 8000));
            if (computed > 0) durationSeconds = computed;
        } catch (_) {}
        if (durationSeconds > 0) opusBuffer.durationSeconds = durationSeconds;

        return opusBuffer;
    } finally {
        try { if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath); } catch (_) {}
        try { if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath); } catch (_) {}
    }
}

async function fetchThumbnailBuffer(url) {
    if (!url || typeof url !== 'string') return null;
    const res = await axios.get(url, {
        responseType: 'arraybuffer',
        timeout: 15000,
        maxRedirects: 5,
        headers: { 'User-Agent': DEFAULT_UA }
    });
    const buf = Buffer.from(res.data);
    return buf.length > 0 ? buf : null;
}

async function renderPlaychCard(track) {
    const { createCanvas, loadImage } = getCanvasLib();
    const boldFontFamily = 'PoppinsBold, InterBold, Nimbus Sans, Arial, sans-serif';
    const regFontFamily = 'PoppinsReg, InterReg, Nimbus Sans, Arial, sans-serif';
    const width = 1200;
    const height = 630;
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');

    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, '#050508');
    bgGrad.addColorStop(0.5, '#0b0b10');
    bgGrad.addColorStop(1, '#030305');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    for (let i = 0; i < 400; i++) {
        ctx.fillStyle = `rgba(29, 185, 84, ${Math.random() * 0.025 + 0.005})`;
        ctx.beginPath();
        ctx.arc(Math.random() * width, Math.random() * height, Math.random() * 1.5, 0, Math.PI * 2);
        ctx.fill();
    }

    const greenGlow = ctx.createRadialGradient(280, 315, 50, 280, 315, 450);
    greenGlow.addColorStop(0, 'rgba(29, 185, 84, 0.15)');
    greenGlow.addColorStop(1, 'rgba(29, 185, 84, 0)');
    ctx.fillStyle = greenGlow;
    ctx.fillRect(0, 0, width, height);

    const purpleGlow = ctx.createRadialGradient(1000, 450, 50, 1000, 450, 450);
    purpleGlow.addColorStop(0, 'rgba(138, 43, 226, 0.10)');
    purpleGlow.addColorStop(1, 'rgba(138, 43, 226, 0)');
    ctx.fillStyle = purpleGlow;
    ctx.fillRect(0, 0, width, height);

    const cardX = 80;
    const cardY = 80;
    const cardW = width - 160;
    const cardH = height - 160;
    const cardRadius = 36;

    ctx.fillStyle = 'rgba(15, 15, 22, 0.82)';
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, cardRadius);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, cardRadius);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.02)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(cardX + 4, cardY + 4, cardW - 8, cardH - 8, cardRadius - 4);
    ctx.stroke();

    ctx.strokeStyle = '#1DB954';
    ctx.lineWidth = 2.5;
    const cX = cardX + 6;
    const cY = cardY + 6;
    const cW = cardW - 12;
    const cH = cardH - 12;
    const cSize = 26;
    [[cX, cY, 1, 1], [cX + cW, cY, -1, 1], [cX, cY + cH, 1, -1], [cX + cW, cY + cH, -1, -1]].forEach(([cx, cy, dx, dy]) => {
        ctx.beginPath();
        ctx.moveTo(cx + dx * cSize, cy);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx, cy + dy * cSize);
        ctx.stroke();
    });

    const thumbSize = 330;
    const thumbX = 130;
    const thumbY = (height - thumbSize) / 2;
    const discX = thumbX + 225;
    const discY = thumbY + thumbSize / 2;
    const discRadius = thumbSize / 2 - 10;

    ctx.fillStyle = '#0d0d11';
    ctx.beginPath();
    ctx.arc(discX, discY, discRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let r = discRadius - 15; r > 30; r -= 15) {
        ctx.beginPath();
        ctx.arc(discX, discY, r, 0, Math.PI * 2);
        ctx.stroke();
    }

    ctx.fillStyle = '#1DB954';
    ctx.beginPath();
    ctx.arc(discX, discY, 35, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#101015';
    ctx.beginPath();
    ctx.arc(discX, discY, 10, 0, Math.PI * 2);
    ctx.fill();

    try {
        const thumbBuf = await fetchThumbnailBuffer(track.thumbnail);
        if (!thumbBuf) throw new Error('No thumbnail');
        const thumb = await loadImage(thumbBuf);

        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
        ctx.shadowBlur = 40;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 15;

        ctx.beginPath();
        ctx.roundRect(thumbX, thumbY, thumbSize, thumbSize, 24);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(thumb, thumbX, thumbY, thumbSize, thumbSize);
        ctx.restore();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(thumbX, thumbY, thumbSize, thumbSize, 24);
        ctx.stroke();
    } catch (_) {
        ctx.save();
        ctx.fillStyle = '#1DB954';
        ctx.beginPath();
        ctx.roundRect(thumbX, thumbY, thumbSize, thumbSize, 24);
        ctx.fill();

        ctx.font = `bold 130px ${boldFontFamily}`;
        ctx.fillStyle = '#000000';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('♫', thumbX + thumbSize / 2, thumbY + thumbSize / 2);
        ctx.restore();
    }

    const titleText = String(track.title || 'Unknown Title');
    const artistText = String(track.artist || 'Unknown Artist');
    const textX = thumbX + thumbSize + 75;
    let currentY = 205;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `bold 11px ${boldFontFamily}`;
    ctx.fillStyle = '#1DB954';
    ctx.fillText('✦ NOW PLAYING ON CHANNEL ✦', textX, currentY);

    currentY += 45;
    let titleFontSize = 42;
    if (titleText.length > 20) titleFontSize = 34;
    if (titleText.length > 30) titleFontSize = 26;

    ctx.font = `bold ${titleFontSize}px ${boldFontFamily}`;
    ctx.fillStyle = '#ffffff';
    ctx.save();
    ctx.shadowColor = 'rgba(29, 185, 84, 0.4)';
    ctx.shadowBlur = 10;

    const displayTitle = titleText.length > 40 ? `${titleText.slice(0, 37)}...` : titleText;
    ctx.fillText(displayTitle, textX, currentY);
    ctx.restore();

    currentY += 45;
    const artistFontSize = artistText.length > 25 ? 18 : 24;
    ctx.font = `${artistFontSize}px ${regFontFamily}`;
    ctx.fillStyle = '#b0b0ba';

    const displayArtist = artistText.length > 45 ? `${artistText.slice(0, 42)}...` : artistText;
    ctx.fillText(displayArtist, textX, currentY);

    currentY += 35;
    const lineGrad = ctx.createLinearGradient(textX, 0, width - 120, 0);
    lineGrad.addColorStop(0, 'rgba(201, 149, 110, 0.4)');
    lineGrad.addColorStop(0.5, 'rgba(29, 185, 84, 0.4)');
    lineGrad.addColorStop(1, 'transparent');
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(textX, currentY);
    ctx.lineTo(width - 120, currentY);
    ctx.stroke();

    currentY += 40;
    const progressX = textX;
    const progressY = currentY;
    const progressWidth = width - textX - 140;
    const progressHeight = 6;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.beginPath();
    ctx.roundRect(progressX, progressY, progressWidth, progressHeight, 3);
    ctx.fill();

    const activeWidth = progressWidth * 0.38;
    ctx.fillStyle = '#1DB954';
    ctx.beginPath();
    ctx.roundRect(progressX, progressY, activeWidth, progressHeight, 3);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(progressX + activeWidth, progressY + progressHeight / 2, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#a0a0ab';
    ctx.font = `14px ${regFontFamily}`;
    ctx.fillText('0:00', progressX, progressY + 25);
    ctx.textAlign = 'right';
    ctx.fillText(track.duration || '3:30', progressX + progressWidth, progressY + 25);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#1DB954';
    const waveX = width - 200;
    const waveY = height - 140;
    const waveHeights = [10, 24, 18, 32, 14, 26, 10, 28, 16, 22, 12, 18];
    for (let i = 0; i < waveHeights.length; i++) {
        ctx.fillRect(waveX + i * 7, waveY + (32 - waveHeights[i]), 3, waveHeights[i]);
    }

    return canvas.toBuffer('image/png');
}

function parseKnownChannelInt(val) {
    if (val === undefined || val === null || val === '') return null;
    const num = Number(val);
    return Number.isFinite(num) && num >= 0 ? num : null;
}

function pickKnownChannelNumber(primary, fallback) {
    const a = parseKnownChannelInt(primary);
    return a !== null ? a : parseKnownChannelInt(fallback);
}

function formatCompactCount(n) {
    if (!Number.isFinite(n) || n < 1000) return String(n ?? 0);
    if (n < 1_000_000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')} Ribu`;
    if (n < 1_000_000_000) return `${(n / 1_000_000).toFixed(2).replace(/\.?0+$/, '')} Juta`;
    return `${(n / 1_000_000_000).toFixed(2).replace(/\.?0+$/, '')} Miliar`;
}

function getScaleTierLabel(n) {
    if (n === 0) return 'Baru (0 pengikut)';
    if (n < 100) return 'Rintisan (< 100)';
    if (n < 1000) return 'Mikro (100 - 999)';
    if (n < 10_000) return 'Berkembang (1K - 10K)';
    if (n < 100_000) return 'Populer (10K - 100K)';
    if (n < 1_000_000) return 'Besar (100K - 1M)';
    return 'Mega (1M+)';
}

function formatAgeText(unixSec) {
    if (!Number.isFinite(unixSec) || unixSec <= 0) return '';
    const totalDays = Math.max(0, Math.floor((Date.now() / 1000 - unixSec) / 86400));
    if (totalDays === 0) return 'Hari ini';
    const years = Math.floor(totalDays / 365);
    const months = Math.floor((totalDays % 365) / 30);
    const days = (totalDays % 365) % 30;
    const parts = [];
    if (years > 0) parts.push(`${years} thn`);
    if (months > 0) parts.push(`${months} bln`);
    if (days > 0 || parts.length === 0) parts.push(`${days} hr`);
    return `${parts.join(' ')} • ${totalDays.toLocaleString('id-ID')} hari`;
}

function formatRelativeAgo(unixSec) {
    if (!Number.isFinite(unixSec) || unixSec <= 0) return '-';
    const diff = Math.max(0, Math.floor(Date.now() / 1000 - unixSec));
    if (diff < 60) return `${diff} detik lalu`;
    if (diff < 3600) return `${Math.floor(diff / 60)} menit lalu`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} jam lalu`;
    return `${Math.floor(diff / 86400)} hari lalu`;
}

function formatWibDateTime(unixSec) {
    if (!Number.isFinite(unixSec) || unixSec <= 0) return '-';
    return `${new Date(unixSec * 1000).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB`;
}

function detectNewsletterPostType(plaintextNode) {
    const rawType = String(plaintextNode?.attrs?.mediatype || '').toLowerCase();
    const map = { image: 'Gambar', video: 'Video', audio: 'Audio', ptt: 'Audio', document: 'Dokumen', sticker: 'Stiker', gif: 'Video' };
    if (rawType && map[rawType]) return map[rawType];
    if (plaintextNode?.content) {
        try {
            const { proto } = require('@whiskeysockets/baileys');
            const buf = Buffer.isBuffer(plaintextNode.content)
                ? plaintextNode.content
                : Buffer.from(plaintextNode.content);
            const decoded = proto.Message.decode(buf);
            if (decoded.pollCreationMessage || decoded.pollCreationMessageV2 || decoded.pollCreationMessageV3) return 'Polling';
            if (decoded.imageMessage) return 'Gambar';
            if (decoded.videoMessage) return 'Video';
            if (decoded.audioMessage) return 'Audio';
            if (decoded.documentMessage) return 'Dokumen';
            if (decoded.stickerMessage) return 'Stiker';
            if (decoded.conversation || decoded.extendedTextMessage) return 'Teks';
        } catch (_) {}
    }
    return rawType || 'Teks';
}

async function fetchChannelPostStats(sock, ref, resId) {
    if (typeof sock?.query !== 'function') return null;
    const queryMessages = async (targetType, targetKey) => {
        const tag = typeof sock.generateMessageTag === 'function' ? sock.generateMessageTag() : String(Date.now());
        const iq = await sock.query({
            tag: 'iq',
            attrs: { id: tag, type: 'get', xmlns: 'newsletter', to: 's.whatsapp.net' },
            content: [{
                tag: 'messages',
                attrs: {
                    count: '20',
                    type: targetType,
                    [targetType === 'jid' ? 'jid' : 'key']: targetKey
                }
            }]
        });
        const children = Array.isArray(iq?.content) ? iq.content : [];
        const messagesNode = children.find(c => c?.tag === 'messages');
        if (!messagesNode || !Array.isArray(messagesNode.content)) return [];
        return messagesNode.content.filter(c => c?.tag === 'message');
    };

    try {
        const reqType = ref?.type === 'jid' ? 'jid' : 'invite';
        const reqKey = ref?.key || ref?.jid || ref?.code;
        let msgNodes = reqKey ? await queryMessages(reqType, reqKey) : [];
        if (!msgNodes.length && resId && reqType !== 'jid') {
            msgNodes = await queryMessages('jid', resId);
        }
        if (!msgNodes.length) return null;

        let latestServerId = 0;
        let latestPostTs = 0;
        const timestamps = [];
        let totalReactions = 0;
        let maxReactionsPost = 0;
        let viewsKnownCount = 0;
        let totalViews = 0;
        let maxViews = 0;
        const emojiMap = new Map();
        const typeMap = new Map();

        for (const node of msgNodes) {
            const sid = Number(node.attrs?.server_id || 0);
            if (Number.isFinite(sid) && sid > latestServerId) latestServerId = sid;
            const ts = Number(node.attrs?.t || 0);
            if (Number.isFinite(ts) && ts > 0) {
                timestamps.push(ts);
                if (ts > latestPostTs) latestPostTs = ts;
            }
            const children = Array.isArray(node.content) ? node.content : [];
            const plaintextNode = children.find(c => c?.tag === 'plaintext');
            const mediaLabel = detectNewsletterPostType(plaintextNode);
            typeMap.set(mediaLabel, (typeMap.get(mediaLabel) || 0) + 1);

            const viewsNode = children.find(c => c?.tag === 'views_count');
            if (viewsNode?.attrs?.count !== undefined) {
                const vc = Number(viewsNode.attrs.count);
                if (Number.isFinite(vc) && vc >= 0) {
                    viewsKnownCount++;
                    totalViews += vc;
                    if (vc > maxViews) maxViews = vc;
                }
            }

            const reactionsNode = children.find(c => c?.tag === 'reactions');
            const reactionChildren = Array.isArray(reactionsNode?.content)
                ? reactionsNode.content.filter(r => r?.tag === 'reaction')
                : [];
            let postReactions = 0;
            for (const r of reactionChildren) {
                const code = String(r.attrs?.code || '').trim();
                const cnt = Number(r.attrs?.count || 0);
                if (Number.isFinite(cnt) && cnt > 0) {
                    postReactions += cnt;
                    if (code) emojiMap.set(code, (emojiMap.get(code) || 0) + cnt);
                }
            }
            totalReactions += postReactions;
            if (postReactions > maxReactionsPost) maxReactionsPost = postReactions;
        }

        let paceText = '';
        if (timestamps.length >= 2) {
            const spanHours = (Math.max(...timestamps) - Math.min(...timestamps)) / 3600;
            if (spanHours >= 24) {
                paceText = `${((timestamps.length - 1) / (spanHours / 24)).toFixed(1).replace('.', ',')} post/hari`;
            } else if (spanHours >= 1) {
                paceText = `${((timestamps.length - 1) / spanHours).toFixed(1).replace('.', ',')} post/jam`;
            } else {
                paceText = 'Aktif (< 1 jam rentang 20 post)';
            }
        }

        const topEmojis = [...emojiMap.entries()]
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([emoji, count]) => `${emoji} ${count.toLocaleString('id-ID')}`)
            .join(' • ');
        const mediaSummary = [...typeMap.entries()]
            .sort((a, b) => b[1] - a[1])
            .map(([label, count]) => `${label} (${count})`)
            .join(' • ');

        return {
            sampledCount: msgNodes.length,
            latestServerId: latestServerId > 0 ? latestServerId : null,
            latestPostWib: formatWibDateTime(latestPostTs),
            latestPostRel: formatRelativeAgo(latestPostTs),
            paceText,
            totalReactions,
            avgReactions: msgNodes.length ? Number((totalReactions / msgNodes.length).toFixed(1)) : 0,
            maxReactionsPost,
            viewsKnownCount,
            totalViews,
            avgViews: viewsKnownCount ? Math.round(totalViews / viewsKnownCount) : 0,
            maxViews,
            topEmojis,
            mediaSummary
        };
    } catch (_) {
        return null;
    }
}

async function fetchChannelAdminStats(sock, resId, botRole) {
    if (!resId || (botRole !== 'OWNER' && botRole !== 'ADMIN')) return null;
    const [adminCount, insights] = await Promise.all([
        typeof sock?.newsletterAdminCount === 'function' ? sock.newsletterAdminCount(resId).catch(() => null) : Promise.resolve(null),
        typeof sock?.newsletterInsights === 'function' ? sock.newsletterInsights(resId, { metrics: ['NET_FOLLOWS', 'UNFOLLOWS'] }).catch(() => null) : Promise.resolve(null)
    ]);
    if (adminCount === null && !insights) return null;
    return { adminCount, insights };
}

async function buildChannelDetailedInfoText(sock, ref, res) {
    const tm = res.thread_metadata || {};
    const rawName = tm.name?.text || (typeof res.name === 'object' ? res.name?.text : res.name);
    const name = rawName || '-';
    const subsCount = pickKnownChannelNumber(tm.subscribers_count, res.subscribers);
    const status = String(res.state?.type || res.state || 'ACTIVE').toUpperCase();
    const isVerified = /^verified$/i.test(String(tm.verification || res.verification || '').trim());
    const verified = isVerified ? '✓ Terverifikasi' : '✕ Belum';
    const inviteCode = tm.invite || res.invite || (ref?.type === 'invite' ? ref.key : '');
    const channelUrl = inviteCode ? `https://whatsapp.com/channel/${inviteCode}` : '-';
    const desc = tm.description?.text || (typeof res.description === 'object' ? res.description?.text : res.description) || '';
    const rawCreated = Number(tm.creation_time || res.creation_time || 0);
    const ageText = formatAgeText(rawCreated);
    const createdTime = rawCreated ? `${formatWibDateTime(rawCreated)}${ageText ? ` (${ageText})` : ''}` : '-';
    const handle = tm.handle || res.handle || res.username || '';
    const reactionMode = tm.settings?.reaction_codes?.value || res.settings?.reaction_codes?.value || '';
    const botRole = String(res.viewer_metadata?.role || res.viewer_metadata?.view_role || '').toUpperCase();
    const botMute = res.viewer_metadata?.mute;

    const [postStats, adminStats] = await Promise.all([
        fetchChannelPostStats(sock, ref, res.id),
        fetchChannelAdminStats(sock, res.id, botRole)
    ]);

    const infoLines = [
        `╔──☉ *INFORMASI SALURAN*`,
        `│✎ *Nama* : ${name}`,
        ...(handle ? [`│✎ *Handle* : @${String(handle).replace(/^@/, '')}`] : []),
        `│✎ *ID Saluran* : ${res.id}`,
        `│✎ *Server ID* : ${String(res.id).split('@')[0]}`,
        `│✎ *Status* : ${status}`,
        `│✎ *Verified* : ${verified}`,
        ...(reactionMode ? [`│✎ *Reaksi* : ${reactionMode}`] : []),
        ...(botRole ? [`│✎ *Peran Bot* : ${botRole}${botMute ? ` (Mute: ${botMute})` : ''}`] : []),
        `│✎ *Dibuat* : ${createdTime}`,
        `│✎ *Link* : ${channelUrl}`,
        `╚────────────☉`
    ];

    const followerLines = [`\n╔──☉ *STATISTIK FOLLOWERS*`];
    if (subsCount !== null) {
        const compact = subsCount >= 1000 ? ` (${formatCompactCount(subsCount)})` : '';
        followerLines.push(`│✎ *Followers* : ${subsCount.toLocaleString('id-ID')} pengikut${compact}`);
        followerLines.push(`│✎ *Skala* : ${getScaleTierLabel(subsCount)}`);
    } else {
        followerLines.push(`│✎ *Followers* : Tidak tersedia dari server WhatsApp`);
    }
    const hasPic = Boolean(tm.picture?.id || tm.picture?.direct_path || tm.preview?.direct_path || res.picture?.id);
    followerLines.push(`│✎ *Foto Profil*: ${hasPic ? 'Tersedia' : 'Tidak ada / default'}`);
    if (adminStats?.adminCount !== null && adminStats?.adminCount !== undefined) {
        followerLines.push(`│✎ *Admin* : ${Number(adminStats.adminCount).toLocaleString('id-ID')} admin`);
    }
    if (adminStats?.insights && typeof adminStats.insights === 'object') {
        const entries = Object.entries(adminStats.insights)
            .filter(([, v]) => typeof v === 'number' || typeof v === 'string')
            .slice(0, 4)
            .map(([k, v]) => `${k}: ${v}`);
        if (entries.length) followerLines.push(`│✎ *Insights* : ${entries.join(' • ')}`);
    }
    followerLines.push(`╚────────────☉`);

    const postLines = [];
    if (postStats) {
        postLines.push(`\n╔──☉ *STATISTIK AKTIVITAS POSTINGAN*`);
        postLines.push(`│✎ *Sampel* : ${postStats.sampledCount} post${postStats.latestServerId ? ` (ID terbaru #${postStats.latestServerId.toLocaleString('id-ID')})` : ''}`);
        postLines.push(`│✎ *Terakhir* : ${postStats.latestPostWib} (${postStats.latestPostRel})`);
        if (postStats.paceText) postLines.push(`│✎ *Frekuensi* : ${postStats.paceText}`);
        if (postStats.viewsKnownCount > 0) {
            postLines.push(`│✎ *Total Views*: ${postStats.totalViews.toLocaleString('id-ID')} (${postStats.avgViews.toLocaleString('id-ID')}/post, max ${postStats.maxViews.toLocaleString('id-ID')})`);
            if (subsCount && subsCount > 0) {
                postLines.push(`│✎ *Jangkauan* : ${((postStats.avgViews / subsCount) * 100).toFixed(2)}% views/followers`);
            }
        }
        postLines.push(`│✎ *Reaksi* : ${postStats.totalReactions.toLocaleString('id-ID')} (${String(postStats.avgReactions).replace('.', ',')}/post, max ${postStats.maxReactionsPost.toLocaleString('id-ID')})`);
        if (subsCount && subsCount > 0 && postStats.totalReactions > 0) {
            postLines.push(`│✎ *Engagement* : ${((postStats.avgReactions / subsCount) * 100).toFixed(2)}% reaksi/followers`);
        }
        if (postStats.topEmojis) postLines.push(`│✎ *Top Emoji* : ${postStats.topEmojis}`);
        if (postStats.mediaSummary) postLines.push(`│✎ *Konten* : ${postStats.mediaSummary}`);
        postLines.push(`╚────────────☉`);
    }

    return infoLines.join('\n') + followerLines.join('\n') + postLines.join('\n') + (desc && desc.trim() !== '' ? `\n\n> ◦ *Deskripsi :*\n${desc.slice(0, 300)}` : '');
}

module.exports = {
    formatDuration,
    parseChannelRef,
    extractChannelInviteCode,
    extractChannelFromMexNode,
    fetchPublicChannelOg,
    resolveChannelMetadata,
    patchNewsletterSocket,
    fetchChannelPostStats,
    buildChannelDetailedInfoText,
    resolvePlaychTrack,
    downloadAndConvertToOpus,
    renderPlaychCard
};
