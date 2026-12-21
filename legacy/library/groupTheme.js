/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const axios = require('axios');
const pb = require('protobufjs/minimal.js');
const baileys = require('@whiskeysockets/baileys');

const Writer = pb.Writer || pb.default?.Writer;
const proto = baileys.proto || baileys.WAProto || baileys.default?.proto;

const COLOR_PRESETS = {
    pink: 'ff69b4',
    biru: '1e90ff',
    ungu: '9b59b6',
    hitam: '121212',
    hijau: '2ecc71',
    merah: 'e74c3c',
    kuning: 'f1c40f',
    oren: 'e67e22',
    orange: 'e67e22',
    putih: 'f5f6fa',
    cyan: '00ffff',
    abu: '7f8c8d',
    coklat: '795548',
    navy: '001f3f',
    gold: 'ffd700'
};

const normId = (jid) => String(jid || '').split('@')[0].split(':')[0];

const logTheme = (msg, extra = null) => {
    try {
        const time = new Date().toISOString();
        const line = `[${time}] ${msg} ${extra ? JSON.stringify(extra) : ''}\n`;
        fs.appendFileSync('/tmp/group_theme_debug.log', line);
    } catch (_) {}
};

const findImageMedia = (obj, depth = 0, hintType = '') => {
    if (!obj || typeof obj !== 'object' || depth > 8) return null;

    if (obj.imageMessage) return findImageMedia(obj.imageMessage, depth + 1, 'image');
    if (obj.documentMessage && /^image\//i.test(obj.documentMessage.mimetype || '')) {
        return findImageMedia(obj.documentMessage, depth + 1, 'document');
    }
    if (obj.viewOnceMessage?.message) return findImageMedia(obj.viewOnceMessage.message, depth + 1, hintType);
    if (obj.viewOnceMessageV2?.message) return findImageMedia(obj.viewOnceMessageV2.message, depth + 1, hintType);
    if (obj.viewOnceMessageV2Extension?.message) {
        return findImageMedia(obj.viewOnceMessageV2Extension.message, depth + 1, hintType);
    }
    if (obj.ephemeralMessage?.message) return findImageMedia(obj.ephemeralMessage.message, depth + 1, hintType);
    if (obj.documentWithCaptionMessage?.message) {
        return findImageMedia(obj.documentWithCaptionMessage.message, depth + 1, 'document');
    }
    if (obj.editedMessage?.message) return findImageMedia(obj.editedMessage.message, depth + 1, hintType);

    if (obj.msg && typeof obj.msg === 'object') {
        const mtype = String(obj.mtype || '');
        const nextHint = /image/i.test(mtype) ? 'image' : (/document/i.test(mtype) ? 'document' : hintType);
        const found = findImageMedia(obj.msg, depth + 1, nextHint);
        if (found) return found;
    }

    if (obj.message && typeof obj.message === 'object') {
        const found = findImageMedia(obj.message, depth + 1, hintType);
        if (found) return found;
    }

    if (obj.fakeObj?.message && typeof obj.fakeObj.message === 'object') {
        const found = findImageMedia(obj.fakeObj.message, depth + 1, hintType);
        if (found) return found;
    }

    if (obj.mediaKey && (obj.directPath || obj.url)) {
        const mime = String(obj.mimetype || '');
        if (hintType === 'image' || /^image\//i.test(mime)) {
            const dlType = hintType || (mime && !/^image\/(jpeg|jpg|png|webp)$/i.test(mime) ? 'document' : 'image');
            return { media: obj, dlType };
        }
    }

    return null;
};

const extractMediaTarget = (m) => {
    if (m?.quoted) {
        const foundQuoted = findImageMedia(m.quoted);
        if (foundQuoted) return { holder: m.quoted, ...foundQuoted };
    }
    const foundSelf = findImageMedia(m);
    if (foundSelf) return { holder: m, ...foundSelf };
    return null;
};

