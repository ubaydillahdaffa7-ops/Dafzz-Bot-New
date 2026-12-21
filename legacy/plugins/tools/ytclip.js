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

let createYtdl = null;
let defaultYtdl = null;
try {
    const _ytdlMod = require("youtube-dl-exec");
    createYtdl = _ytdlMod.create;
    defaultYtdl = _ytdlMod;
} catch (_) {}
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

const g = r(i),
    h = new Set;

function getYtdlInstance() {
    const candidates = [
        process.env.YTDLP_PATH,
        "/usr/local/bin/yt-dlp",
        "/usr/bin/yt-dlp"
    ].filter(Boolean);
    for (const bin of candidates) {
        try {
            if (fs.existsSync(bin)) {
                if (typeof createYtdl === "function") return createYtdl(bin);
                return (url, flags = {}, opts = {}) => {
                    const args = [];
                    for (const [k, v] of Object.entries(flags || {})) {
                        if (v === undefined || v === null || v === false) continue;
                        const flag = "--" + k.replace(/[A-Z]/g, (ch) => "-" + ch.toLowerCase());
                        if (v === true) args.push(flag);
                        else args.push(flag, String(v));
                    }
                    args.push(url);
                    return g(bin, args, { maxBuffer: 20 * 1024 * 1024, ...opts }).then((res) => res.stdout);
                };
            }
        } catch (_) {}
    }
    if (defaultYtdl) return defaultYtdl;
    throw new Error("youtube-dl-exec atau binary yt-dlp tidak tersedia di server.");
}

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

function F(e, n, i = 36e4) {
    return new Promise((r, a) => {
        let o;
        try {
            const ytdl = getYtdlInstance();
            o = ytdl.exec(e, n, {
                windowsHide: true
            });
        } catch (t) {
            return void a(t);
        }
        let s = "",
            l = "",
            u = false;
        o.stdout?.setEncoding?.("utf8");
        o.stderr?.setEncoding?.("utf8");
        o.stdout?.on("data", t => {
            s += t;
        });
        o.stderr?.on("data", t => {
            l += t;
        });
        const c = (t, e) => {
            if (!u) {
                u = true;
                clearTimeout(p);
                t(e);
            }
        };
        const p = setTimeout(() => {
            try {
                o.cancel?.();
                o.kill?.("SIGKILL");
            } catch {}
            const t = new Error(`yt-dlp timeout setelah ${Math.round(i / 1e3)} detik.`);
            t.ytDlpStderr = l;
            t.ytDlpStdout = s;
            c(a, t);
        }, i);
        Promise.resolve(o).then(t => {
            const e = s.trim() || ("string" == typeof t ? t.trim() : "");
            c(r, e);
        }, t => {
            t.ytDlpStderr = l || t?.stderr || "";
            t.ytDlpStdout = s || t?.stdout || "";
            c(a, t);
        });
    });
}

function $(t) {
    const e = String(t?.ytDlpStderr || t?.stderr || "").trim(),
        n = String(t?.ytDlpStdout || t?.stdout || "").trim(),
        i = e || n;
    return i ? i.split(/\r?\n/).map(t => t.trim()).filter(Boolean).slice(-8).join("\n").slice(-1e3) : String(t?.message || t || "Unknown error").replace(/The command spawned as:[\s\S]*/i, "yt-dlp berhenti dengan exit code non-zero.").slice(0, 1e3);
}

