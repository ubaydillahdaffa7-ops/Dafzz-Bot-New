'use strict';

const BLOCKED_GENRE_RE = /\b(?:ecchi|hentai|adult|nsfw|rape|big[\s-]+oppai|blowjob|handjob|threesome|creampie|ahegao|dilf|milf|ntr|paizuri|shota|hentong|magical[\s-]+sex[\s-]+shift)\b|18\+/i;
const BLOCKED_TITLE_RE = /\b(?:hentai|ecchi|nsfw|adult\s+only|18\+)\b/i;

function fail(code, message) {
  const error = new Error(message);
  error.code = code;
  throw error;
}

function decodeHtml(value) {
  return String(value == null ? '' : value).replace(/&(#x[0-9a-f]+|#\d+|amp|quot|apos|lt|gt|nbsp);/gi, function (whole, entity) {
    const key = entity.toLowerCase();
    if (key === 'amp') return '&';
    if (key === 'quot') return '"';
    if (key === 'apos' || key === '#39' || key === '#x27') return "'";
    if (key === 'lt') return '<';
    if (key === 'gt') return '>';
    if (key === 'nbsp') return ' ';
    if (key[0] === '#') {
      const hex = key[1] === 'x';
      const number = parseInt(key.slice(hex ? 2 : 1), hex ? 16 : 10);
      if (Number.isFinite(number) && number >= 0 && number <= 0x10ffff) {
        try { return String.fromCodePoint(number); } catch {}
      }
    }
    return whole;
  });
}

function stripHtml(value) {
  return decodeHtml(String(value == null ? '' : value)
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function attribute(tag, name) {
  if (!tag) return null;
  const match = String(tag).match(new RegExp("\\b" + name + "\\s*=\\s*([\"'])([\\s\\S]*?)\\1", "i"));
  return match ? decodeHtml(match[2]).trim() : null;
}

function absoluteUrl(value, base) {
  if (!value) return null;
  try {
    const url = new URL(String(value), base);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.href;
  } catch {
    return null;
  }
}

function normalizeSlug(value) {
  const slug = String(value == null ? '' : value).trim().toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  if (!slug || slug.length > 160) fail('INVALID', 'Slug anime tidak valid.');
  return slug;
}

function pageNumber(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 1) return 1;
  return Math.min(100, Math.floor(number));
}

function genreValues(value) {
  if (Array.isArray(value)) return value.map(String);
  if (value == null || value === '') return [];
  return String(value).split(/[,|•·]/).map(function (item) { return item.trim(); }).filter(Boolean);
}

function hasBlockedGenre(value) {
  return genreValues(value).some(function (genre) { return BLOCKED_GENRE_RE.test(genre); });
}

function cleanGenres(value) {
  return genreValues(value).filter(function (genre) { return !BLOCKED_GENRE_RE.test(genre); });
}

function isSafeAnime(item) {
  if (!item || typeof item !== 'object') return false;
  const title = String(item.title || item.name || '');
  if (!title || BLOCKED_TITLE_RE.test(title)) return false;
  if (hasBlockedGenre(item.genres)) return false;
  return true;
}

function assertSafeQuery(value) {
  if (BLOCKED_GENRE_RE.test(String(value || '')) || BLOCKED_TITLE_RE.test(String(value || ''))) {
    fail('CONTENT_FILTERED', 'Permintaan ini tidak tersedia.');
  }
}

async function request(url, options) {
  const opts = options || {};
  const timeout = Math.max(1000, Math.min(30000, Number(opts.timeout) || 15000));
  const init = {
    method: 'GET',
    headers: opts.headers || {},
    redirect: opts.redirect || 'follow'
  };
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    init.signal = AbortSignal.timeout(timeout);
  }
  let response;
  try {
    response = await fetch(url, init);
  } catch (error) {
    if (error && error.name === 'TimeoutError') fail('TIMEOUT', 'Permintaan ke sumber anime melewati batas waktu.');
    fail('NETWORK', 'Tidak dapat terhubung ke sumber anime: ' + String(error && error.message || error));
  }
  if (response.status === 404) fail('NOT_FOUND', 'Halaman anime tidak ditemukan.');
  if (!response.ok && !(opts.allowRedirect && response.status >= 300 && response.status < 400)) {
    fail('UPSTREAM', 'Sumber anime mengembalikan HTTP ' + response.status + '.');
  }
  const body = await response.text();
  if (opts.json) {
    try {
      return JSON.parse(body);
    } catch {
      fail('UPSTREAM_FORMAT', 'Respons JSON dari sumber anime tidak valid.');
    }
  }
  return body;
}

module.exports = {
  fail,
  decodeHtml,
  stripHtml,
  attribute,
  absoluteUrl,
  normalizeSlug,
  pageNumber,
  genreValues,
  hasBlockedGenre,
  cleanGenres,
  isSafeAnime,
  assertSafeQuery,
  request
};
