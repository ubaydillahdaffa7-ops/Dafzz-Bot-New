# 𓆩 ᙃᴀ̷𝖿ᴢᴢ ༒ ᏴϴͲ 𓆪

DAFZZ BOT — WhatsApp Multi-Device (Baileys), disiapkan untuk Termux Android dan Pterodactyl.

## Identitas dan tampilan
- Nama bot, Owner, serta packname/author stiker sudah diganti sesuai identitas DAFZZ.
- Gambar menu memakai foto yang diberikan pemilik proyek.
- Gaya menu V9 dan pengaturan audio bawaan tidak diubah.
- Pengaturan Welcome dan Goodbye tetap tersedia melalui plugin/command Owner untuk dikonfigurasi setelah bot aktif.

## Persyaratan
- Node.js 22.12 atau lebih baru (disarankan Node.js 22 LTS).
- Koneksi internet.
- FFmpeg disarankan untuk fitur media tertentu.
- RAM yang cukup; jangan menjalankan banyak proses bot sekaligus pada satu perangkat.

## Termux (Android)
Jalankan dari folder proyek:

```bash
pkg update && pkg upgrade
pkg install nodejs-lts ffmpeg python make clang
npm install
cp .env.example .env
# Isi .env bila perlu, lalu jalankan:
npm start
```

Saat pertama kali berjalan, masukkan nomor WhatsApp BOT dalam format internasional tanpa tanda `+` (contoh `62812...`). Kode pairing akan tampil di terminal. Nomor Owner sudah disetel ke nomor yang diberikan pemilik proyek; nomor bot untuk pairing tetap terpisah.

Jika Node.js yang tersedia di Termux terlalu lama, perbarui paket Node.js sebelum menjalankan `npm install`.

## Pterodactyl
- Gunakan egg/container Node.js 22 atau lebih baru.
- Startup command: `npm start`
- Install command: `npm install`
- Set environment `OWNER_NUMBER` ke nomor Owner tanpa `+` (default sudah diisi).
- Set environment `PAIRING_NUMBER` ke nomor WhatsApp BOT tanpa `+` agar proses pairing tidak meminta input interaktif.
- Simpan folder `session/` dan `database/` pada storage persisten/volume. Jangan menghapus keduanya saat redeploy.

## Konfigurasi
Pengaturan utama ada di `config.js`. Variabel tambahan dapat diatur melalui environment panel atau shell:

- `OWNER_NUMBER`, `PAIRING_NUMBER`
- `MENU_THUMBNAIL`, `REPLY_IMAGE`
- `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`
- `TELEGRAM_BOT_TOKEN`, `TELEGRAM_OWNER_ID`
- `DINOMD_API_KEY`, `YONZ_API_KEY`, `THERESAV_API_KEY`, `XTERM_API_KEY`
- `BTC_API_KEY`, `DONGTUBE_API_KEY`, `DINONIC_API_KEY`, `IMGBB_API_KEY`
- `SONGAI_API_KEY`, `KYZO_API_KEY`, `PASTEBIN_API_KEY`, `NEXADEV_API_KEY`
- `FAA_API_KEY`, `FFGUEST_SECRET`, `TOPMEDIA_API_KEY`, `GOOGLE_DRIVE_API_KEY`, `DASHX_API_KEY`, `COLORIZE_API_KEY`, `ZELAPI_API_KEY`

Fitur yang membutuhkan API key tertentu akan tetap memerlukan key milik pengguna. Jangan memasukkan token pribadi ke file yang dibagikan publik.

## Catatan akses Owner
Nomor Owner dapat memakai fitur Premium dan fitur yang dibatasi untuk Admin grup. Persyaratan fungsional seperti bot harus menjadi Admin grup, command harus dijalankan di grup, atau target harus tersedia tetap berlaku. Command eksekusi kode/perintah tetap khusus Owner.

## Catatan kompatibilitas
- Fitur dewasa/NSFW dan command seksual tidak dimuat pada build ini.
- Plugin pihak ketiga dapat memerlukan API key atau layanan eksternal yang berubah sewaktu-waktu.
- `npm install` pada perangkat ARM dapat melewati paket opsional yang tidak tersedia; beberapa fitur media mungkin tidak tersedia pada perangkat tersebut.
- Jangan membagikan folder `session/`, `database/`, file `.env`, atau kredensial.
