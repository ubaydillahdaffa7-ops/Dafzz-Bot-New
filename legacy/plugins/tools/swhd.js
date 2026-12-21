/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import { createRequire } from 'module';
import os from 'os';
import path from 'path';
import fs from 'fs';
import { execFile } from 'child_process';
import { promisify } from 'util';

const require = createRequire(import.meta.url);
const axios = require('axios');
const FormData = require('form-data');
const JSZip = require('jszip');
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');

const execFileAsync = promisify(execFile);

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const MAX_IMAGE_DIM = 4096;
const MIN_IMAGE_LONG_SIDE = 3840;
const MAX_VIDEO_BYTES = 58 * 1024 * 1024;
const TARGET_VIDEO_BYTES = 50 * 1024 * 1024;
const TOKEN_CACHE_TTL_MS = 25 * 60 * 1000;

let cachedIloveImgToken = null;
let cachedIloveImgTokenAt = 0;
let cachedSharpMod;
let cachedJimpMod;
let cachedFileTypeMod;
let cachedFfmpegCaps = null;
let cachedFfprobeBin;

const IMAGE_EXT_RE = /\.(jpe?g|png|webp|bmp|tiff?|heic|heif|avif)$/i;
const VIDEO_EXT_RE = /\.(mp4|mov|mkv|avi|webm|m4v|3gp|flv)$/i;

const evenDim = (n) => Math.max(2, Math.round(n / 2) * 2);

const formatBytes = (bytes) => {
    if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${bytes} B`;
};

const buildSwhdCaption = ({ origWidth, origHeight, width, height, engine, size }) =>
    `\`⌜ sᴡ ʜᴅ (ʜɪɢʜ ʀᴇsᴏʟᴜᴛɪᴏɴ) ⌟\`\n` +
    `> ◦ ʀᴇsᴏʟᴜsɪ : *${origWidth}×${origHeight} → ${width}×${height}*\n` +
    `> ◦ ᴇɴɢɪɴᴇ : *${engine}*\n` +
    `> ◦ ᴜᴋᴜʀᴀɴ : *${formatBytes(size)}*\n` +
    `> ◦ sᴛᴀᴛᴜs : *_sɪᴀᴘ ᴅɪ-ғᴏʀᴡᴀʀᴅ ᴋᴇ sᴛᴀᴛᴜs ᴡʜᴀᴛsᴀᴘᴘ ✦_*`;

function getSafeConcurrency() {
    try {
        const freeMb = os.freemem() / (1024 * 1024);
        const totalMb = os.totalmem() / (1024 * 1024);
        if (totalMb <= 2560 || freeMb <= 768) return 1;
        return Math.min(2, Math.max(1, os.cpus()?.length || 1));
    } catch (_) {
        return 1;
    }
}

function getSafeFfmpegThreads() {
    try {
        const cpus = os.cpus()?.length || 2;
        const totalMb = os.totalmem() / (1024 * 1024);
        const freeMb = os.freemem() / (1024 * 1024);
        if (totalMb <= 2560 || freeMb <= 900) return String(Math.min(2, Math.max(1, cpus)));
        return String(Math.min(4, Math.max(1, cpus)));
    } catch (_) {
        return '2';
    }
}

function getSharp() {
    if (cachedSharpMod !== undefined) return cachedSharpMod;
    try {
        const mod = require('sharp');
        const sharpFn = mod?.default || mod;
        if (typeof sharpFn === 'function') {
            try {
                sharpFn.cache(false);
                sharpFn.concurrency(getSafeConcurrency());
            } catch (_) {}
            cachedSharpMod = sharpFn;
            return cachedSharpMod;
        }
    } catch (_) {}
    cachedSharpMod = null;
    return null;
}

function getJimp() {
    if (cachedJimpMod !== undefined) return cachedJimpMod;
    try {
        const mod = require('jimp');
        const JimpCls = mod?.Jimp || mod?.default || mod;
        if (JimpCls && typeof JimpCls.read === 'function') {
            cachedJimpMod = JimpCls;
            return cachedJimpMod;
        }
    } catch (_) {}
    cachedJimpMod = null;
    return null;
}

async function detectBufferFileType(buffer) {
    if (!Buffer.isBuffer(buffer) || buffer.length < 4) return null;
    if (cachedFileTypeMod === undefined) {
        try {
            cachedFileTypeMod = require('file-type');
        } catch (_) {
            cachedFileTypeMod = null;
        }
    }
    try {
        const fn = cachedFileTypeMod?.fromBuffer || cachedFileTypeMod?.fileTypeFromBuffer;
        if (typeof fn === 'function') {
            const res = await fn(buffer);
            if (res?.mime) return res;
        }
    } catch (_) {}

    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
        return { ext: 'jpg', mime: 'image/jpeg' };
    }
    if (buffer.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') {
        return { ext: 'png', mime: 'image/png' };
    }
    if (buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP') {
        return { ext: 'webp', mime: 'image/webp' };
    }
    if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
        const brand = buffer.subarray(8, 12).toString('ascii').toLowerCase();
        if (brand === 'avif' || brand === 'heic' || brand === 'mif1' || brand === 'heix') {
            return { ext: brand, mime: `image/${brand === 'avif' ? 'avif' : 'heic'}` };
        }
        return { ext: 'mp4', mime: 'video/mp4' };
    }
    if (buffer.subarray(0, 4).toString('hex') === '1a45dfa3') {
        return { ext: 'mkv', mime: 'video/x-matroska' };
    }
    return null;
}

function getFreeBytesSafe(dir) {
    try {
        if (typeof fs.statfsSync === 'function') {
            const st = fs.statfsSync(dir);
            return Number(st.bavail || 0) * Number(st.bsize || 0);
        }
    } catch (_) {}
    return -1;
}

function pickWorkDir() {
    const candidates = [];
    try {
        const localTmp = path.resolve(process.cwd(), 'tmp');
        if (!fs.existsSync(localTmp)) fs.mkdirSync(localTmp, { recursive: true });
        candidates.push(localTmp);
    } catch (_) {}
    try {
        const sysTmp = os.tmpdir();
        if (sysTmp && !candidates.includes(sysTmp)) candidates.push(sysTmp);
    } catch (_) {}
    if (!candidates.includes('/tmp')) candidates.push('/tmp');

    let bestDir = null;
    let bestFree = -2;
    for (const dir of candidates) {
        try {
            fs.accessSync(dir, fs.constants.W_OK | fs.constants.R_OK);
            const free = getFreeBytesSafe(dir);
            if (free > bestFree) {
                bestFree = free;
                bestDir = dir;
            } else if (!bestDir) {
                bestDir = dir;
            }
        } catch (_) {}
    }
    return bestDir || os.tmpdir();
}