function x(t) {
    const e = `${$(t)}\n${String(t?.message || "")}`.toLowerCase();
    return /ffmpeg/.test(e) || /ffprobe/.test(e) || /segmentation fault|sigsegv|signal 11/.test(e);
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
            const t = [];
            const i_system = await (async function() {
                const t = [];
                process.env.FFMPEG_PATH && t.push(process.env.FFMPEG_PATH.trim());
                t.push("/usr/local/bin/ffmpeg", "/usr/bin/ffmpeg", "/bin/ffmpeg", "/opt/bin/ffmpeg");
                const e_path = String(process.env.PATH || "").split(f.delimiter).filter(Boolean);
                for (const n of e_path) t.push(f.join(n, "win32" === process.platform ? "ffmpeg.exe" : "ffmpeg"));
                for (const e of [...new Set(t)]) {
                    if (await b(e)) return e;
                }
                return null;
            })();
            if (i_system) {
                t.push({
                    path: i_system,
                    source: "system/container"
                });
            }
            const r_inst = await k(n?.path);
            if (r_inst && !t.some(t => t.path === r_inst)) {
                t.push({
                    path: r_inst,
                    source: "@ffmpeg-installer/ffmpeg"
                });
            }
            const a_stat = await k(e);
            if (a_stat && !t.some(t => t.path === a_stat)) {
                t.push({
                    path: a_stat,
                    source: "ffmpeg-static"
                });
            }
            return t;
        })();

        const c_ffmpeg = [];
        const h_err = [];
        for (const t of a_ffmpeg) {
            try {
                await v(t.path);
                c_ffmpeg.push(t);
            } catch (e) {
                h_err.push(`${t.source}: ${e?.message || e}`);
            }
        }

        if (!c_ffmpeg.length) {
            const t = h_err.join("\n").slice(0, 700);
            throw new Error("Tidak ada binary FFmpeg yang lolos tes dasar.\n" + (t || "Binary FFmpeg sistem dan package tidak ditemukan.") + "\n\nPasang FFmpeg sistem/container yang kompatibel, lalu set FFMPEG_PATH ke lokasi binary tersebut.");
        }

        const yData = await (async function(t) {
            const e = await F(t, {
                dumpSingleJson: true,
                skipDownload: true,
                noWarnings: true,
                noPlaylist: true,
                quiet: true
            }, 6e4);
            try {
                return JSON.parse(e);
            } catch {
                throw new Error("Metadata video YouTube tidak dapat dibaca.");
            }
        })(l_url);

        if (yData.is_live) throw new Error("Live stream yang masih berlangsung belum didukung. Gunakan replay/VOD.");
        const L = Number(yData.duration);
        if (Number.isFinite(L) && E > L) throw new Error(`Rentang waktu melewati durasi video (${w(L)}).`);

        D = await s(f.join(d(), "lulli-ytclip-"));
        const M = [];
        let _ = null;
        for (let t = 0; t < c_ffmpeg.length; t++) {
            const e = c_ffmpeg[t];
            const n_attempt = f.join(D, `attempt-${t + 1}`);
            await o(n_attempt, { recursive: true });
            try {
                const t_loc = await S(e.path);
                const i_out = f.join(n_attempt, "clip.%(ext)s");
                console.log(`[ytclip] Using FFmpeg ${e.source}: ${e.path}`);
                await F(l_url, {
                    noWarnings: true,
                    quiet: true,
                    noProgress: true,
                    noPlaylist: true,
                    downloadSections: `*${m_start}-${g_end}`,
                    format: "bv*[ext=mp4][height<=720]+ba[ext=m4a]/b[ext=mp4][height<=720]/b[height<=720]",
                    mergeOutputFormat: "mp4",
                    ffmpegLocation: t_loc,
                    output: i_out
                }, 36e4);
                _ = await P(n_attempt);
                if (!_) throw new Error("File hasil potongan tidak ditemukan setelah yt-dlp selesai.");
                const r_stat = await p(_);
                if (!r_stat.size) throw new Error("Hasil potongan kosong.");
                if (r_stat.size > 67108864) throw new Error("Ukuran hasil melebihi batas 64 MB. Coba rentang waktu lebih pendek.");
                break;
            } catch (t) {
                const n_err = $(t);
                console.error(`[ytclip] FFmpeg attempt failed (${e.source}):`, {
                    binary: e.path,
                    message: t?.message,
                    stderr: t?.ytDlpStderr || t?.stderr
                });
                if (x(t)) {
                    M.push(`${e.source}: ${n_err}`);
                    continue;
                }
                throw t;
            }
        }

        if (!_) throw new Error("Semua binary FFmpeg yang lolos tes dasar gagal memotong video.\n" + M.join("\n\n").slice(0, 900) + "\n\nGunakan FFmpeg sistem dari image/container Pterodactyl. Binary npm di environment ini tidak stabil.");

        const B = await u(_);
        const G = `▣ *${String(yData.title || "YouTube Clip").slice(0, 180)}*\n\n◷ Durasi Klip: ${w(j)}\n Rentang: ${w(T)} – ${w(E)}`;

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
