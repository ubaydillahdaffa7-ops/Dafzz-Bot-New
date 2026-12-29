// downloader/cnvmp3 — konversi media lokal dengan FFmpeg (tanpa VXAPI)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["cnvmp3", "cnvmp4"],
  category: "downloader",
  owner: false,
  group: false,
  admin: false,
  botAdmin: false,
  desc: "Konversi audio ke MP3 atau video ke MP4 secara lokal",
  usage: ".cnvmp3 / .cnvmp4 (reply media)"
}
const __vdir = __dirname.split('\\').join('/')
module.exports = __vx.plugin("vxnew/downloader/cnvmp3", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/cnvmp3.js"
  const fs = require("fs")
  const os = require("os")
  const path = require("path")
  const { execFile } = require("child_process")
  const { promisify } = require("util")
  const run = promisify(execFile)

  function findFFmpeg() {
    const candidates = [process.env.FFMPEG_PATH, process.env.FFMPEG_BIN]
    try { candidates.push(require("@ffmpeg-installer/ffmpeg").path) } catch {}
    try {
      const binary = require("ffmpeg-static")
      candidates.push(typeof binary === "string" ? binary : binary?.path)
    } catch {}
    candidates.push("ffmpeg")
    return candidates.find((v) => typeof v === "string" && v.trim()) || "ffmpeg"
  }
  const ffmpegBin = findFFmpeg()

  async function convert(input, output, format) {
    const args = ["-y", "-hide_banner", "-loglevel", "error", "-i", input]
    if (format === "mp3") {
      args.push("-vn", "-codec:a", "libmp3lame", "-b:a", "128k", "-ar", "44100", output)
    } else {
      args.push("-map", "0:v:0", "-map", "0:a?", "-c:v", "libx264", "-preset", "veryfast", "-crf", "26", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", "-pix_fmt", "yuv420p", output)
    }
    await run(ffmpegBin, args, { timeout: 120000, maxBuffer: 8 * 1024 * 1024 })
  }

  async function getMediaBuffer(q) {
    if (typeof q?.download === "function") {
      const data = await q.download()
      if (Buffer.isBuffer(data)) return data
      if (data instanceof Uint8Array) return Buffer.from(data)
      if (typeof data === "string" && fs.existsSync(data)) return fs.readFileSync(data)
    }
    if (typeof q?.downloadMedia === "function") {
      const data = await q.downloadMedia()
      if (Buffer.isBuffer(data)) return data
    }
    return null
  }

  const handler = async (m, { conn, command }) => {
    const format = String(command || "").toLowerCase() === "cnvmp4" ? "mp4" : "mp3"
    const q = m.quoted || m
    const mime = String(q?.mimetype || q?.msg?.mimetype || q?.mediaType || "").toLowerCase()
    const isAudio = /audio|voice/.test(mime) || q?.mtype === "audioMessage" || q?.type === "audioMessage"
    const isVideo = /video/.test(mime) || q?.mtype === "videoMessage" || q?.type === "videoMessage"

    if ((format === "mp3" && !isAudio && !isVideo) || (format === "mp4" && !isVideo)) {
      return m.reply(format === "mp3"
        ? "Balas pesan audio, VN, atau video dengan perintah .cnvmp3 untuk mengubahnya menjadi MP3."
        : "Balas pesan video dengan perintah .cnvmp4 untuk mengubahnya menjadi MP4.")
    }

    let tempDir
    try {
      await m.react("[wait]").catch(() => {})
      const media = await getMediaBuffer(q)
      if (!media?.length) throw new Error("Media gagal diunduh dari pesan yang dibalas.")
      if (media.length > 40 * 1024 * 1024) throw new Error("Ukuran media maksimal 40 MB.")

      tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "dafzz-cnv-"))
      const input = path.join(tempDir, "input")
      const output = path.join(tempDir, format === "mp3" ? "converted.mp3" : "converted.mp4")
      fs.writeFileSync(input, media)
      await convert(input, output, format)

      const result = fs.readFileSync(output)
      if (!result.length) throw new Error("FFmpeg menghasilkan file kosong.")
      if (result.length > 50 * 1024 * 1024) throw new Error("Hasil konversi melebihi batas pengiriman 50 MB.")

      if (format === "mp3") {
        await conn.sendMessage(m.chat, {
          audio: result,
          mimetype: "audio/mpeg",
          fileName: "DAFZZ-converted.mp3",
          ptt: false
        }, { quoted: m })
      } else {
        await conn.sendMessage(m.chat, {
          video: result,
          mimetype: "video/mp4",
          fileName: "DAFZZ-converted.mp4",
          caption: "✓ Video berhasil dikonversi secara lokal."
        }, { quoted: m })
      }
      await m.react("✓").catch(() => {})
    } catch (error) {
      console.error("[CNVMP3]", error)
      await m.react("✕").catch(() => {})
      return m.reply("✕ Gagal konversi: " + (error?.message || "Terjadi kesalahan FFmpeg."))
    } finally {
      if (tempDir) {
        try { fs.rmSync(tempDir, { recursive: true, force: true }) } catch {}
      }
    }
  }

  handler.help = ["cnvmp3 (reply audio/video)", "cnvmp4 (reply video)"]
  handler.tags = ["downloader"]
  handler.command = /^(cnvmp3|cnvmp4)$/i
  handler.limit = true

  return { default: handler }
})
