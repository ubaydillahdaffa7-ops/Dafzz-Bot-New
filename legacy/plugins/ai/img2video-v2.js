// ai/img2video-v2 — Wan 2.2 image-to-video melalui public NiftyVid Space
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": ["img2video-v2", "img2videov2", "i2v-v2", "i2vv2"],
  "category": "ai",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Animasi gambar Wan 2.2 (preset v2)",
  "usage": ".img2video-v2 <prompt> (reply gambar)"
}
const __vdir = __dirname.split('\\').join('/')
module.exports = __vx.plugin("vxnew/ai/img2video-v2", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/img2video-v2.js"
  const { generateWan22ImageVideo } = require("../../lib/public-video.js");

  let handler = async (m, { conn, text, usedPrefix, command }) => {
    const q = m.quoted ? m.quoted : m;
    const mime = q?.msg?.mimetype || q?.mimetype || "";
    if (!/^image\//i.test(mime)) {
      return m.reply("[!] Kirim atau reply gambar dengan prompt animasi.\nContoh: " + usedPrefix + command + " camera slowly pans left, cinematic lighting");
    }
    if (!text?.trim()) return m.reply("[!] Prompt gerakan dibutuhkan.");

    try {
      await conn.sendMessage(m.chat, { react: { text: "⏳", key: m.key } }).catch(() => {});
      await m.reply("🎬 *Wan 2.2 V2 sedang memproses gambar...*\nModel berjalan pada GPU publik bersama; tunggu antrean selesai.");
      const imageBuffer = await q.download();
      if (!imageBuffer?.length) throw new Error("Gagal mengunduh gambar.");
      const videoUrl = await generateWan22ImageVideo({
        imageBuffer,
        prompt: text.trim(),
        mimeType: mime,
        filename: "dafzz-v2-" + Date.now() + ".jpg",
        durationSeconds: 4,
        steps: 8
      });
      await conn.sendMessage(m.chat, {
        video: { url: videoUrl },
        mimetype: "video/mp4",
        caption: "✓ *IMG2VIDEO V2 — WAN 2.2*\n\n*Prompt:* " + text.trim()
      }, { quoted: m });
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } }).catch(() => {});
    } catch (e) {
      console.error("[Wan2.2 Img2Video V2]", e);
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {});
      await m.reply("✕ *Wan 2.2 V2:* " + (e.message || "Gagal membuat video."));
    }
  };

  handler.help = ["img2video-v2 <prompt>", "i2v-v2 <prompt>"];
  handler.premium = true;
  handler.command = ["img2video-v2", "img2videov2", "i2v-v2", "i2vv2"];
  handler.tags = ["ai"];
  handler.limit = 5;
  return handler;
})
