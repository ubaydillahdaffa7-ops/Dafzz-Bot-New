'use strict';

const nonton = require('./NontonAnime.cjs');
const play = require('./Animeplay.cjs');
const {
  normalizeSlug,
  pageNumber,
  isSafeAnime,
  assertSafeQuery,
  cleanGenres
} = require('./anime-helper.cjs');

function cap(value, limit) {
  const text = String(value == null ? '' : value);
  return text.length > limit ? text.slice(0, limit - 1) + '…' : text;
}

function listCard(items, limit) {
  const rows = (Array.isArray(items) ? items : []).filter(isSafeAnime).slice(0, limit || 10);
  if (!rows.length) return 'Tidak ada anime yang ditemukan.';
  return rows.map(function (item, index) {
    const title = item.title || item.name || 'Tanpa judul';
    const meta = [];
    if (item.year) meta.push(String(item.year));
    if (item.type) meta.push(String(item.type));
    if (item.episodes) meta.push('EP ' + item.episodes);
    if (item.episodeLabel) meta.push(String(item.episodeLabel));
    if (item.rating || item.score) meta.push('Rating ' + (item.rating || item.score));
    const url = item.url || (item.slug ? 'Slug: ' + item.slug : '');
    return (index + 1) + '. *' + cap(title, 100) + '*' +
      (meta.length ? '\n   ' + meta.join(' • ') : '') +
      (url ? '\n   ' + url : '');
  }).join('\n\n');
}

function formatDetail(item) {
  const lines = [
    '◈ *' + cap(item.title || item.slug || 'Detail Anime', 120) + '*'
  ];
  const fields = [
    ['Judul Jepang', item.japaneseTitle],
    ['Tipe', item.type || item.format],
    ['Status', item.status],
    ['Tahun', item.year],
    ['Episode', item.episodeCount],
    ['Rating', item.rating || item.score],
    ['Studio', item.studio],
    ['Durasi', item.duration]
  ];
  for (const field of fields) {
    if (field[1] != null && field[1] !== '') lines.push('▸ ' + field[0] + ': ' + field[1]);
  }
  const genres = cleanGenres(item.genres || []);
  if (genres.length) lines.push('▸ Genre: ' + genres.join(', '));
  if (item.synopsis) lines.push('\n*Sinopsis*\n' + cap(item.synopsis, 1300));
  if (item.url) lines.push('\n' + item.url);
  if (Array.isArray(item.episodes) && item.episodes.length) {
    lines.push('\n*Episode tersedia*');
    lines.push(item.episodes.slice(0, 8).map(function (episode) {
      return '• EP ' + episode.number + (episode.url ? ' — ' + episode.url : '');
    }).join('\n'));
    if (item.episodes.length > 8) lines.push('… dan ' + (item.episodes.length - 8) + ' episode lainnya.');
  }
  return cap(lines.join('\n'), 3500);
}

function formatSchedule(result) {
  const lines = ['◈ *JADWAL ANIME — ' + String(result.day || '').toUpperCase() + '*'];
  const featured = Array.isArray(result.featured) ? result.featured : [];
  if (featured.length) {
    lines.push('\n*Pilihan utama*');
    lines.push(listCard(featured, 8));
  }
  const timeline = result.timeline && typeof result.timeline === 'object' ? result.timeline : {};
  for (const hour of Object.keys(timeline).sort()) {
    const items = Array.isArray(timeline[hour]) ? timeline[hour].filter(isSafeAnime) : [];
    if (!items.length) continue;
    lines.push('\n*' + hour + '*');
    lines.push(items.slice(0, 5).map(function (item) {
      return '• *' + cap(item.title, 90) + '* — EP ' + (item.episode || '-') +
        (item.releaseTime ? ' (' + item.releaseTime + ')' : '') +
        (item.url ? '\n  ' + item.url : '');
    }).join('\n'));
  }
  return cap(lines.join('\n'), 3500);
}

