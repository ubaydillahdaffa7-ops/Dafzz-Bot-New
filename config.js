// ═══════════════════════════════════════════════════════════
//  DAFZZ BOT • config.js
//  Semua pengaturan bot ada di sini. Urutan bagian:
//    1. Identitas          5. Perilaku & keamanan    9.  Kunci API & kredensial
//    2. Login & perintah   6. Pembersih & RAM        10. Plugin lama (legacy)
//    3. Path               7. AI & API bawaan        11. Kategori menu
//    4. Tampilan & menu    8. Pesan default
//  Hak akses command (owner / premium / admin / grup) ditegakkan di handler.js
//  dan lib/legacy.js — folder legacy/plugins/owner = Owner, premium = Premium.
//  Beberapa nilai bisa diisi lewat ENV panel:
//    OWNER_NUMBER, PAIRING_NUMBER, MENU_THUMBNAIL, REPLY_IMAGE,
//    AI_API_KEY, AI_BASE_URL, AI_MODEL, IZZXD_API_KEY, LEGACY_ENABLED
// ═══════════════════════════════════════════════════════════
import path from 'path'
import { fileURLToPath } from 'url'

const env = process.env
export const ROOT = path.dirname(fileURLToPath(import.meta.url))

const readApiEnv = (key) => {
  const name = String(key).replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/[^a-zA-Z0-9]+/g, '_').toUpperCase()
  return env[`${name}_API_KEY`] || env[`${name}_APIKEY`] || env[`${name}_KEY`] || env[`API_KEY_${name}`] || ''
}
const apiKeyMap = (initial = {}) => new Proxy(initial, {
  get(target, key) {
    if (typeof key !== 'string') return target[key]
    return target[key] || readApiEnv(key) || ''
  }
})
// Path relatif dihitung dari folder bot (modul legacy memakai cwd = ./legacy)
const abs = (p) => (!p || /^https?:\/\//i.test(p) || path.isAbsolute(p) ? p : path.resolve(ROOT, p))

const config = {
  root: ROOT,

  // ── 1. IDENTITAS ────────────────────────────────────────
  botName: '𓆩 ᙃᴀ̷𝖿ᴢᴢ ༒ ᏴϴͲ 𓆪',
  ownerName: '𓆩 ᖽᐸɪղᘜ ༒ ᙃᴀ̷𝖿ᴢᴢ 𓆪',
  // Nomor owner (format internasional tanpa + / spasi). Boleh lebih dari satu, pisah koma.
  owner: [...new Set([
    '6285743029234', // owner utama tetap terdaftar meski ENV OWNER_NUMBER diatur
    ...(env.OWNER_NUMBER || '').split(',').map((v) => v.replace(/\D/g, '')).filter(Boolean)
  ])],
  packname: '𓆩 ᙃᴀ̷𝖿ᴢᴢ ༒ ᏴϴͲ 𓆪', // nama pack stiker
  author: '𓆩 ᙃᴀ̷𝖿ᴢᴢ ༒ ᏴϴͲ 𓆪', // author stiker

  // Tautan resmi
  links: {
    channel: 'https://whatsapp.com/channel/0029Vb93ACfISTkOOZTWHD0Z', // tombol kanan menu
    group: '',
    telegram: '', // belum tersedia
    instagram: '', // belum tersedia
    source: ''
  },
  // Saluran WhatsApp (dipakai fake reply, menu & info forward)
  channel: {
    link: 'https://whatsapp.com/channel/0029Vb93ACfISTkOOZTWHD0Z',
    id: '120363415763451919@newsletter',
    name: '𝐈𝐍𝐅𝐎𝐑𝐌𝐀𝐓𝐈𝐎𝐍 | 𝐃𝐀𝐅𝐙𝐙'
  },

  // ── 2. LOGIN & PERINTAH ─────────────────────────────────
  pairingNumber: env.PAIRING_NUMBER || '', // kosong = bot bertanya di console
  prefix: ['.'],
  mode: 'public', // nilai awal: 'public' | 'self' (ubah lewat .self / .public)
  cooldown: 3, // detik, anti-spam per user (owner bebas)

  // ── 3. PATH ─────────────────────────────────────────────
  sessionDir: abs('session'),
  dbFile: abs('database/db.json'),
  tmpDir: abs('tmp'),

  // ── 4. TAMPILAN & MENU ──────────────────────────────────
  thumbnail: abs(env.MENU_THUMBNAIL || 'menu.jpg'), // gambar menu lokal (URL / path via ENV)
  replyImage: abs(env.REPLY_IMAGE || 'legacy/source/media/foto/imgdokumen.jpg'), // gambar fake reply
  footer: '◈ ᴅᴀꜰᴢᴢ ᴍᴅ • ꜰᴀꜱᴛ & ᴍᴏᴅᴇʀɴ',
  menu: {
    style: 'v9', // gaya awal v1..v12 (ubah lewat .setmenu). v9 = gambar + tombol menu & saluran
    audio: '', // opsional: path/URL audio yang dikirim setelah menu
    video: abs('legacy/source/media/menuv2.mp4') // dipakai gaya v2 & v10
  },

  // ── 5. PERILAKU & KEAMANAN ──────────────────────────────
  autoRead: false, // tandai pesan sudah dibaca
  autoTyping: true, // tampilkan "sedang mengetik" saat memproses command
  autoReadStatus: false, // lihat status otomatis
  alwaysOnline: false,
  antilinkKick: true, // antilink: hapus pesan + kick pelanggar

  // ── 6. PEMBERSIH OTOMATIS & RAM (Pterodactyl) ───────────
  cleaner: {
    enabled: true,
    intervalMinutes: 60,
    maxAgeDays: 3, // hanya file session sampah yang lebih lama dari ini yang dihapus
    // Jangan hapus file autentikasi/Signal Baileys: sender-key, session,
    // device-list, pre-key, app-state-sync, maupun creds.
    // Folder session dipertahankan utuh agar pesan grup tetap dapat didekripsi.
    prefixes: []
  },
  ram: {
    gcIntervalMinutes: 5,
    maxRamMB: 0, // 0 = otomatis 90% dari limit RAM panel (cgroup)
    autoExitWhenFull: false // true = keluar jika RAM terus penuh (aktifkan Auto Restart di panel)
  },

  // ── 7. AI & API BAWAAN ──────────────────────────────────
  // .ai: AI_API_KEY/provider compat; Pollinations memakai POLLINATIONS_API_KEY.
  ai: {
    apiKey: env.AI_API_KEY || '',
    pollinationsApiKey: env.POLLINATIONS_API_KEY || '',
    baseUrl: env.AI_BASE_URL || 'https://api.openai.com/v1',
    model: env.AI_MODEL || 'gpt-4o-mini',
    pollinationsBaseUrl: env.POLLINATIONS_BASE_URL || 'https://gen.pollinations.ai/v1',
    pollinationsModel: env.POLLINATIONS_MODEL || 'openai/gpt-5.4-nano',
    system: 'Kamu adalah DAFZZ BOT, asisten WhatsApp yang ramah, ringkas, dan menjawab dalam bahasa pengguna.',
    textUrl: 'https://text.pollinations.ai/',
    imageUrl: 'https://image.pollinations.ai/prompt/'
  },
  apis: {
    tikwm: 'https://www.tikwm.com/api/',
    brat: ['https://aqul-brat.hf.space/?text=', 'https://api.siputzx.my.id/api/m/brat?text='],
    quote: 'https://bot.lyo.su/quote/generate'
  },

  // ── 8. PESAN DEFAULT ────────────────────────────────────
  msg: {
    wait: '◌ _Sebentar ya, lagi diproses..._',
    owner: '◉ *Fitur ini khusus Owner.*',
    group: '◉ *Fitur ini hanya bisa dipakai di dalam grup.*',
    private: '◉ *Fitur ini hanya bisa dipakai di chat pribadi.*',
    admin: '◉ *Fitur ini khusus Admin grup.*',
    premium: '◆ *Fitur ini khusus pengguna Premium.*\n_Hubungi owner untuk upgrade._',
    botAdmin: '◈ *Jadikan bot sebagai admin grup dulu ya.*',
    error: '▲ *Terjadi kesalahan saat menjalankan perintah.*',
    cooldown: (s) => `◷ _Tunggu ${s} detik lagi sebelum memakai perintah._`
  },

  // ── Mesin WhatsApp ──────────────────────────────────────
  // companion: 'android' (default; WhatsApp baru mengirim media sekali-lihat / .rvo ke profil android) | 'web'
  // Profil dipakai SETELAH nomor terdaftar; saat pairing selalu web.
  engine: { companion: 'android', fetchVersion: true },

  // ── Play Call (lagu di Voice Chat / call grup) ──────────
  // Memakai akun WhatsApp kedua (zapo-js) yang ditautkan ke NOMOR BOT sebagai perangkat tertaut.
  // Pasang sekali: owner kirim .paircall, masukkan kode di WhatsApp > Perangkat tertaut > Tautkan dengan nomor telepon.
  // Pakai: mulai call grup -> .joincall -> .playcall <judul>. Menu lengkap: .menuplay
  call: {
    callNumber: env.CALL_NUMBER || env.PAIRING_NUMBER || '', // nomor akun call (628xxx); kosong = isi saat .paircall
    callStopCode: '000000',          // kode untuk .stopcall <kode> (ISI TERSERAH LU MAU BERAPA AJA)
    AUTO_PAIR: '0',                  // '1' = minta kode pairing otomatis saat start (tampil di console)
    CALL_AUDIO_RATE: 16000,          // 16000 = jernih & ringan (24000/48000 bisa bikin suara robot di CPU lemah)
    CALL_MAX_ACCOUNTS: 5,
    CALL_AUTH_DIR: './database/call/playcall', // cache + playlist call
    AUTH_DB: './database/call/state.sqlite',   // sesi akun call
    ACC_FILE: './database/call/accounts.json',
    SESSION_ID: 'call'
  },

  // ── 9. KUNCI API & KREDENSIAL ───────────────────────────
  // 9a. Kunci API fitur tambahan. Contoh: apiKeys: { firefly: 'xxx', cuki: 'xxx' }
  //     Fitur yang butuh kunci akan memberi tahu nama kuncinya saat dipakai.
  apiKeys: apiKeyMap({ truescrape: env.TRUESCRAPE_API_KEY || '', izzxd: env.IZZXD_API_KEY || '' }),

  // 9b. Dibaca plugin lama sebagai global.* (lihat lib/legacy.js). Ganti dengan milikmu sendiri.
  credentials: {
    // API pihak ketiga: { url, key }
    api: {
      dinomd: { url: env.DINOMD_API_URL || 'https://api-diezy.clutch.ai.id', key: env.DINOMD_API_KEY || '' },
      yonz: { url: env.YONZ_API_URL || 'https://api.yonzofficial.cloud', key: env.YONZ_API_KEY || '' },
      theresav: { url: env.THERESAV_API_URL || 'https://api.theresav.eu', key: env.THERESAV_API_KEY || '' },
      xterm: { url: env.XTERM_API_URL || 'https://api.termai.cc', key: env.XTERM_API_KEY || '' },
      btc: { url: env.BTC_API_URL || 'https://api.botcahx.eu.org', key: env.BTC_API_KEY || '' },
      dongtube: { url: env.DONGTUBE_API_URL || 'https://api.dongtube.us.ci', key: env.DONGTUBE_API_KEY || '' },
      dinonic: { url: env.DINONIC_API_URL || 'https://api.dinonic.web.id', key: env.DINONIC_API_KEY || '' }
    },
    // API key tunggal
    keys: apiKeyMap({
      AmPremApikey: env.AMPREM_API_KEY || env.AMPREM_APIKEY || '',
      jakyKey: env.JAKY_API_KEY || '',
      imgbbKey: env.IMGBB_API_KEY || '',
      tokengh: env.GITHUB_TOKEN || env.TOKEN_GH || '',
      neoxr: env.NEOXR_API_KEY || '',
      lolhuman: env.LOLHUMAN_API_KEY || '',
      betabotz: env.BETABOTZ_API_KEY || '',
      google: env.GOOGLE_API_KEY || '',
      groq: env.GROQ_API_KEY || '',
      obscura: env.OBSCURA_API_KEY || '',
      vxapi: env.VXAPI_API_KEY || env.VXAPI_KEY || ''
    }),
    // Saluran (otomatis dari bagian 1)
    channel: {
      linkSaluran: 'https://whatsapp.com/channel/0029Vb93ACfISTkOOZTWHD0Z',
      idSaluran: '120363415763451919@newsletter',
      namaSaluran: '𝐈𝐍𝐅𝐎𝐑𝐌𝐀𝐓𝐈𝐎𝐍 | 𝐃𝐀𝐅𝐙𝐙'
    },
    // Gambar bawaan (dipakai plugin lama sebagai global.image.*)
    image: {
      menu: 'https://pomf2.lain.la/f/ut0xqvuz.jpg',
      welcome: 'https://cdn.yasha.web.id/api/u/mx3bfj6c8a05.png',
      left: 'https://cdn.yasha.web.id/api/u/mx3bfj6c8a05.png',
      reply: 'https://cdn.yasha.web.id/api/u/mxn7wf2ge090.jpg',
      canvas: 'https://cdn.yasha.web.id/api/u/mx3bfj6c8a05.png'
    },
    // Panel Pterodactyl
    pterodactyl: { egg: env.PTERODACTYL_EGG || '15', nestid: env.PTERODACTYL_NEST_ID || '5', loc: env.PTERODACTYL_LOCATION_ID || '1', domain: env.PTERODACTYL_DOMAIN || 'https://', apikey: env.PTERODACTYL_API_KEY || '', capikey: env.PTERODACTYL_CLIENT_API_KEY || '' },
    // Cloudflare (fitur subdomain)
    cloudflare: { cloudflareZoneId: env.CLOUDFLARE_ZONE_ID || '', cloudflareApiToken: env.CLOUDFLARE_API_TOKEN || '', cloudflareDomain: env.CLOUDFLARE_DOMAIN || '' },
    // Telegram
    telegram: {
      botToken: env.TELEGRAM_BOT_TOKEN || '',
      ownerId: String(env.TELEGRAM_OWNER_ID || '9006993270'),
      menuPhoto: 'https://pomf2.lain.la/f/ut0xqvuz.jpg',
      menuAudio: ''
    },
    premku: env.PREMKU_API_KEY || '',
    profit: 25,
    misc: { delayJpm: 3000 }
  },

  // ── 10. PLUGIN LAMA (legacy V15) ────────────────────────
  legacy: {
    enabled: env.LEGACY_ENABLED !== 'false', // false = plugin lama tidak dimuat
    dir: abs('legacy'),
    autoStyle: false, // false = teks plugin lama dibiarkan apa adanya (sudah bergaya sama)
    wrapPlain: false,
    disabled: [], // command lama yang dimatikan, contoh: ['ssweb', 'tourl']
    // Pengetatan akses tambahan (nama command / alias). Folder owner/ sudah otomatis Owner, premium/ otomatis Premium.
    forceAdmin: ['botmodegc', 'setmodegc', 'modegc', 'cidukdelmsg', 'notifmakan', 'notiftidur', 'upsw', 'delstickercmd', 'addcmdsticker'],
    forceOwner: ['encjs'],
    forcePremium: []
  },

  // ── 11. KATEGORI MENU ───────────────────────────────────
  // categories = nilai `category` command (plugin native = nama file, plugin lama = nama folder).
  // Kategori tanpa command otomatis disembunyikan dari menu.
  // Urutan: umum -> media -> hiburan -> sistem -> khusus
  menuCategories: [
    // ─ Umum
    { id: 'main', title: 'Main Menu', icon: '⌁', categories: ['main'], desc: 'Info & status bot' },
    { id: 'group', title: 'Group Menu', icon: '◈', categories: ['group'], desc: 'Kelola grup' },
    // ─ Media & konten
    { id: 'downloader', title: 'Downloader', icon: '⇩', categories: ['downloader'], desc: 'Unduh media' },
    { id: 'ai', title: 'AI Menu', icon: '◈', categories: ['ai'], desc: 'Asisten & generator AI' },
    { id: 'tools', title: 'Tools Menu', icon: '⌥', categories: ['tools', 'other'], desc: 'Alat bantu serbaguna' },
    { id: 'sticker', title: 'Sticker Menu', icon: '▣', categories: ['sticker'], desc: 'Stiker, brat & meme' },
    { id: 'maker', title: 'Maker Menu', icon: '◈', categories: ['maker', 'ephoto', 'canvas'], desc: 'Efek teks & desain gambar' },
    { id: 'search', title: 'Search & Stalk', icon: '⌕', categories: ['search', 'stalker'], desc: 'Cari info & profil' },
    { id: 'cek', title: 'Cek Menu', icon: '☰', categories: ['cek'], desc: 'Cek data & informasi' },
    { id: 'convert', title: 'Convert Menu', icon: '↻', categories: ['convert'], desc: 'Konversi file & dokumen' },
    // ─ Hiburan
    { id: 'anime', title: 'Anime Menu', icon: '❖', categories: ['anime'], desc: 'Dunia anime' },
    { id: 'game', title: 'Game Menu', icon: '◈', categories: ['game'], desc: 'Tebak-tebakan & permainan' },
    { id: 'wiki', title: 'Wiki Game', icon: '◈', categories: ['wiki'], desc: 'Info game: karakter, senjata, peta' },
    { id: 'fun', title: 'Fun Menu', icon: '◇', categories: ['fun'], desc: 'Hiburan & stiker teks' },
    { id: 'random', title: 'Random Menu', icon: '◇', categories: ['random', 'quotes'], desc: 'Gambar & kutipan acak' },
    { id: 'primbon', title: 'Primbon Menu', icon: '◎', categories: ['primbon'], desc: 'Ramalan & kecocokan' },
    // ─ Sistem & bisnis
    { id: 'dev', title: 'Dev & Panel', icon: '▣', categories: ['github', 'vercel', 'vps', 'panel', 'linode'], desc: 'GitHub, Vercel, VPS & panel' },
    { id: 'channel', title: 'Channel Menu', icon: '◈', categories: ['channel'], desc: 'Kelola saluran WhatsApp' },
    { id: 'broadcast', title: 'Broadcast Menu', icon: '◈', categories: ['jpm', 'pushkontak', 'broadcast'], desc: 'JPM & push kontak' },
    // ─ Khusus akses
    { id: 'premium', title: 'Premium Menu', icon: '◆', categories: ['premium', 'custom', 'rich'], desc: 'Khusus pengguna premium' },
    { id: 'music', title: 'Music Menu', icon: '♪', categories: ['music', 'audio'], desc: 'Play, Spotify player & Voice Chat grup' },
    { id: 'rpg', title: 'RPG Menu', icon: '✦', categories: ['rpg'], desc: 'Petualangan, ekonomi & profil RPG' },
    { id: 'store', title: 'Store Menu', icon: '▤', categories: ['store'], desc: 'Toko, order & pembayaran' },
    { id: 'image', title: 'Image & Asupan', icon: '▣', categories: ['image', 'asupan'], desc: 'Gambar & video pilihan' },
    { id: 'info', title: 'Info Menu', icon: '◉', categories: ['info', 'berita'], desc: 'Info bot, berita & data' },
    // ─ Lainnya
    { id: 'islam', title: 'Islami Menu', icon: '☾', categories: ['islam'], desc: 'Quran, doa & jadwal sholat' },
    { id: 'profil', title: 'Profil Menu', icon: '◉', categories: ['profil'], desc: 'Profil & data pengguna' },
    { id: 'owner', title: 'Owner Menu', icon: '♔', categories: ['owner'], desc: 'Khusus pemilik bot' }
  ]
}

export default config
