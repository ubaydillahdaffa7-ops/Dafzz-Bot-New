/*
 * Anime Brat Sticker — renderer lokal berbasis FFmpeg.
 * Teks ditempatkan otomatis di area kertas tiap template anime.
 * Tidak memakai API eksternal, Sharp, Jimp, atau native Canvas.
 */
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const config = require('../../settings');

const pluginConfig = {
    name: 'animebrat',
    alias: [],
    category: 'sticker',
    description: 'Membuat sticker anime brat dengan teks otomatis di area kertas',
    usage: '.animebrat <text>',
    example: '.animebrat Hai semua',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 10,
    energi: 1,
    isEnabled: true
};

const ASSET_DIR = path.resolve(__dirname, '../../assets/brat');
const TEMPLATES = [
    { file: 'bratanime.jpeg', paper: { x: .204, y: .476, w: .662, h: .396 } },
    { file: 'bratchika.jpeg', paper: { x: .171, y: .566, w: .611, h: .400 } },
    { file: 'bratkobato.jpeg', paper: { x: .432, y: .397, w: .502, h: .327 } },
    { file: 'bratmenhera.jpeg', paper: { x: .289, y: .025, w: .456, h: .326 } },
    { file: 'bratnezuko.jpeg', paper: { x: .114, y: .395, w: .734, h: .337 } },
    { file: 'bratruromiya.jpeg', paper: { x: .201, y: .520, w: .318, h: .300 } },
    { file: 'bratumaru.jpeg', paper: { x: .166, y: .468, w: .548, h: .350 } }
];

const FONT_URLS = [
    'https://raw.githubusercontent.com/google/fonts/main/ofl/anton/Anton-Regular.ttf',
    'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/anton/Anton-Regular.ttf'
];
const FONT_CACHE = path.join(os.tmpdir(), 'dafzz-smeme-font');
const FONT_FILE = path.join(FONT_CACHE, 'Anton-Regular.ttf');
const MAX_TEXT_LENGTH = 180;
const MAX_IMAGE_BYTES = 12 * 1024 * 1024;

function ffmpegCandidates() {
    const bins = [];
    if (process.env.FFMPEG_BIN) bins.push(process.env.FFMPEG_BIN);
    bins.push('ffmpeg');
    for (const name of ['ffmpeg-static', '@ffmpeg-installer/ffmpeg']) {
        try {
            const mod = require(name);
            const bin = mod.path || mod;
            if (typeof bin === 'string' && bin) bins.push(bin);
        } catch {}
    }
    return [...new Set(bins)];
}

async function findFfmpeg() {
    for (const bin of ffmpegCandidates()) {
        const available = await new Promise(resolve => {
            const proc = spawn(bin, ['-version'], { stdio: 'ignore' });
            proc.once('error', () => resolve(false));
            proc.once('close', code => resolve(code === 0));
        });
        if (available) return bin;
    }
    throw new Error('FFmpeg tidak ditemukan. Pastikan FFmpeg tersedia di Termux.');
}

async function ensureFont() {
    if (fs.existsSync(FONT_FILE) && fs.statSync(FONT_FILE).size > 10000) return FONT_FILE;
    fs.mkdirSync(FONT_CACHE, { recursive: true });
    const failures = [];
    for (const url of FONT_URLS) {
        const temp = FONT_FILE + '.part';
        try {
            const response = await fetch(url, {
                headers: { 'User-Agent': 'DAFZZ-BOT/2.1' },
                signal: AbortSignal.timeout(25000)
            });
            if (!response.ok) throw new Error('HTTP ' + response.status);
            const buffer = Buffer.from(await response.arrayBuffer());
            const signature = buffer.subarray(0, 4);
            const valid = buffer.length > 10000 &&
                (signature.equals(Buffer.from([0, 1, 0, 0])) || signature.toString('ascii') === 'OTTO');
            if (!valid) throw new Error('File font tidak valid');
            fs.writeFileSync(temp, buffer);
            fs.renameSync(temp, FONT_FILE);
            return FONT_FILE;
        } catch (error) {
            failures.push(error.message);
            try { fs.unlinkSync(temp); } catch {}
        }
    }
    throw new Error('Font Anton belum dapat diunduh: ' + failures.join(' / '));
}