function formatEpisodes(result) {
  const rows = Array.isArray(result) ? result : (Array.isArray(result && result.episodes) ? result.episodes : []);
  if (!rows.length) return 'Daftar episode tidak ditemukan atau belum tersedia.';
  const title = result && result.title ? result.title : 'Daftar Episode';
  const lines = ['◈ *' + cap(title, 100) + '*', 'Total: ' + rows.length + ' episode', ''];
  for (const episode of rows.slice(0, 20)) {
    lines.push('• *EP ' + (episode.number || episode.episode_number || '-') + '* ' + (episode.title || ''));
    if (episode.url) lines.push('  ' + episode.url);
    const downloads = Array.isArray(episode.downloads) ? episode.downloads.slice(0, 2) : [];
    for (const download of downloads) {
      if (download && download.url) lines.push('  ↳ ' + (download.label || 'Link') + ': ' + download.url);
    }
  }
  if (rows.length > 20) lines.push('\n… dan ' + (rows.length - 20) + ' episode lainnya.');
  return cap(lines.join('\n'), 3500);
}

function parseSlugEpisode(value) {
  const parts = String(value || '').split('|');
  let slugText = parts[0].trim();
  let episode = parts[1] ? Number(parts[1].trim()) : 1;
  if (parts.length === 1) {
    const lastNumber = slugText.match(/^(.*)\s+(\d+)$/);
    if (lastNumber) {
      slugText = lastNumber[1].trim();
      episode = Number(lastNumber[2]);
    }
  }
  if (!Number.isFinite(episode) || episode < 1) episode = 1;
  return {
    slug: normalizeSlug(slugText),
    episode: Math.min(9999, Math.floor(episode))
  };
}

function formatNontonStream(result) {
  const lines = [
    '◈ *LINK STREAMING NONTONANIME*',
    '*Anime:* ' + result.slug,
    '*Episode:* ' + (result.episode && result.episode.number || '-')
  ];
  const downloads = result.episode && Array.isArray(result.episode.downloads) ? result.episode.downloads : [];
  if (downloads.length) {
    lines.push('\n*Link unduhan episode*');
    for (const item of downloads.slice(0, 8)) lines.push('• ' + item.label + '\n  ' + item.url);
  }
  lines.push('\n*Server streaming*');
  for (const server of (result.servers || []).slice(0, 6)) {
    lines.push('• *' + (server.name || 'Server') + '* (' + (server.host || 'host tidak diketahui') + ')');
    if (server.directUrl) lines.push('  Direct: ' + server.directUrl);
    if (server.embedUrl) lines.push('  Embed: ' + server.embedUrl);
  }
  lines.push('\nCatatan: bot menampilkan tautan sumber; file video tidak dikirim langsung.');
  return cap(lines.join('\n'), 3500);
}

function formatPlayStream(result) {
  const lines = [
    '◈ *LINK STREAMING ANIMEPLAY*',
    '*Anime:* ' + result.slug,
    '*Episode:* ' + result.episode,
    result.title ? '*Judul:* ' + result.title : ''
  ].filter(Boolean);
  const groups = [
    ['Server video', result.servers],
    ['Embed', result.embeds],
    ['Tautan eksternal', result.downloads]
  ];
  for (const group of groups) {
    const rows = Array.isArray(group[1]) ? group[1] : [];
    if (!rows.length) continue;
    lines.push('\n*' + group[0] + '*');
    for (const row of rows.slice(0, 8)) {
      lines.push('• ' + (row.label || 'Sumber') + (row.quality ? ' (' + row.quality + ')' : ''));
      lines.push('  ' + row.url);
    }
  }
  lines.push('\nCatatan: bot menampilkan tautan sumber; file video tidak dikirim langsung.');
  return cap(lines.join('\n'), 3500);
}

function fallbackError(error) {
  return !!error && ['NOT_FOUND', 'UPSTREAM', 'UPSTREAM_FORMAT', 'NOT_LIVE', 'NETWORK', 'TIMEOUT'].includes(error.code);
}

function candidateSlug(item) {
  if (!item || typeof item !== 'object') return null;
  if (item.slug) {
    try { return normalizeSlug(item.slug); } catch {}
  }
  if (item.url) {
    try {
      const parts = new URL(item.url).pathname.split('/').filter(Boolean);
      const slug = parts[0] === 'anime' ? parts[1] : parts[0];
      if (slug) return normalizeSlug(slug.replace(/-episode-\d+$/i, ''));
    } catch {}
  }
  return null;
}

