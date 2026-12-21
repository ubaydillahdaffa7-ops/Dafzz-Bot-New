// DAFZZ BOT
'use strict'
// Parse NIK KTP offline: provinsi, jenis kelamin, tanggal lahir (port DAFZZ BOT MD, tanpa API). .nikparser <16 digit>
const PROV = { 11: 'Aceh', 12: 'Sumatera Utara', 13: 'Sumatera Barat', 14: 'Riau', 15: 'Jambi', 16: 'Sumatera Selatan', 17: 'Bengkulu', 18: 'Lampung', 19: 'Kepulauan Bangka Belitung', 21: 'Kepulauan Riau', 31: 'DKI Jakarta', 32: 'Jawa Barat', 33: 'Jawa Tengah', 34: 'DI Yogyakarta', 35: 'Jawa Timur', 36: 'Banten', 51: 'Bali', 52: 'Nusa Tenggara Barat', 53: 'Nusa Tenggara Timur', 61: 'Kalimantan Barat', 62: 'Kalimantan Tengah', 63: 'Kalimantan Selatan', 64: 'Kalimantan Timur', 65: 'Kalimantan Utara', 71: 'Sulawesi Utara', 72: 'Sulawesi Tengah', 73: 'Sulawesi Selatan', 74: 'Sulawesi Tenggara', 75: 'Gorontalo', 76: 'Sulawesi Barat', 81: 'Maluku', 82: 'Maluku Utara', 91: 'Papua', 92: 'Papua Barat', 93: 'Papua Selatan', 94: 'Papua Tengah', 95: 'Papua Pegunungan', 96: 'Papua Barat Daya' }
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']

module.exports = {
  name: 'nikparser',
  alias: ['ceknik', 'nik'],
  category: 'tools',
  desc: 'Baca struktur NIK KTP: provinsi, gender, tgl lahir (.nikparser <16 digit>)',
  async run({ text, reply, prefix }) {
    const nik = String(text || '').replace(/\D/g, '')
    if (nik.length !== 16) return reply(`NIK harus 16 digit.\nContoh: ${prefix}nikparser 3517072109020003`)
    let dd = Number(nik.slice(6, 8)); const mm = Number(nik.slice(8, 10)); const yy = Number(nik.slice(10, 12))
    const female = dd > 40; if (female) dd -= 40
    const curYY = new Date().getFullYear() % 100
    const year = yy <= curYY ? 2000 + yy : 1900 + yy
    const dt = new Date(Date.UTC(year, mm - 1, dd))
    const valid = mm >= 1 && mm <= 12 && dt.getUTCMonth() === mm - 1 && dt.getUTCDate() === dd
    const prov = PROV[Number(nik.slice(0, 2))]
    const age = valid ? Math.floor((Date.now() - dt.getTime()) / 31557600000) : null
    return reply(`🪪 *NIK PARSER*\n\nNIK        : ${nik}\nProvinsi   : ${prov || 'Kode tidak dikenal (' + nik.slice(0, 2) + ')'}\nKode Kab/Kota: ${nik.slice(0, 4)}\nKode Kec.  : ${nik.slice(0, 6)}\nGender     : ${female ? 'Perempuan' : 'Laki-laki'}\nTgl Lahir  : ${valid ? `${dd} ${BULAN[mm - 1]} ${year} (±${age} th)` : '❌ tidak valid'}\nNo. Urut   : ${nik.slice(12)}\nStatus     : ${valid && prov ? '✅ Struktur valid' : '⚠️ Struktur tidak valid'}\n\n_Hanya memeriksa format NIK, bukan data kependudukan resmi._`)
  }
}
