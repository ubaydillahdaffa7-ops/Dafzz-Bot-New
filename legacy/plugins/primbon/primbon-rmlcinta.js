/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = fileURLToPath(new URL('.', import.meta.url));
let module = { exports: {} };
let exports = module.exports;


const fetch = require('node-fetch')

let handler = async (m, { dinomd, text, command, isCreator, Reply }) => {
  if (!isRegistered(m.sender) && !isCreator)
    return Reply(global.mess.verifikasi);
if (checkLimit(m.sender, global.isPrem(m.sender), isCreator))
return Reply(global.mess.limit);
addLimit(m.sender, global.isPrem(m.sender), isCreator);

    if (!text) return Reply(`✕ Contoh penggunaan:\n\n*.${command} dinomd.1/3/2006|key.1/7/2008*`)

    await Reply("◌ Sedang meramal cinta...")

    try {
        let [p1, p2] = text.split("|")
        if (!p1 || !p2) return Reply(`✕ Format salah!\n\n*.${command} nama1.tanggal/bulan/tahun|nama2.tanggal/bulan/tahun*`)

        let [nama1, tgl1] = p1.split(".")
        let [nama2, tgl2] = p2.split(".")

        if (!nama1 || !tgl1 || !nama2 || !tgl2) return Reply(`✕ Format salah!\n\n*.${command} dinomd.1/3/2006|key.1/7/2008*`)

        let [tanggal1, bulan1, tahun1] = tgl1.split("/")
        let [tanggal2, bulan2, tahun2] = tgl2.split("/")

        let url = `${global.api.btc.url}/api/primbon/ramalancinta?apikey=${global.api.btc.key}&nama1=${encodeURIComponent(nama1)}&tanggal1=${tanggal1}&bulan1=${bulan1}&tahun1=${tahun1}&nama2=${encodeURIComponent(nama2)}&tanggal2=${tanggal2}&bulan2=${bulan2}&tahun2=${tahun2}`

        let res = await fetch(url)
        let data = await res.json()

        if (!data.status || !data.result.status)
            return Reply("✕ Data tidak ditemukan atau API error.")

        let msg = data.result.message
        let hasil =
`♡ *RAMALAN CINTA*

◉ *Nama Anda:* ${msg.nama_anda.nama}
 *Tanggal Lahir:* ${msg.nama_anda.tgl_lahir}

◉ *Nama Pasangan:* ${msg.nama_pasangan.nama}
 *Tanggal Lahir:* ${msg.nama_pasangan.tgl_lahir}

✦ *Sisi Positif:*
${msg.sisi_positif}

▲ *Sisi Negatif:*
${msg.sisi_negatif}

 *Catatan:* ${msg.catatan}`

        await dinomd.sendMessage(m.chat, {
            image: { url: global.image.menu },
            caption: hasil
        }, { quoted: m })

    } catch (e) {
        console.error(e)
        return Reply("✕ Terjadi error saat mengambil data ramalan cinta.")
    }
}

handler.command = ['ramalancinta']

module.exports = handler

export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