async function canExecBinary(binPath, args = ['-version']) {
    if (!binPath) return false;
    if (path.isAbsolute(binPath)) {
        if (!fs.existsSync(binPath)) return false;
        try {
            fs.accessSync(binPath, fs.constants.X_OK);
        } catch (_) {
            try {
                fs.chmodSync(binPath, 0o755);
            } catch (_) {}
        }
    }
    try {
        await execFileAsync(binPath, args, { timeout: 4000, maxBuffer: 1024 * 1024 });
        return true;
    } catch (err) {
        if (err && typeof err.stdout === 'string' && /version/i.test(err.stdout)) return true;
        return false;
    }
}

async function resolveFfprobeBin() {
    if (cachedFfprobeBin !== undefined) return cachedFfprobeBin;
    const candidates = [
        process.env.FFPROBE_PATH,
        'ffprobe',
        '/usr/bin/ffprobe',
        '/usr/local/bin/ffprobe',
        '/bin/ffprobe'
    ];
    try {
        const installer = require('@ffprobe-installer/ffprobe');
        if (installer?.path) candidates.push(installer.path);
    } catch (_) {}

    for (const bin of candidates) {
        if (!bin) continue;
        if (await canExecBinary(bin, ['-version'])) {
            cachedFfprobeBin = bin;
            return cachedFfprobeBin;
        }
    }
    cachedFfprobeBin = null;
    return null;
}

async function resolveFfmpegCaps() {
    if (cachedFfmpegCaps) return cachedFfmpegCaps;

    const candidates = [
        process.env.FFMPEG_PATH,
        'ffmpeg',
        '/usr/bin/ffmpeg',
        '/usr/local/bin/ffmpeg',
        '/bin/ffmpeg'
    ];
    try {
        const staticPath = require('ffmpeg-static');
        if (typeof staticPath === 'string' && staticPath) candidates.push(staticPath);
    } catch (_) {}
    try {
        const installer = require('@ffmpeg-installer/ffmpeg');
        if (installer?.path) candidates.push(installer.path);
    } catch (_) {}

    for (const bin of [...new Set(candidates.filter(Boolean))]) {
        if (!(await canExecBinary(bin, ['-version']))) continue;
        let hasCas = false;
        let hasUnsharp = true;
        let hasLibx264 = false;
        let hasOpenh264 = false;
        let hasAac = true;
        try {
            const { stdout: fOut } = await execFileAsync(bin, ['-hide_banner', '-filters'], { timeout: 5000, maxBuffer: 4 * 1024 * 1024 });
            hasCas = /\bcas\b/.test(fOut);
            hasUnsharp = /\bunsharp\b/.test(fOut);
        } catch (_) {}
        try {
            const { stdout: eOut } = await execFileAsync(bin, ['-hide_banner', '-encoders'], { timeout: 5000, maxBuffer: 4 * 1024 * 1024 });
            hasLibx264 = /\blibx264\b/.test(eOut);
            hasOpenh264 = /\blibopenh264\b/.test(eOut);
            hasAac = /\baac\b/.test(eOut);
        } catch (_) {
            hasLibx264 = true;
        }
        cachedFfmpegCaps = { bin, hasCas, hasUnsharp, hasLibx264, hasOpenh264, hasAac };
        return cachedFfmpegCaps;
    }

    throw new Error('Binary ffmpeg tidak tersedia di sistem maupun node_modules');
}

function unwrapMessageContainer(msgObj) {
    let cur = msgObj;
    const wrapperKeys = [
        'ephemeralMessage',
        'viewOnceMessage',
        'viewOnceMessageV2',
        'viewOnceMessageV2Extension',
        'documentWithCaptionMessage'
    ];
    for (let i = 0; i < 5 && cur && typeof cur === 'object'; i++) {
        let next = null;
        for (const key of wrapperKeys) {
            if (cur[key]?.message) {
                next = cur[key].message;
                break;
            }
        }
        if (!next) break;
        cur = next;
    }
    return cur || msgObj;
}

function extractMediaTarget(m) {
    const q = m.quoted || m;
    const unwrappedMessage = unwrapMessageContainer(q.message);
    const unwrappedRaw = unwrapMessageContainer(q.msg);
    const rawMsg =
        unwrappedRaw?.documentMessage ||
        unwrappedRaw?.imageMessage ||
        unwrappedRaw?.videoMessage ||
        unwrappedRaw ||
        unwrappedMessage?.documentMessage ||
        unwrappedMessage?.imageMessage ||
        unwrappedMessage?.videoMessage ||
        q;
    const docMsg =
        unwrappedMessage?.documentMessage ||
        q.documentMessage ||
        (q.mtype === 'documentMessage' || q.mtype === 'documentWithCaptionMessage' ? rawMsg : null);
    const imgMsg =
        unwrappedMessage?.imageMessage ||
        q.imageMessage ||
        (q.mtype === 'imageMessage' ? rawMsg : null);
    const vidMsg =
        unwrappedMessage?.videoMessage ||
        q.videoMessage ||
        (q.mtype === 'videoMessage' ? rawMsg : null);

    const mediaObj = docMsg || vidMsg || imgMsg || rawMsg;
    const mime = String(
        mediaObj?.mimetype ||
        q.mimetype ||
        q.mime ||
        ''
    ).toLowerCase();
    const fileName = String(mediaObj?.fileName || q.fileName || '');
    const mtype = String(q.mtype || q.type || '');

    let streamType = 'document';
    if (!docMsg && (mtype === 'imageMessage' || imgMsg || mime.startsWith('image/'))) {
        streamType = 'image';
    } else if (!docMsg && (mtype === 'videoMessage' || vidMsg || mime.startsWith('video/'))) {
        streamType = 'video';
    }

    const hasMedia = Boolean(
        docMsg ||
        imgMsg ||
        vidMsg ||
        mime.startsWith('image/') ||
        mime.startsWith('video/') ||
        (mime.includes('octet-stream') && (IMAGE_EXT_RE.test(fileName) || VIDEO_EXT_RE.test(fileName)))
    );

    return { q, mediaObj, mime, fileName, streamType, hasMedia };
}