function chooseSearchResult(items, query) {
  const key = String(query || '').trim().toLowerCase();
  const list = Array.isArray(items) ? items : (items && Array.isArray(items.items) ? items.items : []);
  const rows = list.filter(isSafeAnime)
    .map(item => ({ item, slug: candidateSlug(item) }))
    .filter(row => row.slug);
  if (!rows.length) return null;
  const score = (item, slug) => {
    const title = String(item.title || item.name || '').toLowerCase();
    if (title === key) return 0;
    if (slug.toLowerCase() === key) return 1;
    if (title.includes(key)) return 2;
    if (slug.toLowerCase().includes(key)) return 3;
    return 4;
  };
  return rows.sort((x, y) => score(x.item, x.slug) - score(y.item, y.slug))[0];
}

function hasResolvedData(method, result) {
  if (!result || typeof result !== 'object') return false;
  if (method === 'episodes') {
    if (Array.isArray(result)) return result.length > 0;
    return Array.isArray(result.episodes) && result.episodes.length > 0;
  }
  if (method === 'detail') {
    const title = String(result.title || '').trim().toLowerCase();
    const slug = String(result.slug || '').trim().toLowerCase();
    return Number(result.episodeCount) > 0 ||
      (Array.isArray(result.episodes) && result.episodes.length > 0) ||
      (Array.isArray(result.genres) && result.genres.length > 0) ||
      (String(result.synopsis || '').trim().length > 30) ||
      (!!title && !!slug && title !== slug);
  }
  if (method === 'stream') {
    return ['servers', 'embeds', 'downloads'].some(key => Array.isArray(result[key]) && result[key].length > 0);
  }
  return true;
}

async function callWithSlugResolution(engine, query, method, extraArgs) {
  const value = String(query || '').trim();
  const args = Array.isArray(extraArgs) ? extraArgs : [];
  let lastError = null;
  try {
    const direct = await engine[method](normalizeSlug(value), ...args);
    if (hasResolvedData(method, direct)) return direct;
    lastError = Object.assign(new Error('Data anime tidak ditemukan.'), { code: 'NOT_FOUND' });
  } catch (error) {
    if (!fallbackError(error)) throw error;
    lastError = error;
  }

  const selected = chooseSearchResult(await engine.search(value), value);
  if (!selected) throw lastError || Object.assign(new Error('Anime tidak ditemukan.'), { code: 'NOT_FOUND' });
  const result = await engine[method](selected.slug, ...args);
  if (!hasResolvedData(method, result)) {
    throw Object.assign(new Error('Data anime atau episode tidak ditemukan.'), { code: 'NOT_FOUND' });
  }
  return result;
}

async function callAcrossAnimeSources(query, method, extraArgs) {
  let lastError = null;
  for (const engine of [nonton, play]) {
    try {
      return await callWithSlugResolution(engine, query, method, extraArgs);
    } catch (error) {
      if (!fallbackError(error)) throw error;
      lastError = error;
    }
  }
  throw lastError || Object.assign(new Error('Anime tidak ditemukan.'), { code: 'NOT_FOUND' });
}

function dayCode(value) {
  const map = {
    senin: 'mon', sen: 'mon', monday: 'mon',
    selasa: 'tue', sel: 'tue', tuesday: 'tue',
    rabu: 'wed', rab: 'wed', wednesday: 'wed',
    kamis: 'thu', kam: 'thu', thursday: 'thu',
    jumat: 'fri', jum: 'fri', friday: 'fri',
    sabtu: 'sat', sab: 'sat', saturday: 'sat',
    minggu: 'sun', min: 'sun', sunday: 'sun'
  };
  const key = String(value || 'wed').toLowerCase();
  return map[key] || key;
}

