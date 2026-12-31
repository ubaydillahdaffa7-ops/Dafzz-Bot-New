"use strict";

const axios = require("axios");
const ANILIST_URL = "https://graphql.anilist.co";
const JIKAN_URL = "https://api.jikan.moe/v4";
const CACHE_TTL = 5 * 60 * 1000;
const cache = new Map();
let aniListQueue = Promise.resolve();
let jikanQueue = Promise.resolve();
let lastAniListAt = 0;
let lastJikanAt = 0;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function cached(key, loader) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.time < CACHE_TTL) return Promise.resolve(hit.value);
  return loader().then((value) => {
    cache.set(key, { time: Date.now(), value });
    return value;
  });
}

function aniListRequest(query, variables) {
  const run = async () => {
    const wait = Math.max(0, 2100 - (Date.now() - lastAniListAt));
    if (wait) await sleep(wait);
    lastAniListAt = Date.now();
    const response = await axios.post(ANILIST_URL, { query, variables: variables || {} }, {
      timeout: 12000,
      headers: { "Content-Type": "application/json", Accept: "application/json", "User-Agent": "DAFZZ-Bot/1.0" }
    });
    if (response.data && response.data.errors && response.data.errors.length) {
      throw new Error(response.data.errors.map((item) => item.message).join("; "));
    }
    if (!response.data || !response.data.data) throw new Error("AniList returned an empty response");
    return response.data.data;
  };
  const request = aniListQueue.then(run, run);
  aniListQueue = request.catch(() => {});
  return request;
}

function jikanRequest(path, params) {
  const run = async () => {
    const wait = Math.max(0, 350 - (Date.now() - lastJikanAt));
    if (wait) await sleep(wait);
    lastJikanAt = Date.now();
    const response = await axios.get(JIKAN_URL + path, {
      params: params || {}, timeout: 15000,
      headers: { "User-Agent": "DAFZZ-Bot/1.0" }
    });
    if (!response.data) throw new Error("Jikan returned an empty response");
    return response.data;
  };
  const request = jikanQueue.then(run, run);
  jikanQueue = request.catch(() => {});
  return request;
}

function clean(value, fallback) {
  return typeof value === "string" && value.trim() ? value.trim() : (fallback || "");
}

function mapAniList(media) {
  const studios = media.studios && media.studios.nodes ? media.studios.nodes.map((x) => x.name).filter(Boolean) : [];
  return {
    title: clean(media.title && media.title.english, clean(media.title && media.title.romaji, "Unknown title")),
    titleRomaji: clean(media.title && media.title.romaji),
    titleEnglish: clean(media.title && media.title.english),
    titleNative: clean(media.title && media.title.native),
    score: media.averageScore ? media.averageScore / 10 : "N/A",
    episodes: media.episodes || "?",
    genres: Array.isArray(media.genres) ? media.genres : [],
    synopsis: clean(media.description).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").slice(0, 500),
    image: clean(media.coverImage && media.coverImage.extraLarge, clean(media.coverImage && media.coverImage.large)),
    url: clean(media.siteUrl),
    year: media.seasonYear || "?",
    rank: media.rank || media.popularity || "N/A",
    format: clean(media.format, "N/A"),
    status: clean(media.status, "N/A"),
    season: media.season && media.seasonYear ? media.season + " " + media.seasonYear : "N/A",
    popularity: media.popularity || 0,
    studios,
    nextAiringEpisode: media.nextAiringEpisode || null,
    id: media.id,
    idMal: media.idMal
  };
}

function mapJikan(anime) {
  const studios = anime.studios ? anime.studios.map((x) => x.name).filter(Boolean) : [];
  return {
    title: clean(anime.title_english, clean(anime.title, "Unknown title")),
    titleRomaji: clean(anime.title),
    titleEnglish: clean(anime.title_english),
    titleNative: clean(anime.title_japanese),
    score: anime.score || "N/A",
    episodes: anime.episodes || "?",
    genres: anime.genres ? anime.genres.map((x) => x.name).filter(Boolean) : [],
    synopsis: clean(anime.synopsis).slice(0, 500),
    image: clean(anime.images && anime.images.jpg && anime.images.jpg.large_image_url, clean(anime.images && anime.images.jpg && anime.images.jpg.image_url)),
    url: clean(anime.url),
    year: anime.year || (anime.aired && anime.aired.prop && anime.aired.prop.from && anime.aired.prop.from.year) || "?",
    rank: anime.rank || anime.popularity || "N/A",
    format: clean(anime.type, "N/A"),
    status: clean(anime.status, "N/A"),
    season: anime.season && anime.year ? anime.season + " " + anime.year : "N/A",
    popularity: anime.popularity || 0,
    studios,
    nextAiringEpisode: null,
    id: anime.mal_id,
    idMal: anime.mal_id
  };
}