async function downloadBuffer(m, q, mediaObj, streamType, client) {
    if (typeof q?.download === 'function') {
        try {
            const buf = await q.download();
            if (Buffer.isBuffer(buf) && buf.length > 0) return buf;
        } catch (_) {}
    }

    if (typeof client?.downloadMediaMessage === 'function') {
        try {
            const buf = await client.downloadMediaMessage(q || m);
            if (Buffer.isBuffer(buf) && buf.length > 0) return buf;
        } catch (_) {}
    }

    const tryTypes = [...new Set([streamType, 'image', 'video', 'document'].filter(Boolean))];
    let lastErr = null;
    for (const st of tryTypes) {
        try {
            const stream = await downloadContentFromMessage(mediaObj, st);
            const chunks = [];
            for await (const chunk of stream) {
                chunks.push(chunk);
            }
            const buffer = Buffer.concat(chunks);
            if (buffer.length > 0) return buffer;
        } catch (err) {
            lastErr = err;
        }
    }
    throw new Error(lastErr?.message || 'Gagal mengunduh media dari WhatsApp');
}

async function getIloveImgToken(forceRefresh = false) {
    if (!forceRefresh && cachedIloveImgToken && Date.now() - cachedIloveImgTokenAt < TOKEN_CACHE_TTL_MS) {
        return cachedIloveImgToken;
    }
    for (const pageUrl of [
        'https://www.iloveimg.com/upscale-image',
        'https://www.iloveimg.com/id/tingkatkan-gambar'
    ]) {
        try {
            const pageRes = await axios.get(pageUrl, {
                headers: { 'User-Agent': UA, 'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8' },
                timeout: 10000,
                validateStatus: () => true
            });
            const html = typeof pageRes.data === 'string' ? pageRes.data : '';
            let token = null;
            const configMatch = html.match(/var ilovepdfConfig = ({[\s\S]*?});/);
            if (configMatch) {
                const cfg = JSON.parse(configMatch[1]);
                if (cfg?.token) token = cfg.token;
            }
            if (!token) {
                const tokenMatch =
                    html.match(/"token"\s*:\s*"([^"]+)"/) ||
                    html.match(/token['"]?\s*[:=]\s*['"]([A-Za-z0-9._-]{20,})['"]/);
                if (tokenMatch) token = tokenMatch[1];
            }
            if (token) {
                cachedIloveImgToken = token;
                cachedIloveImgTokenAt = Date.now();
                return token;
            }
        } catch (_) {}
    }
    return null;
}

async function tryAiUpscaleImage(buffer, origMeta, multiplier = 4) {
    const scale = multiplier === 4 ? 4 : 2;
    let uploadBuffer = buffer;
    let contentType = 'image/jpeg';
    let safeFilename = `swhd_${Date.now()}.jpg`;
    const sharp = getSharp();

    try {
        const fmt = String(origMeta?.format || '').toLowerCase();
        const needsRotate = Boolean(origMeta?.orientation && origMeta.orientation > 1);
        if (fmt === 'png' && !needsRotate) {
            contentType = 'image/png';
            safeFilename = `swhd_${Date.now()}.png`;
        } else if ((fmt === 'jpeg' || fmt === 'jpg') && !needsRotate) {
            contentType = 'image/jpeg';
        } else if (sharp) {
            if (fmt === 'png') {
                contentType = 'image/png';
                safeFilename = `swhd_${Date.now()}.png`;
                uploadBuffer = await sharp(buffer, { failOn: 'none' }).rotate().png({ compressionLevel: 4 }).toBuffer();
            } else {
                uploadBuffer = await sharp(buffer, { failOn: 'none' }).rotate().jpeg({ quality: 94, mozjpeg: false }).toBuffer();
            }
        } else {
            return null;
        }
    } catch (_) {
        return null;
    }

    for (let attempt = 0; attempt < 2; attempt++) {
        const token = await getIloveImgToken(attempt > 0);
        if (!token) return null;

        try {
            const startRes = await axios.get('https://api.iloveimg.com/v1/start/upscaleimage', {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Origin: 'https://www.iloveimg.com',
                    Referer: 'https://www.iloveimg.com/',
                    'User-Agent': UA
                },
                timeout: 10000
            });
            const server = startRes.data?.server;
            const taskId = startRes.data?.task;
            if (!server || !taskId) return null;

            const serverHost = server.includes('.') ? server : `${server}.iloveimg.com`;
            const baseHeaders = {
                Authorization: `Bearer ${token}`,
                Origin: 'https://www.iloveimg.com',
                Referer: 'https://www.iloveimg.com/',
                'User-Agent': UA
            };

            const uploadForm = new FormData();
            uploadForm.append('task', taskId);
            uploadForm.append('file', uploadBuffer, { filename: safeFilename, contentType });

            const uploadRes = await axios.post(`https://${serverHost}/v1/upload`, uploadForm, {
                headers: { ...baseHeaders, ...uploadForm.getHeaders() },
                timeout: 30000,
                maxContentLength: 50 * 1024 * 1024,
                maxBodyLength: 50 * 1024 * 1024
            });
            const serverFilename = uploadRes.data?.server_filename;
            if (!serverFilename) return null;

            const processRes = await axios.post(
                `https://${serverHost}/v1/process`,
                {
                    task: taskId,
                    tool: 'upscaleimage',
                    multiplier: scale,
                    files: [{ server_filename: serverFilename, filename: safeFilename }]
                },
                {
                    headers: { ...baseHeaders, 'Content-Type': 'application/json' },
                    timeout: 45000
                }
            );
            if (processRes.data?.status !== 'TaskSuccess') return null;

            const downloadRes = await axios.get(`https://${serverHost}/v1/download/${taskId}`, {
                responseType: 'arraybuffer',
                headers: baseHeaders,
                timeout: 45000,
                maxContentLength: 100 * 1024 * 1024
            });
            const outBuf = Buffer.from(downloadRes.data);
            if (outBuf.length < 100) return null;

            if (
                (outBuf[0] === 0xff && outBuf[1] === 0xd8) ||
                outBuf.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' ||
                outBuf.subarray(0, 4).toString('utf8') === 'RIFF'
            ) {
                return outBuf;
            }

            const zip = await JSZip.loadAsync(outBuf);
            const imageEntry = Object.values(zip.files).find(
                (f) => !f.dir && /\.(jpe?g|png|webp)$/i.test(f.name)
            );
            if (!imageEntry) return null;
            return await imageEntry.async('nodebuffer');
        } catch (err) {
            const status = err?.response?.status;
            if (attempt === 0 && (status === 401 || status === 403)) {
                cachedIloveImgToken = null;
                continue;
            }
            return null;
        }
    }
    return null;
}

