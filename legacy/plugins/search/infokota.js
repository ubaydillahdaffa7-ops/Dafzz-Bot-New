// search/infokota — fitur tambahan (plugins.zip), disesuaikan untuk DAFZZ BOT
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": [
    "infokota",
    "daerah",
    "infodaerah"
  ],
  "category": "search",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Fitur infokota",
  "usage": ".infokota <nama_kota>"
}
const __vdir = __dirname.split('\\').join('/')
module.exports = __vx.plugin("vxnew/search/infokota", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/infokota.js"
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxImp = async (m) => { const r = require(m); return r && r.__esModule ? r : Object.assign({ default: r }, r) };
  const __vxExports = {};
  const fetch = __vxDef(require("../../lib/newlib/fetch.js"));
  
  let handler = async (m, { conn, text, usedPrefix, command }) => {
    if (!text) return m.reply(`[!] *Masukkan nama kota/daerah/provinsi!*\nContoh: ${usedPrefix + command} Bandung`);
  
    await conn.sendMessage(m.chat, { react: { text: "[wait]", key: m.key } });
    try {
      const apiKey = global.apikey?.vxapi;
      const res = await fetch(`${global.web}/api/search/infokota?apikey=${apiKey}&kota=${encodeURIComponent(text)}`);
      const json = await res.json();
  
      if (!json.status || !json.result) {
        await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } });
        return m.reply(`✕ Informasi tidak ditemukan untuk kota/daerah: "${text}"`);
      }
  
      const r = json.result;
      let output = `[institusi] *INFORMASI WILAYAH & DAERAH*\n\n`;
      output += `[pin] *Nama:* ${r.nama || text}\n`;
      if (r.provinsi) output += `• [map] *Provinsi:* ${r.provinsi}\n`;
      if (r.negara) output += `• [ID] *Negara:* ${r.negara}\n`;
      if (r.wali_kota) output += `• [user] *Wali Kota:* ${r.wali_kota}\n`;
      if (r.bupati) output += `• [user] *Bupati:* ${r.bupati}\n`;
      if (r.gubernur) output += `• [user] *Gubernur:* ${r.gubernur}\n`;
      if (r.luas) output += `• [segitiga] *Luas Wilayah:* ${r.luas}\n`;
      if (r.populasi) output += `• [group] *Jumlah Penduduk:* ${r.populasi}\n`;
      if (r.kepadatan) output += `• [aktivitas] *Kepadatan:* ${r.kepadatan}\n`;
      if (r.semboyan) output += `• [doc] *Semboyan:* ${r.semboyan}\n`;
      if (r.julukan) output += `• [label] *Julukan:* ${r.julukan}\n`;
      if (r.jumlah_kecamatan) output += `• [aktivitas] *Kecamatan:* ${r.jumlah_kecamatan}\n`;
      if (r.zona_waktu) output += `• [waktu] *Zona Waktu:* ${r.zona_waktu}\n`;
      if (r.kode_pos) output += `• [objek] *Kode Pos:* ${r.kode_pos}\n`;
      
      if (r.deskripsi) {
        output += `\n[buku] *Deskripsi:*\n${r.deskripsi}\n`;
      }
      if (r.url) {
        output += `\n[link] *Sumber:* ${r.url}\n`;
      }
  
      output += `\n✦ *DAFZZ BOT API Info Daerah Indonesia*`;
  
      await m.reply(output.trim());
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } });
    } catch (e) {
      console.error(e);
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } });
      m.reply("✕ Gagal memuat info kota: " + e.message);
    }
  };
  
  handler.help = ['infokota <nama_kota>', 'daerah <nama_kota>'];
  handler.tags = ['search'];
  handler.command = /^(infokota|daerah|infodaerah)$/i;
  
  handler.limit = 1;
  
  
  const __vxDefault = handler

  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  for (const k of ['before', 'all']) { if (typeof __vxExports[k] === 'function' && typeof __vxDefault === 'function' && !__vxDefault[k]) __vxDefault[k] = __vxExports[k] }
  return __vxExports
})
