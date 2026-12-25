/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { execFile } = require('child_process');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);

const MAX_SMUSIK_SECONDS = 60;

function parseCropRatio(input) {
    if (!input) return null;
    if (typeof input === 'object' && input.width > 0 && input.height > 0) {
        const w = Number(input.width);
        const h = Number(input.height);
        return { width: w, height: h, label: `${w}:${h}` };
    }
    const raw = String(input).trim().toLowerCase();
    if (!raw) return null;
    if (raw === 'crop' || raw === 'square' || raw === 'kotak') {
        return { width: 1, height: 1, label: '1:1' };
    }
    const cleaned = raw.replace(/^(?:crop|ratio)\s*[:=]\s*/i, '');
    const m = cleaned.match(/^(\d+(?:\.\d+)?)\s*[:x/]\s*(\d+(?:\.\d+)?)$/i);
    if (!m) return null;
    const w = parseFloat(m[1]);
    const h = parseFloat(m[2]);
    if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return null;
    const ratio = w / h;
    if (ratio < 0.1 || ratio > 10) return null;
    return { width: w, height: h, label: `${m[1]}:${m[2]}` };
}

function buildFfmpegCropFilter(cropRatio) {
    const parsed = parseCropRatio(cropRatio);
    if (!parsed) return '';
    const r = (parsed.width / parsed.height).toFixed(6);
    return `crop='if(gt(iw/ih\\,${r})\\,trunc(ih*${r}/2)*2\\,trunc(iw/2)*2)':'if(gt(iw/ih\\,${r})\\,trunc(ih/2)*2\\,trunc(iw/${r}/2)*2)':'(iw-ow)/2':'(ih-oh)/2'`;
}

