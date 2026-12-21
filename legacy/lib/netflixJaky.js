/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const https = require('https');
const axios = require('axios');
const moment = require('moment-timezone');

const JAKY_NETFLIX_URL = 'https://api.jaky.dev/v1/tools/netflix';
const DEFAULT_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const JAKY_HTTPS_AGENT = new https.Agent({ keepAlive: false, family: 4 });

function extractNftoken(input) {
    if (!input || typeof input !== 'string') return null;
    const match = input.match(/[?&]nftoken=([^&]+)/);
    if (!match) return null;
    try {
        return decodeURIComponent(match[1]);
    } catch (_) {
        return match[1];
    }
}

function findAccountInfo(accountInfo, label) {
    if (!Array.isArray(accountInfo)) return null;
    const target = String(label || '').toLowerCase();
    const item = accountInfo.find(i => String(i?.label || '').toLowerCase() === target);
    return item?.value ? String(item.value) : null;
}

function getJakyKeys() {
    const keys = [
        global.jakyKey,
        ...(Array.isArray(global.jakyKeys) ? global.jakyKeys : []),
        'diezy-jakydev404'
    ]
        .map(k => (typeof k === 'string' ? k.trim() : ''))
        .filter(Boolean);
    return [...new Set(keys)];
}

function formatExpiryWIB(expires) {
    if (!expires) return '±1 Jam ke depan';
    let ms = null;
    if (typeof expires === 'number') {
        ms = expires < 1e12 ? expires * 1000 : expires;
    } else if (/^\d+$/.test(String(expires).trim())) {
        const num = Number(expires);
        ms = num < 1e12 ? num * 1000 : num;
    } else {
        const parsed = Date.parse(String(expires));
        if (!Number.isNaN(parsed)) ms = parsed;
    }
    if (!ms || Number.isNaN(ms)) return String(expires);
    return `${moment.tz(ms, 'Asia/Jakarta').format('DD/MM/YYYY HH:mm:ss')} WIB`;
}

function normalizeJakyResult(r, fallbackCountry = 'US') {
    if (!r || typeof r !== 'object') return null;

    const token =
        r.token ||
        extractNftoken(r.browserLink) ||
        extractNftoken(r.mobileLink) ||
        extractNftoken(r.tvLink) ||
        null;

    const browserLink = r.browserLink || (token ? `https://www.netflix.com/login?nftoken=${encodeURIComponent(token)}` : null);
    const mobileLink = r.mobileLink || (token ? `https://netflix.com/unsupported?nftoken=${encodeURIComponent(token)}` : null);
    const tvLink = r.tvLink || (token ? `https://netflix.com/tv2?nftoken=${encodeURIComponent(token)}` : null);

    if (!token && !browserLink && !mobileLink) return null;

    const info = Array.isArray(r.accountInfo) ? r.accountInfo : [];
    const plan = findAccountInfo(info, 'plan') || 'Premium UHD (4K HDR)';
    const accountStatus = findAccountInfo(info, 'status') || 'Active';
    const connection = findAccountInfo(info, 'connection');
    const profiles = findAccountInfo(info, 'profiles');
    const country = r.country || findAccountInfo(info, 'country') || fallbackCountry || 'US';

    return {
        ok: true,
        source: 'api.jaky.dev',
        token: token || 'active_session',
        country,
        plan,
        accountStatus,
        connection,
        profiles,
        expires: r.expires || null,
        expiry: r.expires ? new Date((Number(r.expires) < 1e12 ? Number(r.expires) * 1000 : Number(r.expires))).toISOString() : null,
        expiryFormatted: formatExpiryWIB(r.expires),
        links: {
            pc: browserLink,
            browser: browserLink,
            android: mobileLink,
            mobile: mobileLink,
            ios: mobileLink,
            tv: tvLink,
            tv8: token ? `https://netflix.com/tv8?nftoken=${encodeURIComponent(token)}` : null
        },
        accountInfo: info,
        remaining: r.remaining ?? null
    };
}

function isRetryableError(err) {
    const status = err?.response?.status;
    if (status && status >= 400 && status < 500 && status !== 429 && status !== 408) {
        return false;
    }
    return true;
}

