/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

class AudioStickerStore {
    constructor(baseDir) {
        this.dir = path.join(baseDir, 'data', 'audio_stickers');
        this.indexPath = path.join(this.dir, 'index.json');
        this.memCache = new Map();
        this.maxFiles = 200;
        this.init();
    }

    init() {
        try {
            if (!fs.existsSync(this.dir)) {
                fs.mkdirSync(this.dir, { recursive: true });
            }
            if (!fs.existsSync(this.indexPath)) {
                fs.writeFileSync(this.indexPath, JSON.stringify({ index: {}, list: [] }, null, 2));
            }
        } catch (e) {
            console.error('[AudioStickerStore init error]', e);
        }
    }

    _loadIndex() {
        try {
            if (fs.existsSync(this.indexPath)) {
                return JSON.parse(fs.readFileSync(this.indexPath, 'utf-8'));
            }
        } catch (_) {}
        return { index: {}, list: [] };
    }

    _saveIndex(data) {
        try {
            fs.writeFileSync(this.indexPath, JSON.stringify(data, null, 2));
        } catch (e) {
            console.error('[AudioStickerStore saveIndex error]', e);
        }
    }

    save({ keys = [], audioBuffer, seconds = 15 }) {
        if (!audioBuffer || !Buffer.isBuffer(audioBuffer) || audioBuffer.length === 0) return null;

        const id = 'astk_' + Date.now() + '_' + crypto.randomBytes(4).toString('hex');
        const filename = `${id}.m4a`;
        const filePath = path.join(this.dir, filename);

        try {
            fs.writeFileSync(filePath, audioBuffer);
        } catch (e) {
            console.error('[AudioStickerStore write error]', e);
            return null;
        }

        const secVal = Number(seconds) || 15;
        const record = {
            id,
            filename,
            seconds: secVal,
            size: audioBuffer.length,
            time: Date.now()
        };

        this.memCache.set(id, { audioBuffer, seconds: secVal });

        const indexData = this._loadIndex();
        indexData.list = indexData.list || [];
        indexData.index = indexData.index || {};

        indexData.list.push(record);

        for (const k of keys) {
            if (!k) continue;
            const strKey = String(k).trim();
            if (!strKey) continue;
            indexData.index[strKey] = id;
            this.memCache.set(strKey, { audioBuffer, seconds: secVal });
        }

        if (indexData.list.length > this.maxFiles) {
            const toRemove = indexData.list.splice(0, indexData.list.length - this.maxFiles);
            for (const rem of toRemove) {
                try {
                    const remPath = path.join(this.dir, rem.filename);
                    if (fs.existsSync(remPath)) fs.unlinkSync(remPath);
                    this.memCache.delete(rem.id);
                } catch (_) {}
            }
            const activeIds = new Set(indexData.list.map(r => r.id));
            for (const [k, v] of Object.entries(indexData.index)) {
                if (!activeIds.has(v)) {
                    delete indexData.index[k];
                    this.memCache.delete(k);
                }
            }
        }

        this._saveIndex(indexData);
        return id;
    }

    get(keys = []) {
        for (const k of keys) {
            if (!k) continue;
            const strKey = String(k).trim();
            if (!strKey) continue;

            if (this.memCache.has(strKey)) {
                const item = this.memCache.get(strKey);
                if (item?.audioBuffer && item.audioBuffer.length > 0) {
                    return item;
                }
            }

            const indexData = this._loadIndex();
            const id = indexData.index?.[strKey];
            if (id) {
                const rec = indexData.list?.find(r => r.id === id);
                if (rec) {
                    const filePath = path.join(this.dir, rec.filename);
                    if (fs.existsSync(filePath)) {
                        try {
                            const buf = fs.readFileSync(filePath);
                            const res = { audioBuffer: buf, seconds: rec.seconds || 15 };
                            this.memCache.set(strKey, res);
                            this.memCache.set(id, res);
                            return res;
                        } catch (_) {}
                    }
                }
            }
        }
        return null;
    }
}

let instance = null;
module.exports = function getAudioStickerStore(baseDir = __dirname + '/..') {
    if (!instance) {
        instance = new AudioStickerStore(baseDir);
    }
    return instance;
};
module.exports.AudioStickerStore = AudioStickerStore;