const getMediaBuffer = async (sock, m, target) => {
    logTheme('getMediaBuffer started', { hasTarget: !!target, hasQuoted: !!m?.quoted });

    if (Buffer.isBuffer(target) && target.length) return target;

    if (typeof target?.holder?.download === 'function') {
        try {
            const buf = await target.holder.download();
            if (Buffer.isBuffer(buf) && buf.length) {
                logTheme('downloaded via target.holder.download()', { bytes: buf.length });
                return buf;
            }
        } catch (_) {}
    }

    if (typeof m?.quoted?.download === 'function') {
        try {
            const buf = await m.quoted.download();
            if (Buffer.isBuffer(buf) && buf.length) {
                logTheme('downloaded via m.quoted.download()', { bytes: buf.length });
                return buf;
            }
        } catch (_) {}
    }

    if (typeof m?.download === 'function') {
        try {
            const buf = await m.download();
            if (Buffer.isBuffer(buf) && buf.length) {
                logTheme('downloaded via m.download()', { bytes: buf.length });
                return buf;
            }
        } catch (_) {}
    }

    const candidate = target?.holder || m?.quoted || m;
    if (typeof sock?.downloadMediaMessage === 'function' && candidate) {
        try {
            const buf = await sock.downloadMediaMessage(candidate);
            if (Buffer.isBuffer(buf) && buf.length) {
                logTheme('downloaded via sock.downloadMediaMessage()', { bytes: buf.length });
                return buf;
            }
        } catch (_) {}
    }

    if (typeof sock?.downloadAndSaveMediaMessage === 'function' && candidate) {
        try {
            const filePath = await sock.downloadAndSaveMediaMessage(candidate);
            if (filePath && fs.existsSync(filePath)) {
                const buf = fs.readFileSync(filePath);
                try { fs.unlinkSync(filePath); } catch (_) {}
                if (Buffer.isBuffer(buf) && buf.length) {
                    logTheme('downloaded via sock.downloadAndSaveMediaMessage()', { bytes: buf.length });
                    return buf;
                }
            }
        } catch (_) {}
    }

    if (target?.media) {
        try {
            const stream = await baileys.downloadContentFromMessage(target.media, target.dlType || 'image');
            const chunks = [];
            for await (const chunk of stream) chunks.push(chunk);
            const buf = Buffer.concat(chunks);
            if (Buffer.isBuffer(buf) && buf.length) {
                logTheme('downloaded via baileys.downloadContentFromMessage()', { bytes: buf.length });
                return buf;
            }
        } catch (_) {}
    }

    throw new Error('Gagal mengunduh file gambar. Pastikan Anda me-reply gambar yang valid.');
};

const fetchUrlBuffer = async (url) => {
    const res = await axios.get(url, {
        responseType: 'arraybuffer',
        timeout: 30000,
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
        }
    });
    const ctype = String(res.headers['content-type'] || '');
    if (!/^image\//i.test(ctype) && !/\.(jpe?g|png|webp)$/i.test(url)) {
        throw new Error('URL bukan file gambar yang valid');
    }
    return Buffer.from(res.data);
};

const ensureJpeg = async (imgBuf) => {
    try {
        const sharp = require('sharp');
        const converted = await sharp(imgBuf)
            .flatten({ background: '#ffffff' })
            .toFormat('jpeg', { quality: 90 })
            .toBuffer();
        logTheme('Image converted to JPEG via sharp', { original: imgBuf.length, jpeg: converted.length });
        return converted;
    } catch (e) {
        logTheme('sharp JPEG conversion skipped/failed, using raw buffer', { err: e.message });
        return imgBuf;
    }
};

const encryptChatWallpaper = (imgBuf) => {
    const mediaKey = crypto.randomBytes(32);
    const expanded = Buffer.from(
        crypto.hkdfSync('sha256', mediaKey, Buffer.alloc(32), Buffer.from('WhatsApp Chat Wallpaper Keys'), 112)
    );
    const iv = expanded.subarray(0, 16);
    const cipherKey = expanded.subarray(16, 48);
    const macKey = expanded.subarray(48, 80);

    const cipher = crypto.createCipheriv('aes-256-cbc', cipherKey, iv);
    const enc = Buffer.concat([cipher.update(imgBuf), cipher.final()]);
    const mac = crypto.createHmac('sha256', macKey).update(Buffer.concat([iv, enc])).digest().subarray(0, 10);
    const encFile = Buffer.concat([enc, mac]);

    return {
        encFile,
        mediaKey,
        fileSha256: crypto.createHash('sha256').update(imgBuf).digest(),
        fileEncSha256: crypto.createHash('sha256').update(encFile).digest()
    };
};

