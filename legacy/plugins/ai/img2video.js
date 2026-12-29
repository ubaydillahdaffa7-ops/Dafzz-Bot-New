// ai/img2video — Wan 2.2 image-to-video melalui public NiftyVid Space
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": ["img2video", "image2video", "i2v", "imganim"],
  "category": "ai",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Animasi gambar menggunakan Wan 2.2",
  "usage": ".img2video <prompt> (reply gambar)"
}
const __vdir = __dirname.split('\\').join('/')
module.exports = __vx.plugin("vxnew/ai/img2video", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/img2video.js"
  const { generateWan22ImageVideo } = require("../../lib/public-video.js");

  let handler = async (m, { conn, text, usedPrefix, command }) => {
    const q = m.quoted ? m.quoted : m;
    const mime = q?.msg?.mimetype || q?.mimetype || "";
    if (!/^image\//i.test(mime)) {
      return m.reply("[!] Kirim atau reply gambar dengan prompt gerakan.\nContoh: " + usedPrefix + command + " slow cinematic camera push, hair moving in the wind");
    }
    if (!text?.trim()) return m.reply("[!] Prompt gerakan dibutuhkan.");

    try {
      await conn.sendMessage(m.chat, { react: { text: "⏳", key: m.key } }).catch(() => {});
      await m.reply("🎬 *Wan 2.2 sedang menganimasikan gambar...*\nSpace publik memakai GPU bersama; antrean atau cold-start dapat memerlukan beberapa menit.");
      const imageBuffer = await q.download();
      if (!imageBuffer?.length) throw new Error("Gagal mengunduh gambar.");
      const videoUrl = await generateWan22ImageVideo({
        imageBuffer,
        prompt: text.trim(),
        mimeType: mime,
        filename: "dafzz-" + Date.now() + ".jpg",
        durationSeconds: 3.5,
        steps: 6
      });
      await conn.sendMessage(m.chat, {
        video: { url: videoUrl },
        mimetype: "video/mp4",
        caption: "✓ *IMG2VIDEO — WAN 2.2*\n\n*Prompt:* " + text.trim()
      }, { quoted: m });
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } }).catch(() => {});
    } catch (e) {
      console.error("[Wan2.2 Img2Video]", e);
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {});
      await m.reply("✕ *Wan 2.2:* " + (e.message || "Gagal membuat video."));
    }
  };

  handler.help = ["img2video <prompt>"];
  handler.tags = ["ai"];
  handler.command = /^(img2video|image2video|i2v|imganim)$/i;
  handler.limit = 5;
  handler.premium = false;
  return handler;
})
