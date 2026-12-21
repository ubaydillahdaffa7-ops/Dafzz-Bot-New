/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const axios = require('axios')
const https = require('https')

const pluginConfig = {
    name: 'idlix',
    alias: [],
    category: 'downloader',
    description: 'Cari dan lihat detail film & serial TV dari IDLIX, lengkap dengan link streaming',
    usage: '.idlix <judul> | .idlix film [hal] | .idlix detail <nomor|slug>',
    example: '.idlix avatar',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 10,
    energi: 0,
    isEnabled: true,
}

const MIRRORS = [
    process.env.IDLIX_BASE_URL,
    'https://z2.idlixku.com',
    'https://tv8.idlix.asia',
    'https://tv7.idlix.asia',
    'https://idlix.top',
    'https://idlix.monster',
].filter(Boolean)

const TMDB_IMG = 'https://image.tmdb.org/t/p'
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:132.0) Gecko/20100101 Firefox/132.0'
const MAX_LIST = 15

const NETWORK_MAP = {
    netflix: 'netflix',
    hbo: 'hbo', 'hbo-max': 'hbo',
    disney: 'disney-plus', 'disney-plus': 'disney-plus', 'disney+': 'disney-plus',
    apple: 'apple-tv-plus', 'apple-tv': 'apple-tv-plus', 'apple-tv-plus': 'apple-tv-plus',
    prime: 'amazon', 'prime-video': 'amazon', amazon: 'amazon',
}

const ASIA_MAP = {
    drakor: { country: 'KR', label: 'Drama Korea (Drakor)' },
    korea: { country: 'KR', label: 'Drama Korea (Drakor)' },
    drachin: { country: 'CN', label: 'Drama China (Drachin)' },
    china: { country: 'CN', label: 'Drama China (Drachin)' },
    dorama: { country: 'JP', label: 'Dorama Jepang' },
    japan: { country: 'JP', label: 'Dorama Jepang' },
    thai: { country: 'TH', label: 'Drama Thailand (Lakorn)' },
    thailand: { country: 'TH', label: 'Drama Thailand (Lakorn)' },
    indo: { country: 'ID', label: 'Film & Serial Indonesia' },
    indonesia: { country: 'ID', label: 'Film & Serial Indonesia' },
}

const BROWSE = {
    film: { params: { type: 'movie' }, label: 'Film Bioskop' },
    serial: { params: { type: 'tv' }, label: 'Serial TV' },
    populer: { params: { sort: 'popular' }, label: 'Populer & Trending' },
    rating: { params: { sort: 'top_rated' }, label: 'Rating Tertinggi' },
    anime: { params: { genre: 'animation' }, label: 'Anime & Animasi' },
}

const httpsAgent = new https.Agent({ rejectUnauthorized: false })

const http = axios.create({
    headers: {
        'User-Agent': UA,
        Accept: 'application/json, text/plain, */*',
        'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
    },
    httpsAgent,
    timeout: 15000,
})

const lastList = new Map()

function fmtErr(e) {
    return e?.message || String(e)
}

let activeBase = MIRRORS[0]

async function apiGet(endpoint, params = {}) {
    const ordered = [activeBase, ...MIRRORS.filter(m => m !== activeBase)]
    let lastErr = null

    for (const base of ordered) {
        try {
            const res = await http.get(`${base}${endpoint}`, { params })
            if (res.data) {
                activeBase = base
                return res.data
            }
        } catch (e) {
            lastErr = e
        }
    }
    throw lastErr || new Error('Semua mirror IDLIX tidak merespons.')
}

function formatItem(m, forceTv = false) {
    const isMovie = m.contentType === 'movie' && !forceTv
    const genres = (m.genres || []).map(g => (typeof g === 'object' ? g.name || g.slug || '' : g)).filter(Boolean)

    return {
        title: m.title || 'Untitled',
        slug: m.slug,
        type: isMovie ? 'Movie' : 'Series',
        quality: m.quality || 'HD',
        rating: m.voteAverage ? parseFloat(m.voteAverage).toFixed(1) : null,
        year: m.releaseDate ? String(m.releaseDate).slice(0, 4) : null,
        genres,
        poster: m.posterPath ? `${TMDB_IMG}/w500${m.posterPath}` : null,
        synopsis: m.overview || '',
        url: `${activeBase}/${isMovie ? 'movie' : 'series'}/${m.slug}`,
    }
}

function extractList(data, forceTv = false) {
    const raw = data?.data || data?.results || []
    return raw.filter(x => x && x.slug).map(x => formatItem(x, forceTv))
}

function normalizeSlug(m, input) {
    const raw = String(input || '').trim()
    if (!raw) throw new Error('Nomor, slug, atau URL wajib diisi.')

    if (/^\d+$/.test(raw)) {
        const list = lastList.get(m.chat)
        if (!list || !list.length) throw new Error('Belum ada daftar. Cari dulu dengan `.idlix <judul>`.')
        const item = list[Number(raw) - 1]
        if (!item) throw new Error(`Nomor ${raw} tidak ada (1-${list.length}).`)
        return item.slug
    }

    const url = raw.match(/https?:\/\/[^\s]+/)?.[0]
    if (url) {
        const match = url.match(/\/(movie|tv|series)\/([a-zA-Z0-9-]+)/)
        return match ? match[2] : url.split('/').filter(Boolean).pop()
    }

    return raw.replace(/^\/+|\/+$/g, '')
}

