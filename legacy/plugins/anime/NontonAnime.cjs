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

const BASE = 'https://nontonanime.id';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

async function get(path, json) {
  const url = new URL(String(path || '/'), BASE);
  if (url.origin !== BASE) fail('INVALID_URL', 'Alamat sumber anime tidak valid.');
  return request(url.href, {
    json: !!json,
    timeout: 18000,
    headers: {
      'User-Agent': UA,
      'Accept': json ? 'application/json' : 'text/html,application/xhtml+xml',
      ...(json ? { 'X-Requested-With': 'XMLHttpRequest' } : {}),
      'Referer': BASE + '/'
    }
  });
}

function slugOf(url) {
  const match = String(url || '').match(/\/anime\/([a-z0-9-]+)/i);
  return match ? match[1].toLowerCase() : null;
}

function parseCards(html) {
  const source = String(html || '');
  const items = [];
  const seen = new Set();
  const positions = Array.from(source.matchAll(/href=["'](?:https?:\/\/(?:www\.)?nontonanime\.id)?\/anime\/([a-z0-9-]+)\/?["']/gi));

  for (let index = 0; index < positions.length; index++) {
    const slug = positions[index][1].toLowerCase();
    if (seen.has(slug)) continue;

    const start = positions[index].index;
    const next = positions[index + 1] ? positions[index + 1].index : Math.min(source.length, start + 8000);
    const body = source.slice(start, Math.min(next, start + 8000));
    const popup = body.match(/showPopup\(\$event,\s*(\{&quot;[\s\S]*?\})\s*\)/i);
    let extra = {};
    if (popup) {
      try { extra = JSON.parse(decodeHtml(popup[1])); } catch {}
    }

    const titleTag = body.match(/<[^>]*class=["'][^"']*anime-card-title-v1[^"']*["'][^>]*>[\s\S]*?<\/[^>]+>/i);
    const headingTag = body.match(/<h3\b[^>]*>[\s\S]*?<\/h3>/i);
    const imageTag = body.match(/<img\b[^>]*>/i);
    const title = decodeHtml(extra.title || attribute(headingTag && headingTag[0], 'title') ||
      stripHtml(titleTag && titleTag[0]) || stripHtml(headingTag && headingTag[0]) ||
      attribute(imageTag && imageTag[0], 'alt') || '').trim();
    if (!title) continue;

    const poster = attribute(imageTag && imageTag[0], 'src') ||
      attribute(imageTag && imageTag[0], 'data-src') || extra.header_url || null;
    const badges = Array.from(body.matchAll(/<span\b[^>]*class=["'][^"']*badge[^"']*["'][^>]*>([\s\S]*?)<\/span>/gi))
      .map(function (match) { return stripHtml(match[1]); })
      .filter(Boolean);
    const status = (body.match(/status-dot[^>]*title=["']([^"']+)["']/i) || [])[1] || null;
    const plain = stripHtml(body);
    const progress = plain.match(/(\d+)\s*\/\s*(\d+)/);
    const yearBadge = badges.find(function (badge) { return /^\d{4}$/.test(badge); });
    const meta = plain.match(/\b(tv|movie|ona|ova|special)\s*[•|]\s*(\d{4}|N\/A)/i);
    const rawGenres = extra.genres || [];
    if (hasBlockedGenre(rawGenres)) continue;
    const genres = cleanGenres(rawGenres);

    const item = {
      slug,
      title,
      url: BASE + '/anime/' + slug,
      poster: absoluteUrl(poster, BASE),
      type: extra.type || badges[0] || (meta && meta[1]) || null,
      year: Number(extra.year || yearBadge || (meta && meta[2])) || null,
      rating: Number(extra.rating) || null,
      synopsis: extra.synopsis || null,
      genres,
      status,
      episodes: badges.map(function (badge) { return badge.match(/^\d+$/); })
        .filter(Boolean).map(function (match) { return Number(match[0]); }).pop() || null,
      progress: progress ? { latest: Number(progress[1]), total: Number(progress[2]) } : null,
      watchUrl: absoluteUrl(extra.watch_url, BASE)
    };
    if (!isSafeAnime(item)) continue;
    seen.add(slug);
    items.push(item);
  }
  return items;
}

async function featured() {
  const html = await get('/', false);
  return String(html).split('<div class="swiper-slide">').slice(1, 13).map(function (slide) {
    const href = (slide.match(/href=["']((?:https?:\/\/nontonanime\.id)?\/anime\/[a-z0-9-]+\/?)["']/i) || [])[1];
    const slug = slugOf(href);
    const imageTag = slide.match(/<img\b[^>]*>/i);
    const title = attribute(imageTag && imageTag[0], 'alt') || slug || '';
    const plain = stripHtml(slide);
    const head = plain.match(/^(TV|ONA|OVA|Movie|Special)\s+([\d.]+)\s+(\d+)\s+mins?/i);
    const watch = (slide.match(/href=["'](https:\/\/nontonanime\.id\/[a-z0-9-]+-episode-\d+)["']/i) || [])[1];
    const item = {
      slug,
      title,
      url: slug ? BASE + '/anime/' + slug : null,
      poster: absoluteUrl(attribute(imageTag && imageTag[0], 'src'), BASE),
      type: head ? head[1] : null,
      rating: head ? Number(head[2]) : null,
      duration: head ? Number(head[3]) : null,
      latestEpisode: Number((plain.match(/\bEP\s*(\d+)/i) || [])[1]) || null,
      watchUrl: absoluteUrl(watch, BASE)
    };
    return isSafeAnime(item) && slug ? item : null;
  }).filter(Boolean);
}

async function home(options) {
  const opts = options || {};
  const tab = String(opts.tab || 'terbaru').toLowerCase();
  if (!['terbaru', 'populer', 'top-rated'].includes(tab)) fail('INVALID', 'Tab home tidak dikenal.');
  const page = pageNumber(opts.page);
  const data = await get('/ajax/animes?tab=' + encodeURIComponent(tab) + '&page=' + page, true);
  const html = typeof data.html === 'string' ? data.html : (data.data && typeof data.data.html === 'string' ? data.data.html : '');
  return { tab, page, items: parseCards(html) };
}

async function search(query) {
  const value = String(query || '').trim();
  if (value.length < 2) fail('INVALID', 'Masukkan minimal dua karakter untuk pencarian.');
  assertSafeQuery(value);
  const data = await get('/live-search?q=' + encodeURIComponent(value), true);
  const rows = Array.isArray(data.data) ? data.data : (Array.isArray(data.results) ? data.results : (Array.isArray(data) ? data : []));
  return rows.map(function (item) {
    if (hasBlockedGenre(item.genres || [])) return null;
    return {
      id: item.id,
      title: item.title || item.name || '',
      slug: item.slug || slugOf(item.url),
      url: absoluteUrl(item.url || (item.slug ? '/anime/' + item.slug : ''), BASE),
      poster: absoluteUrl(item.poster || item.image, BASE),
      type: item.type || null,
      year: Number(item.release_year || item.year) || null,
      episodes: Number(item.episodes) || null,
      duration: item.duration || null,
      rating: Number(item.rating) || null,
      genres: cleanGenres(item.genres || [])
    };
  }).filter(isSafeAnime);
}

function nextPageFrom(value) {
  if (!value) return null;
  try {
    const page = Number(new URL(value, BASE).searchParams.get('page'));
    return Number.isFinite(page) && page > 0 ? page : null;
  } catch {
    return null;
  }
}

async function catalog(options) {
  const opts = options || {};
  const page = pageNumber(opts.page);
  if (opts.genre && hasBlockedGenre(opts.genre)) fail('CONTENT_FILTERED', 'Kategori ini tidak tersedia.');
  const params = new URLSearchParams();
  if (opts.q) {
    assertSafeQuery(opts.q);
    params.set('q', String(opts.q));
  }
  if (opts.year) params.set('year', String(opts.year));
  if (opts.status) params.set('status', String(opts.status));
  if (opts.type) params.set('type', String(opts.type));
  if (opts.genre) params.set('genre', String(opts.genre));
  if (page > 1) params.set('page', String(page));
  const path = '/search' + (params.toString() ? '?' + params.toString() : '');

  if (page > 1) {
    const data = await get(path, true);
    return { page, items: parseCards(data.html || ''), nextPage: nextPageFrom(data.next_url) };
  }
  const html = await get(path, false);
  const next = html.match(/let\s+nextUrl\s*=\s*["']([^"']+)["']/i);
  return { page: 1, items: parseCards(html), nextPage: nextPageFrom(next && decodeHtml(next[1])) };
}

async function genres() {
  const html = await get('/search', false);
  const items = [];
  const seen = new Set();
  for (const match of html.matchAll(/selectOption\(['"]genre['"],\s*['"]([^'"]+)['"],\s*['"]([^'"]+)['"]\)/g)) {
    const slug = match[1];
    const name = decodeHtml(match[2]);
    if (seen.has(slug) || hasBlockedGenre(name) || hasBlockedGenre(slug)) continue;
    seen.add(slug);
    items.push({ slug, name });
  }
  for (const match of html.matchAll(/<option\b[^>]*value=["']([^"']+)["'][^>]*>([\s\S]*?)<\/option>/gi)) {
    const slug = decodeHtml(match[1]).trim();
    const name = stripHtml(match[2]);
    if (!slug || !name || seen.has(slug) || hasBlockedGenre(name) || hasBlockedGenre(slug)) continue;
    seen.add(slug);
    items.push({ slug, name });
  }
  return items;
}

async function animeList(value) {
  const page = pageNumber(value);
  const html = await get('/anime-list' + (page > 1 ? '?page=' + page : ''), false);
  const pages = Array.from(String(html).matchAll(/anime-list\?page=(\d+)/g)).map(function (match) { return Number(match[1]); });
  return { page, totalPages: Math.max(page, ...pages), items: parseCards(html) };
}

async function trending(options) {
  const opts = options || {};
  const page = pageNumber(opts.page);
  const params = new URLSearchParams();
  if (opts.season) params.set('season', String(opts.season));
  if (opts.year) params.set('year', String(opts.year));
  if (page > 1) params.set('page', String(page));
  const html = await get('/trending' + (params.toString() ? '?' + params.toString() : ''), false);
  return { page, items: parseCards(html) };
}

async function schedule(day) {
  const value = String(day || 'wed').toLowerCase();
  const days = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  if (!days.includes(value)) fail('INVALID', 'Hari jadwal harus mon/tue/wed/thu/fri/sat/sun.');
  const data = await get('/schedule/data/' + value, true);
  const mapItem = function (item) {
    const mapped = {
      title: item.anime_title || '',
      slug: item.anime_slug || '',
      url: absoluteUrl(item.anime_slug ? '/anime/' + item.anime_slug : '', BASE),
      cover: absoluteUrl(item.anime_cover, BASE),
      episode: item.episode_number || null,
      releaseTime: item.release_time || null,
      releaseStatus: item.release_status || null,
      isToday: Boolean(item.is_today)
    };
    return isSafeAnime(mapped) ? mapped : null;
  };
  const featuredItems = (Array.isArray(data.featured) ? data.featured : []).map(mapItem).filter(Boolean);
  const timeline = {};
  for (const entry of Object.entries(data.timeline || {})) {
    timeline[entry[0]] = (Array.isArray(entry[1]) ? entry[1] : []).map(mapItem).filter(Boolean);
  }
  return { day: value, featured: featuredItems, timeline };
}

function extractArray(source, marker) {
  const text = String(source || '');
  const markerAt = text.indexOf(marker);
  if (markerAt < 0) return [];
  const start = text.indexOf('[', markerAt + marker.length);
  if (start < 0) return [];
  let depth = 0;
  let quote = '';
  let escaped = false;
  for (let index = start; index < text.length; index++) {
    const char = text[index];
    if (quote) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === quote) quote = '';
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (char === '[') depth++;
    if (char === ']') {
      depth--;
      if (depth === 0) {
        try {
          const result = JSON.parse(text.slice(start, index + 1));
          return Array.isArray(result) ? result : [];
        } catch {
          return [];
        }
      }
    }
  }
  return [];
}

function parseEpisodes(html) {
  const rows = extractArray(html, 'allEpisodes');
  return rows.filter(function (item) { return item && typeof item === 'object'; });
}

function episodeView(slug, episode) {
  const downloads = [];
  for (let index = 1; index <= 6; index++) {
    const label = episode['download_label_' + index];
    const url = absoluteUrl(episode['download_url_' + index], BASE);
    if (label && url) downloads.push({ label: String(label), url });
  }
  return {
    id: episode.id || null,
    number: Number(episode.episode_number) || null,
    title: episode.title || null,
    description: episode.description || null,
    thumbnail: absoluteUrl(episode.thumbnail, BASE),
    duration: episode.duration == null ? null : episode.duration,
    airDate: episode.air_date || null,
    views: episode.views == null ? null : episode.views,
    filler: Boolean(episode.is_filler),
    requiredRole: episode.required_role || null,
    url: BASE + '/' + slug + '-episode-' + (Number(episode.episode_number) || 1),
    downloads
  };
}

async function detail(value) {
  const slug = normalizeSlug(value);
  const html = await get('/anime/' + encodeURIComponent(slug), false);
  const plain = stripHtml(html);
  const fields = {};
  for (const match of html.matchAll(/<div class=["']info-item["']>\s*<h3>([^<]+)<\/h3>\s*<p>([\s\S]*?)<\/p>/gi)) {
    fields[stripHtml(match[1])] = stripHtml(match[2]);
  }
  const title = decodeHtml((html.match(/<meta\s+property=["']og:title["']\s+content=["']Nonton\s+(.+?)\s+Subtitle Indonesia["']/i) || [])[1] || slug);
  const synopsis = decodeHtml((html.match(/<meta\s+name=["']description["']\s+content=["']([^"']+)["']/i) || [])[1] || '');
  const episodes = parseEpisodes(html);
  const rawGenres = fields.Genres || '';
  if (hasBlockedGenre(rawGenres)) fail('CONTENT_FILTERED', 'Judul ini tidak tersedia.');
  const status = (plain.match(/\b(Ongoing|Completed|Upcoming)\b/i) || [])[1] || null;
  const yearMatch = plain.match(/\b(?:19|20)\d{2}\b/);
  const ratingMatch = String(fields.Rating || '').match(/[\d.]+/);
  const episodeMatch = String(fields.Episode || '').match(/\d+/);
  const item = {
    slug,
    title,
    url: BASE + '/anime/' + slug,
    japaneseTitle: fields['Japanese Title'] || null,
    type: fields.Type || null,
    aired: fields.Aired || null,
    episodeCount: episodeMatch ? Number(episodeMatch[0]) : episodes.length,
    rating: ratingMatch ? Number(ratingMatch[0]) : null,
    studio: fields.Studio || null,
    genres: cleanGenres(rawGenres),
    status,
    year: yearMatch ? Number(yearMatch[0]) : null,
    synopsis,
    episodesAvailable: episodes.length
  };
  if (!isSafeAnime(item)) fail('CONTENT_FILTERED', 'Judul ini tidak tersedia.');
  return item;
}

async function episodes(value) {
  const slug = normalizeSlug(value);
  const html = await get('/anime/' + encodeURIComponent(slug), false);
  return parseEpisodes(html).map(function (episode) { return episodeView(slug, episode); });
}

function directUrl(embedUrl) {
  const match = String(embedUrl || '').match(/\/stream\/v2\/([A-Za-z0-9+/_=-]+)/i);
  if (!match) return null;
  try {
    let decoded = Buffer.from(match[1], 'base64').toString('utf8').trim();
    const nested = decoded.match(/\/stream\/v2\/([A-Za-z0-9+/_=-]+)/i);
    if (nested) decoded = Buffer.from(nested[1], 'base64').toString('utf8').trim();
    return absoluteUrl(decoded, BASE);
  } catch {
    return null;
  }
}

async function stream(value, episodeNumber) {
  const slug = normalizeSlug(value);
  const number = Math.max(1, Math.min(9999, Number(episodeNumber) || 1));
  const html = await get('/anime/' + encodeURIComponent(slug), false);
  const episode = parseEpisodes(html).find(function (item) {
    return Number(item.episode_number) === number;
  });
  if (!episode) fail('NOT_FOUND', 'Episode ' + number + ' tidak ditemukan untuk ' + slug + '.');

  const servers = [];
  for (let index = 1; index <= 3; index++) {
    const embedUrl = index === 1 ? episode.video_url : episode['video_url' + index];
    if (!embedUrl) continue;
    const direct = directUrl(embedUrl);
    const selectedUrl = absoluteUrl(embedUrl, BASE);
    if (!selectedUrl) continue;
    let host = null;
    try { host = new URL(direct || selectedUrl).hostname; } catch {}
    servers.push({
      name: episode['server' + index + '_name'] || 'Server ' + index,
      embedUrl: selectedUrl,
      directUrl: direct,
      format: direct ? ((direct.split(/[?#]/)[0].split('.').pop() || '').toLowerCase() || null) : 'embed',
      host
    });
  }
  if (!servers.length) fail('NOT_LIVE', 'Sumber streaming belum tersedia untuk episode ini.');
  return { slug, episode: episodeView(slug, episode), servers };
}

const ongoing = function (page) { return catalog({ status: 'ongoing', page: page }); };
const completed = function (page) { return catalog({ status: 'completed', page: page }); };
const upcoming = function (page) { return catalog({ status: 'upcoming', page: page }); };
const movies = function (page) { return catalog({ type: 'movie', page: page }); };

module.exports = {
  featured,
  home,
  search,
  catalog,
  genres,
  animeList,
  trending,
  schedule,
  detail,
  episodes,
  stream,
  ongoing,
  completed,
  upcoming,
  movies
};