async function callJakyNetflix({ action = 'generate', country = 'US', cookies = null, timeoutMs = 16000, maxAttempts = 3 } = {}) {
    const keys = getJakyKeys();
    const safeCountry = /^[A-Z]{2}$/i.test(String(country || '').trim())
        ? String(country).trim().toUpperCase()
        : 'US';

    const params = new URLSearchParams({ action });
    if (action === 'generate') params.set('country', safeCountry);
    if (action === 'convert' && cookies) params.set('cookies', cookies);

    const url = `${JAKY_NETFLIX_URL}?${params.toString()}`;
    let lastError = 'API Jaky tidak merespons';

    for (const key of keys) {
        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                const res = await axios.get(url, {
                    headers: {
                        'x-jaky-key': key,
                        'Accept': 'application/json',
                        'User-Agent': DEFAULT_UA
                    },
                    httpsAgent: JAKY_HTTPS_AGENT,
                    timeout: timeoutMs
                });

                const data = res.data;
                if (data?.status === true && data?.result) {
                    return { ok: true, result: data.result, country: safeCountry };
                }
                lastError = data?.msg || data?.message || 'Respons api.jaky.dev tidak valid';
                break;
            } catch (err) {
                lastError = err.response?.data?.msg || err.response?.data?.message || err.message || 'Gagal menghubungi api.jaky.dev';
                if (!isRetryableError(err) || attempt >= maxAttempts) {
                    break;
                }
                await new Promise(resolve => setTimeout(resolve, 400));
            }
        }
    }

    throw new Error(lastError);
}

async function fetchNetflixCountries() {
    const res = await callJakyNetflix({ action: 'countries', timeoutMs: 16000, maxAttempts: 2 });
    return res.result;
}

async function fetchNetflixWithFallback({ country = 'US', count = 1, explicitCountry = false } = {}) {
    const targetCount = Math.max(1, Math.min(Number(count) || 1, 5));
    const safeCountry = /^[A-Z]{2}$/i.test(String(country || '').trim())
        ? String(country).trim().toUpperCase()
        : 'US';

    const tokens = [];
    let jakyError = null;

    for (let i = 0; i < targetCount; i++) {
        try {
            const res = await callJakyNetflix({ action: 'generate', country: safeCountry, timeoutMs: 16000, maxAttempts: 3 });
            const item = normalizeJakyResult(res.result, safeCountry);
            if (item && !tokens.some(t => t.token === item.token)) {
                tokens.push(item);
            }
        } catch (err) {
            jakyError = err.message;
            if (tokens.length > 0) break;
        }
    }

    if (tokens.length === 0 && !explicitCountry && safeCountry === 'US') {
        for (const altCountry of ['ID', 'GB']) {
            try {
                const resAlt = await callJakyNetflix({ action: 'generate', country: altCountry, timeoutMs: 16000, maxAttempts: 1 });
                const item = normalizeJakyResult(resAlt.result, altCountry);
                if (item) {
                    tokens.push(item);
                    break;
                }
            } catch (errAlt) {
                jakyError = errAlt.message;
            }
        }
    }

    if (tokens.length > 0) {
        return { source: 'api.jaky.dev', country: tokens[0].country || safeCountry, data: tokens };
    }

    const baseUrl = (global.api?.dinomd?.url || 'https://api-diezy.clutch.ai.id').replace(/\/$/, '');
    const apiKey = global.api?.dinomd?.key || 'diezyaiapikeybaru';
    try {
        const resClutch = await axios.get(
            `${baseUrl}/apkprem/netflix?apikey=${encodeURIComponent(apiKey)}&country=${encodeURIComponent(safeCountry)}&count=${targetCount}`,
            { timeout: 35000 }
        );
        if (resClutch.data?.status && Array.isArray(resClutch.data.data) && resClutch.data.data.length > 0) {
            const normalized = resClutch.data.data.map(item => ({
                ...item,
                source: 'api.jaky.dev (proxy)',
                expiryFormatted: formatExpiryWIB(item.expires || item.expiry)
            }));
            return { source: 'clutch-api', country: safeCountry, data: normalized };
        }
        throw new Error(resClutch.data?.message || jakyError || 'Token Netflix tidak tersedia.');
    } catch (errClutch) {
        const clutchMsg = errClutch.response?.data?.message || errClutch.message;
        throw new Error(jakyError || clutchMsg || 'Gagal mengambil token dari api.jaky.dev.');
    }
}

module.exports = {
    extractNftoken,
    findAccountInfo,
    formatExpiryWIB,
    normalizeJakyResult,
    callJakyNetflix,
    fetchNetflixCountries,
    fetchNetflixWithFallback
};