async function encodeHighQualityJpeg(pipeline, maxBytes = 12 * 1024 * 1024) {
    for (const quality of [95, 90, 84]) {
        const buf = await pipeline
            .clone()
            .jpeg({ quality, chromaSubsampling: '4:4:4', mozjpeg: false })
            .toBuffer();
        if (buf.length <= maxBytes || quality === 84) {
            return buf;
        }
    }
}

async function enhanceImageWithFfmpeg(inputBuffer, origMeta) {
    const caps = await resolveFfmpegCaps();
    const workDir = pickWorkDir();
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const inFile = path.join(workDir, `swhd_img_in_${id}.bin`);
    const outFile = path.join(workDir, `swhd_img_out_${id}.jpg`);
    const thumbFile = path.join(workDir, `swhd_img_th_${id}.jpg`);

    try {
        await fs.promises.writeFile(inFile, inputBuffer);
        const origW = origMeta?.width || 1280;
        const origH = origMeta?.height || 1280;
        const origLong = Math.max(origW, origH);
        let targetW = origW;
        let targetH = origH;

        if (origLong > MAX_IMAGE_DIM) {
            const ratio = MAX_IMAGE_DIM / origLong;
            targetW = evenDim(origW * ratio);
            targetH = evenDim(origH * ratio);
        } else if (origLong > 0 && origLong < MIN_IMAGE_LONG_SIDE) {
            const factor = Math.min(4, MIN_IMAGE_LONG_SIDE / origLong);
            targetW = Math.min(MAX_IMAGE_DIM, evenDim(origW * factor));
            targetH = Math.min(MAX_IMAGE_DIM, evenDim(origH * factor));
        }

        const vfParts = [`scale=${targetW}:${targetH}:flags=lanczos`];
        if (caps.hasCas) vfParts.push('cas=0.35');
        else if (caps.hasUnsharp) vfParts.push('unsharp=5:5:0.7:5:5:0.0');

        await execFileAsync(
            caps.bin,
            ['-y', '-threads', getSafeFfmpegThreads(), '-i', inFile, '-vf', vfParts.join(','), '-q:v', '2', outFile],
            { timeout: 60000, maxBuffer: 10 * 1024 * 1024 }
        );

        let jpegThumbnail;
        try {
            await execFileAsync(
                caps.bin,
                ['-y', '-i', outFile, '-vf', 'scale=32:-2', '-q:v', '6', thumbFile],
                { timeout: 8000 }
            );
            const tBuf = await fs.promises.readFile(thumbFile);
            if (tBuf.length) jpegThumbnail = tBuf.toString('base64');
        } catch (_) {}

        const outBuffer = await fs.promises.readFile(outFile);
        const probed = await probeImageDimensionsFfmpeg(caps.bin, outFile);
        return {
            buffer: outBuffer,
            jpegThumbnail,
            width: probed.width || targetW,
            height: probed.height || targetH,
            origWidth: origW,
            origHeight: origH,
            engine: 'FFmpeg Lanczos 4K HD'
        };
    } finally {
        for (const f of [inFile, outFile, thumbFile]) {
            fs.promises.unlink(f).catch(() => null);
        }
    }
}

async function enhanceImageWithJimp(inputBuffer) {
    const Jimp = getJimp();
    if (!Jimp) throw new Error('Engine gambar (Sharp / FFmpeg / Jimp) tidak tersedia');

    const img = await Jimp.read(inputBuffer);
    const origWidth = img.bitmap?.width || img.getWidth?.() || 0;
    const origHeight = img.bitmap?.height || img.getHeight?.() || 0;
    const origLong = Math.max(origWidth, origHeight);

    let targetW = origWidth;
    let targetH = origHeight;
    if (origLong > MAX_IMAGE_DIM) {
        const r = MAX_IMAGE_DIM / origLong;
        targetW = Math.round(origWidth * r);
        targetH = Math.round(origHeight * r);
    } else if (origLong > 0 && origLong < MIN_IMAGE_LONG_SIDE) {
        const f = Math.min(4, MIN_IMAGE_LONG_SIDE / origLong);
        targetW = Math.min(MAX_IMAGE_DIM, Math.round(origWidth * f));
        targetH = Math.min(MAX_IMAGE_DIM, Math.round(origHeight * f));
    }

    if (targetW !== origWidth || targetH !== origHeight) {
        img.resize(targetW, targetH, Jimp.RESIZE_BICUBIC || undefined);
    }
    if (typeof img.quality === 'function') img.quality(92);

    const outBuffer = await (typeof img.getBufferAsync === 'function'
        ? img.getBufferAsync(Jimp.MIME_JPEG || 'image/jpeg')
        : img.getBuffer('image/jpeg'));

    let jpegThumbnail;
    try {
        const thumbImg = img.clone();
        const thW = targetW >= targetH ? 32 : Math.max(16, Math.round((32 * targetW) / Math.max(1, targetH)));
        const thH = targetH >= targetW ? 32 : Math.max(16, Math.round((32 * targetH) / Math.max(1, targetW)));
        thumbImg.resize(thW, thH);
        if (typeof thumbImg.quality === 'function') thumbImg.quality(60);
        const tBuf = await (typeof thumbImg.getBufferAsync === 'function'
            ? thumbImg.getBufferAsync(Jimp.MIME_JPEG || 'image/jpeg')
            : thumbImg.getBuffer('image/jpeg'));
        if (tBuf?.length) jpegThumbnail = tBuf.toString('base64');
    } catch (_) {}

    return {
        buffer: outBuffer,
        jpegThumbnail,
        width: targetW,
        height: targetH,
        origWidth,
        origHeight,
        engine: 'Jimp Bicubic 4K HD'
    };
}

async function probeImageDimensionsFfmpeg(ffmpegBin, filePath) {
    try {
        await execFileAsync(ffmpegBin, ['-hide_banner', '-i', filePath], { timeout: 6000, maxBuffer: 2 * 1024 * 1024 });
    } catch (err) {
        const stderr = String(err?.stderr || err?.message || '');
        const match = stderr.match(/Video:[^\n]*?,\s*(\d{2,5})x(\d{2,5})\b/);
        if (match) {
            return { width: Number(match[1]), height: Number(match[2]) };
        }
    }
    return { width: 0, height: 0 };
}

