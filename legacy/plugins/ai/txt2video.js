// ai/txt2video — LTX-Video public Hugging Face Space (tanpa API key wajib)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": ["txt2video", "text2video"],
  "category": "ai",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Text-to-video menggunakan LTX-Video",
  "usage": ".txt2video <prompt>"
}
const __vdir = __dirname.split('\\\\').join('/')
module.exports = __vx.plugin("vxnew/ai/txt2video", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/txt2video.js"
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const SPACE_BASE_URL = "https://lightricks-ltx-video-distilled.hf.space";
  const API_NAME = "text_to_video";

  async function generateVideo(prompt) {
    const headers = { "Content-Type": "application/json" };
    if (process.env.HF_TOKEN) headers.Authorization = "Bearer " + process.env.HF_TOKEN;

    const data = [
      prompt.trim(),
      "worst quality, blurry, distorted, watermark",
      "",
      "",
      512,
      704,
      "text-to-video",
      3,
      9,
      42,
      true,
      1,
      true
    ];

    const submit = await fetch(SPACE_BASE_URL + "/gradio_api/call/" + API_NAME, {
      method: "POST",
      headers,
      body: JSON.stringify({ data }),
      signal: AbortSignal.timeout(45000)
    });
    if (!submit.ok) throw new Error("Gagal mengirim tugas ke LTX-Video (HTTP " + submit.status + "). Space mungkin sedang sibuk.");
    const queued = await submit.json();
    if (!queued?.event_id) throw new Error("Space LTX-Video tidak mengembalikan ID antrean.");

    const result = await fetch(SPACE_BASE_URL + "/gradio_api/call/" + API_NAME + "/" + encodeURIComponent(queued.event_id), {
      headers: process.env.HF_TOKEN ? { Authorization: "Bearer " + process.env.HF_TOKEN } : {},
      signal: AbortSignal.timeout(300000)
    });
    if (!result.ok || !result.body) throw new Error("Koneksi hasil LTX-Video terputus (HTTP " + result.status + ").");

    const raw = await result.text();
    for (const block of raw.split(/\\r?\\n\\r?\\n/).reverse()) {
      const event = block.match(/^event:\\s*(\\S+)/m)?.[1];
      const dataLine = block.split(/\\r?\\n/).filter(line => line.startsWith("data:")).map(line => line.slice(5).trim()).join("\\n");
      if (!event || !dataLine) continue;
      if (event === "error") throw new Error(dataLine);
      if (event !== "complete") continue;
      let payload;
      try { payload = JSON.parse(dataLine); } catch { throw new Error("Format hasil LTX-Video tidak valid."); }
      const videoField = Array.isArray(payload) ? payload[0] : payload;
      const videoUrl = videoField?.video?.url || videoField?.url || videoField?.video_url;
      if (typeof videoUrl !== "string" || !/^https?:\\/\\//i.test(videoUrl)) {
        throw new Error("LTX-Video selesai tetapi URL video tidak ditemukan.");
      }
      return videoUrl;
    }
    throw new Error("Antrean LTX-Video berakhir tanpa hasil. Coba lagi nanti.");
  }

  let handler = async (m, { conn, usedPrefix, command, text }) => {
    if (!text?.trim()) return m.reply("[!] Masukkan prompt video.\\nContoh: " + usedPrefix + command + " a small boat sailing through a quiet misty lake at sunrise");
    try {
      await conn.sendMessage(m.chat, { react: { text: "⏳", key: m.key } }).catch(() => {});
      await m.reply("🎬 *LTX-Video sedang membuat video...*\\nModel publik dapat antre atau cold-start; proses bisa memerlukan beberapa menit.");
      const videoUrl = await generateVideo(text);
      await conn.sendMessage(m.chat, {
        video: { url: videoUrl },
        mimetype: "video/mp4",
        caption: "✓ *TEXT TO VIDEO — LTX-VIDEO*\\n\\n*Prompt:* " + text.trim()
      }, { quoted: m });
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } }).catch(() => {});
    } catch (e) {
      console.error("[LTX Text2Video]", e);
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {});
      await m.reply("✕ *LTX-Video:* " + (e.message || "Gagal membuat video."));
    }
  };

  handler.help = ["txt2video <prompt>", "text2video <prompt>"];
  handler.tags = ["ai"];
  handler.command = ["txt2video", "text2video"];
  handler.limit = 3;
  return handler;
})