const MEDIA_FIELDS = "id idMal title { romaji english native } coverImage { large extraLarge } siteUrl description(asHtml: false) format episodes status season seasonYear averageScore popularity rank genres studios { nodes { name } } nextAiringEpisode { airingAt episode timeUntilAiring }";

async function withFallback(primary, fallback, label) {
  // AniList is the only active anime metadata provider.
  // Keep the legacy parameter for call-site compatibility; never request Jikan.
  void fallback;
  try {
    const value = await primary();
    if (value !== null && value !== undefined) return value;
    throw new Error(label + " returned no data");
  } catch (error) {
    throw new Error(label + " failed: " + error.message);
  }
}

function toSearchResult(item) {
  return Object.assign({}, item, { imageUrl: item.image, link: item.url });
}

async function searchAnime(query, limit, page) {
  const term = clean(query);
  const count = limit || 10;
  const currentPage = Math.max(1, Number(page) || 1);
  if (!term) return [];
  return cached("search:" + term.toLowerCase() + ":" + currentPage + ":" + count, () => withFallback(
    async () => {
      const data = await aniListRequest(
        "query ($search: String, $page: Int, $perPage: Int) { Page(page: $page, perPage: $perPage) { media(search: $search, type: ANIME, sort: SEARCH_MATCH, isAdult: false) { " + MEDIA_FIELDS + " } } }",
        { search: term, page: currentPage, perPage: count }
      );
      const rows = data.Page && data.Page.media ? data.Page.media : [];
      if (!rows.length) throw new Error("AniList search returned no results");
      return rows.map(mapAniList).map(toSearchResult);
    },
    async () => {
      const data = await jikanRequest("/anime", { q: term, limit: count, sfw: true });
      const rows = data.data || [];
      if (!rows.length) throw new Error("Jikan search returned no results");
      return rows.map(mapJikan).map(toSearchResult);
    },
    "Anime search"
  ));
}

function titleFromInput(input) {
  const value = clean(input);
  if (!value) return "";
  try {
    const url = new URL(value);
    const parts = url.pathname.split("/").filter(Boolean);
    const index = parts.indexOf("anime");
    if (index >= 0 && parts[index + 2]) return decodeURIComponent(parts[index + 2]).replace(/[-_]+/g, " ");
    return (parts.filter((part) => !/^\d+$/.test(part)).pop() || "").replace(/[-_]+/g, " ");
  } catch (_) {
    return value.replace(/[-_]+/g, " ");
  }
}

function toDetail(item) {
  return {
    url: item.url,
    title: {
      romaji: item.titleRomaji || item.title,
      english: item.titleEnglish || item.title,
      native: item.titleNative || "N/A"
    },
    description: { original: item.synopsis, translated: item.synopsis },
    cover: item.image,
    banner: "",
    details: {
      format: item.format,
      episodes: item.episodes,
      status: item.status,
      season: item.season,
      averageScore: item.score,
      popularity: item.popularity
    },
    genres: { original: item.genres.join(", "), translated: item.genres },
    studios: { original: item.studios, translated: item.studios }
  };
}

async function getAnimeDetail(input) {
  const value = clean(input);
  const match = value.match(/anilist\.co\/anime\/(\d+)/i);
  const numericId = /^\d+$/.test(value) ? Number(value) : (match ? Number(match[1]) : null);
  const title = titleFromInput(value);
  return cached("detail:" + value.toLowerCase(), () => withFallback(
    async () => {
      let media = null;
      if (numericId) {
        const data = await aniListRequest("query ($id: Int) { Media(id: $id, type: ANIME) { " + MEDIA_FIELDS + " } }", { id: numericId });
        media = data.Media;
      } else {
        const found = await aniListRequest(
          "query ($search: String) { Page(perPage: 1) { media(search: $search, type: ANIME, sort: SEARCH_MATCH, isAdult: false) { " + MEDIA_FIELDS + " } } }",
          { search: value }
        );
        const first = found.Page && found.Page.media && found.Page.media[0];
        if (first) media = first;
      }
      if (!media) throw new Error("AniList detail not found");
      return toDetail(mapAniList(media));
    },
    async () => {
      const query = title || value;
      const data = await jikanRequest("/anime", { q: query, limit: 1, sfw: true });
      if (!data.data || !data.data[0]) throw new Error("Jikan detail not found");
      return toDetail(mapJikan(data.data[0]));
    },
    "Anime detail"
  ));
}