const uploadDirectWallpaperMms = async (sock, encFile, fileEncSha256) => {
    try {
        const mediaConn =
            (await sock.refreshMediaConn?.(false).catch(() => null)) ||
            (await sock.refreshMediaConn?.(true).catch(() => null));
        const auth = mediaConn?.auth;
        const hosts = mediaConn?.hosts?.length ? mediaConn.hosts : [{ hostname: 'mmg.whatsapp.net' }];
        if (!auth) return null;

        const token = (typeof baileys.encodeBase64EncodedStringForUpload === 'function')
            ? baileys.encodeBase64EncodedStringForUpload(fileEncSha256.toString('base64'))
            : fileEncSha256.toString('base64url');

        for (const h of hosts) {
            const host = h.hostname || h;
            const url = `https://${host}/mms/chat-wallpaper-image/${encodeURIComponent(token)}?auth=${encodeURIComponent(auth)}&token=${encodeURIComponent(token)}`;
            try {
                const res = await axios.post(url, encFile, {
                    headers: {
                        'Content-Type': 'application/octet-stream',
                        Origin: 'https://web.whatsapp.com'
                    },
                    timeout: 30000,
                    maxBodyLength: Infinity,
                    maxContentLength: Infinity
                });
                const directPath = res?.data?.direct_path || res?.data?.directPath;
                if (directPath) {
                    logTheme('Direct MMS upload succeeded', { host, directPath });
                    return directPath;
                }
            } catch (err) {
                logTheme('Direct MMS attempt failed', { host, err: err.message });
            }
        }
    } catch (e) {
        logTheme('uploadDirectWallpaperMms caught error', { err: e.message });
    }
    return null;
};

const uploadWallpaper = async (sock, imgBuf) => {
    const jpegBuf = await ensureJpeg(imgBuf);

    logTheme('Encrypting wallpaper image with WhatsApp Chat Wallpaper Keys');
    const { encFile, mediaKey, fileSha256, fileEncSha256 } = encryptChatWallpaper(jpegBuf);

    logTheme('Attempting direct MMS chat-wallpaper-image upload');
    const directMmsPath = await uploadDirectWallpaperMms(sock, encFile, fileEncSha256);
    if (directMmsPath) {
        logTheme('Direct MMS wallpaper upload succeeded', { directPath: directMmsPath });
        return {
            directPath: directMmsPath,
            mediaKey,
            fileEncSha256,
            fileSha256
        };
    }

    logTheme('Direct MMS failed, trying waUploadToServer fallback');
    const tmpFile = path.join(os.tmpdir(), `wp_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.enc`);
    try {
        fs.writeFileSync(tmpFile, encFile);
        if (typeof sock.waUploadToServer === 'function') {
            const up = await sock.waUploadToServer(tmpFile, {
                fileEncSha256B64: fileEncSha256.toString('base64'),
                mediaType: 'image'
            });

            if (up?.directPath) {
                logTheme('waUploadToServer fallback succeeded', { directPath: up.directPath });
                return {
                    directPath: up.directPath,
                    mediaKey,
                    fileEncSha256,
                    fileSha256
                };
            }
        }
    } catch (err) {
        logTheme('waUploadToServer fallback error', { err: err.message });
    } finally {
        if (fs.existsSync(tmpFile)) {
            try { fs.unlinkSync(tmpFile); } catch (_) {}
        }
    }

    throw new Error('Gagal mengunggah wallpaper ke server CDN WhatsApp.');
};

const encodeChatThemePayload = (themeObj) => {
    const ChatThemeSetting = proto?.Message?.ChatThemeSetting;
    if (ChatThemeSetting?.encode && typeof ChatThemeSetting.create === 'function') {
        try {
            return ChatThemeSetting.encode(ChatThemeSetting.create(themeObj)).finish();
        } catch (_) {}
    }

    const w = Writer.create().uint32(8).int64(themeObj.settingTimestampMs || Date.now());
    if (themeObj.clearTheme) {
        w.uint32(16).bool(true);
    } else if (themeObj.solidColor) {
        const { backgroundLightArgb, backgroundDarkArgb, isDoodleEnabled = true } = themeObj.solidColor;
        w.uint32(90)
            .fork()
            .uint32(13).fixed32(backgroundLightArgb)
            .uint32(21).fixed32(backgroundDarkArgb)
            .uint32(24).bool(isDoodleEnabled)
            .ldelim();
    } else if (themeObj.customImage) {
        const { directPath, mediaKey, fileEncSha256, fileSha256, dimLevel = 0 } = themeObj.customImage;
        const wImg = w.uint32(106).fork()
            .uint32(10).string(directPath)
            .uint32(18).bytes(Buffer.isBuffer(mediaKey) ? mediaKey : Buffer.from(mediaKey))
            .uint32(26).bytes(Buffer.isBuffer(fileEncSha256) ? fileEncSha256 : Buffer.from(fileEncSha256))
            .uint32(34).bytes(Buffer.isBuffer(fileSha256) ? fileSha256 : Buffer.from(fileSha256));

        if (typeof dimLevel === 'number' && dimLevel > 0) {
            wImg.uint32(45).float(dimLevel);
        }
        wImg.ldelim();
    }
    return w.finish();
};

