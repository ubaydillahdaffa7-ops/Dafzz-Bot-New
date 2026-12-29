// ai/nanobanana2 — pemrosesan gambar lokal menggunakan Sharp (bukan generasi AI)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": ["nanobanana2"],
  "category": "ai",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Enhance gambar lokal menggunakan Sharp",
  "usage": ".nanobanana2 (reply/kirim gambar)"
}
const __vdir = __dirname.split('\\\\').join('/')
module.exports = __vx.plugin("vxnew/ai/nanobanana2", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/nanobanana2.js"
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const sharp = __vxDef(require("sharp"));

  let handler = async (m, { conn }) => {
    const q = m.quoted ? m.quoted : m;
    const mime = q?.msg?.mimetype || q?.mimetype || "";
    if (!/^image\\//i.test(mime)) {
      return m.reply("Kirim atau reply sebuah gambar, lalu jalankan *.nanobanana2*.");
    }

    try {
      await conn.sendMessage(m.chat, { react: { text: "⏳", key: m.key } }).catch(() => {});
      const input = await q.download();
      if (!input?.length) throw new Error("Gagal mengunduh gambar.");
      if (input.length > 15 * 1024 * 1024) throw new Error("Ukuran gambar maksimal 15 MB.");

      const output = await sharp(input, { failOn: "none" })
        .rotate()
        .resize({ width: 2048, height: 2048, fit: "inside", withoutEnlargement: true })
        .sharpen({ sigma: 1.1 })
        .png()
        .toBuffer();

      await conn.sendMessage(m.chat, {
        image: output,
        mimetype: "image/png",
        caption: "✓ *LOCAL IMAGE ENHANCEMENT — SHARP*\\n\\nGambar diputar sesuai metadata, dipertajam, dan disimpan sebagai PNG. Ini pemrosesan lokal, bukan generasi/editing AI berbasis prompt."
      }, { quoted: m });
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } }).catch(() => {});
    } catch (e) {
      console.error("[NanoBanana2/Sharp]", e);
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {});
      await m.reply("✕ *Sharp:* " + (e.message || "Gagal memproses gambar."));
    }
  };

  handler.help = ["nanobanana2 (reply gambar)"];
  handler.premium = true;
  handler.command = ["nanobanana2"];
  handler.tags = ["ai"];
  handler.limit = 1;
  return handler;
})