function nextSeason() {
  const now = new Date();
  const month = now.getUTCMonth();
  const year = now.getUTCFullYear();
  if (month < 3) return { season: "SPRING", year };
  if (month < 6) return { season: "SUMMER", year };
  if (month < 9) return { season: "FALL", year };
  return { season: "WINTER", year: year + 1 };
}

function listForDisplay(rows) {
  return (rows || []).map((row) => {
    const item = row.titleRomaji !== undefined ? row : mapAniList(row);
    return {
      title: item.title, link: item.url, image: item.image, rank: item.rank,
      score: item.score, episodes: item.episodes, genres: item.genres,
      synopsis: item.synopsis, url: item.url, year: item.year
    };
  });
}

async function getTrendingAnime(limit) {
  const count = limit || 10;
  return cached("trending:" + count, () => withFallback(
    async () => {
      const next = nextSeason();
      const query = "query ($season: MediaSeason, $year: Int, $limit: Int) { " +
        "trending: Page(perPage: $limit) { media(type: ANIME, sort: TRENDING_DESC, isAdult: false) { " + MEDIA_FIELDS + " } } " +
        "popular: Page(perPage: $limit) { media(type: ANIME, sort: POPULARITY_DESC, isAdult: false) { " + MEDIA_FIELDS + " } } " +
        "upcoming: Page(perPage: $limit) { media(type: ANIME, season: $season, seasonYear: $year, sort: POPULARITY_DESC, isAdult: false) { " + MEDIA_FIELDS + " } } " +
        "top: Page(perPage: $limit) { media(type: ANIME, sort: SCORE_DESC, isAdult: false) { " + MEDIA_FIELDS + " } } }";
      const data = await aniListRequest(query, { season: next.season, year: next.year, limit: count });
      const trending = listForDisplay(data.trending && data.trending.media);
      if (!trending.length) throw new Error("AniList trending returned no results");
      return {
        trending,
        populer: listForDisplay(data.popular && data.popular.media),
        upcoming: listForDisplay(data.upcoming && data.upcoming.media),
        top: listForDisplay(data.top && data.top.media),
        source: "AniList"
      };
    },
    async () => {
      const topData = await jikanRequest("/top/anime", { limit: count, filter: "bypopularity", sfw: true });
      const upcomingData = await jikanRequest("/seasons/upcoming", { limit: count, sfw: true });
      const top = listForDisplay((topData.data || []).map(mapJikan));
      if (!top.length) throw new Error("Jikan trending returned no results");
      return { trending: top, populer: top, upcoming: listForDisplay((upcomingData.data || []).map(mapJikan)), top, source: "Jikan" };
    },
    "Trending anime"
  ));
}

async function getTopAnime(limit) {
  const count = limit || 5;
  return cached("top:" + count, () => withFallback(
    async () => {
      const data = await aniListRequest(
        "query ($limit: Int) { Page(perPage: $limit) { media(type: ANIME, sort: POPULARITY_DESC, isAdult: false) { " + MEDIA_FIELDS + " } } }",
        { limit: count }
      );
      const rows = data.Page && data.Page.media ? data.Page.media : [];
      if (!rows.length) throw new Error("AniList top anime returned no results");
      return rows.map(mapAniList);
    },
    async () => {
      const data = await jikanRequest("/top/anime", { limit: count, filter: "bypopularity", sfw: true });
      if (!data.data || !data.data.length) throw new Error("Jikan top anime returned no results");
      return data.data.map(mapJikan);
    },
    "Top anime"
  ));
}

const JIKAN_GENRES = {
  action: 1, adventure: 2, comedy: 4, drama: 8, fantasy: 10, horror: 14,
  mystery: 7, romance: 22, "sci-fi": 24, scifi: 24, seinen: 42,
  shounen: 27, slice: 36, sports: 30, thriller: 41
};

