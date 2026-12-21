/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import axios from 'axios'

const MAX_CHARS = 3000

const VALID_2_LETTER = new Set([
    'aa','ab','ae','af','ak','am','an','ar','as','av','ay','az',
    'ba','be','bg','bh','bi','bm','bn','bo','br','bs','ca','ce',
    'ch','co','cr','cs','cu','cv','cy','da','de','dv','dz','ee',
    'el','en','eo','es','et','eu','fa','ff','fi','fj','fo','fr',
    'fy','ga','gd','gl','gn','gu','gv','ha','he','hi','ho','hr',
    'ht','hu','hy','hz','ia','id','ie','ig','ii','ik','io','is',
    'it','iu','ja','jv','jw','ka','kg','ki','kj','kk','kl','km',
    'kn','ko','kr','ks','ku','kv','kw','ky','la','lb','lg','li',
    'ln','lo','lt','lu','lv','mg','mh','mi','mk','ml','mn','mr',
    'ms','mt','my','na','nb','nd','ne','ng','nl','nn','no','nr',
    'nv','ny','oc','oj','om','or','os','pa','pi','pl','ps','pt',
    'qu','rm','rn','ro','ru','rw','sa','sc','sd','se','sg','si',
    'sk','sl','sm','sn','so','sq','sr','ss','st','su','sv','sw',
    'ta','te','tg','th','ti','tk','tl','tn','to','tr','ts','tt',
    'tw','ty','ug','uk','ur','uz','ve','vi','vo','wa','wo','xh',
    'yi','yo','za','zh','zu'
])

const LANG_MAP = {
    id: 'id', indonesia: 'id', indonesian: 'id', ind: 'id', indo: 'id',
    en: 'en', inggris: 'en', english: 'en', eng: 'en', us: 'en', uk: 'en',
    ja: 'ja', jepang: 'ja', japanese: 'ja', japan: 'ja', jpn: 'ja', jp: 'ja',
    zh: 'zh-CN', 'zh-cn': 'zh-CN', 'zh-tw': 'zh-TW', china: 'zh-CN', chinese: 'zh-CN', cina: 'zh-CN', mandarin: 'zh-CN', cn: 'zh-CN', zho: 'zh-CN', chi: 'zh-CN',
    ru: 'ru', rusia: 'ru', russian: 'ru', rus: 'ru',
    ar: 'ar', arab: 'ar', arabic: 'ar', ara: 'ar',
    ko: 'ko', korea: 'ko', korean: 'ko', kor: 'ko',
    es: 'es', spanyol: 'es', spanish: 'es', spa: 'es',
    fr: 'fr', prancis: 'fr', french: 'fr', perancis: 'fr', fra: 'fr', fre: 'fr',
    de: 'de', jerman: 'de', german: 'de', deu: 'de', ger: 'de',
    pt: 'pt', portugis: 'pt', portuguese: 'pt', por: 'pt',
    hi: 'hi', india: 'hi', hindi: 'hi', hin: 'hi',
    th: 'th', thailand: 'th', thai: 'th', tha: 'th',
    vi: 'vi', vietnam: 'vi', vietnamese: 'vi', vie: 'vi',
    tr: 'tr', turki: 'tr', turkish: 'tr', tur: 'tr',
    it: 'it', italia: 'it', italian: 'it', ita: 'it',
    nl: 'nl', belanda: 'nl', dutch: 'nl', nld: 'nl', dut: 'nl',
    jw: 'jw', jv: 'jw', jawa: 'jw', javanese: 'jw',
    su: 'su', sunda: 'su', sundanese: 'su',
    ms: 'ms', melayu: 'ms', malay: 'ms', may: 'ms',
    tl: 'tl', fil: 'tl', filipina: 'tl', filipino: 'tl', tagalog: 'tl',
    uk: 'uk', ukraina: 'uk', ukrainian: 'uk', ukr: 'uk',
    pl: 'pl', polandia: 'pl', polish: 'pl', pol: 'pl',
    el: 'el', yunani: 'el', greek: 'el', ell: 'el',
    la: 'la', latin: 'la', lat: 'la',
    auto: 'auto'
}

const NAMA = {
    id: 'Indonesia', en: 'Inggris', ja: 'Jepang', 'zh-cn': 'China (Mandarin)', 'zh-tw': 'China (Taiwan)', zh: 'China (Mandarin)',
    ru: 'Rusia', ar: 'Arab', ko: 'Korea', es: 'Spanyol', fr: 'Prancis', de: 'Jerman',
    pt: 'Portugis', hi: 'Hindi', th: 'Thailand', vi: 'Vietnam', tr: 'Turki', it: 'Italia',
    nl: 'Belanda', jw: 'Jawa', su: 'Sunda', ms: 'Melayu', tl: 'Filipina', uk: 'Ukraina',
    pl: 'Polandia', el: 'Yunani', la: 'Latin'
}

function resolveLang(str) {
    if (!str) return null
    const s = String(str).toLowerCase().trim()
    if (LANG_MAP[s]) return LANG_MAP[s]
    const base = s.split('-')[0]
    if (VALID_2_LETTER.has(base)) return s
    return null
}

const nama = (code) => {
    const c = String(code || '').toLowerCase()
    return NAMA[c] || (LANG_MAP[c] && NAMA[LANG_MAP[c]]) || String(code).toUpperCase()
}

async function translateWithGoogle(text, to, from = 'auto', client = 'dict-chrome-ex') {
    const { data } = await axios.get('https://translate.googleapis.com/translate_a/single', {
        params: { client, sl: from, tl: to, dt: 't', q: text },
        headers: {
            'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
            'accept': '*/*'
        },
        timeout: 10000
    })
    const out = (data?.[0] || []).map(part => part?.[0] || '').join('').trim()
    if (!out) throw new Error('Hasil terjemahan kosong')
    const detected = data?.[2] || from
    return { text: out, from: detected, to }
}

