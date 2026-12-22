// sticker/animebrat — generator lokal berbasis aset anime + Canvas
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "bratanime",
  "command": ["animebrat"],
  "category": "sticker",
  "desc": "Membuat sticker anime brat secara lokal",
  "usage": ".animebrat <text>",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 10,
  "energi": 1,
  "needs": { "apikeys": [], "scrapers": [], "assets": [] }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/sticker").split('\\').join('/')
module.exports = __vx.plugin("sticker/animebrat", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/animebrat.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const fs = require("node:fs");
  const path = require("node:path");
  const { createCanvas, loadImage, GlobalFonts } = require("@napi-rs/canvas");
  const config = __vxDef(require("../../lib/ext/config.e3.js"));

  const pluginConfig = {
    name: 'bratanime',
    alias: ['animebrat'],
    category: 'sticker',
    description: 'Membuat sticker brat anime secara lokal',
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

  const ASSET_DIR = path.resolve(__dirname, '../../../../assets/brat');
  const FONT_PATH = path.join(ASSET_DIR, 'classic-impact.ttf');
  const CANVAS_MAX = 512;
  let fontRegistered = false;

  // Koordinat area kertas dinyatakan sebagai rasio terhadap ukuran gambar asli.
  const TEMPLATES = [
    { file: 'bratanime.jpeg', paper: { x: .193, y: .449, w: .622, h: .368 } },
    { file: 'bratchika.jpeg', paper: { x: .163, y: .532, w: .575, h: .405 } },
    { file: 'bratkobato.jpeg', paper: { x: .433, y: .430, w: .500, h: .338 } },
    { file: 'bratmenhera.jpeg', paper: { x: .289, y: .025, w: .456, h: .326 } },
    { file: 'bratnezuko.jpeg', paper: { x: .118, y: .449, w: .733, h: .376 } },
    { file: 'bratruromiya.jpeg', paper: { x: .201, y: .520, w: .318, h: .300 } },
    { file: 'bratumaru.jpeg', paper: { x: .166, y: .468, w: .548, h: .350 } }
  ];

  function wrapLine(ctx, value, maxWidth) {
    const words = value.split(/\\s+/).filter(Boolean);
    const lines = [];
    let line = '';
    for (const word of words) {
      const candidate = line ? line + ' ' + word : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        line = candidate;
        continue;
      }
      if (line) lines.push(line);
      if (ctx.measureText(word).width <= maxWidth) {
        line = word;
        continue;
      }
      let part = '';
      for (const char of [...word]) {
        if (part && ctx.measureText(part + char).width > maxWidth) {
          lines.push(part);
          part = char;
        } else {
          part += char;
        }
      }
      line = part;
    }
    if (line) lines.push(line);
    return lines;
  }

  function drawPaperText(ctx, text, paper) {
    const padX = paper.w * 0.065;
    const padY = paper.h * 0.09;
    const x = paper.x + padX;
    const y = paper.y + padY;
    const width = paper.w - padX * 2;
    const height = paper.h - padY * 2;
    let chosen = null;

    for (let size = Math.min(58, height * 0.34); size >= 13; size -= 1) {
      ctx.font = 'bold ' + Math.floor(size) + 'px BratAnime, Impact, sans-serif';
      const lines = wrapLine(ctx, text, width);
      const lineHeight = size * 1.13;
      if (lines.length <= 7 && lines.length * lineHeight <= height) {
        chosen = { size, lines, lineHeight };
        break;
      }
    }

    if (!chosen) {
      const size = 13;
      ctx.font = 'bold ' + size + 'px BratAnime, Impact, sans-serif';
      const lines = wrapLine(ctx, text, width).slice(0, 7);
      chosen = { size, lines, lineHeight: size * 1.13 };
    }

    const totalHeight = chosen.lines.length * chosen.lineHeight;
    const startY = y + (height - totalHeight) / 2 + chosen.lineHeight / 2;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, width, height);
    ctx.clip();
    ctx.font = 'bold ' + Math.floor(chosen.size) + 'px BratAnime, Impact, sans-serif';
    ctx.fillStyle = '#171717';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    chosen.lines.forEach((line, index) => {
      ctx.fillText(line, paper.x + paper.w / 2, startY + index * chosen.lineHeight);
    });
    ctx.restore();
  }

  async function createAnimeBratSticker(text) {
    if (!fontRegistered && fs.existsSync(FONT_PATH)) {
      GlobalFonts.register(fs.readFileSync(FONT_PATH), 'BratAnime');
      fontRegistered = true;
    }

    const available = TEMPLATES.filter(item => fs.existsSync(path.join(ASSET_DIR, item.file)));
    if (!available.length) {
      throw new Error('Aset gambar anime di legacy/assets/brat tidak ditemukan');
    }

    const selected = available[Math.floor(Math.random() * available.length)];
    const image = await loadImage(path.join(ASSET_DIR, selected.file));
    const scale = CANVAS_MAX / Math.max(image.width, image.height);
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');

    ctx.drawImage(image, 0, 0, width, height);
    drawPaperText(ctx, text, {
      x: selected.paper.x * width,
      y: selected.paper.y * height,
      w: selected.paper.w * width,
      h: selected.paper.h * height
    });

    return canvas.encode('png');
  }

  async function handler(m, { sock }) {
    const text = (m.args || []).join(' ').trim();
    if (!text) {
      return m.reply(`[img] *ʙʀᴀᴛ ᴀɴɪᴍᴇ sᴛɪᴄᴋᴇʀ*\\n\\n> Masukkan teks\\n\\n\x60Contoh: ${m.prefix}animebrat Hai semua\x60`);
    }
    if (text.length > 180) {
      return m.reply('Teks terlalu panjang. Maksimal 180 karakter agar muat di kertas.');
    }

    m.react('[jam]');
    try {
      const stickerBuffer = await createAnimeBratSticker(text);
      await sock.sendImageAsSticker(m.chat, stickerBuffer, m, {
        packname: config.sticker?.packname || 'DAFZZ BOT',
        author: config.sticker?.author || 'Anime Brat'
      });
      m.react('✓');
    } catch (error) {
      globalThis.__dinomdCatch?.(error);
      console.error('[animebrat] Gagal membuat stiker lokal:', error);
      m.react('[nuklir]');
      return m.reply('Gagal membuat stiker Anime Brat lokal. Periksa aset gambar dan dukungan Canvas.\\n> ' + String(error.message || error).slice(0, 180));
    }
  }

  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