function wrapText(value, maxChars) {
    const words = String(value || '').toLocaleUpperCase('id-ID').trim().split(/\s+/).filter(Boolean);
    const lines = [];
    let line = '';
    for (const word of words) {
        if (word.length > maxChars) {
            if (line) { lines.push(line); line = ''; }
            for (let i = 0; i < word.length; i += maxChars) lines.push(word.slice(i, i + maxChars));
            continue;
        }
        const candidate = line ? line + ' ' + word : word;
        if (candidate.length > maxChars && line) {
            lines.push(line);
            line = word;
        } else {
            line = candidate;
        }
    }
    if (line) lines.push(line);
    return lines;
}

function escapeFilterPath(value) {
    return value.replace(/\\/g, '\\\\').replace(/:/g, '\\:')
        .replace(/'/g, "\\'").replace(/,/g, '\\,')
        .replace(/\[/g, '\\[').replace(/\]/g, '\\]');
}

async function probeDimensions(bin, inputPath) {
    const output = await new Promise((resolve, reject) => {
        const proc = spawn(bin, ['-hide_banner', '-i', inputPath], { stdio: ['ignore', 'ignore', 'pipe'] });
        let stderr = '';
        proc.stderr.on('data', chunk => { stderr += chunk.toString(); });
        proc.once('error', reject);
        proc.once('close', () => resolve(stderr));
    });
    const match = output.match(/,\s*(\d{2,5})x(\d{2,5})(?:[\s,\[]|$)/);
    if (!match) throw new Error('Resolusi template Anime Brat tidak dapat dibaca.');
    const width = Number(match[1]);
    const height = Number(match[2]);
    if (width > 4096 || height > 4096) throw new Error('Resolusi template maksimal 4096 × 4096.');
    return { width, height };
}

function runFfmpeg(bin, args) {
    return new Promise((resolve, reject) => {
        const proc = spawn(bin, args, { stdio: ['ignore', 'ignore', 'pipe'] });
        let stderr = '';
        proc.stderr.on('data', chunk => { stderr = (stderr + chunk.toString()).slice(-1800); });
        proc.once('error', reject);
        proc.once('close', code => {
            if (code === 0) resolve();
            else reject(new Error('FFmpeg gagal merender Anime Brat: ' + stderr.trim().slice(-900)));
        });
    });
}

async function renderAnimeBrat(template, value) {
    const bin = await findFfmpeg();
    const font = await ensureFont();
    const inputPath = path.join(ASSET_DIR, template.file);
    if (!fs.existsSync(inputPath)) throw new Error('Template ' + template.file + ' tidak ditemukan.');

    const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dafzz-animebrat-'));
    const outputPath = path.join(workDir, 'animebrat.png');
    const textPath = path.join(workDir, 'caption.txt');

    try {
        const { width, height } = await probeDimensions(bin, inputPath);
        const paper = {
            x: Math.round(template.paper.x * width),
            y: Math.round(template.paper.y * height),
            w: Math.round(template.paper.w * width),
            h: Math.round(template.paper.h * height)
        };

        // Batas area tulisan dibuat lebih kecil dari kertas agar tidak menyentuh tepi.
        const paddingX = Math.max(8, Math.round(paper.w * 0.075));
        const paddingY = Math.max(6, Math.round(paper.h * 0.09));
        const usableW = Math.max(1, paper.w - paddingX * 2);
        const usableH = Math.max(1, paper.h - paddingY * 2);

        let fontSize = Math.max(14, Math.min(160, Math.round(Math.min(usableW * 0.28, usableH * 0.52))));
        let lines = [];
        let lineHeight = 0;
        for (; fontSize >= 10; fontSize -= 2) {
            const maxChars = Math.max(3, Math.floor((usableW * 0.90) / (fontSize * 0.59)));
            lines = wrapText(value, maxChars);
            lineHeight = Math.ceil(fontSize * 1.18);
            const estimatedWidth = Math.max(...lines.map(line => line.length * fontSize * 0.59), 0);
            const totalHeight = lines.length * lineHeight;
            if (lines.length <= 6 && estimatedWidth <= usableW && totalHeight <= usableH) break;
        }
        if (fontSize < 14 || !lines.length) {
            throw new Error('Teks terlalu panjang untuk area kertas template ini. Coba kalimat lebih singkat.');
        }

        fs.writeFileSync(textPath, lines.join('\n'), 'utf8');
        const stroke = Math.max(3, Math.round(fontSize * 0.09));
        const lineSpacing = Math.max(0, Math.round(fontSize * 0.06));
        const drawText = [
            'fontfile=' + escapeFilterPath(font),
            'textfile=' + escapeFilterPath(textPath),
            'fontcolor=white',
            'bordercolor=black',
            'borderw=' + stroke,
            'fontsize=' + fontSize,
            'line_spacing=' + lineSpacing,
            'text_align=center',
            'expansion=none',
            'fix_bounds=1',
            'x=' + (paper.x + paddingX) + '+(' + usableW + '-text_w)/2',
            'y=' + (paper.y + paddingY) + '+(' + usableH + '-text_h)/2'
        ].join(':');

        await runFfmpeg(bin, [
            '-hide_banner', '-loglevel', 'error', '-y',
            '-i', inputPath,
            '-frames:v', '1',
            '-vf', 'drawtext=' + drawText,
            '-map_metadata', '-1',
            outputPath
        ]);

        const result = fs.readFileSync(outputPath);
        if (result.length < 100 || result[0] !== 0x89 || result.toString('ascii', 1, 4) !== 'PNG') {
            throw new Error('Renderer tidak menghasilkan PNG Anime Brat yang valid.');
        }
        return result;
    } finally {
        fs.rmSync(workDir, { recursive: true, force: true });
    }
}

async function handler(m, { sock }) {
    const value = (m.args || []).join(' ').trim();
    if (!value) {
        return m.reply(
            `▣ *ʙʀᴀᴛ ᴀɴɪᴍᴇ sᴛɪᴄᴋᴇʀ*\n\n` +
            `> Masukkan teks yang ingin ditampilkan di kertas.\n\n` +
            `\`Contoh: ${m.prefix}animebrat Hai semua\``
        );
    }
    if (value.length > MAX_TEXT_LENGTH) {
        return m.reply('Teks terlalu panjang. Maksimal 180 karakter agar tetap muat di area kertas.');
    }

    await m.react('⏳');
    try {
        const available = TEMPLATES.filter(item => fs.existsSync(path.join(ASSET_DIR, item.file)));
        if (!available.length) throw new Error('Aset Anime Brat tidak ditemukan di legacy/assets/brat.');

        const selected = available[Math.floor(Math.random() * available.length)];
        const imageBuffer = await renderAnimeBrat(selected, value);
        if (typeof sock.sendImageAsSticker !== 'function') {
            throw new Error('Fungsi konversi sticker DAFZZ tidak tersedia pada koneksi ini.');
        }

        await sock.sendImageAsSticker(m.chat, imageBuffer, m, {
            packname: config.sticker?.packname || config.packname || 'DAFZZ BOT',
            author: config.sticker?.author || config.author || 'DAFZZ BOT'
        });
        await m.react('✓');
    } catch (error) {
        console.error('[animebrat] Gagal membuat sticker:', error?.stack || error);
        await m.react('✕').catch(() => {});
        return m.reply('✕ *Gagal membuat Anime Brat Sticker*\n\n> ' + String(error.message || error).slice(0, 220));
    }
}

module.exports = { config: pluginConfig, handler };