async function getBasicImageMeta(inputBuffer, detectedMime = '') {
    const sharp = getSharp();
    if (sharp) {
        try {
            const rawMeta = await sharp(inputBuffer, { failOn: 'none' }).metadata();
            const swapped = rawMeta.orientation && rawMeta.orientation >= 5 && rawMeta.orientation <= 8;
            return {
                width: (swapped ? rawMeta.height : rawMeta.width) || 0,
                height: (swapped ? rawMeta.width : rawMeta.height) || 0,
                orientation: rawMeta.orientation || 1,
                format: rawMeta.format || ''
            };
        } catch (_) {}
    }

    const Jimp = getJimp();
    if (Jimp) {
        try {
            const img = await Jimp.read(inputBuffer);
            return {
                width: img.bitmap?.width || 0,
                height: img.bitmap?.height || 0,
                orientation: 1,
                format: detectedMime.includes('png') ? 'png' : 'jpeg'
            };
        } catch (_) {}
    }

    try {
        const caps = await resolveFfmpegCaps();
        const workDir = pickWorkDir();
        const tmpImg = path.join(workDir, `swhd_probe_${Date.now()}.bin`);
        try {
            await fs.promises.writeFile(tmpImg, inputBuffer);
            const dims = await probeImageDimensionsFfmpeg(caps.bin, tmpImg);
            return { width: dims.width, height: dims.height, orientation: 1, format: detectedMime.includes('png') ? 'png' : 'jpeg' };
        } finally {
            fs.promises.unlink(tmpImg).catch(() => null);
        }
    } catch (_) {}

    return { width: 0, height: 0, orientation: 1, format: detectedMime.includes('png') ? 'png' : 'jpeg' };
}

export async function enhanceImageHd(inputBuffer, detectedMime = '') {
    const sharp = getSharp();
    const origMeta = await getBasicImageMeta(inputBuffer, detectedMime);
    const origWidth = origMeta.width || 0;
    const origHeight = origMeta.height || 0;
    const origLong = Math.max(origWidth, origHeight);

    let workingBuffer = inputBuffer;
    let engine = 'Sharp Lanczos3 4K HD';
    let fromAi = false;

    if (origLong > 0 && origLong < MIN_IMAGE_LONG_SIDE) {
        const primaryScale = origLong <= 1920 ? 4 : 2;
        let aiResult = await tryAiUpscaleImage(inputBuffer, origMeta, primaryScale);
        let usedScale = primaryScale;
        if (!aiResult && primaryScale === 4) {
            aiResult = await tryAiUpscaleImage(inputBuffer, origMeta, 2);
            usedScale = 2;
        }
        if (aiResult) {
            workingBuffer = aiResult;
            engine = `AI Super-Res ${usedScale}x`;
            fromAi = true;
        }
    }

    if (sharp) {
        try {
            let pipeline = sharp(workingBuffer, { failOn: 'none' });
            if (!fromAi && origMeta.orientation && origMeta.orientation > 1) {
                pipeline = pipeline.rotate();
            }
            const curMeta = await pipeline.metadata();
            let curW = (fromAi ? curMeta.width : origWidth) || curMeta.width || origWidth;
            let curH = (fromAi ? curMeta.height : origHeight) || curMeta.height || origHeight;

            const curLong = Math.max(curW, curH);
            if (curLong > MAX_IMAGE_DIM) {
                const ratio = MAX_IMAGE_DIM / curLong;
                curW = Math.round(curW * ratio);
                curH = Math.round(curH * ratio);
                pipeline = pipeline.resize(curW, curH, { kernel: sharp.kernel.lanczos3, fit: 'inside' });
            } else if (curLong > 0 && curLong < MIN_IMAGE_LONG_SIDE) {
                const factor = Math.min(4, MIN_IMAGE_LONG_SIDE / curLong);
                curW = Math.min(MAX_IMAGE_DIM, Math.round(curW * factor));
                curH = Math.min(MAX_IMAGE_DIM, Math.round(curH * factor));
                pipeline = pipeline.resize(curW, curH, { kernel: sharp.kernel.lanczos3, fit: 'fill' });
            }

            pipeline = pipeline.sharpen({ sigma: 0.85, m1: 0.75, m2: 1.55 });
            const [outBuffer, thumbBuf] = await Promise.all([
                encodeHighQualityJpeg(pipeline),
                sharp(workingBuffer, { failOn: 'none' })
                    .rotate()
                    .resize(32, 32, { fit: 'inside' })
                    .jpeg({ quality: 55, mozjpeg: false })
                    .toBuffer()
                    .catch(() => null)
            ]);
            const outMeta = await sharp(outBuffer).metadata();

            return {
                buffer: outBuffer,
                jpegThumbnail: thumbBuf ? thumbBuf.toString('base64') : undefined,
                width: outMeta.width || curW,
                height: outMeta.height || curH,
                origWidth: origWidth || outMeta.width || curW,
                origHeight: origHeight || outMeta.height || curH,
                engine
            };
        } catch (sharpErr) {
            console.warn('[SWHD] Sharp gagal, fallback ke FFmpeg/Jimp:', sharpErr?.message || sharpErr);
        }
    }

    try {
        const res = await enhanceImageWithFfmpeg(workingBuffer, fromAi ? await getBasicImageMeta(workingBuffer) : origMeta);
        if (fromAi) res.engine = `${engine} + FFmpeg`;
        res.origWidth = origWidth || res.origWidth;
        res.origHeight = origHeight || res.origHeight;
        return res;
    } catch (ffErr) {
        console.warn('[SWHD] FFmpeg image fallback gagal, memakai Jimp:', ffErr?.message || ffErr);
    }

    const jimpRes = await enhanceImageWithJimp(workingBuffer);
    if (fromAi) jimpRes.engine = `${engine} + Jimp`;
    jimpRes.origWidth = origWidth || jimpRes.origWidth;
    jimpRes.origHeight = origHeight || jimpRes.origHeight;
    return jimpRes;
}

function parseFrameRate(rateStr) {
    if (!rateStr || typeof rateStr !== 'string') return 30;
    const [num, den] = rateStr.split('/').map(Number);
    if (!num || !den) return 30;
    const fps = num / den;
    return Number.isFinite(fps) && fps > 0 ? fps : 30;
}

function extractRotation(videoStream) {
    const tagRot = Number(videoStream?.tags?.rotate || 0);
    if (tagRot) return tagRot;
    const sideData = Array.isArray(videoStream?.side_data_list) ? videoStream.side_data_list : [];
    for (const item of sideData) {
        if (typeof item?.rotation === 'number') return item.rotation;
    }
    return 0;
}