async function getAnimeByGenre(genreName, limit, page) {
  const raw = clean(genreName).toLowerCase();
  const count = limit || 5;
  const currentPage = Math.max(1, Number(page) || 1);
  const genre = raw === "scifi" ? "Sci-Fi" : raw.replace(/\b\w/g, (char) => char.toUpperCase());
  return cached("genre:" + raw + ":" + currentPage + ":" + count, () => withFallback(
    async () => {
      const data = await aniListRequest(
        "query ($genre: String, $page: Int, $limit: Int) { Page(page: $page, perPage: $limit) { media(type: ANIME, genre_in: [$genre], sort: SCORE_DESC, isAdult: false) { " + MEDIA_FIELDS + " } } }",
        { genre, page: currentPage, limit: count }
      );
      const rows = data.Page && data.Page.media ? data.Page.media : [];
      if (!rows.length) throw new Error("AniList genre returned no results");
      return rows.map(mapAniList);
    },
    async () => {
      const genreId = JIKAN_GENRES[raw];
      if (!genreId) throw new Error("Unsupported genre: " + raw);
      const data = await jikanRequest("/anime", { genres: genreId, order_by: "score", sort: "desc", limit: count, sfw: true });
      if (!data.data || !data.data.length) throw new Error("Jikan genre returned no results");
      return data.data.map(mapJikan);
    },
    "Anime genre"
  ));
}

async function getSeasonSchedule(seasonYear) {
  const match = clean(seasonYear).toLowerCase().match(/^(winter|spring|summer|fall)-(\d{4})$/);
  if (!match) throw new Error("Invalid season format");
  const season = match[1].toUpperCase();
  const year = Number(match[2]);
  return cached("schedule:" + season + ":" + year, () => withFallback(
    async () => {
      const data = await aniListRequest(
        "query ($season: MediaSeason, $year: Int) { Page(perPage: 50) { media(type: ANIME, season: $season, seasonYear: $year, status: RELEASING, sort: POPULARITY_DESC, isAdult: false) { " +
        MEDIA_FIELDS + " } } }",
        { season, year }
      );
      const rows = data.Page && data.Page.media ? data.Page.media : [];
      const schedules = rows.map(mapAniList).map((item) => {
        const airingAt = item.nextAiringEpisode && item.nextAiringEpisode.airingAt;
        const date = airingAt ? new Date(airingAt * 1000) : null;
        const parts = date ? new Intl.DateTimeFormat("en-US", {
          timeZone: "Asia/Jakarta", weekday: "long", hour: "2-digit", minute: "2-digit", hour12: false
        }).formatToParts(date) : [];
        const get = (type) => (parts.find((part) => part.type === type) || {}).value;
        return {
          title: item.title,
          time: get("hour") && get("minute") ? get("hour") + ":" + get("minute") : "TBA",
          day: (get("weekday") || "unknown").toLowerCase(),
          studio: item.studios[0] || "Unknown",
          episodes: item.episodes,
          score: item.score,
          image: item.image,
          url: item.url,
          episode: item.nextAiringEpisode && item.nextAiringEpisode.episode
        };
      }).filter((item) => item.episode || item.time !== "TBA");
      if (!schedules.length) throw new Error("AniList has no airing schedule for this season");
      return { data: schedules, source: "AniList", season: match[1] + "-" + year };
    },
    async () => {
      const data = await jikanRequest("/seasons/" + year + "/" + match[1], { limit: 50, sfw: true });
      const schedules = (data.data || []).map((anime) => {
        const item = mapJikan(anime);
        return {
          title: item.title,
          time: anime.broadcast && anime.broadcast.time || "TBA",
          day: anime.broadcast && anime.broadcast.day_of_week ? anime.broadcast.day_of_week.toLowerCase() : "unknown",
          studio: item.studios[0] || "Unknown",
          episodes: item.episodes,
          score: item.score,
          image: item.image,
          url: item.url
        };
      });
      if (!schedules.length) throw new Error("Jikan has no schedule for this season");
      return { data: schedules, source: "Jikan", season: match[1] + "-" + year };
    },
    "Anime schedule"
  ));
}


