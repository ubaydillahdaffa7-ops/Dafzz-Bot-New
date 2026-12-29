"use strict"

// Public Gradio helpers for MusicGen, Demucs ONNX, and Wan 2.2 T2V.
// These Spaces use shared compute; requests can queue, sleep, or be rate-limited.
const MUSICGEN = "https://multimodalart-musicgen.hf.space";
const DEMUCS = "https://hrsadeghi-demucs-onnx.hf.space";
const WAN_T2V = "https://mastap-wan22-remix-sfw-t2v.hf.space";

function fileUrl(base, value) {
  if (!value) return null;
  if (typeof value === "string") return /^https?:\/\//i.test(value) ? value : base + "/gradio_api/file=" + value;
  if (typeof value === "object") {
    if (typeof value.url === "string") return /^https?:\/\//i.test(value.url) ? value.url : base + "/gradio_api/file=" + value.url;
    if (typeof value.path === "string") return base + "/gradio_api/file=" + value.path;
    if (typeof value.video_url === "string") return value.video_url;
  }
  return null;
}

async function uploadFile(base, buffer, filename, mimeType) {
  const form = new FormData();
  form.append("files", new Blob([buffer], { type: mimeType }), filename);
  const res = await fetch(base + "/gradio_api/upload", {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(90000)
  });
  if (!res.ok) throw new Error("Upload ke server AI gagal (HTTP " + res.status + ").");
  const paths = await res.json();
  if (!Array.isArray(paths) || typeof paths[0] !== "string") throw new Error("Server AI mengembalikan path upload yang tidak valid.");
  return {
    path: paths[0],
    url: base + "/gradio_api/file=" + paths[0],
    orig_name: filename,
    size: buffer.length,
    mime_type: mimeType,
    meta: { _type: "gradio.FileData" }
  };
}

async function callSpace(base, endpoint, data, timeoutMs = 480000) {
  const submit = await fetch(base + "/gradio_api/call/" + endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data }),
    signal: AbortSignal.timeout(90000)
  });
  if (!submit.ok) throw new Error("Space AI menolak permintaan (HTTP " + submit.status + ").");
  const queued = await submit.json();
  if (!queued?.event_id) throw new Error("Space AI tidak mengembalikan ID antrean.");

  const result = await fetch(base + "/gradio_api/call/" + endpoint + "/" + encodeURIComponent(queued.event_id), {
    headers: { Accept: "text/event-stream" },
    signal: AbortSignal.timeout(timeoutMs)
  });
  if (!result.ok || !result.body) throw new Error("Koneksi antrean AI terputus (HTTP " + result.status + ").");
  const raw = await result.text();
  for (const block of raw.split(/\r?\n\r?\n/).reverse()) {
    const event = block.match(/^event:\s*(\S+)/m)?.[1];
    const line = block.split(/\r?\n/).filter(x => x.startsWith("data:")).map(x => x.slice(5).trim()).join("\n");
    if (!event || !line) continue;
    if (event === "error") {
      let message = line;
      try { const parsed = JSON.parse(line); if (typeof parsed === "string") message = parsed; } catch {}
      throw new Error(message || "Space AI gagal memproses permintaan.");
    }
    if (event === "complete") {
      try { return JSON.parse(line); } catch { throw new Error("Format hasil Space AI tidak valid."); }
    }
  }
  throw new Error("Antrean Space AI berakhir tanpa hasil.");
}

async function downloadFile(base, file, maxBytes = 40 * 1024 * 1024) {
  const url = fileUrl(base, file);
  if (!url) throw new Error("URL hasil audio/video tidak ditemukan.");
  const res = await fetch(url, { signal: AbortSignal.timeout(120000) });
  if (!res.ok) throw new Error("Gagal mengunduh hasil dari Space (HTTP " + res.status + ").");
  const buf = Buffer.from(await res.arrayBuffer());
  if (!buf.length || buf.length > maxBytes) throw new Error("Ukuran hasil kosong atau melebihi batas pengiriman.");
  return buf;
}

async function generateMusicGen(prompt) {
  // multimodalart/MusicGen exposes predict(model, text, melody, duration, topk, topp, temperature, cfg_coef).
  const result = await callSpace(MUSICGEN, "predict", [
    "melody", String(prompt).slice(0, 512), null, 8, 250, 0, 1, 3
  ]);
  const audioFile = Array.isArray(result) ? result[0] : result;
  return downloadFile(MUSICGEN, audioFile, 25 * 1024 * 1024);
}

async function separateDemucs(buffer, filename, mimeType) {
  if (!Buffer.isBuffer(buffer) || !buffer.length) throw new Error("Audio kosong.");
  if (buffer.length > 20 * 1024 * 1024) throw new Error("Ukuran audio maksimal 20 MB.");
  const audio = await uploadFile(DEMUCS, buffer, filename || "dafzz-audio.mp3", mimeType || "audio/mpeg");
  // The public ZeroGPU Space caps processing to the first 30 seconds.
  const result = await callSpace(DEMUCS, "separate", [audio, "htdemucs", 0.1, true]);
  if (!Array.isArray(result)) throw new Error("Format hasil Demucs tidak dikenali.");
  const vocalsFile = result[3];
  const instrumentalFile = result[4];
  if (!vocalsFile || !instrumentalFile) throw new Error("Demucs tidak mengembalikan stem vokal dan instrumental.");
  const [vocals, instrumental] = await Promise.all([
    downloadFile(DEMUCS, vocalsFile),
    downloadFile(DEMUCS, instrumentalFile)
  ]);
  return { vocals, instrumental };
}

async function generateWan22TextVideo(prompt) {
  const result = await callSpace(WAN_T2V, "generate_video", [String(prompt).slice(0, 1500)], 600000);
  const videoFile = Array.isArray(result) ? result[0] : result;
  const url = fileUrl(WAN_T2V, videoFile);
  if (!url) throw new Error("Wan 2.2 selesai tetapi URL video tidak ditemukan.");
  return url;
}

module.exports = { generateMusicGen, separateDemucs, generateWan22TextVideo };