async function handler(m, ctx) {
  const context = ctx || {};
  const command = String(context.command || '').toLowerCase();
  const input = String(context.text || '').trim();
  const args = input ? input.split(/\s+/) : [];

  try {
    switch (command) {
      case 'anime': {
        const results = await Promise.allSettled([nonton.featured(), play.home()]);
        const featured = results[0].status === 'fulfilled' ? results[0].value : [];
        const home = results[1].status === 'fulfilled' ? results[1].value : { sections: [], hero: [] };
        const lines = ['◈ *ANIME — PILIHAN HARI INI*'];
        if (featured.length) {
          lines.push('\n*Featured NontonAnime*');
          lines.push(listCard(featured, 5));
        }
        if (home.hero && home.hero.length) {
          lines.push('\n*Pilihan AnimePlay*');
          lines.push(listCard(home.hero, 4));
        }
        for (const section of (home.sections || []).slice(0, 2)) {
          lines.push('\n*' + cap(section.title, 70) + '*');
          lines.push(listCard(section.items, 5));
        }
        if (lines.length === 1) throw new Error('Kedua sumber anime belum dapat memberikan data.');
        return m.reply(cap(lines.join('\n'), 3500));
      }

      case 'animesearch': {
        if (!input) return m.reply('Masukkan judul anime.\nContoh: .animesearch frieren');
        assertSafeQuery(input);
        let items = [];
        let source = 'NontonAnime';
        try { items = await nonton.search(input); }
        catch (error) { if (!fallbackError(error)) throw error; }
        if (!items.length) {
          source = 'AnimePlay';
          items = await play.search(input);
        }
        if (!items.length) return m.reply('Anime tidak ditemukan pada kedua sumber.');
        return m.reply('◈ *HASIL PENCARIAN ANIME*\nSumber: ' + source + '\nKata kunci: ' + input + '\n\n' + listCard(items, 10));
      }

      case 'animehome': {
        const tab = (args[0] || 'terbaru').toLowerCase();
        const page = pageNumber(args[1]);
        const result = await nonton.home({ tab, page });
        return m.reply('◈ *ANIME HOME — ' + tab.toUpperCase() + '*\nHalaman: ' + result.page + '\n\n' + listCard(result.items, 10));
      }

      case 'animetrending': {
        const result = await nonton.trending({
          season: args[0] || '',
          year: args[1] || '',
          page: pageNumber(args[2])
        });
        return m.reply('◈ *ANIME TRENDING*\nHalaman: ' + result.page + '\n\n' + listCard(result.items, 10));
      }

      case 'animebest': {
        const result = await play.best({ page: pageNumber(args[0]) });
        return m.reply('◈ *ANIME TERBAIK — ANIMEPLAY*\nHalaman: ' + result.page + '\n\n' + listCard(result.items, 10));
      }

      case 'animerandom': {
        const random = await play.random();
        let detail;
        try { detail = await play.detail(random.slug); }
        catch (error) {
          if (!fallbackError(error)) throw error;
          return m.reply('◈ *ANIME ACAK*\nSlug: ' + random.slug + '\n' + random.url);
        }
        return m.reply('◈ *ANIME ACAK*\n\n' + formatDetail(detail));
      }

      case 'animeschedule': {
        const result = await nonton.schedule(dayCode(args[0] || 'wed'));
        return m.reply(formatSchedule(result));
      }

      case 'animegenre': {
        if (!input) {
          const results = await Promise.allSettled([nonton.genres(), play.genres()]);
          const left = results[0].status === 'fulfilled' ? results[0].value : [];
          const right = results[1].status === 'fulfilled' ? results[1].value : [];
          const merged = new Map();
          for (const item of left.concat(right)) {
            if (item && item.slug && item.name) merged.set(String(item.slug), item.name);
          }
          const rows = Array.from(merged.entries()).slice(0, 35).map(function (entry, index) {
            return (index + 1) + '. ' + entry[1] + ' — ' + entry[0];
          });
          return m.reply('◈ *DAFTAR GENRE ANIME*\n' + (rows.length ? rows.join('\n') : 'Daftar genre belum tersedia.') +
            '\n\nGunakan: .animegenre <slug> [halaman]');
        }
        const slug = normalizeSlug(args[0]);
        const result = await play.byGenre(slug, { page: pageNumber(args[1]) });
        return m.reply('◈ *GENRE: ' + slug.toUpperCase() + '*\nHalaman: ' + result.page + '\n\n' + listCard(result.items, 10));
      }

      case 'animecatalog': {
        const result = await nonton.catalog({ page: pageNumber(args[0]) });
        return m.reply('◈ *KATALOG ANIME*\nHalaman: ' + result.page +
          (result.nextPage ? '\nHalaman berikutnya: ' + result.nextPage : '') +
          '\n\n' + listCard(result.items, 10));
      }

      case 'animelist': {
        const result = await nonton.animeList(pageNumber(args[0]));
        return m.reply('◈ *DAFTAR ANIME*\nHalaman: ' + result.page + ' / ' + result.totalPages +
          '\n\n' + listCard(result.items, 10));
      }

      case 'animeongoing':
      case 'animecompleted':
      case 'animeupcoming':
      case 'animemovie': {
        const page = pageNumber(args[0]);
        const labels = {
          animeongoing: 'ANIME ONGOING',
          animecompleted: 'ANIME COMPLETED',
          animeupcoming: 'ANIME UPCOMING',
          animemovie: 'ANIME MOVIE'
        };
        const method = {
          animeongoing: nonton.ongoing,
          animecompleted: nonton.completed,
          animeupcoming: nonton.upcoming,
          animemovie: nonton.movies
        }[command];
        const result = await method(page);
        return m.reply('◈ *' + labels[command] + '*\nHalaman: ' + result.page +
          (result.nextPage ? '\nHalaman berikutnya: ' + result.nextPage : '') +
          '\n\n' + listCard(result.items, 10));
      }

      case 'animedetail': {
        if (!input) return m.reply('Masukkan judul atau slug anime.\\nContoh: .animedetail Frieren');
        const result = await callAcrossAnimeSources(input, 'detail');
        return m.reply(formatDetail(result));
      }

      case 'animeeps': {
        if (!input) return m.reply('Masukkan judul atau slug anime.\\nContoh: .animeeps Frieren');
        const result = await callAcrossAnimeSources(input, 'episodes');
        return m.reply(formatEpisodes(result));
      }

      case 'animedl': {
        if (!input) return m.reply('Masukkan judul/slug dan nomor episode.\\nContoh: .animedl Frieren | 1');
        const target = parseSlugEpisode(input);
        const result = await callWithSlugResolution(nonton, target.slug, 'stream', [target.episode]);
        return m.reply(formatNontonStream(result));
      }

      case 'animeplaydl': {
        if (!input) return m.reply('Masukkan judul/slug dan nomor episode.\\nContoh: .animeplaydl Frieren | 1');
        const target = parseSlugEpisode(input);
        const result = await callWithSlugResolution(play, target.slug, 'stream', [target.episode]);
        return m.reply(formatPlayStream(result));
      }

      default:
        return false;
    }
  } catch (error) {
    const code = error && error.code;
    if (code === 'CONTENT_FILTERED') return m.reply('Permintaan ini tidak tersedia.');
    if (code === 'NOT_FOUND') return m.reply('Data anime atau episode tidak ditemukan. Periksa kembali slug yang digunakan.');
    if (code === 'INVALID') return m.reply('Format perintah atau argumen tidak valid. Periksa contoh penggunaan pada .anime.');
    console.error('[Anime Module]', command, error);
    return m.reply('Gagal memproses perintah Anime. Sumber mungkin sedang tidak tersedia; coba lagi nanti.');
  }
}

handler.command = [
  'anime',
  'animesearch',
  'animehome',
  'animetrending',
  'animebest',
  'animerandom',
  'animeschedule',
  'animegenre',
  'animecatalog',
  'animelist',
  'animeongoing',
  'animecompleted',
  'animeupcoming',
  'animemovie',
  'animedetail',
  'animeeps',
  'animedl',
  'animeplaydl'
];
handler.tags = ['anime'];
handler.help = [
  'anime',
  'animesearch <judul>',
  'animehome [terbaru|populer|top-rated] [halaman]',
  'animetrending [musim] [tahun] [halaman]',
  'animebest [halaman]',
  'animerandom',
  'animeschedule [hari]',
  'animegenre [slug] [halaman]',
  'animecatalog [halaman]',
  'animelist [halaman]',
  'animeongoing [halaman]',
  'animecompleted [halaman]',
  'animeupcoming [halaman]',
  'animemovie [halaman]',
  'animedetail <slug>',
  'animeeps <slug>',
  'animedl <slug> | <episode>',
  'animeplaydl <slug> | <episode>'
];

module.exports = handler;