const applyGroupTheme = async (sock, m, opts = {}) => {
    const { isReset = false, query = '' } = opts;
    const chatJid = m.chat || m.key?.remoteJid;

    if (!chatJid || !chatJid.endsWith('@g.us')) {
        throw new Error('Perintah ini hanya bisa digunakan di dalam grup!');
    }

    let meta = (m.metadata && Array.isArray(m.metadata.participants)) ? m.metadata : null;
    if (!meta && typeof sock.groupMetadata === 'function') {
        meta = await sock.groupMetadata(chatJid).catch(() => null);
    }
    if (!meta) throw new Error('Gagal mengambil metadata grup.');

    const q = (query || '').trim();
    const mediaTarget = extractMediaTarget(m);
    const urlMatch = q.match(/^(https?:\/\/\S+)$/i);

    logTheme('applyGroupTheme called', { chatJid, isReset, query: q, hasMediaTarget: !!mediaTarget, isUrl: !!urlMatch });

    const themePayload = { settingTimestampMs: Date.now() };
    let modeLabel = '';

    if (isReset || /^(reset|hapus|clear|default)$/i.test(q)) {
        themePayload.clearTheme = true;
        modeLabel = 'Reset ke tema default/bawaan';
    } else {
        const presetHex = COLOR_PRESETS[q.toLowerCase()];
        const hexInput = presetHex || (/^#?[0-9a-f]{6}$/i.test(q) ? q.replace('#', '') : null);

        if (hexInput) {
            const cor = (0xff000000 | parseInt(hexInput, 16)) >>> 0;
            themePayload.solidColor = {
                backgroundLightArgb: cor,
                backgroundDarkArgb: cor,
                isDoodleEnabled: true
            };
            modeLabel = `Warna #${hexInput.toUpperCase()}${presetHex ? ` (${q.toLowerCase()})` : ''}`;
        } else if (mediaTarget || urlMatch || m.quoted || m.message?.imageMessage) {
            const imgBuf = urlMatch
                ? await fetchUrlBuffer(urlMatch[1])
                : await getMediaBuffer(sock, m, mediaTarget);

            if (!Buffer.isBuffer(imgBuf) || !imgBuf.length) {
                throw new Error('File gambar kosong atau gagal diunduh.');
            }

            const up = await uploadWallpaper(sock, imgBuf);
            themePayload.customImage = {
                directPath: up.directPath,
                mediaKey: up.mediaKey,
                fileEncSha256: up.fileEncSha256,
                fileSha256: up.fileSha256,
                dimLevel: 0
            };
            modeLabel = 'Wallpaper Foto (HD)';
        } else {
            return {
                showGuide: true
            };
        }
    }

    const themeBytes = encodeChatThemePayload(themePayload);
    const msg = Writer.create()
        .uint32(98)
        .fork()
        .uint32(16)
        .int32(34)
        .uint32(242)
        .bytes(themeBytes)
        .ldelim()
        .finish();

    const isLid = meta.addressingMode === 'lid';
    const me = sock.authState?.creds?.me || sock.user || {};
    const meId = isLid && me.lid ? me.lid : (me.id || sock.user?.id);

    const paddedMsg = (typeof baileys.writeRandomPadMax16 === 'function')
        ? baileys.writeRandomPadMax16(msg)
        : msg;

    if (!sock.signalRepository?.encryptGroupMessage) {
        throw new Error('signalRepository.encryptGroupMessage tidak tersedia pada instance socket.');
    }

    logTheme('Encrypting group message via Signal...');
    const { ciphertext, senderKeyDistributionMessage } = await sock.signalRepository.encryptGroupMessage({
        group: chatJid,
        data: paddedMsg,
        meId
    });

    const participantsList = (Array.isArray(meta.participants) ? meta.participants : [])
        .map(p => p.id || p.jid)
        .filter(Boolean);

    let devices = [];
    if (typeof sock.getUSyncDevices === 'function') {
        try {
            devices = await sock.getUSyncDevices(participantsList, true, false);
        } catch (e) {
            logTheme('getUSyncDevices error, fallback to participant list', { err: e.message });
            devices = [];
        }
    }

    if (!devices || !devices.length) {
        devices = participantsList.map(p => {
            const decoded = (typeof baileys.jidDecode === 'function') ? baileys.jidDecode(p) : null;
            return { user: decoded?.user || String(p).split('@')[0], device: 0 };
        });
    }

    const senderKeyJids = [];
    for (const { user, device } of devices) {
        if (!user) continue;
        const targetJid = (typeof baileys.jidEncode === 'function')
            ? baileys.jidEncode(user, isLid ? 'lid' : 's.whatsapp.net', device)
            : `${user}@${isLid ? 'lid' : 's.whatsapp.net'}`;
        senderKeyJids.push(targetJid);
    }

    let participantsNodes = [];
    let shouldIncludeDeviceIdentity = false;

    if (senderKeyDistributionMessage && senderKeyJids.length && typeof sock.createParticipantNodes === 'function') {
        try {
            const senderKeyMsg = {
                senderKeyDistributionMessage: {
                    axolotlSenderKeyDistributionMessage: senderKeyDistributionMessage,
                    groupId: chatJid
                }
            };

            if (typeof sock.assertSessions === 'function') {
                await sock.assertSessions(senderKeyJids, false).catch(() => {});
            }

            const res = await sock.createParticipantNodes(
                senderKeyJids,
                senderKeyMsg,
                { mediatype: 'chat_theme' }
            );

            if (res?.nodes?.length) {
                participantsNodes = res.nodes;
                shouldIncludeDeviceIdentity = Boolean(res.shouldIncludeDeviceIdentity);
                logTheme('Created participant nodes for SKDM', { count: participantsNodes.length });
            }
        } catch (skErr) {
            logTheme('Failed to create participant nodes for SKDM', { err: skErr.message });
        }
    }

    const binaryNodeContent = [];
    if (participantsNodes.length) {
        binaryNodeContent.push({
            tag: 'participants',
            attrs: {},
            content: participantsNodes
        });
    }

    binaryNodeContent.push({
        tag: 'enc',
        attrs: {
            v: '2',
            type: 'skmsg',
            mediatype: 'chat_theme',
            'decrypt-fail': 'hide'
        },
        content: ciphertext
    });

    if (shouldIncludeDeviceIdentity && typeof baileys.encodeSignedDeviceIdentity === 'function' && sock.authState?.creds?.account) {
        binaryNodeContent.push({
            tag: 'device-identity',
            attrs: {},
            content: baileys.encodeSignedDeviceIdentity(sock.authState.creds.account, true)
        });
    }

    const genMsgId = (typeof baileys.generateMessageIDV2 === 'function' && me.id)
        ? baileys.generateMessageIDV2(me.id)
        : ((typeof baileys.generateMessageID === 'function') ? baileys.generateMessageID() : crypto.randomBytes(16).toString('hex').toUpperCase());

    const messageAttrs = {
        id: genMsgId,
        to: chatJid,
        type: 'media'
    };
    if (meta.addressingMode) {
        messageAttrs.addressing_mode = meta.addressingMode;
    }

    logTheme('Sending chat_theme message node to WhatsApp server...', {
        hasParticipants: participantsNodes.length > 0,
        addressingMode: meta.addressingMode || 'pn'
    });

    await sock.sendNode({
        tag: 'message',
        attrs: messageAttrs,
        content: binaryNodeContent
    });

    logTheme('Chat theme message node sent successfully!', { mode: modeLabel });

    return {
        success: true,
        isReset: Boolean(themePayload.clearTheme),
        mode: modeLabel,
        groupName: meta.subject || 'Grup'
    };
};

module.exports = {
    COLOR_PRESETS,
    findImageMedia,
    extractMediaTarget,
    getMediaBuffer,
    fetchUrlBuffer,
    ensureJpeg,
    encryptChatWallpaper,
    uploadDirectWallpaperMms,
    uploadWallpaper,
    encodeChatThemePayload,
    applyGroupTheme
};
