// sticker/animebrat — generator lokal berbasis aset anime + Jimp (tanpa native Canvas)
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
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/sticker").split('\\\\').join('/')
module.exports = __vx.plugin("sticker/animebrat", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/animebrat.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const fs = require("node:fs");
  const path = require("node:path");
  const Jimp = __vxDef(require("jimp"));
  const { Sticker, StickerTypes } = __vxDef(require("wa-sticker-formatter"));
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
  const TEMPLATES = [
    { file: 'bratanime.jpeg', paper: { x: .193, y: .449, w: .622, h: .368 } },
    { file: 'bratchika.jpeg', paper: { x: .163, y: .532, w: .575, h: .405 } },
    { file: 'bratkobato.jpeg', paper: { x: .433, y: .430, w: .500, h: .338 } },
    { file: 'bratmenhera.jpeg', paper: { x: .289, y: .025, w: .456, h: .326 } },
    { file: 'bratnezuko.jpeg', paper: { x: .118, y: .449, w: .733, h: .376 } },
    { file: 'bratruromiya.jpeg', paper: { x: .201, y: .520, w: .318, h: .300 } },
    { file: 'bratumaru.jpeg', paper: { x: .166, y: .468, w: .548, h: .350 } }
  ];

  const FONT_OPTIONS = [
    Jimp.FONT_SANS_64_BLACK,
    Jimp.FONT_SANS_32_BLACK,
    Jimp.FONT_SANS_16_BLACK,
    Jimp.FONT_SANS_8_BLACK
  ];

  function wrapText(font, text, maxWidth) {
    const words = text.split(/\\s+/).filter(Boolean);
    const lines = [];
    let line = '';
    for (const word of words) {
      const candidate = line ? line + ' ' + word : word;
      if (Jimp.measureText(font, candidate) <= maxWidth) {
        line = candidate;
      } else {
        if (line) lines.push(line);
        if (Jimp.measureText(font, word) <= maxWidth) {
          line = word;
        } else {
          let part = '';
          for (const char of [...word]) {
            if (part && Jimp.measureText(font, part + char) > maxWidth) {
              lines.push(part);
              part = char;
            } else {
              part += char;
            }
          }
          line = part;
        }
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  async function createAnimeBratSticker(text) {
    const available = TEMPLATES.filter(item => fs.existsSync(path.join(ASSET_DIR, item.file)));
    if (!available.length) throw new Error('Aset gambar anime di legacy/assets/brat tidak ditemukan');

    const selected = available[Math.floor(Math.random() * available.length)];
    const image = await Jimp.read(path.join(ASSET_DIR, selected.file));
    const paper = {
      x: Math.round(selected.paper.x * image.bitmap.width),
      y: Math.round(selected.paper.y * image.bitmap.height),
      w: Math.round(selected.paper.w * image.bitmap.width),
      h: Math.round(selected.paper.h * image.bitmap.height)
    };
    const paddingX = Math.max(8, Math.round(paper.w * 0.065));
    const paddingY = Math.max(8, Math.round(paper.h * 0.09));
    const maxWidth = paper.w - paddingX * 2;
    const maxHeight = paper.h - paddingY * 2;

    let fitted = null;
    for (const fontPath of FONT_OPTIONS) {
      const font = await Jimp.loadFont(fontPath);
      const lines = wrapText(font, text, maxWidth);
      const lineHeight = font.common.lineHeight || 64;
      if (lines.length <= 7 && lines.length * lineHeight <= maxHeight) {
        fitted = { font, lines, lineHeight };
        break;
      }
    }
    if (!fitted) {
      const font = await Jimp.loadFont(Jimp.FONT_SANS_8_BLACK);
      fitted = { font, lines: wrapText(font, text, maxWidth).slice(0, 7), lineHeight: font.common.lineHeight || 8 };
    }

    const totalHeight = fitted.lines.length * fitted.lineHeight;
    let y = paper.y + Math.max(0, (paper.h - totalHeight) / 2);
    for (const line of fitted.lines) {
      const lineWidth = Jimp.measureText(fitted.font, line);
      const x = paper.x + Math.max(0, (paper.w - lineWidth) / 2);
      image.print(fitted.font, x, y, line);
      y += fitted.lineHeight;
    }

    return await image.getBufferAsync(Jimp.MIME_PNG);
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
      const imageBuffer = await createAnimeBratSticker(text);
      const sticker = new Sticker(imageBuffer, {
        pack: config.sticker?.packname || 'DAFZZ BOT',
        author: config.sticker?.author || 'Anime Brat',
        type: StickerTypes.FULL,
        quality: 80
      });
      const webpBuffer = await sticker.toBuffer();
      await sock.sendMessage(m.chat, { sticker: webpBuffer }, { quoted: m });
      m.react('✓');
    } catch (error) {
      globalThis.__dinomdCatch?.(error);
      console.error('[animebrat] Gagal membuat stiker lokal:', error);
      m.react('[nuklir]');
      return m.reply('Gagal membuat stiker Anime Brat lokal. Periksa aset gambar dan dukungan Jimp.\\n> ' + String(error.message || error).slice(0, 180));
    }
  }

  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