async function translateWithMyMemory(text, to, from = 'auto') {
    const sl = from === 'auto' ? 'id' : from
    const langpair = `${sl}|${to}`
    const { data } = await axios.get('https://api.mymemory.translated.net/get', {
        params: { q: text, langpair },
        timeout: 8000
    })
    const out = data?.responseData?.translatedText?.trim()
    if (!out || /MYMEMORY WARNING/i.test(out)) throw new Error('MyMemory gagal')
    return { text: out, from: sl, to }
}

async function translate(text, to, from = 'auto') {
    const clients = ['dict-chrome-ex', 'it', 'gtx']
    for (const c of clients) {
        try {
            return await translateWithGoogle(text, to, from, c)
        } catch (e) {
        }
    }
    return await translateWithMyMemory(text, to, from)
}

let handler = async (m, { text, command, prefix, reply }) => {
    let input = String(text || '').trim()
    const isQuoted = Boolean(m.quoted && m.quoted.text)
    if (!input && isQuoted) input = String(m.quoted.text || '').trim()

    let to = null
    let from = 'auto'

    const cmd = String(command || '').toLowerCase()
    if (cmd === 'english' || cmd === 'en') {
        to = 'en'
    } else if (cmd === 'indo' || cmd === 'id') {
        to = 'id'
    }

    const pipeMatch = input.match(/^([a-zA-Z]{2,10}(?:-[a-zA-Z]{2,4})?|auto)\s*[|>]\s*([a-zA-Z]{2,10}(?:-[a-zA-Z]{2,4})?)\s+([\s\S]+)$/i)
    if (pipeMatch) {
        const f = resolveLang(pipeMatch[1])
        const t = resolveLang(pipeMatch[2])
        if (t) {
            from = f || 'auto'
            to = t
            input = pipeMatch[3].trim()
        }
    } else if (!to) {
        if (isQuoted && text && text.trim()) {
            const words = text.trim().split(/\s+/)
            if (words.length === 1) {
                const singleTarget = resolveLang(words[0])
                if (singleTarget) {
                    to = singleTarget
                    input = String(m.quoted.text || '').trim()
                }
            } else if (words.length === 2 && words[0].includes('|')) {
                const [f, t] = words[0].split('|')
                const fResolved = resolveLang(f)
                const tResolved = resolveLang(t)
                if (tResolved) {
                    from = fResolved || 'auto'
                    to = tResolved
                    input = String(m.quoted.text || '').trim()
                }
            }
        }

        if (!to) {
            const firstSpace = input.indexOf(' ')
            if (firstSpace !== -1) {
                const firstWord = input.slice(0, firstSpace).trim()
                const restText = input.slice(firstSpace + 1).trim()

                const resolved = resolveLang(firstWord)
                if (resolved && restText) {
                    to = resolved
                    input = restText
                }
            }
        }
    }

    if (!input) {
        return reply(
            `*▢ TRANSLATE*\n\n` +
            `Gunakan untuk menerjemahkan teks ke berbagai bahasa.\n\n` +
            `*Format Perintah:*\n` +
            `• \`${prefix}translate <teks>\` (Otomatis: ID ⇄ EN)\n` +
            `• \`${prefix}translate <bahasa> <teks>\` (Contoh: \`${prefix}translate ja halo\`)\n` +
            `• \`${prefix}translate <dari>|<ke> <teks>\` (Contoh: \`${prefix}translate id|ru halo\`)\n` +
            `• Reply pesan lalu ketik \`${prefix}translate <bahasa>\` (Contoh: reply \`${prefix}translate china\`)\n` +
            `• \`${prefix}english <teks>\` → Langsung ke Bahasa Inggris\n` +
            `• \`${prefix}indo <teks>\` → Langsung ke Bahasa Indonesia\n\n` +
            `*Contoh Bahasa Populer:*\n` +
            `• *Jepang* (\`ja\` / \`jepang\`)\n` +
            `• *China* (\`zh\` / \`china\` / \`mandarin\`)\n` +
            `• *Rusia* (\`ru\` / \`russian\`)\n` +
            `• *Inggris* (\`en\` / \`inggris\`)\n` +
            `• *Arab* (\`ar\` / \`arab\`)\n` +
            `• *Korea* (\`ko\` / \`korea\`)\n` +
            `• *Jerman* (\`de\`), *Prancis* (\`fr\`), *Spanyol* (\`es\`), dll.`
        )
    }

    if (input.length > MAX_CHARS) return reply(`Teks terlalu panjang (${input.length} karakter, maks ${MAX_CHARS}).`)

    try {
        let result
        if (to) {
            result = await translate(input, to, from)
        } else {
            result = await translate(input, 'id', 'auto')
            if (result.from === 'id' || result.from === 'ind') {
                result = await translate(input, 'en', 'id')
            }
        }

        return reply(`◎ *Terjemahan* (${nama(result.from)} → ${nama(result.to)})\n\n${result.text}`)
    } catch (e) {
        console.error('[TRANSLATE ERROR]', e?.message || e)
        return reply(`Gagal menerjemahkan: ${e?.message || 'terjadi kesalahan pada server terjemahan'}.\nSilakan coba lagi beberapa saat.`)
    }
}

handler.command = ['translate']
handler.help = ['translate <teks>', 'translate <bahasa> <teks>', 'translate id|en <teks>']
handler.tags = ['tools']

export default handler
