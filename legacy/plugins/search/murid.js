// search/murid — fitur tambahan (plugins.zip), disesuaikan untuk DAFZZ BOT
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": [
    "murid",
    "nisn",
    "datamurid"
  ],
  "category": "search",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Fitur murid",
  "usage": ".murid <nama/nisn/npsn>"
}
const __vdir = __dirname.split('\\').join('/')
module.exports = __vx.plugin("vxnew/search/murid", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/murid.js"
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxImp = async (m) => { const r = require(m); return r && r.__esModule ? r : Object.assign({ default: r }, r) };
  const __vxExports = {};
  const fetch = __vxDef(require("../../lib/newlib/fetch.js"));
  
  let handler = async (m, { conn, text, usedPrefix, command }) => {
    if (!text) return m.reply(`[!] *Format penggunaan:*\n• Cari Siswa (Nama): *${usedPrefix + command} Budi Santoso*\n• Validasi NISN (10 Digit): *${usedPrefix + command} 0051234567*\n• Rekap Sekolah (8 Digit NPSN): *${usedPrefix + command} 20231652*`);
  
    await conn.sendMessage(m.chat, { react: { text: "[wait]", key: m.key } });
    try {
      const apiKey = global.apikey?.vxapi;
      const res = await fetch(`${global.web}/api/search/murid?apikey=${apiKey}&q=${encodeURIComponent(text)}`);
      const json = await res.json();
  
      if (!json.status || !json.result) {
        await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } });
        return m.reply(`✕ Data murid/sekolah tidak ditemukan untuk: "${text}"`);
      }
  
      if (json.mode === 'agregasi_murid_sekolah') {
        const s = json.result.identitas_sekolah || {};
        const r = json.result.rekapitulasi_murid || {};
        let output = `[sekolah] *DATA AGREGASI MURID SEKOLAH (DAPODIK)*\n\n`;
        output += `[pin] *Nama Sekolah:* ${s.nama_sekolah || '-'}\n`;
        output += `• [ID] *NPSN:* ${s.npsn || '-'}\n`;
        output += `• [buku] *Jenjang / Status:* ${s.jenjang || '-'} (${s.status || '-'})
  `;
        output += `• [pin] *Alamat:* ${s.alamat || '-'}\n\n`;
  
        output += `[grafik] *Rekapitulasi Siswa:*\n`;
        output += `• [group] *Total Murid Aktif:* ${r.total_murid_aktif || 0} Siswa\n`;
        output += `• [orang] *Laki-Laki:* ${r.laki_laki || 0} Siswa\n`;
        output += `• [orang] *Perempuan:* ${r.perempuan || 0} Siswa\n`;
        output += `• [imbang] *Rasio Gender:* ${r.rasio_gender || '-'}\n`;
        output += `• [pintu] *Total Rombel:* ${r.total_rombongan_belajar || 0} Kelas\n`;
        output += `• [penggaris] *Rata-Rata/Rombel:* ${r.rata_rata_murid_per_rombel || '-'}\n\n`;
        output += `✦ *Data Pokok Pendidikan Kemendikdasmen RI*`;
  
        await m.reply(output.trim());
      } else {
        const p = json.result;
        const v = p.validasi_nisn || {};
        const a = p.profil_akademik || {};
        let output = `[orang] *PROFIL & VALIDASI DATA SISWA*\n\n`;
        output += `[user] *Nama:* ${p.nama_lengkap || '-'}\n`;
        output += `[ID] *NISN:* ${p.nisn || '-'}\n`;
        output += `• [doc] *Validasi:* ${v.keterangan || '-'}\n`;
        output += `• [kue ulang tahun] *Perkiraan Lahir:* ${v.perkiraan_tahun_lahir || '-'}\n\n`;
  
        output += `[buku] *Status Akademik:*\n`;
        output += `• [hijau] *Status:* ${a.status_siswa || '-'}\n`;
        output += `• [pertunjukan] *Jenjang/Kelas:* ${a.jenjang_pendidikan || '-'} (${a.perkiraan_kelas || '-'})
  `;
        output += `• [pin] *Wilayah:* ${a.asal_wilayah || '-'}\n`;
        output += `• $ *Status PIP:* ${a.penerima_pip || '-'}\n`;
        output += `• [perisai] *Dukcapil:* ${a.verifikasi_dukcapil || '-'}\n\n`;
        output += `✦ *Verifikasi Validasi NISN Kemendikdasmen*`;
  
        await m.reply(output.trim());
      }
  
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } });
    } catch (e) {
      console.error(e);
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } });
      m.reply("✕ Gagal memuat data murid: " + e.message);
    }
  };
  
  handler.help = ['murid <nama/nisn/npsn>', 'nisn <10digit>'];
  handler.tags = ['search'];
  handler.command = /^(murid|nisn|datamurid)$/i;
  
  handler.limit = 1;
  
  
  const __vxDefault = handler

  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  for (const k of ['before', 'all']) { if (typeof __vxExports[k] === 'function' && typeof __vxDefault === 'function' && !__vxDefault[k]) __vxDefault[k] = __vxExports[k] }
  return __vxExports
})