async function search(q) {
    const data = await apiGet('/api/search', { q: q.trim() })
    return extractList(data)
}

async function browse(params, page = 1, limit = 24) {
    const data = await apiGet('/api/movies', { page, limit, ...params })
    return extractList(data, params.type === 'tv')
}

async function byYear(year, page = 1) {
    return browse({ year }, page)
}

async function byGenre(genre, page = 1) {
    return browse({ genre: genre.toLowerCase().trim() }, page)
}

async function byNetwork(name, page = 1) {
    const key = name.toLowerCase().trim()
    return browse({ network: NETWORK_MAP[key] || key }, page)
}

async function byAsia(key, page = 1) {
    const cfg = ASIA_MAP[key]
    return browse({ type: 'tv', country: cfg.country }, page)
}

async function getDetail(slug) {
    const query = slug.replace(/-[0-9]{4}$/, '').replace(/-/g, ' ')
    const results = await search(query)
    const movie = results.find(r => r.slug === slug) || results[0]
    if (!movie) throw new Error(`"${slug}" tidak ditemukan di IDLIX.`)

    let seasons = []
    let episodes = []
    let isSeries = movie.type === 'Series'

    try {
        const sd = await apiGet(`/api/series/${movie.slug}`)
        if (sd?.seasons?.length) {
            isSeries = true
            seasons = sd.seasons.map(s => ({
                number: s.seasonNumber,
                name: s.name || `Season ${s.seasonNumber}`,
                count: s.episodeCount || 0,
            }))

            const active = sd.defaultSeason || sd.selectedSeason || sd.seasons[0]
            const seasonNum = active?.seasonNumber || 1

            episodes = (active?.episodes || []).map(ep => ({
                season: seasonNum,
                number: ep.episodeNumber,
                title: ep.name || `Episode ${ep.episodeNumber}`,
                runtime: ep.runtime ? `${ep.runtime} menit` : null,
                url: `${activeBase}/series/${movie.slug}/season/${seasonNum}/episode/${ep.episodeNumber}`,
            }))
        }
    } catch {
    }

    return {
        ...movie,
        type: isSeries ? 'Series' : 'Movie',
        url: `${activeBase}/${isSeries ? 'series' : 'movie'}/${movie.slug}`,
        seasons,
        episodes,
    }
}

function formatList(title, items, page) {
    if (!items.length) return `✕ Tidak ada hasil untuk *${title}*.`

    const lines = items.slice(0, MAX_LIST).map((r, i) => {
        const badge = r.type === 'Series' ? '[Serial]' : '[Film]'
        const meta = [r.year, r.rating && `★ ${r.rating}`, r.quality].filter(Boolean).join(' | ')
        const genres = r.genres.slice(0, 3).join(', ')
        return `*${i + 1}.* ${r.title} ${badge}\n ${meta || '-'}${genres ? `\n ${genres}` : ''}`
    })

    return (
`▣ *${title}*${page > 1 ? ` (hal ${page})` : ''}

${lines.join('\n\n')}

━━━━━━━━━━━━━━━━━━
Detail: \`.idlix detail <nomor>\`${items.length > MAX_LIST ? `\n\n… dan ${items.length - MAX_LIST} lainnya` : ''}`
    )
}

function formatDetail(d) {
    const lines = [
        `▣ *${d.title}* [${d.type === 'Series' ? 'Serial TV' : 'Film'}]`,
        d.original_title && d.original_title !== d.title ? `_${d.original_title}_` : null,
        '',
        `★ Rating: ${d.rating ? `${d.rating} / 10` : '-'}`,
        ` Kualitas: ${d.quality || '-'}`,
        ` Rilis: ${d.year || '-'}`,
        ` Genre: ${d.genres.length ? d.genres.join(', ') : '-'}`,
    ].filter(x => x !== null)

    if (d.seasons.length) {
        lines.push('', ` *${d.seasons.length} Season*`)
        d.seasons.forEach(s => lines.push(`• ${s.name} (${s.count} episode)`))
    }

    if (d.episodes.length) {
        lines.push('', `☰ *Episode (${d.episodes.length} pertama)*`)
        d.episodes.slice(0, 10).forEach((ep, i) => lines.push(`*${i + 1}.* S${ep.season}E${ep.number} ${ep.title}`))
        if (d.episodes.length > 10) lines.push(`… dan ${d.episodes.length - 10} lainnya`)
        lines.push('', 'Link episode: `.idlix ep <nomor>`')
    }

    lines.push('', ` ${d.synopsis ? d.synopsis.slice(0, 400) : '-'}`)
    lines.push('', `⌘ Tonton: ${d.url}`)
    return lines.join('\n')
}

