/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = fileURLToPath(new URL('.', import.meta.url));
let module = { exports: {} };
let exports = module.exports;

'use strict';

const fs = require("node:fs");
const {
    execFile: i
} = require("node:child_process");
const {
    promisify: r
} = require("node:util");
const {
    access: a,
    mkdir: o,
    mkdtemp: s,
    readdir: l,
    readFile: u,
    writeFile: write,
    rm: c,
    stat: p
} = require("node:fs/promises");
const {
    constants: m
} = require("node:fs");
const {
    tmpdir: d
} = require("node:os");
const f = require("node:path");

let e = null;
try { e = require("ffmpeg-static"); } catch (_) {}
let n = null;
try { n = require("@ffmpeg-installer/ffmpeg"); } catch (_) {}

const { execFile: execFileCallback } = require("node:child_process");
const { promisify } = require("node:util");
const g = promisify(execFileCallback);
const h = new Set;

function y(t) {
    const e = String(t).trim().split(":");
    if (!e.length || e.length > 3 || e.some(t => !/^\d+$/.test(t))) return null;
    const n = e.map(Number);
    if (1 === n.length) return n[0];
    if (2 === n.length) {
        const [t, e] = n;
        return e > 59 ? null : 60 * t + e;
    }
    const [i, r, a] = n;
    return r > 59 || a > 59 ? null : 3600 * i + 60 * r + a;
}

function w(t) {
    const e = Math.max(0, Math.floor(t)),
        n = Math.floor(e / 3600),
        i = Math.floor(e % 3600 / 60),
        r = e % 60;
    return n ? `${n}:${String(i).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${i}:${String(r).padStart(2, "0")}`;
}

async function b(t) {
    if (!t) return false;
    try {
        return !!(await p(t)).isFile() && (await a(t, m.X_OK), true);
    } catch {
        return false;
    }
}

async function k(t) {
    if ("string" != typeof t || !t.trim()) return null;
    let e = t.trim();
    try {
        (await p(e)).isDirectory() && (e = f.join(e, "win32" === process.platform ? "ffmpeg.exe" : "ffmpeg"));
    } catch {}
    return await b(e) ? e : null;
}

async function v(t) {
    await g(t, ["-hide_banner", "-version"], {
        timeout: 15e3,
        windowsHide: true,
        maxBuffer: 2097152
    });
    await g(t, ["-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i", "color=c=black:s=32x32:d=0.2", "-frames:v", "1", "-f", "null", "-"], {
        timeout: 2e4,
        windowsHide: true,
        maxBuffer: 2097152
    });
}

function S(t) {
    const e = f.dirname(t),
        n = "win32" === process.platform ? "ffprobe.exe" : "ffprobe";
    return b(f.join(e, n)).then(n => n ? e : t);
}

function $(t) {
    const e = String(t?.ytDlpStderr || t?.stderr || "").trim(),
        n = String(t?.ytDlpStdout || t?.stdout || "").trim(),
        i = e || n;
    return i ? i.split(/\r?\n/).map(t => t.trim()).filter(Boolean).slice(-8).join("\n").slice(-1e3) : String(t?.message || t || "Unknown error").replace(/The command spawned as:[\s\S]*/i, "yt-dlp berhenti dengan exit code non-zero.").slice(0, 1e3);
}

async function P(t) {
    const e = (await l(t)).filter(t => /\.(mp4|mkv|webm|mov)$/i.test(t)).map(e => f.join(t, e));
    return e.find(t => t.toLowerCase().endsWith(".mp4")) || e[0] || null;
}

function isValidYouTubeUrl(t) {
    let e;
    try {
        e = new URL(t);
    } catch {
        return false;
    }
    if (!["http:", "https:"].includes(e.protocol)) return false;
    const n = e.hostname.toLowerCase().replace(/^www\./, "");
    return ["youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be", "youtube-nocookie.com"].includes(n);
}