function parseDurationToSec(str) {
    const m = String(str || '').match(/(\d+):(\d{2}):(\d{2}(?:\.\d+)?)/);
    if (!m) return 0;
    return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

async function probeVideoWithFfmpeg(filePath, ffmpegBin) {
    let stderr = '';
    try {
        const res = await execFileAsync(
            ffmpegBin,
            ['-hide_banner', '-i', filePath],
            { timeout: 10000, maxBuffer: 4 * 1024 * 1024 }
        );
        stderr = `${res.stdout || ''}\n${res.stderr || ''}`;
    } catch (err) {
        stderr = `${err?.stdout || ''}\n${err?.stderr || ''}\n${err?.message || ''}`;
    }

    const vMatch = stderr.match(/Stream\s+#\d+:\d+[^:]*:\s*Video:\s*([^\n]+)/i);
    if (!vMatch) {
        throw new Error('Stream video tidak ditemukan');
    }
    const vLine = vMatch[1];
    const codecMatch = vLine.match(/^([a-zA-Z0-9_]+)/);
    const dimMatch = vLine.match(/\b(\d{2,5})x(\d{2,5})\b/);
    const fpsMatch = vLine.match(/(\d+(?:\.\d+)?)\s*(?:fps|tbr)\b/i);
    const pixMatch = vLine.match(/\b(yuv[a-z0-9_]+|rgb\d+|bgr\d+|nv12)\b/i);

    const durMatch = stderr.match(/Duration:\s*(\d+:\d{2}:\d{2}(?:\.\d+)?)/i);
    const brMatch = stderr.match(/bitrate:\s*(\d+)\s*kb\/s/i);
    const rotMatch = stderr.match(/(?:rotate\s*:\s*|rotation of\s+)(-?\d+(?:\.\d+)?)/i);

    const aMatch = stderr.match(/Stream\s+#\d+:\d+[^:]*:\s*Audio:\s*([^\n]+)/i);
    const audioCodecMatch = aMatch?.[1]?.match(/^([a-zA-Z0-9_]+)/);
    const audioBrMatch = aMatch?.[1]?.match(/(\d+)\s*kb\/s/i);

    const rawW = Number(dimMatch?.[1] || 0);
    const rawH = Number(dimMatch?.[2] || 0);
    const rot = Math.abs(Math.round(Number(rotMatch?.[1] || 0))) % 180;
    const dispW = rot === 90 ? rawH : rawW;
    const dispH = rot === 90 ? rawW : rawH;

    return {
        width: dispW,
        height: dispH,
        codec: String(codecMatch?.[1] || '').toLowerCase(),
        pixFmt: String(pixMatch?.[1] || 'yuv420p').toLowerCase(),
        fps: fpsMatch ? Math.min(120, Math.max(1, Number(fpsMatch[1]))) : 30,
        duration: durMatch ? parseDurationToSec(durMatch[1]) : 0,
        bitRate: brMatch ? Number(brMatch[1]) * 1000 : 0,
        hasAudio: Boolean(aMatch),
        audioCodec: String(audioCodecMatch?.[1] || '').toLowerCase(),
        audioBitrateK: audioBrMatch ? Number(audioBrMatch[1]) : 160
    };
}

export async function probeVideo(filePath) {
    const ffprobeBin = await resolveFfprobeBin();
    if (ffprobeBin) {
        try {
            const { stdout } = await execFileAsync(
                ffprobeBin,
                ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', filePath],
                { maxBuffer: 10 * 1024 * 1024, timeout: 15000 }
            );
            const data = JSON.parse(stdout || '{}');
            const streams = Array.isArray(data.streams) ? data.streams : [];
            const vStream = streams.find((s) => s.codec_type === 'video');
            if (!vStream) throw new Error('Stream video tidak ditemukan');

            const aStream = streams.find((s) => s.codec_type === 'audio');
            const rawW = Number(vStream.width || 0);
            const rawH = Number(vStream.height || 0);
            const rot = Math.abs(extractRotation(vStream)) % 180;
            const dispW = rot === 90 ? rawH : rawW;
            const dispH = rot === 90 ? rawW : rawH;
            const duration = Number(data.format?.duration || vStream.duration || 0);
            const bitRate = Number(vStream.bit_rate || data.format?.bit_rate || 0);
            const audioBitrateK = aStream?.bit_rate ? Math.round(Number(aStream.bit_rate) / 1000) : 160;

            return {
                width: dispW,
                height: dispH,
                codec: String(vStream.codec_name || '').toLowerCase(),
                pixFmt: String(vStream.pix_fmt || '').toLowerCase(),
                fps: parseFrameRate(vStream.avg_frame_rate || vStream.r_frame_rate),
                duration,
                bitRate,
                hasAudio: Boolean(aStream),
                audioCodec: String(aStream?.codec_name || '').toLowerCase(),
                audioBitrateK
            };
        } catch (_) {}
    }

    const caps = await resolveFfmpegCaps();
    return await probeVideoWithFfmpeg(filePath, caps.bin);
}

function computeTargetVideoDims(width, height, duration = 0, bitRate = 0) {
    if (!width || !height) {
        return { targetW: 1080, targetH: 1920, upscaled: false };
    }
    const shortSide = Math.min(width, height);
    const longSide = Math.max(width, height);
    const bitRateK = bitRate > 0 ? bitRate / 1000 : 0;
    const isShortClip = !duration || duration <= 35;
    const isLowBitrateFhd = shortSide >= 1080 && shortSide < 1440 && bitRateK > 0 && bitRateK < 3500;
    const desiredShort = isShortClip && (shortSide < 1080 || isLowBitrateFhd) ? 1440 : 1080;
    const maxLongForUpscale = desiredShort === 1440 ? 2560 : 2160;

    if (shortSide < desiredShort) {
        let factor = desiredShort / shortSide;
        if (Math.round(longSide * factor) > maxLongForUpscale) {
            factor = maxLongForUpscale / longSide;
        }
        return {
            targetW: evenDim(width * factor),
            targetH: evenDim(height * factor),
            upscaled: true
        };
    }

    if (longSide > 3840 || shortSide > 2160) {
        const factor = Math.min(3840 / longSide, 2160 / shortSide);
        return {
            targetW: evenDim(width * factor),
            targetH: evenDim(height * factor),
            upscaled: false
        };
    }

    return {
        targetW: evenDim(width),
        targetH: evenDim(height),
        upscaled: false
    };
}

function buildFfmpegArgs({ caps, tempIn, tempOut, targetW, targetH, upscaled, info, crf, maxBitrateK, preset, safeMode = false }) {
    const filters = [];
    if (upscaled || (info.width && info.height && (targetW !== info.width || targetH !== info.height))) {
        filters.push(`scale=${targetW}:${targetH}:flags=${safeMode ? 'bicubic' : 'lanczos'}`);
        if (upscaled && !safeMode) {
            if (caps.hasCas) {
                filters.push('cas=0.35');
            } else if (caps.hasUnsharp) {
                filters.push('unsharp=5:5:0.7:5:5:0.0');
            }
        }
    }
    if (info.fps > 60) {
        filters.push('fps=60');
    }

    const args = ['-y', '-threads', safeMode ? '1' : getSafeFfmpegThreads(), '-i', tempIn];
    if (filters.length) {
        args.push('-vf', filters.join(','));
    }

    if (caps.hasLibx264) {
        const level = Math.max(targetW, targetH) > 2048 ? '5.1' : '4.2';
        args.push(
            '-c:v', 'libx264',
            '-profile:v', safeMode ? 'main' : 'high',
            '-level:v', level,
            '-pix_fmt', 'yuv420p',
            '-preset', safeMode ? 'ultrafast' : preset,
            '-crf', String(crf),
            '-maxrate', `${maxBitrateK}k`,
            '-bufsize', `${maxBitrateK * 2}k`
        );
    } else if (caps.hasOpenh264) {
        args.push('-c:v', 'libopenh264', '-b:v', `${Math.min(10000, maxBitrateK)}k`, '-pix_fmt', 'yuv420p');
    } else {
        args.push('-c:v', 'mpeg4', '-q:v', '3');
    }

    args.push('-movflags', '+faststart');

    if (info.hasAudio) {
        if (info.audioCodec === 'aac') {
            args.push('-c:a', 'copy');
        } else if (caps.hasAac) {
            args.push('-c:a', 'aac', '-b:a', '192k', '-ar', '48000');
        } else {
            args.push('-c:a', 'copy');
        }
    }

    args.push(tempOut);
    return args;
}

async function runFfmpegEncode({ tempIn, tempOut, targetW, targetH, upscaled, info, crf = 18, maxBitrateK = 14000, preset = 'superfast' }) {
    const caps = await resolveFfmpegCaps();
    const args = buildFfmpegArgs({ caps, tempIn, tempOut, targetW, targetH, upscaled, info, crf, maxBitrateK, preset, safeMode: false });
    try {
        await execFileAsync(caps.bin, args, { maxBuffer: 20 * 1024 * 1024, timeout: 180000 });
    } catch (firstErr) {
        const fallbackArgs = buildFfmpegArgs({
            caps,
            tempIn,
            tempOut,
            targetW: Math.min(targetW, 1920),
            targetH: Math.min(targetH, 1920),
            upscaled: false,
            info,
            crf: Math.max(20, crf),
            maxBitrateK: Math.min(8000, maxBitrateK),
            preset: 'ultrafast',
            safeMode: true
        });
        console.warn('[SWHD] Encode utama gagal, mencoba mode aman:', firstErr?.message || firstErr);
        await execFileAsync(caps.bin, fallbackArgs, { maxBuffer: 20 * 1024 * 1024, timeout: 180000 });
    }
}

async function extractFastVideoThumb(videoPath) {
    const thumbPath = `${videoPath}_thumb.jpg`;
    try {
        const caps = await resolveFfmpegCaps();
        await execFileAsync(
            caps.bin,
            ['-y', '-ss', '0.3', '-i', videoPath, '-vframes', '1', '-vf', 'scale=32:-2', '-q:v', '6', thumbPath],
            { timeout: 6000 }
        );
        const buf = await fs.promises.readFile(thumbPath);
        return buf.length ? buf.toString('base64') : undefined;
    } catch (_) {
        return undefined;
    } finally {
        fs.promises.unlink(thumbPath).catch(() => null);
    }
}

export async function enhanceVideoHd(tempIn, tempOut) {
    const caps = await resolveFfmpegCaps();
    const info = await probeVideo(tempIn);
    const inputStat = await fs.promises.stat(tempIn);
    const inputSize = inputStat.size;
    const { targetW, targetH, upscaled } = computeTargetVideoDims(info.width, info.height, info.duration, info.bitRate);

    const canCopyStream =
        !upscaled &&
        info.width > 0 &&
        targetW === info.width &&
        targetH === info.height &&
        info.codec === 'h264' &&
        info.pixFmt === 'yuv420p' &&
        (!info.hasAudio || info.audioCodec === 'aac') &&
        info.fps <= 60 &&
        inputSize <= MAX_VIDEO_BYTES;

    let mode = 'HD Transcode';
    if (canCopyStream) {
        const copyArgs = [
            '-y', '-i', tempIn,
            '-c', 'copy',
            '-movflags', '+faststart',
            tempOut
        ];
        await execFileAsync(caps.bin, copyArgs, { maxBuffer: 20 * 1024 * 1024, timeout: 60000 });
        mode = 'Original Lossless HD';
    } else {
        const dur = Math.max(info.duration || 15, 1);
        const audioK = info.hasAudio ? (info.audioCodec === 'aac' ? info.audioBitrateK : 192) : 0;
        const safeMaxK = Math.min(18000, Math.max(1500, Math.floor((TARGET_VIDEO_BYTES * 8) / 1000 / dur) - audioK));
        const crf = safeMaxK < 3000 ? 21 : safeMaxK < 6000 ? 19 : 18;
        const preset = dur <= 12 && Math.max(targetW, targetH) <= 1920 ? 'veryfast' : 'superfast';
        const targetLabel = Math.min(targetW, targetH) >= 1440 ? '2K QHD' : 'Full HD';

        mode = upscaled ? `Upscale ${targetLabel} + Sharp` : `HD ${targetLabel}`;
        await runFfmpegEncode({ tempIn, tempOut, targetW, targetH, upscaled, info, crf, maxBitrateK: safeMaxK, preset });
    }

    let outSize = (await fs.promises.stat(tempOut)).size;
    if (outSize > MAX_VIDEO_BYTES) {
        const dur = Math.max(info.duration || 15, 1);
        const totalKbps = Math.floor((TARGET_VIDEO_BYTES * 8) / 1000 / dur);
        const videoMaxK = Math.max(1500, totalKbps - (info.hasAudio ? 192 : 0));
        await runFfmpegEncode({
            tempIn,
            tempOut,
            targetW,
            targetH,
            upscaled,
            info,
            crf: 22,
            maxBitrateK: videoMaxK,
            preset: 'superfast'
        });
        outSize = (await fs.promises.stat(tempOut)).size;
        mode += ' (Size Optimized)';
    }

    const jpegThumbnail = await extractFastVideoThumb(tempOut);
    return {
        width: targetW || info.width,
        height: targetH || info.height,
        duration: info.duration,
        origWidth: info.width || targetW,
        origHeight: info.height || targetH,
        size: outSize,
        jpegThumbnail,
        mode
    };
}

let handler = async (m, { dinomd, sock, conn, text, isCreator, isPremium, Reply, reply, example, isRegistered, checkLimit, addLimit }) => {
    const client = dinomd || sock || conn;
    const sendReply = Reply || reply || ((msgText) => client.sendMessage(m.chat, { text: msgText }, { quoted: m }));

    if (!isCreator && !isPremium) return sendReply(global.mess?.prem || '✕ Fitur ini khusus Premium!');
    if (typeof isRegistered === 'function' && !isRegistered(m.sender) && !isCreator) {
        return sendReply(global.mess?.verifikasi || '✕ Silakan daftar terlebih dahulu!');
    }
    if (typeof checkLimit === 'function' && checkLimit(m.sender, isPremium, isCreator)) {
        return sendReply(global.mess?.limit || '✕ Limit kamu sudah habis!');
    }

    const { q, mediaObj, mime, fileName, streamType, hasMedia } = extractMediaTarget(m);
    if (!hasMedia) {
        const msgHelp = typeof example === 'function'
            ? example('dengan reply atau kirim foto/video/dokumen')
            : `\`⌜ ғᴏʀᴍᴀᴛ sᴀʟᴀʜ ⌟\`\n> ◦ ɪɴғᴏ : *ʀᴇᴘʟʏ ᴀᴛᴀᴜ ᴋɪʀɪᴍ ғᴏᴛᴏ/ᴠɪᴅᴇᴏ/ᴅᴏᴋᴜᴍᴇɴ*\n> ◦ ᴄᴏɴᴛᴏʜ : *_ᴋᴇᴛɪᴋ .sᴡʜᴅ ᴅᴇɴɢᴀɴ ᴍᴇᴅɪᴀ_*`;
        return sendReply(msgHelp);
    }

    await client.sendMessage(m.chat, { react: { text: '◌', key: m.key } }).catch(() => {});
    if (global.mess?.wait) sendReply(global.mess.wait);

    const workDir = pickWorkDir();
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const tempIn = path.join(workDir, `swhd_in_${id}.bin`);
    const tempOut = path.join(workDir, `swhd_out_${id}.mp4`);

    try {
        const buffer = await downloadBuffer(m, q, mediaObj, streamType, client);
        const detected = await detectBufferFileType(buffer);
        const effectiveMime = String(detected?.mime || mime || '').toLowerCase();
        const isImage = effectiveMime.startsWith('image/') || IMAGE_EXT_RE.test(fileName);
        const isVideo = effectiveMime.startsWith('video/') || VIDEO_EXT_RE.test(fileName);

        if (!isImage && !isVideo) {
            return sendReply(
                `\`⌜ ᴍᴇᴅɪᴀ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ ⌟\`\n` +
                `> ◦ ɪɴғᴏ : *ғɪʟᴇ ʜᴀʀᴜs ʙᴇʀᴜᴘᴀ ғᴏᴛᴏ ᴀᴛᴀᴜ ᴠɪᴅᴇᴏ*\n` +
                `> ◦ sᴛᴀᴛᴜs : *_sɪʟᴀʜᴋᴀɴ ᴜʟᴀɴɢɪ ᴅᴇɴɢᴀɴ ᴍᴇᴅɪᴀ ʏᴀɴɢ sᴇsᴜᴀɪ_*`
            );
        }

        const customCaption = (text || '').trim();

        if (isImage) {
            const res = await enhanceImageHd(buffer, effectiveMime);
            const caption = customCaption || buildSwhdCaption({
                origWidth: res.origWidth,
                origHeight: res.origHeight,
                width: res.width,
                height: res.height,
                engine: res.engine,
                size: res.buffer.length
            });

            await client.sendMessage(m.chat, {
                image: res.buffer,
                mimetype: 'image/jpeg',
                width: res.width,
                height: res.height,
                ...(res.jpegThumbnail ? { jpegThumbnail: res.jpegThumbnail } : {}),
                caption
            }, { quoted: m });
        } else {
            await fs.promises.writeFile(tempIn, buffer);
            const res = await enhanceVideoHd(tempIn, tempOut);
            const caption = customCaption || buildSwhdCaption({
                origWidth: res.origWidth,
                origHeight: res.origHeight,
                width: res.width,
                height: res.height,
                engine: res.mode,
                size: res.size
            });

            try {
                await client.sendMessage(m.chat, {
                    video: { url: tempOut },
                    mimetype: 'video/mp4',
                    width: res.width,
                    height: res.height,
                    seconds: res.duration ? Math.round(res.duration) : undefined,
                    ...(res.jpegThumbnail ? { jpegThumbnail: res.jpegThumbnail } : {}),
                    ptv: false,
                    caption
                }, { quoted: m });
            } catch (sendUrlErr) {
                const videoBuf = await fs.promises.readFile(tempOut);
                await client.sendMessage(m.chat, {
                    video: videoBuf,
                    mimetype: 'video/mp4',
                    width: res.width,
                    height: res.height,
                    seconds: res.duration ? Math.round(res.duration) : undefined,
                    ...(res.jpegThumbnail ? { jpegThumbnail: res.jpegThumbnail } : {}),
                    ptv: false,
                    caption
                }, { quoted: m });
            }
        }

        if (typeof addLimit === 'function') addLimit(m.sender, isPremium, isCreator);
        await client.sendMessage(m.chat, { react: { text: '✓', key: m.key } }).catch(() => {});
    } catch (e) {
        console.error('[SWHD ERROR]', e);
        await client.sendMessage(m.chat, { react: { text: '✕', key: m.key } }).catch(() => {});
        const baseErr = global.mess?.error || '✕ Terjadi kesalahan saat memproses media.';
        const detail = e?.message ? `\n> ◦ ᴅᴇᴛᴀɪʟ : *_${String(e.message).slice(0, 120)}_*` : '';
        await sendReply(`${baseErr}${detail}`);
    } finally {
        for (const f of [tempIn, tempOut]) {
            fs.promises.unlink(f).catch(() => null);
        }
    }
};

handler.command = ['swhd'];
handler.help = ['swhd <reply foto/video/dokumen>'];
handler.tags = ['tools'];
handler.premium = true;

export default handler;