const HELP_TEXT =
`╭─〔 *IDLIX — FILM & SERIAL* 〕
│
│ .idlix <judul>
│ .idlix film [hal]
│ .idlix serial [hal]
│ .idlix populer [hal]
│ .idlix rating [hal]
│ .idlix anime [hal]
│ .idlix netflix | hbo | disney | apple | prime [hal]
│ .idlix drakor | drachin | dorama | thai | indo [hal]
│ .idlix genre <nama> [hal]
│ .idlix tahun <tahun> [hal]
│ .idlix detail <nomor|slug|url>
│ .idlix ep <nomor>
│
╰─ ❀ ɪᴛsᴜᴋɪ ɴᴀᴋᴀɴᴏ ᴍᴅ ❀

 Setelah mencari, pakai *nomor* dari daftar.
▲ Bot mengirim link tonton, bukan file video.`

function parseInput(m, text, extraArgs) {
    if (Array.isArray(extraArgs) && extraArgs.length) {
        const list = extraArgs.map(String)
        if (/^(idlix|nontonfilm|serialtv)$/i.test(list[0])) list.shift()
        return list
    }

    const raw = [text, m?.text, m?.body, m?.message?.conversation, m?.message?.extendedTextMessage?.text]
        .find(v => typeof v === 'string' && v.trim()) || ''

    const cleaned = raw.trim().replace(/^[.!#\/]?(idlix|nontonfilm|serialtv)\s*/i, '').trim()
    return cleaned ? cleaned.split(/\s+/) : []
}

async function sendPoster(sock, m, poster, caption) {
    if (poster) {
        try {
            return await sock.sendMessage(m.chat, { image: { url: poster }, caption }, { quoted: m })
        } catch {}
    }
    return m.reply(caption)
}

async function handler(m, { sock, text, args: extraArgs }) {
    const args = parseInput(m, text, extraArgs)
    const sub = (args.shift() || 'help').toLowerCase()

    const pagedKeys = [...Object.keys(BROWSE), ...Object.keys(ASIA_MAP), 'netflix', 'hbo', 'disney', 'apple', 'prime', 'genre', 'tahun']
    let page = 1
    if (pagedKeys.includes(sub) && args.length && /^\d+$/.test(args[args.length - 1])) {
        page = Number(args.pop())
    }

    try {
        if (sub === 'help' || sub === 'menu') return m.reply(HELP_TEXT)

        if (BROWSE[sub]) {
            const items = await browse(BROWSE[sub].params, page)
            lastList.set(m.chat, items)
            return m.reply(formatList(BROWSE[sub].label, items, page))
        }

        if (ASIA_MAP[sub]) {
            const items = await byAsia(sub, page)
            lastList.set(m.chat, items)
            return m.reply(formatList(ASIA_MAP[sub].label, items, page))
        }

        if (['netflix', 'hbo', 'disney', 'apple', 'prime'].includes(sub)) {
            const items = await byNetwork(sub, page)
            lastList.set(m.chat, items)
            return m.reply(formatList(`Network: ${sub}`, items, page))
        }

        if (sub === 'genre') {
            const value = args.join(' ')
            if (!value) return m.reply('Contoh: `.idlix genre action`')
            const items = await byGenre(value, page)
            lastList.set(m.chat, items)
            return m.reply(formatList(`Genre: ${value}`, items, page))
        }

        if (sub === 'tahun') {
            const value = args.join(' ')
            if (!/^\d{4}$/.test(value)) return m.reply('Contoh: `.idlix tahun 2026`')
            const items = await byYear(value, page)
            lastList.set(m.chat, items)
            return m.reply(formatList(`Tahun ${value}`, items, page))
        }

        if (sub === 'detail') {
            const slug = normalizeSlug(m, args.join(' '))
            await m.reply('◌ Mengambil detail...')
            const d = await getDetail(slug)
            if (d.episodes.length) lastList.set(m.chat, d.episodes.map(e => ({ url: e.url, slug: e.url, title: e.title })))
            return sendPoster(sock, m, d.poster, formatDetail(d))
        }

        if (sub === 'ep' || sub === 'episode') {
            const input = args.join(' ')
            const list = lastList.get(m.chat)
            if (!/^\d+$/.test(input) || !list?.length) {
                return m.reply('Buka detail serial dulu dengan `.idlix detail <nomor>`, lalu `.idlix ep <nomor>`.')
            }
            const ep = list[Number(input) - 1]
            if (!ep) return m.reply(`✕ Nomor ${input} tidak ada (1-${list.length}).`)
            return m.reply(` *${ep.title}*\n\n${ep.url}`)
        }

        const query = [sub, ...args].join(' ').trim()
        if (!query) return m.reply(HELP_TEXT)

        const items = await search(query)
        lastList.set(m.chat, items)
        return m.reply(formatList(`Hasil: ${query}`, items, 1))

    } catch (e) {
        console.error('[IDLIX]', e)
        return m.reply(`✕ *IDLIX Error*\n\n${fmtErr(e)}`)
    }
}

module.exports = {
    config: pluginConfig,
    handler,
}
handler.help = ['idlix <judul film>']
handler.tags = ['download']
handler.command = ['idlix']