async function cropAndResizeWebpBuffer(buffer, cropRatio, { size = 512, isAnimated = false, quality = 80 } = {}) {
    const parsed = parseCropRatio(cropRatio);
    const sharp = require('sharp');
    const targetSize = Math.floor(Number(size) / 2) * 2 || 512;

    if (!parsed) {
        return await sharp(buffer, { animated: Boolean(isAnimated) })
            .resize(targetSize, targetSize, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
            .webp({ quality })
            .toBuffer();
    }

    const r = parsed.width / parsed.height;
    let cropW = targetSize;
    let cropH = targetSize;
    if (r >= 1) {
        cropW = targetSize;
        cropH = Math.max(2, Math.floor((targetSize / r) / 2) * 2);
    } else {
        cropH = targetSize;
        cropW = Math.max(2, Math.floor((targetSize * r) / 2) * 2);
    }

    const cropped = await sharp(buffer, { animated: Boolean(isAnimated) })
        .resize(cropW, cropH, { fit: 'cover', position: 'centre' })
        .webp({ quality })
        .toBuffer();

    if (cropW === targetSize && cropH === targetSize) {
        return cropped;
    }

    return await sharp(cropped, { animated: Boolean(isAnimated) })
        .resize(targetSize, targetSize, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .webp({ quality })
        .toBuffer();
}

function isAnimatedWebp(buf) {
    if (!Buffer.isBuffer(buf) || buf.length < 21) return false;
    if (buf.subarray(0, 4).toString('ascii') !== 'RIFF' || buf.subarray(8, 12).toString('ascii') !== 'WEBP') {
        return false;
    }
    if (buf.subarray(12, 16).toString('ascii') === 'VP8X') {
        const flags = buf[20];
        if ((flags & 0x02) !== 0) return true;
    }
    return buf.includes(Buffer.from('ANIM')) || buf.includes(Buffer.from('ANMF'));
}

function buildStickerExifBuffer({ packname = '', author = '', packId = '' } = {}) {
    const exifAttr = Buffer.from([
        0x49, 0x49, 0x2A, 0x00, 0x08, 0x00, 0x00, 0x00,
        0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00,
        0x00, 0x00, 0x16, 0x00, 0x00, 0x00
    ]);
    const payload = {
        'sticker-pack-id': packId || author || 'DAFZZ BOT',
        'sticker-pack-name': packname || 'DAFZZ BOT',
        'sticker-pack-publisher': author || 'DAFZZ BOT',
        emojis: ['']
    };
    const jsonBuff = Buffer.from(JSON.stringify(payload), 'utf8');
    const exif = Buffer.concat([exifAttr, jsonBuff]);
    exif.writeUIntLE(jsonBuff.length, 14, 4);
    return exif;
}

async function applyWebpExif(webpBuffer, { packname = '', author = '' } = {}) {
    const uid = `${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const tmpIn = path.join(os.tmpdir(), `smusik_in_${uid}.webp`);
    const tmpOut = path.join(os.tmpdir(), `smusik_out_${uid}.webp`);
    const tmpExif = path.join(os.tmpdir(), `smusik_meta_${uid}.exif`);
    const exifBuf = buildStickerExifBuffer({ packname, author });

    try {
        fs.writeFileSync(tmpIn, webpBuffer);
        fs.writeFileSync(tmpExif, exifBuf);
        try {
            await execFileAsync('webpmux', ['-set', 'exif', tmpExif, tmpIn, '-o', tmpOut], { timeout: 15000 });
            if (fs.existsSync(tmpOut)) {
                const outBuf = fs.readFileSync(tmpOut);
                if (outBuf.length > 0) return outBuf;
            }
        } catch (_) {
            const webp = require('node-webpmux');
            const img = new webp.Image();
            await img.load(tmpIn);
            img.exif = exifBuf;
            await img.save(tmpOut);
            if (fs.existsSync(tmpOut)) {
                const outBuf = fs.readFileSync(tmpOut);
                if (outBuf.length > 0) return outBuf;
            }
        }
        return webpBuffer;
    } finally {
        for (const p of [tmpIn, tmpOut, tmpExif]) {
            try { if (fs.existsSync(p)) fs.unlinkSync(p); } catch (_) {}
        }
    }
}

async function probeMediaInfo(filePath) {
    let duration = 0;
    let hasAudio = false;
    let hasVideo = false;
    try {
        const { stdout } = await execFileAsync('ffprobe', [
            '-v', 'error',
            '-show_entries', 'format=duration:stream=codec_type',
            '-of', 'json',
            filePath
        ], { timeout: 15000 });
        const parsed = JSON.parse(stdout || '{}');
        const dur = parseFloat(parsed?.format?.duration);
        if (!Number.isNaN(dur) && dur > 0) duration = dur;
        const streams = Array.isArray(parsed?.streams) ? parsed.streams : [];
        hasAudio = streams.some(s => s.codec_type === 'audio');
        hasVideo = streams.some(s => s.codec_type === 'video');
    } catch (_) {}
    return { duration, hasAudio, hasVideo };
}

async function convertAudioToAac(audioPath, { maxSeconds = MAX_SMUSIK_SECONDS, fallbackSeconds = 15 } = {}) {
    const info = await probeMediaInfo(audioPath);
    if (!info.hasAudio && !info.duration) {
        throw new Error('File tidak berisi track audio yang valid');
    }
    const rawDuration = info.duration || fallbackSeconds;
    const targetDuration = Math.min(Math.max(rawDuration, 1), maxSeconds);
    const seconds = Math.round(targetDuration);

    const outAudio = path.join(os.tmpdir(), `smusik_aac_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.m4a`);
    try {
        await execFileAsync('ffmpeg', [
            '-y',
            '-i', audioPath,
            '-t', String(targetDuration),
            '-vn',
            '-c:a', 'aac',
            '-b:a', '128k',
            '-ar', '44100',
            outAudio
        ], { timeout: 90000 });

        if (!fs.existsSync(outAudio)) {
            throw new Error('Gagal mengonversi audio ke AAC');
        }
        const audioBuffer = fs.readFileSync(outAudio);
        if (!audioBuffer.length) {
            throw new Error('Hasil konversi audio kosong');
        }
        return { audioBuffer, seconds, targetDuration };
    } finally {
        try { if (fs.existsSync(outAudio)) fs.unlinkSync(outAudio); } catch (_) {}
    }
}

async function convertImageToStaticStickerWebp(imagePath, { packname = '', author = '', cropRatio = null } = {}) {
    const outWebp = path.join(os.tmpdir(), `smusik_img_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.webp`);
    let rawWebp = null;
    try {
        try {
            const cropExpr = buildFfmpegCropFilter(cropRatio);
            const scalePad = "scale='min(512,iw)':'min(512,ih)':force_original_aspect_ratio=decrease,format=rgba,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000,setsar=1";
            const filter = cropExpr ? `${cropExpr},${scalePad}` : scalePad;
            await execFileAsync('ffmpeg', [
                '-y',
                '-i', imagePath,
                '-vf', filter,
                '-vcodec', 'libwebp',
                '-lossless', '0',
                '-compression_level', '5',
                '-q:v', '82',
                '-frames:v', '1',
                '-an',
                outWebp
            ], { timeout: 30000 });
            if (fs.existsSync(outWebp)) {
                rawWebp = fs.readFileSync(outWebp);
            }
        } catch (_) {}

        if (!rawWebp || !rawWebp.length) {
            const imgBuf = fs.readFileSync(imagePath);
            if (cropRatio) {
                rawWebp = await cropAndResizeWebpBuffer(imgBuf, cropRatio, { size: 512, isAnimated: false, quality: 82 });
            } else {
                const { imageToWebp } = require('../library/exif');
                rawWebp = await imageToWebp(imgBuf);
            }
        }
        if (!rawWebp || !rawWebp.length) {
            throw new Error('Gagal mengonversi foto ke stiker WebP');
        }
        return await applyWebpExif(rawWebp, { packname, author });
    } finally {
        try { if (fs.existsSync(outWebp)) fs.unlinkSync(outWebp); } catch (_) {}
    }
}

async function convertVideoToAnimatedStickerWebp(videoPath, targetDuration = 15, { packname = '', author = '', cropRatio = null } = {}) {
    const dur = Math.min(Math.max(Number(targetDuration) || 15, 1), MAX_SMUSIK_SECONDS);
    const outWebp = path.join(os.tmpdir(), `smusik_vid_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.webp`);
    const cropExpr = buildFfmpegCropFilter(cropRatio);

    let fps = 14;
    let scale = 288;
    let quality = 40;
    if (dur > 45) {
        fps = 6; scale = 192; quality = 20;
    } else if (dur > 30) {
        fps = 7; scale = 208; quality = 24;
    } else if (dur > 20) {
        fps = 9; scale = 224; quality = 28;
    } else if (dur > 14) {
        fps = 10; scale = 240; quality = 32;
    } else if (dur > 9) {
        fps = 11; scale = 256; quality = 35;
    } else if (dur > 5) {
        fps = 12; scale = 272; quality = 38;
    }

    const encodeWebp = async (fpsVal, scaleVal, qVal) => {
        const sVal = Math.floor(Number(scaleVal) / 2) * 2;
        const baseFilter = `fps=${fpsVal},scale='min(${sVal},iw)':'min(${sVal},ih)':force_original_aspect_ratio=decrease,scale='trunc(iw/2)*2':'trunc(ih/2)*2',format=rgba,pad=${sVal}:${sVal}:(ow-iw)/2:(oh-ih)/2:color=#00000000,setsar=1`;
        const filter = cropExpr ? `${cropExpr},${baseFilter}` : baseFilter;
        await execFileAsync('ffmpeg', [
            '-y',
            '-stream_loop', '-1',
            '-i', videoPath,
            '-t', String(dur),
            '-vf', filter,
            '-vcodec', 'libwebp',
            '-lossless', '0',
            '-compression_level', '6',
            '-q:v', String(qVal),
            '-loop', '0',
            '-preset', 'picture',
            '-an',
            // Filter fps=... sudah mengatur frame rate; FFmpeg 9.x tidak menerima -vsync.
            outWebp
        ], { timeout: 120000 });
    };

    try {
        await encodeWebp(fps, scale, quality);
        if (fs.existsSync(outWebp) && fs.statSync(outWebp).size > 480 * 1024) {
            await encodeWebp(
                Math.max(fps - 1, 6),
                Math.max(Math.floor(scale * 0.85 / 2) * 2, 160),
                Math.max(quality - 6, 16)
            );
        }
        if (fs.existsSync(outWebp) && fs.statSync(outWebp).size > 480 * 1024) {
            await encodeWebp(5, 160, 14);
        }
        if (fs.existsSync(outWebp) && fs.statSync(outWebp).size > 480 * 1024) {
            await encodeWebp(4, 144, 12);
        }
        if (!fs.existsSync(outWebp)) {
            throw new Error('Gagal mengonversi video ke stiker WebP');
        }
        const rawWebp = fs.readFileSync(outWebp);
        if (!rawWebp.length) {
            throw new Error('Hasil konversi stiker video kosong');
        }
        return await applyWebpExif(rawWebp, { packname, author });
    } finally {
        try { if (fs.existsSync(outWebp)) fs.unlinkSync(outWebp); } catch (_) {}
    }
}

function patchAudioStickerProto(M) {
    if (!M || M._audioStickerPatched) return;
    M._audioStickerPatched = true;
    [
        [M, 'audioStickerMessage', 1074, M.FutureProofMessage],
        [M.StickerMessage, 'audioMessage', 210, M.AudioMessage]
    ].forEach(([type, field, tag, schema]) => {
        if (!type || !schema) return;
        const origEncode = type.encode;
        type.encode = (message, writer) => (
            message[field]
                ? schema
                    .encode(
                        message[field],
                        origEncode(message, writer).uint32(tag).fork()
                    )
                    .ldelim()
                : origEncode(message, writer)
        );
    });
}

async function sendAudioSticker({
    dinomd,
    jid,
    stickerBuffer,
    audioBuffer,
    audioSeconds = 15,
    isAnimated,
    mimetype = 'audio/mp4',
    ptt = false,
    quotedMsg = null,
    storeRootDir,
    extraSaveKeys = []
}) {
    const { prepareWAMessageMedia, generateWAMessageContent } = require('@whiskeysockets/baileys');
    const getAudioStickerStore = require('../library/audioStickerStore');

    const isNewsletter = typeof jid === 'string' && jid.endsWith('@newsletter');
    const detectedAnimated = typeof isAnimated === 'boolean' ? isAnimated : isAnimatedWebp(stickerBuffer);

    const audioMessageContent = await generateWAMessageContent(
        { audio: audioBuffer, mimetype: mimetype || 'audio/mp4', ptt: Boolean(ptt) },
        { upload: dinomd.waUploadToServer, jid }
    );

    const p = await prepareWAMessageMedia(
        { sticker: stickerBuffer, isAnimated: detectedAnimated },
        { upload: dinomd.waUploadToServer, jid }
    );

    patchAudioStickerProto(p.constructor);

    p.stickerMessage.audioMessage = audioMessageContent.audioMessage;
    p.stickerMessage.audioMessage.seconds = audioSeconds;
    p.stickerMessage.audioMessage.ptt = Boolean(ptt);
    p.stickerMessage.isAnimated = detectedAnimated;

    if (!isNewsletter && quotedMsg?.key?.id) {
        p.stickerMessage.contextInfo = {
            stanzaId: quotedMsg.key.id,
            participant: quotedMsg.sender || quotedMsg.key.participant || jid,
            quotedMessage: quotedMsg.message
        };
    }

    const messagePayload = isNewsletter
        ? {
            __proto__: p,
            audioStickerMessage: { message: p }
        }
        : {
            ...p,
            audioStickerMessage: { message: p },
            messageContextInfo: { messageSecret: crypto.randomBytes(32) }
        };

    const sentMsg = await dinomd.relayMessage(jid, messagePayload, {});
    const sentId = (typeof sentMsg === 'string') ? sentMsg : sentMsg?.key?.id;

    try {
        const audioStore = getAudioStickerStore(storeRootDir || path.resolve(__dirname, '..'));
        const shaHex = crypto.createHash('sha256').update(stickerBuffer).digest('hex');
        const shaB64 = crypto.createHash('sha256').update(stickerBuffer).digest('base64');
        const pStk = p?.stickerMessage || {};

        const saveKeys = [
            ...(Array.isArray(extraSaveKeys) ? extraSaveKeys : []),
            sentId,
            pStk.directPath,
            pStk.url,
            pStk.fileLength ? String(pStk.fileLength) : null,
            pStk.fileSha256 ? Buffer.from(pStk.fileSha256).toString('hex') : null,
            pStk.fileSha256 ? Buffer.from(pStk.fileSha256).toString('base64') : null,
            pStk.fileEncSha256 ? Buffer.from(pStk.fileEncSha256).toString('hex') : null,
            pStk.fileEncSha256 ? Buffer.from(pStk.fileEncSha256).toString('base64') : null,
            shaHex,
            shaB64
        ].filter(Boolean);

        audioStore.save({
            keys: saveKeys,
            audioBuffer,
            seconds: audioSeconds
        });
    } catch (saveErr) {
        console.warn('[SMUSIK STORE WARN]', saveErr?.message || saveErr);
    }

    return { sentMsg, sentId, isAnimated: detectedAnimated };
}

function extractUserIdentifiers(senderJid, senderPn) {
    const ids = new Set();
    for (const raw of [senderJid, senderPn]) {
        if (!raw || typeof raw !== 'string') continue;
        const clean = raw.split(':')[0].split('@')[0].replace(/[^0-9]/g, '');
        if (clean) ids.add(clean);
        ids.add(raw.split(':')[0]);
    }
    return ids;
}

function getSmusikSessionDir(rootDir) {
    const dir = path.join(rootDir || path.resolve(__dirname, '..'), 'tmp', 'smusik_sessions');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    return dir;
}

function clearSmusikSession({ storeMap, promptMsgId, keepFile = false }) {
    if (!storeMap || !promptMsgId) return;
    const entry = storeMap[promptMsgId];
    if (!entry) return;
    if (entry.timer) {
        try { clearTimeout(entry.timer); } catch (_) {}
    }
    if (!keepFile && entry.mediaPath) {
        try { if (fs.existsSync(entry.mediaPath)) fs.unlinkSync(entry.mediaPath); } catch (_) {}
    }
    delete storeMap[promptMsgId];
}

function createSmusikSession({
    storeMap,
    promptMsgId,
    chatId,
    senderJid,
    senderPn,
    mediaType,
    mediaPath,
    ttlMs = 5 * 60 * 1000
}) {
    if (!storeMap || !promptMsgId) return null;
    clearSmusikSession({ storeMap, promptMsgId });

    const senderIds = [...extractUserIdentifiers(senderJid, senderPn)];
    const timer = setTimeout(() => {
        clearSmusikSession({ storeMap, promptMsgId });
    }, ttlMs);
    if (typeof timer.unref === 'function') timer.unref();

    const entry = {
        promptMsgId,
        chatId,
        senderJid,
        senderPn,
        senderIds,
        mediaType,
        mediaPath,
        createdAt: Date.now(),
        expiresAt: Date.now() + ttlMs,
        timer
    };
    storeMap[promptMsgId] = entry;
    return entry;
}

function findSmusikSessionByReply({ storeMap, chatId, quotedId, senderJid, senderPn }) {
    if (!storeMap || !quotedId) return null;
    const entry = storeMap[quotedId];
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
        clearSmusikSession({ storeMap, promptMsgId: quotedId });
        return null;
    }
    if (entry.chatId && chatId && entry.chatId !== chatId) return null;

    const currentIds = extractUserIdentifiers(senderJid, senderPn);
    const hasMatch = entry.senderIds.some(id => currentIds.has(id));
    if (!hasMatch) return null;
    return entry;
}

module.exports = {
    MAX_SMUSIK_SECONDS,
    parseCropRatio,
    buildFfmpegCropFilter,
    cropAndResizeWebpBuffer,
    isAnimatedWebp,
    buildStickerExifBuffer,
    applyWebpExif,
    probeMediaInfo,
    convertAudioToAac,
    convertImageToStaticStickerWebp,
    convertVideoToAnimatedStickerWebp,
    patchAudioStickerProto,
    sendAudioSticker,
    extractUserIdentifiers,
    getSmusikSessionDir,
    createSmusikSession,
    findSmusikSessionByReply,
    clearSmusikSession
};