let handler = async (m, { dinomd, Reply, text, prefix, command, isPremium, isCreator, addLimit }) => {
    const r = m.chat;
    const replyMsg = (msg) => (typeof Reply === 'function' ? Reply(msg) : m.reply(msg));

    if (h.has(r)) {
        return replyMsg("✗ Masih ada proses ytclip yang berjalan di chat ini. Tunggu sampai selesai.");
    }

    let rawText = String(text || "").trim();
    if (!rawText && m.text) {
        rawText = String(m.text)
            .replace(/^(?:[.!/#])?ytclip\b/i, "")
            .replace(/^(?:[.!/#])?clipyt\b/i, "")
            .trim();
    }
    const a = rawText.split(/\s+/).filter(Boolean);

    if (a.length < 3) {
        return replyMsg(`✗ Format salah!\nContoh: *${prefix || "."}${command || "ytclip"} https://youtu.be/xxxxx 22:00 22:20*`);
    }

    const [l_url, m_start, g_end] = a;
    if (!isValidYouTubeUrl(l_url)) {
        return replyMsg("✗ URL harus berupa link YouTube yang valid.");
    }

    const T = y(m_start);
    const E = y(g_end);
    if (null === T || null === E || E <= T) {
        return replyMsg(`✗ Waktu tidak valid. Contoh: *${prefix || "."}${command || "ytclip"} URL 22:00 22:20*`);
    }

    const j = E - T;
    if (j > 60) {
        return replyMsg("✗ Durasi klip maksimal 60 detik.");
    }

    let D;
    h.add(r);
    try {
        if (typeof dinomd?.sendMessage === 'function') {
            await dinomd.sendMessage(r, { react: { text: "◌", key: m.key } }).catch(() => {});
        }
        await replyMsg("◌ Sedang mengambil dan memotong video YouTube...");

        const a_ffmpeg = await (async function() {
            const candidates = [];
            process.env.FFMPEG_PATH && candidates.push(process.env.FFMPEG_PATH.trim());
            candidates.push("/usr/local/bin/ffmpeg", "/usr/bin/ffmpeg", "/bin/ffmpeg", "/opt/bin/ffmpeg");
            for (const dir of String(process.env.PATH || "").split(f.delimiter).filter(Boolean)) {
                candidates.push(f.join(dir, process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg"));
            }
            const system = [];
            for (const candidate of [...new Set(candidates)]) {
                if (await b(candidate)) system.push(candidate);
            }
            const installer = await k(n?.path);
            if (installer) system.push(installer);
            const bundled = await k(e);
            if (bundled) system.push(bundled);
            return [...new Set(system)];
        })();

        if (!a_ffmpeg.length) {
            throw new Error("Binary FFmpeg tidak ditemukan. Pastikan FFmpeg tersedia pada container atau FFMPEG_PATH diarahkan ke binary yang valid.");
        }

        const store = new (require("@ytdlm/ytdlm").ProfileStore)({
            configDir: f.join(process.cwd(), "database", "ytdlm")
        });
        const ownerUserId = "dafzz-bot-owner";
        const mapping = await store.getUserProfile(ownerUserId);
        if (!mapping?.id) {
            throw new Error("Akun YouTube belum terhubung. Owner jalankan .ytlogin satu kali.");
        }

        const { downloadVideo } = require("@ytdlm/ytdlm");
        const result = await downloadVideo(l_url, null, {
            profileStore: store,
            userId: ownerUserId,
            guest: false,
            fallbackToGuest: false,
            container: "mp4",
            quality: "720p",
            maxHeight: 720,
            preferPremium: false
        });
        const sourceBuffer = result?.buffer;
        if (!Buffer.isBuffer(sourceBuffer) || !sourceBuffer.length) {
            throw new Error("OAuth downloader tidak menghasilkan video yang valid.");
        }
        if (sourceBuffer.length > 100 * 1024 * 1024) {
            throw new Error("Video sumber melebihi batas pengunduhan 100 MB.");
        }

        const title = result.info?.title || "YouTube Clip";
        const duration = Number(result.info?.duration);
        if (Number.isFinite(duration) && duration > 0 && E > duration) {
            throw new Error(`Rentang waktu melewati durasi video (${w(duration)}).`);
        }

        D = await s(f.join(d(), "dafzz-ytclip-"));
        const inputExt = result.ext === "webm" ? "webm" : "mp4";
        const inputPath = f.join(D, "source." + inputExt);
        const outputPath = f.join(D, "clip.mp4");
        await write(inputPath, sourceBuffer);

        let clipCreated = false;
        const ffmpegErrors = [];
        for (const ffmpegPath of a_ffmpeg) {
            try {
                await v(ffmpegPath);
                await g(ffmpegPath, [
                    "-hide_banner", "-loglevel", "error", "-y",
                    "-ss", String(T), "-i", inputPath,
                    "-t", String(j),
                    "-map", "0:v:0?", "-map", "0:a:0?",
                    "-c:v", "libx264", "-preset", "veryfast", "-crf", "23",
                    "-c:a", "aac", "-b:a", "128k",
                    "-movflags", "+faststart",
                    outputPath
                ], { timeout: 180000, windowsHide: true, maxBuffer: 4 * 1024 * 1024 });
                const stat = await p(outputPath);
                if (!stat.size) throw new Error("Hasil potongan kosong.");
                if (stat.size > 64 * 1024 * 1024) throw new Error("Ukuran hasil melebihi batas 64 MB. Coba rentang waktu lebih pendek.");
                clipCreated = true;
                break;
            } catch (error) {
                ffmpegErrors.push(String(error?.message || error).slice(0, 500));
                await c(outputPath, { force: true }).catch(() => {});
            }
        }
        if (!clipCreated) {
            throw new Error("FFmpeg gagal memotong video. " + ffmpegErrors.join(" | ").slice(0, 900));
        }

        const _ = outputPath;
        const B = await u(_);
        const G = `▣ *${String(title || "YouTube Clip").slice(0, 180)}*\n\n◷ Durasi Klip: ${w(j)}\n Rentang: ${w(T)} – ${w(E)}`;

        if (typeof dinomd?.sendMessage === 'function') {
            await dinomd.sendMessage(r, { react: { text: "✓", key: m.key } }).catch(() => {});
            await dinomd.sendMessage(r, {
                video: B,
                mimetype: "video/mp4",
                fileName: "ytclip.mp4",
                caption: G
            }, { quoted: m });
        } else if (typeof m.reply === 'function') {
            await m.reply(G);
        }

        if (typeof addLimit === 'function') addLimit(m.sender, isPremium, isCreator);
    } catch (e) {
        console.error("[ytclip] Final error:", e);
        if (typeof dinomd?.sendMessage === 'function') {
            await dinomd.sendMessage(r, { react: { text: "✕", key: m.key } }).catch(() => {});
        }
        const n_err = $(e);
        const iMsg = (function(t) {
            const e = t.toLowerCase();
            return /ffmpeg exited with code -11|segmentation fault|sigsegv|signal 11/.test(e)
                ? "FFmpeg crash (SIGSEGV). Binary FFmpeg crash saat memproses video."
                : /sign in to confirm|confirm you're not a bot|bot detection/.test(e)
                ? "YouTube meminta verifikasi/login untuk video ini."
                : /nsig extraction|signature extraction|javascript runtime|challenge solving/.test(e)
                ? "yt-dlp gagal memproses player YouTube. Perbarui yt-dlp dan runtime JavaScript yang dibutuhkan."
                : /http error 403|403 forbidden/.test(e)
                ? "YouTube menolak akses video (HTTP 403)."
                : /private video|video is private/.test(e)
                ? "Video bersifat privat atau akun bot tidak memiliki akses."
                : /video unavailable|this video is unavailable/.test(e)
                ? "Video tidak tersedia, dihapus, atau dibatasi wilayah."
                : t || "Penyebab tidak terbaca. Periksa log console bot.";
        })(n_err);

        return replyMsg(`✗ Gagal membuat klip.\n\n${iMsg}` + (n_err ? `\n\nLog:\n${n_err.slice(0, 850)}` : ""));
    } finally {
        h.delete(r);
        if (D) {
            await c(D, { recursive: true, force: true }).catch(() => {});
        }
    }
};

handler.command = ['ytclip'];
handler.help = ["ytclip <url> <waktu_mulai> <waktu_selesai>"];
handler.tags = ["tools"];
handler.limit = true;

module.exports = handler;

export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
