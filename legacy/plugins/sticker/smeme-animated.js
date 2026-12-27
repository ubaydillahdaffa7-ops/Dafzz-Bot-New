/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
 * Renderer lokal terinspirasi gaya meme klasik OpenMemer.
 * Tidak memakai API berbayar, uploader eksternal, Sharp, atau Canvas.
-_-_-_-_-_-_( Jangan hapus Credit )_-_-_-_-_-_-
*/
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const config = require('../../settings');
const { downloadMediaMessage, getContentType } = require('@whiskeysockets/baileys');
const { sniff } = require('../../lib/uploader');

const FONT_URLS = [
  'https://raw.githubusercontent.com/google/fonts/main/ofl/anton/Anton-Regular.ttf',
  'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/anton/Anton-Regular.ttf'
];
const FONT_CACHE = path.join(os.tmpdir(), 'dafzz-smeme-font');
const FONT_FILE = path.join(FONT_CACHE, 'Anton-Regular.ttf');
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_CAPTION_BYTES = 180;

const pluginConfig = {
  name: 'smeme',
  alias: ['smeme-animated'],
  category: 'sticker',
  description: 'Buat stiker meme dari foto atau stiker dengan renderer lokal',
  usage: '.smeme <teks_atas>|<teks_bawah> (reply/kirim foto atau stiker)',
  example: '.smeme atas|bawah (sambil balas foto/stiker)',
  cooldown: 5,
  energi: 2,
};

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
    const ok = await new Promise(resolve => {
      const proc = spawn(bin, ['-version'], { stdio: 'ignore' });
      proc.once('error', () => resolve(false));
      proc.once('close', code => resolve(code === 0));
    });
    if (ok) return bin;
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

