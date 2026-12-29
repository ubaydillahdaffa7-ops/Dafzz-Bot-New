"use strict"

// Public Wan 2.2 image-to-video Space used by NiftyVid.
// No API key is required; the upstream Space is shared and may queue or pause.
const SPACE_BASE_URL = "https://cbensimon-wan2-2-fp8da-aoti-preview2.hf.space";
const API_NAME = "generate_video";
const DEFAULT_NEGATIVE_PROMPT =
  "blurry, low quality, distorted, watermark, static image, deformed anatomy";

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function extractVideoUrl(fileData) {
  if (!fileData) return null;
  if (typeof fileData === "string") {
    return /^https?:\/\//i.test(fileData)
      ? fileData
      : SPACE_BASE_URL + "/gradio_api/file=" + fileData;
  }
  if (typeof fileData === "object") {
    if (typeof fileData.url === "string" && /^https?:\/\//i.test(fileData.url)) return fileData.url;
    if (typeof fileData.path === "string") return SPACE_BASE_URL + "/gradio_api/file=" + fileData.path;
    if (typeof fileData.video_url === "string") return fileData.video_url;
  }
  return null;
}

async function generateWan22ImageVideo({ imageBuffer, prompt, mimeType = "image/jpeg", filename = "dafzz-input.jpg", durationSeconds = 3.5, steps = 6 }) {
  if (!Buffer.isBuffer(imageBuffer) || !imageBuffer.length) throw new Error("Data gambar kosong.");
  if (imageBuffer.length > 8 * 1024 * 1024) throw new Error("Ukuran gambar maksimal 8 MB untuk Space Wan 2.2.");
  if (!String(mimeType).startsWith("image/")) throw new Error("File yang dikirim bukan gambar.");

  const form = new FormData();
  form.append("files", new Blob([imageBuffer], { type: mimeType }), filename);
  const upload = await fetch(SPACE_BASE_URL + "/gradio_api/upload", {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(60000)
  });
  if (!upload.ok) throw new Error("Upload gambar ke Wan 2.2 gagal (HTTP " + upload.status + "). Space mungkin sedang tidur atau membatasi antrean.");
  const paths = await upload.json();
  if (!Array.isArray(paths) || typeof paths[0] !== "string" || !paths[0]) {
    throw new Error("Space Wan 2.2 mengembalikan path upload yang tidak valid.");
  }

  const imagePath = paths[0];
  const inputImage = {
    path: imagePath,
    url: SPACE_BASE_URL + "/gradio_api/file=" + imagePath,
    orig_name: filename,
    size: imageBuffer.length,
    mime_type: mimeType,
    meta: { _type: "gradio.FileData" }
  };
  const data = [
    inputImage,
    null,
    String(prompt || "subtle cinematic motion, smooth camera movement").trim(),
    clamp(Math.round(steps), 1, 12),
    DEFAULT_NEGATIVE_PROMPT,
    clamp(Number(durationSeconds) || 3.5, 0.5, 4.5),
    1,
    1,
    42,
    true,
    6,
    "UniPCMultistep",
    3.0,
    16,
    false,
    true
  ];

  const submit = await fetch(SPACE_BASE_URL + "/gradio_api/call/" + API_NAME, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data }),
    signal: AbortSignal.timeout(60000)
  });
  if (!submit.ok) throw new Error("Pengiriman tugas Wan 2.2 gagal (HTTP " + submit.status + ").");
  const queued = await submit.json();
  if (!queued?.event_id) throw new Error("Space Wan 2.2 tidak mengembalikan ID antrean.");

  const result = await fetch(SPACE_BASE_URL + "/gradio_api/call/" + API_NAME + "/" + encodeURIComponent(queued.event_id), {
    headers: { Accept: "text/event-stream" },
    signal: AbortSignal.timeout(300000)
  });
  if (!result.ok || !result.body) throw new Error("Koneksi hasil Wan 2.2 terputus (HTTP " + result.status + ").");
  const raw = await result.text();

  for (const block of raw.split(/\r?\n\r?\n/).reverse()) {
    const event = block.match(/^event:\s*(\S+)/m)?.[1];
    const dataLine = block.split(/\r?\n/).filter(line => line.startsWith("data:")).map(line => line.slice(5).trim()).join("\n");
    if (!event || !dataLine) continue;
    if (event === "error") {
      let message = dataLine;
      try {
        const parsed = JSON.parse(dataLine);
        if (typeof parsed === "string") message = parsed;
      } catch {}
      throw new Error(message || "Space Wan 2.2 melaporkan kegagalan.");
    }
    if (event !== "complete") continue;
    let payload;
    try { payload = JSON.parse(dataLine); } catch { throw new Error("Format hasil Wan 2.2 tidak valid."); }
    const videoUrl = extractVideoUrl(Array.isArray(payload) ? payload[0] : payload);
    if (!videoUrl) throw new Error("Wan 2.2 selesai tetapi URL video tidak ditemukan.");
    return videoUrl;
  }
  throw new Error("Antrean Wan 2.2 berakhir tanpa hasil video.");
}

module.exports = { generateWan22ImageVideo };