async function getAnimeSeason(seasonName, year, limit) {
  const season = String(seasonName || "").toUpperCase();
  const valid = ["WINTER", "SPRING", "SUMMER", "FALL"];
  if (!valid.includes(season)) throw new Error("Invalid AniList season");
  const count = Math.min(50, Math.max(1, Number(limit) || 50));
  return cached("season-list:" + season + ":" + year + ":" + count, async () => {
    const data = await aniListRequest(
      "query ($season: MediaSeason, $year: Int, $limit: Int) { Page(perPage: $limit) { media(type: ANIME, season: $season, seasonYear: $year, sort: POPULARITY_DESC, isAdult: false) { " + MEDIA_FIELDS + " } } }",
      { season, year: Number(year), limit: count }
    );
    const rows = data.Page && data.Page.media ? data.Page.media : [];
    if (!rows.length) throw new Error("AniList has no anime for this season");
    return rows.map(mapAniList);
  });
}


function normalizeCharacterName(value) {
  return clean(value).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

async function getPreferredCharacterImage(character, query) {
  const anilistImage = clean(character.image && character.image.large);
  const names = [
    clean(character.name && character.name.full),
    clean(character.name && character.name.native),
    ...(Array.isArray(character.name && character.name.alternative) ? character.name.alternative : []),
    clean(query)
  ].map(normalizeCharacterName).filter(Boolean);
  try {
    const result = await jikanRequest("/characters", {
      q: clean(character.name && character.name.full, query),
      limit: 10,
      order_by: "favorites",
      sort: "desc"
    });
    const matches = (result.data || []).filter((entry) => {
      const candidate = normalizeCharacterName(entry && entry.name);
      return candidate && names.includes(candidate);
    });
    if (!matches.length) return anilistImage;

    const pictures = await jikanRequest("/characters/" + matches[0].mal_id + "/pictures", {});
    const gallery = (pictures.data || [])
      .map((picture) => clean(picture && picture.large_image_url, clean(picture && picture.image_url)))
      .filter((url) => url.startsWith("https://") || url.startsWith("http://"));
    if (gallery.length) return gallery[0];

    const images = matches[0].images || {};
    const jikanImage = clean(images.webp && images.webp.image_url, clean(images.jpg && images.jpg.image_url));
    return jikanImage || anilistImage;
  } catch (error) {
    console.warn("[ANIME-API] Character image fallback unavailable:", error.message);
    return anilistImage;
  }
}

async function searchCharacter(query, expectedGender) {
  const term = clean(query);
  if (!term) return null;
  const genderFilter = expectedGender === "Female" || expectedGender === "Male" ? expectedGender : null;
  return cached("character:" + term.toLowerCase() + ":" + (genderFilter || "any"), async () => {
    const data = await aniListRequest(
      "query ($search: String) { Character(search: $search) { id name { full native alternative } image { large } description(asHtml: false) gender age dateOfBirth { year month day } bloodType favourites siteUrl media(perPage: 10, sort: POPULARITY_DESC) { nodes { id type format title { romaji english native } siteUrl } } } }",
      { search: term }
    );
    const item = data.Character;
    if (!item) return null;
    const gender = clean(item.gender);
    if (genderFilter && gender.toLowerCase() !== genderFilter.toLowerCase()) return null;
    const media = (item.media && item.media.nodes || []).filter(x => x && x.type === "ANIME");
    const date = item.dateOfBirth || {};
    const birthday = date.day && date.month
      ? String(date.day).padStart(2, "0") + "-" + String(date.month).padStart(2, "0") + (date.year ? "-" + date.year : "")
      : "Tidak diketahui";
    return {
      id: item.id,
      name: clean(item.name && item.name.full, "Tidak diketahui"),
      nameJapanese: clean(item.name && item.name.native, "Tidak diketahui"),
      alternatives: Array.isArray(item.name && item.name.alternative) ? item.name.alternative.filter(Boolean) : [],
      image: await getPreferredCharacterImage(item, term),
      gender: gender || "Tidak diketahui",
      age: clean(item.age, "Tidak diketahui"),
      birthday,
      bloodType: clean(item.bloodType, "Tidak diketahui"),
      favorites: Number(item.favourites) || 0,
      animeAppear: media.map(x => clean(x.title && (x.title.english || x.title.romaji || x.title.native))).filter(Boolean),
      animeLinks: media.map(x => ({ title: clean(x.title && (x.title.english || x.title.romaji || x.title.native)), url: clean(x.siteUrl) })).filter(x => x.title),
      about: clean(item.description).replace(/<br\s*\/?\s*>/gi, "\n").replace(/<[^>]*>/g, " ").replace(/~!/g, "").replace(/!~/g, "").replace(/\s+/g, " ").slice(0, 1800),
      url: clean(item.siteUrl, "https://anilist.co")
    };
  });
}

const MANGA_FIELDS = "id idMal title { romaji english native } coverImage { large extraLarge } siteUrl description(asHtml: false) format chapters volumes status averageScore popularity rank genres";

function mapManga(media) {
  return { id: media.id, idMal: media.idMal,
    title: clean(media.title && media.title.english, clean(media.title && media.title.romaji, "Unknown title")),
    titleRomaji: clean(media.title && media.title.romaji), titleEnglish: clean(media.title && media.title.english),
    titleNative: clean(media.title && media.title.native), score: media.averageScore ? media.averageScore / 10 : "N/A",
    chapters: media.chapters || "?", volumes: media.volumes || "?", genres: Array.isArray(media.genres) ? media.genres : [],
    synopsis: clean(media.description).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").slice(0, 700),
    image: clean(media.coverImage && media.coverImage.extraLarge, clean(media.coverImage && media.coverImage.large)),
    url: clean(media.siteUrl), format: clean(media.format, "N/A"), status: clean(media.status, "N/A"), popularity: media.popularity || 0 };
}

async function searchManga(query, limit, page) {
  const term = clean(query), count = Math.min(25, Math.max(1, Number(limit) || 10)), currentPage = Math.max(1, Number(page) || 1);
  if (!term) return [];
  return cached("manga-search:" + term.toLowerCase() + ":" + currentPage + ":" + count, async () => {
    const data = await aniListRequest("query ($search: String, $page: Int, $perPage: Int) { Page(page: $page, perPage: $perPage) { media(search: $search, type: MANGA, sort: SEARCH_MATCH, isAdult: false) { " + MANGA_FIELDS + " } } }", { search: term, page: currentPage, perPage: count });
    return (data.Page && data.Page.media || []).map(mapManga);
  });
}

async function getMangaDetail(input) {
  const value = clean(input);
  const match = value.match(/anilist\.co\/manga\/(\d+)/i);
  const id = /^\d+$/.test(value) ? Number(value) : (match ? Number(match[1]) : null);
  if (!value) throw new Error("Masukkan judul, ID, atau URL AniList manga.");
  return cached("manga-detail:" + value.toLowerCase(), async () => {
    let media = null;
    if (id) { const data = await aniListRequest("query ($id: Int) { Media(id: $id, type: MANGA) { " + MANGA_FIELDS + " } }", { id }); media = data.Media; }
    else { const data = await aniListRequest("query ($search: String) { Page(perPage: 1) { media(search: $search, type: MANGA, sort: SEARCH_MATCH, isAdult: false) { " + MANGA_FIELDS + " } } }", { search: value.replace(/[-_]+/g, " ") }); media = data.Page && data.Page.media && data.Page.media[0]; }
    if (!media) throw new Error("Data manga tidak ditemukan di AniList.");
    return mapManga(media);
  });
}

async function listManga(sort, limit, page) {
  const count = Math.min(25, Math.max(1, Number(limit) || 10)), currentPage = Math.max(1, Number(page) || 1);
  return cached("manga-list:" + sort + ":" + currentPage + ":" + count, async () => {
    const data = await aniListRequest("query ($page: Int, $perPage: Int) { Page(page: $page, perPage: $perPage) { media(type: MANGA, sort: " + sort + ", isAdult: false) { " + MANGA_FIELDS + " } } }", { page: currentPage, perPage: count });
    const rows = data.Page && data.Page.media || [];
    if (!rows.length) throw new Error("Data katalog manga AniList tidak tersedia.");
    return rows.map(mapManga);
  });
}
const getTopManga = (limit, page) => listManga("POPULARITY_DESC", limit, page);
const getLatestManga = (limit, page) => listManga("ID_DESC", limit, page);

async function getGenres() {
  return cached("anilist-genres", async () => {
    const data = await aniListRequest("{ GenreCollection }", {});
    return (data.GenreCollection || []).filter((name) => typeof name === "string" && !/hentai|ecchi/i.test(name));
  });
}

module.exports = {
  searchAnime,
  getAnimeDetail,
  getTrendingAnime,
  getTopAnime,
  getAnimeByGenre,
  getSeasonSchedule,
  getAnimeSeason,
  searchCharacter,
  searchManga,
  getMangaDetail,
  getTopManga,
  getLatestManga,
  getGenres
};