function wrapCaption(value, maxChars) {
  const words = String(value || '').toLocaleUpperCase('id-ID').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    if (word.length > maxChars) {
      if (line) { lines.push(line); line = ''; }
      for (let i = 0; i < word.length; i += maxChars) lines.push(word.slice(i, i + maxChars));
      continue;
    }
    const next = line ? line + ' ' + word : word;
    if (next.length > maxChars && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

function escapeFilterPath(value) {
  return value.replace(/\\/g, '\\\\').replace(/:/g, '\\:').replace(/'/g, "\\'").replace(/,/g, '\\,').replace(/\[/g, '\\[').replace(/\]/g, '\\]');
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
  if (!match) throw new Error('Resolusi foto tidak dapat dibaca FFmpeg.');
  const width = Number(match[1]);
  const height = Number(match[2]);
  if (width > 4096 || height > 4096) throw new Error('Resolusi foto maksimal 4096 × 4096.');
  return { width, height };
}

function runFfmpeg(bin, args) {
  return new Promise((resolve, reject) => {
    const proc = spawn(bin, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    proc.stderr.on('data', chunk => {
      stderr = (stderr + chunk.toString()).slice(-1800);
    });
    proc.once('error', reject);
    proc.once('close', code => {
      if (code === 0) resolve();
      else reject(new Error('FFmpeg gagal merender meme: ' + stderr.trim().slice(-900)));
    });
  });
}

async function renderMeme(imageBuffer, top, bottom) {
  const bin = await findFfmpeg();
  const font = await ensureFont();
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dafzz-smeme-'));
  const inputPath = path.join(workDir, 'input.img');
  const outputPath = path.join(workDir, 'meme.png');
  const topPath = path.join(workDir, 'top.txt');
  const bottomPath = path.join(workDir, 'bottom.txt');

  try {
    fs.writeFileSync(inputPath, imageBuffer);
    const { width, height } = await probeDimensions(bin, inputPath);

    // Meniru layout Impact klasik: teks kapital, putih, outline hitam,
    // rata tengah, dengan batas lebar agar tidak keluar dari foto.
    let fontSize = Math.max(22, Math.min(160, Math.round(width * 0.12)));
    let topLines = [];
    let bottomLines = [];
    let maxChars = 0;
    for (; fontSize >= 14; fontSize -= 2) {
      maxChars = Math.max(8, Math.floor((width * 0.9) / (fontSize * 0.59)));
      topLines = wrapCaption(top, maxChars);
      bottomLines = wrapCaption(bottom, maxChars);
      const topHeight = topLines.length * fontSize * 1.18;
      const bottomHeight = bottomLines.length * fontSize * 1.18;
      const verticalLimit = height * 0.29;
      if (topLines.length <= 4 && bottomLines.length <= 4 &&
          topHeight <= verticalLimit && bottomHeight <= verticalLimit) break;
    }
    if (fontSize < 14) throw new Error('Teks terlalu panjang untuk ukuran gambar ini.');
    fs.writeFileSync(topPath, topLines.join('\n'), 'utf8');
    fs.writeFileSync(bottomPath, bottomLines.join('\n'), 'utf8');

    const stroke = Math.max(3, Math.round(fontSize * 0.09));
    const margin = Math.max(10, Math.round(fontSize * 0.25));
    const lineSpacing = Math.max(0, Math.round(fontSize * 0.06));
    const common = [
      'fontfile=' + escapeFilterPath(font),
      'fontcolor=white',
      'bordercolor=black',
      'borderw=' + stroke,
      'fontsize=' + fontSize,
      'line_spacing=' + lineSpacing,
      'text_align=center',
      'expansion=none',
      'fix_bounds=1'
    ].join(':');
    const filters = [];
    if (topLines.length) {
      filters.push(
        'drawtext=' + common +
        ':textfile=' + escapeFilterPath(topPath) +
        ':x=(w-text_w)/2:y=' + margin
      );
    }
    if (bottomLines.length) {
      filters.push(
        'drawtext=' + common +
        ':textfile=' + escapeFilterPath(bottomPath) +
        ':x=(w-text_w)/2:y=h-text_h-' + margin
      );
    }

    await runFfmpeg(bin, [
      '-hide_banner', '-loglevel', 'error', '-y',
      '-i', inputPath,
      '-frames:v', '1',
      '-vf', filters.join(','),
      '-map_metadata', '-1',
      outputPath
    ]);

    const result = fs.readFileSync(outputPath);
    const resultType = sniff(result);
    if (!resultType.mime?.startsWith('image/') || result.length < 100) {
      throw new Error('Renderer tidak menghasilkan gambar meme yang valid.');
    }
    return result;
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
}

async function handler(m, { sock }) {
  const commandText = String(m.text || '').trim();
  if (!commandText.includes('|')) {
    return m.reply(`▲ Format: teks_atas|teks_bawah
Contoh: ${m.prefix}${m.command} atas|bawah (reply/kirim gambar)`);
  }

  const [top, bottom] = commandText.split('|', 2).map(value => value.trim());
  if (!top && !bottom) return m.reply('▲ Isi minimal salah satu teks meme.');
  if (Buffer.byteLength(top, 'utf8') > MAX_CAPTION_BYTES || Buffer.byteLength(bottom, 'utf8') > MAX_CAPTION_BYTES) {
    return m.reply('▲ Maksimal 180 byte untuk setiap teks.');
  }

  const quotedRaw = m.quoted?.raw || m.quoted;
  const currentRaw = m.raw || m.message;
  const mediaTypes = new Set(['imageMessage', 'stickerMessage']);
  const quotedType = getContentType(quotedRaw?.message) ||
    getContentType(quotedRaw) || m.quoted?.mtype;
  const currentType = getContentType(currentRaw?.message) ||
    getContentType(currentRaw) || m.mtype;
  const isQuotedMedia = !!m.quoted && mediaTypes.has(quotedType);
  const isCurrentMedia = mediaTypes.has(currentType);

  if (!isCurrentMedia && !isQuotedMedia) {
    return m.reply(`▲ Reply foto atau stiker dengan caption ${m.prefix}${m.command} atas|bawah`);
  }

  let workStarted = false;
  try {
    const targetMsg = isQuotedMedia ? quotedRaw : currentRaw;
    const imageBuffer = await downloadMediaMessage(targetMsg, 'buffer', {}, { logger: console });
    if (!Buffer.isBuffer(imageBuffer) || imageBuffer.length < 16) {
      throw new Error('Gambar tidak berhasil diunduh atau kosong.');
    }
    if (imageBuffer.length > MAX_IMAGE_BYTES) {
      throw new Error('Ukuran gambar maksimal 10 MB.');
    }
    const imageType = sniff(imageBuffer);
    if (!imageType.mime?.startsWith('image/')) {
      throw new Error('File yang dikirim bukan foto atau stiker gambar yang didukung.');
    }

    workStarted = true;
    await m.react('⏳');
    const memeBuffer = await renderMeme(imageBuffer, top, bottom);
    const stickerConfig = config.sticker || {};
    if (typeof sock.sendImageAsSticker !== 'function') {
      throw new Error('Fungsi konversi sticker DAFZZ tidak tersedia pada koneksi ini.');
    }
    await sock.sendImageAsSticker(m.chat, memeBuffer, m, {
      packname: stickerConfig.packname || config.packname || 'DAFZZ BOT',
      author: stickerConfig.author || config.author || 'DAFZZ BOT'
    });
    await m.react('✓');
  } catch (error) {
    console.error('[smeme] Gagal membuat sticker lokal:', error?.stack || error);
    if (workStarted) await m.react('✕').catch(() => {});
    return m.reply(`✕ Gagal membuat meme: ${error?.message || 'Kesalahan tidak diketahui'}`);
  }
}

module.exports = { config: pluginConfig, handler };
