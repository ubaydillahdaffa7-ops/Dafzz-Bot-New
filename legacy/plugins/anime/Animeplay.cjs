'use strict';

const {
  fail,
  decodeHtml,
  stripHtml,
  attribute,
  absoluteUrl,
  normalizeSlug,
  pageNumber,
  cleanGenres,
  hasBlockedGenre,
  isSafeAnime,
  assertSafeQuery,
  request
} = require('./anime-helper.cjs');

const BASE = 'https://anime-play.com';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

async function get(path) {
  const url = new URL(String(path || '/'), BASE);
  if (url.origin !== BASE) fail('INVALID_URL', 'Alamat AnimePlay tidak valid.');
  return request(url.href, {
    timeout: 18000,
    headers: {
      'User-Agent': UA,
      'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8',
      'Referer': BASE + '/'
    }
  });
}

function parseCards(html) {
  const cards = [];
  const seen = new Set();
  const articles = String(html || '').matchAll(/<article\b[^>]*class=["'][^"']*\banime-card\b[^"']*["'][^>]*>([\s\S]*?)<\/article>/gi);

  for (const match of articles) {
    const block = match[1];
    const titleTag = (block.match(/<a\b[^>]*class=["'][^"']*\bcard-title\b[^"']*["'][^>]*>/i) || [])[0];
    const href = attribute(titleTag, 'href');
    const url = absoluteUrl(href, BASE);
    if (!url) continue;

    let slug = '';
    try { slug = new URL(url).pathname.split('/').filter(Boolean)[0] || ''; } catch {}
    if (!slug || seen.has(slug)) continue;

    const title = attribute(titleTag, 'title') || stripHtml(titleTag || '');
    if (!title) continue;

    const posterTag = (block.match(/<img\b[^>]*>/i) || [])[0];
    const score = block.match(/card-score[^>]*>[\s\S]*?<\/svg>\s*([\d.]+)\s*<\/span>/i) ||
      block.match(/card-score[^>]*>\s*([\d.]+)/i);
    const episode = block.match(/episode-label[^>]*>([^<]+)</i);
    const meta = (block.match(/<div\b[^>]*class=["'][^"']*card-meta[^"']*["'][^>]*>([\s\S]*?)<\/div>/i) || [])[1];
    const metaParts = meta ? Array.from(meta.matchAll(/<span\b[^>]*>([\s\S]*?)<\/span>/gi))
      .map(function (part) { return stripHtml(part[1]); }).filter(Boolean) : [];

    const item = {
      slug,
      title: decodeHtml(title),
      score: score ? Number(score[1]) : null,
      episodeLabel: episode ? stripHtml(episode[1]) : null,
      type: metaParts[0] || null,
      year: metaParts[1] ? (Number(metaParts[1]) || metaParts[1]) : null,
      posterUrl: absoluteUrl(attribute(posterTag, 'src') || attribute(posterTag, 'data-src'), BASE),
      url
    };
    if (!isSafeAnime(item)) continue;
    seen.add(slug);
    cards.push(item);
  }
  return cards;
}

function parseTotal(html) {
  const match = String(html || '').match(/dari\s*<strong>([\d.]+)<\/strong>\s*anime/i);
  return match ? Number(match[1].replace(/\./g, '')) || null : null;
}

async function home() {
  const html = await get('/');
  const sections = [];
  const parts = html.split(/<h2\b[^>]*>([\s\S]*?)<\/h2>/i);
  for (let index = 1; index < parts.length; index += 2) {
    const title = stripHtml(parts[index]);
    const items = parseCards(parts[index + 1] || '');
    if (title && items.length) sections.push({ title, items });
  }
  const seen = new Set();
  const hero = Array.from(html.matchAll(/href=["']\/([a-z0-9-]+)\/episode-1["']/gi))
    .map(function (match) { return match[1]; })
    .filter(function (slug) {
      if (seen.has(slug)) return false;
      seen.add(slug);
      return true;
    })
    .map(function (slug) {
      return { slug, title: slug.replace(/-/g, ' '), url: BASE + '/' + slug, watchUrl: BASE + '/' + slug + '/episode-1' };
    })
    .filter(isSafeAnime);
  return { hero, sections };
}

async function catalog(options) {
  const opts = options || {};
  const page = pageNumber(opts.page);
  if (opts.genre && hasBlockedGenre(opts.genre)) fail('CONTENT_FILTERED', 'Kategori ini tidak tersedia.');
  if (opts.q) assertSafeQuery(opts.q);

  const params = new URLSearchParams();
  if (opts.q) params.set('q', String(opts.q));
  if (opts.genre) params.set('genre', String(opts.genre));
  if (opts.status) params.set('status', String(opts.status));
  if (opts.type) params.set('type', String(opts.type));
  if (opts.year) params.set('tahun', String(opts.year));
  if (opts.season) params.set('musim', String(opts.season));
  if (opts.sort) params.set('sort', String(opts.sort));
  if (page > 1) params.set('page', String(page));

  const query = params.toString();
  const html = await get('/anime' + (query ? '?' + query : ''));
  const items = parseCards(html);
  return { page, total: parseTotal(html), items, hasNext: items.length >= 24 };
}

async function search(query, options) {
  const value = String(query || '').trim();
  if (value.length < 2) fail('INVALID', 'Masukkan minimal dua karakter untuk pencarian.');
  assertSafeQuery(value);
  const opts = options || {};
  return catalog({ q: value, page: opts.page });
}

async function genres() {
  const html = await get('/anime');
  const select = html.match(/<select\b[^>]*name=["']genre["'][^>]*>([\s\S]*?)<\/select>/i);
  if (!select) return [];
  return Array.from(select[1].matchAll(/<option\b[^>]*value=["']([^"']+)["'][^>]*>([\s\S]*?)<\/option>/gi))
    .map(function (match) {
      return { slug: decodeHtml(match[1]).trim(), name: stripHtml(match[2]), url: BASE + '/genre/' + encodeURIComponent(match[1]) };
    })
    .filter(function (item) {
      return item.slug && item.name && !hasBlockedGenre(item.slug) && !hasBlockedGenre(item.name);
    });
}

async function byGenre(value, options) {
  const slug = normalizeSlug(value);
  if (hasBlockedGenre(slug)) fail('CONTENT_FILTERED', 'Kategori ini tidak tersedia.');
  const opts = options || {};
  const page = pageNumber(opts.page);
  const html = await get('/genre/' + encodeURIComponent(slug) + (page > 1 ? '?page=' + page : ''));
  const items = parseCards(html);
  return { genre: slug, page, items, hasNext: items.length >= 24 };
}

async function best(options) {
  const opts = options || {};
  const page = pageNumber(opts.page);
  const html = await get('/anime-terbaik' + (page > 1 ? '?page=' + page : ''));
  const items = parseCards(html);
  return { page, items, hasNext: items.length >= 24 };
}

function detailField(source, label) {
  const text = String(source || '');
  const lower = text.toLowerCase();
  const labels = ['Format', 'Status', 'Episode', 'Durasi', 'Tahun', 'Studio', 'Bahasa'];
  const startAt = lower.indexOf(String(label).toLowerCase() + ' ');
  if (startAt < 0) return null;
  const start = startAt + String(label).length;
  let end = text.length;
  for (const candidate of labels) {
    if (candidate.toLowerCase() === String(label).toLowerCase()) continue;
    const found = lower.indexOf(candidate.toLowerCase() + ' ', start);
    if (found >= 0 && found < end) end = found;
  }
  const value = text.slice(start, end).trim();
  return value || null;
}

async function detail(value) {
  const slug = normalizeSlug(value);
  const html = await get('/' + encodeURIComponent(slug));
  const plain = stripHtml(html);
  const title = decodeHtml((html.match(/<title>\s*Nonton\s+(.+?)\s+Sub Indo\s*<\/title>/i) || [])[1] || slug);
  const score = plain.match(/([\d.]+)\s*\/\s*10\s*Skor/i);
  const poster = html.match(/property=["']og:image["']\s+content=["']([^"']+)["']/i);
  const genreBlock = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>([\s\S]*?)Nonton episode/i);
  const genreSource = genreBlock ? genreBlock[1] : html;
  const genreLinks = Array.from(genreSource.matchAll(/href=["']\/genre\/([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi))
    .map(function (match) { return stripHtml(match[2]); })
    .filter(Boolean);
  const fallbackGenres = genreLinks.length ? genreLinks : (genreBlock ? stripHtml(genreBlock[1]).split(/\s*[•,]\s*/) : []);
  if (hasBlockedGenre(fallbackGenres)) fail('CONTENT_FILTERED', 'Judul ini tidak tersedia.');
  const genres = cleanGenres(fallbackGenres);

  const episodeLinks = Array.from(html.matchAll(/aria-label=["']([^"']*?Episode\s*(\d+)[^"']*)["'][^>]*href=["']([^"']+)["']/gi))
    .map(function (match) {
      return {
        number: Number(match[2]),
        title: decodeHtml(match[1]),
        url: absoluteUrl(match[3], BASE)
      };
    })
    .filter(function (item) { return item.number > 0 && item.url; })
    .sort(function (a, b) { return a.number - b.number; });

  const synopsisMatch = plain.match(/Bagikan\s+(.+?)\s+(?:Series yang sama|Bookmark dan riwayat|Episode\s+\d+|Dari awal)/i);
  const metaDescription = (html.match(/<meta\s+name=["']description["']\s+content=["']([^"']+)["']/i) || [])[1];
  const item = {
    slug,
    title,
    score: score ? Number(score[1]) : null,
    format: detailField(plain, 'Format'),
    status: detailField(plain, 'Status'),
    episodeCount: episodeLinks.length || null,
    duration: detailField(plain, 'Durasi'),
    year: Number(detailField(plain, 'Tahun')) || null,
    studio: detailField(plain, 'Studio'),
    genres,
    synopsis: synopsisMatch ? synopsisMatch[1].trim() : decodeHtml(metaDescription || ''),
    posterUrl: absoluteUrl(poster && poster[1], BASE),
    episodes: episodeLinks,
    url: BASE + '/' + slug
  };
  if (!isSafeAnime(item)) fail('CONTENT_FILTERED', 'Judul ini tidak tersedia.');
  return item;
}

async function episodes(value) {
  const result = await detail(value);
  return { slug: result.slug, title: result.title, episodeCount: result.episodeCount, episodes: result.episodes };
}

function parseSources(html) {
  const source = String(html || '').replace(/\\"/g, '"').replace(/\\\//g, '/');
  const sources = [];
  const seen = new Set();
  const pattern = /\{(?=[^{}]*"mode"\s*:\s*"(?:video|embed|external)")(?=[^{}]*"url"\s*:\s*"[^"]+")[^{}]{0,6000}\}/g;
  for (const match of source.matchAll(pattern)) {
    try {
      const data = JSON.parse(match[0]);
      const url = absoluteUrl(data.url, BASE);
      if (!url || seen.has(url)) continue;
      seen.add(url);
      sources.push({
        id: data.id || null,
        label: data.label || data.name || 'Server',
        quality: data.quality || null,
        mode: String(data.mode || '').toLowerCase(),
        url,
        worker: data.worker === true
      });
    } catch {}
  }
  return sources;
}

async function stream(value, episode) {
  const slug = normalizeSlug(value);
  const number = Math.max(1, Math.min(9999, Number(episode) || 1));
  const html = await get('/' + encodeURIComponent(slug) + '/episode-' + number);
  const title = decodeHtml((html.match(/<h2\b[^>]*>([^<]*Episode\s+\d+[^<]*)<\/h2>/i) || [])[1] || '');
  const sources = parseSources(html);
  if (!sources.length) fail('NOT_LIVE', 'Sumber streaming belum tersedia untuk episode ini.');
  return {
    slug,
    episode: number,
    title,
    servers: sources.filter(function (source) { return source.mode === 'video'; }),
    embeds: sources.filter(function (source) { return source.mode === 'embed'; }),
    downloads: sources.filter(function (source) { return source.mode === 'external'; }),
    url: BASE + '/' + slug + '/episode-' + number
  };
}

async function random() {
  const url = BASE + '/api/random';
  const signal = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
    ? AbortSignal.timeout(15000) : undefined;
  let response;
  try {
    response = await fetch(url, {
      headers: { 'User-Agent': UA, 'Referer': BASE + '/' },
      redirect: 'manual',
      ...(signal ? { signal } : {})
    });
  } catch (error) {
    fail('NETWORK', 'Tidak dapat mengakses fitur anime acak: ' + String(error && error.message || error));
  }

  const location = response.headers.get('location');
  if (location) {
    const target = absoluteUrl(location, BASE);
    if (!target || new URL(target).origin !== BASE) fail('UPSTREAM_FORMAT', 'Alamat hasil acak tidak valid.');
    const slug = new URL(target).pathname.split('/').filter(Boolean)[0] || '';
    if (!slug) fail('NOT_LIVE', 'Anime acak tidak ditemukan.');
    return { slug, url: target };
  }

  if (response.ok) {
    const body = await response.text();
    try {
      const data = JSON.parse(body);
      const target = absoluteUrl(data.url || data.redirect || (data.slug ? '/' + data.slug : ''), BASE);
      if (target && new URL(target).origin === BASE) {
        const slug = new URL(target).pathname.split('/').filter(Boolean)[0] || '';
        if (slug) return { slug, url: target };
      }
    } catch {}
  }
  fail('NOT_LIVE', 'Endpoint anime acak tidak memberikan tujuan yang valid.');
}

module.exports = {
  home,
  catalog,
  search,
  genres,
  byGenre,
  best,
  detail,
  episodes,
  stream,
  random
};
