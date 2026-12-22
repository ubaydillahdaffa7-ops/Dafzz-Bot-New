// sticker/animebrat — satu file: metadata + kode fitur
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "bratanime",
  "command": ["animebrat"],
  "category": "sticker",
  "desc": "Membuat sticker brat anime",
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
  const axios = __vxDef(require("axios"));
  const config = __vxDef(require("../../lib/ext/config.e3.js"));
  const { createCanvas, loadImage } = require("@napi-rs/canvas");

  const pluginConfig = {
    name: 'bratanime',
    alias: ['animebrat'],
    category: 'sticker',
    description: 'Membuat sticker brat anime',
    usage: '.animebrat <text>',
    example: '.animebrat Hai semua',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 10,
    energi: 1,
    isEnabled: true
  }

  function wrapText(ctx, value, maxWidth) {
    const lines = [];
    let line = '';
    for (const word of value.split(/\\s+/)) {
      const next = line ? line + ' ' + word : word;
      if (ctx.measureText(next).width <= maxWidth) {
        line = next;
        continue;
      }
      if (line) lines.push(line);
      line = '';
      let part = '';
      for (const char of word) {
        if (ctx.measureText(part + char).width > maxWidth && part) {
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

  async function makeLocalAnimeSticker(text) {
    // Background anime yang juga dipakai fitur Brat Gura di repository.
    const backgrounds = [
      'https://files.catbox.moe/m9teca.jpg',
      'https://litter.catbox.moe/akn5gg.jpg',
      'https://put.icu/s/l9b7k5sm.png',
      'https://c.termai.cc/i132/s2x.png'
    ];
    let background = null;
    const failures = [];

    for (const url of backgrounds) {
      try {
        const response = await axios.get(url, {
          responseType: 'arraybuffer',
          timeout: 4500,
          maxContentLength: 12 * 1024 * 1024,
          validateStatus: status => status >= 200 && status < 300
        });
        const type = String(response.headers?.['content-type'] || '').toLowerCase();
        const bytes = Buffer.from(response.data || []);
        if (!bytes.length || (type && !type.startsWith('image/'))) {
          throw new Error('Background bukan file gambar');
        }
        background = await loadImage(bytes);
        if (!background.width || !background.height) throw new Error('Dimensi gambar tidak valid');
        break;
      } catch (error) {
        failures.push(error.code || error.message);
      }
    }

    if (!background) throw new Error('Background anime lokal tidak tersedia: ' + failures.join(', '));

    const width = background.width;
    const height = background.height;
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(background, 0, 0, width, height);

    const area = {
      x: Math.floor(width * 0.55),
      y: Math.floor(height * 0.08),
      w: Math.floor(width * 0.42),
      h: Math.floor(height * 0.80)
    };
    const padding = Math.max(8, Math.floor(Math.min(width, height) * 0.025));
    let fontSize = Math.max(18, Math.floor(height * 0.12));
    let lines = [];

    while (fontSize >= 12) {
      ctx.font = 'bold ' + fontSize + 'px Arial';
      lines = wrapText(ctx, text, area.w - padding * 2);
      if (lines.length * fontSize * 1.2 <= area.h - padding * 2) break;
      fontSize -= 2;
    }

    const lineHeight = fontSize * 1.2;
    const totalHeight = lines.length * lineHeight;
    const startY = area.y + (area.h - totalHeight) / 2 + fontSize;
    ctx.font = 'bold ' + fontSize + 'px Arial';
    ctx.fillStyle = '#000000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    lines.forEach((line, index) => {
      ctx.fillText(line, area.x + area.w / 2, startY + index * lineHeight);
    });

    return canvas.toBuffer('image/png');
  }

  async function handler(m, { sock }) {
    const text = (m.args || []).join(' ').trim();
    if (!text) {
      return m.reply(`[img] *ʙʀᴀᴛ ᴀɴɪᴍᴇ sᴛɪᴄᴋᴇʀ*\\n\\n> Masukkan teks\\n\\n\`Contoh: ${m.prefix}animebrat Hai semua\``);
    }

    m.react('[jam]');
    try {
      const encodedText = encodeURIComponent(text);
      const endpoints = [
        {
          name: 'NexRay',
          url: `https://api.nexray.web.id/maker/bratanime?text=${encodedText}`,
          timeout: 7000
        },
        {
          name: 'TheresaV',
          url: `https://api.theresav.biz.id/maker/bratanime?text=${encodedText}&apikey=JpLZ3`,
          timeout: 5000
        }
      ];

      let stickerBuffer = null;
      const endpointErrors = [];
      for (const endpoint of endpoints) {
        try {
          const response = await axios.get(endpoint.url, {
            responseType: 'arraybuffer',
            timeout: endpoint.timeout,
            maxContentLength: 15 * 1024 * 1024,
            validateStatus: status => status >= 200 && status < 300
          });
          const contentType = String(response.headers?.['content-type'] || '').toLowerCase();
          const buffer = Buffer.from(response.data || []);
          if (!buffer.length || !contentType.startsWith('image/')) {
            throw new Error('Respons bukan gambar (' + (contentType || 'content-type tidak diketahui') + ')');
          }
          stickerBuffer = buffer;
          break;
        } catch (error) {
          const detail = endpoint.name + ': ' + (error.response?.status || error.code || error.message);
          endpointErrors.push(detail);
          console.warn('[animebrat] ' + detail);
        }
      }

      if (!stickerBuffer) {
        console.warn('[animebrat] API eksternal gagal, mencoba renderer lokal.');
        stickerBuffer = await makeLocalAnimeSticker(text);
      }

      await sock.sendImageAsSticker(m.chat, stickerBuffer, m, {
        packname: config.sticker.packname,
        author: config.sticker.author
      });
      m.react('✓');
    } catch (error) {
      globalThis.__dinomdCatch?.(error);
      console.error('[animebrat] Gagal membuat stiker:', error);
      m.react('[nuklir]');
      return m.reply(
        'Gagal membuat stiker Anime Brat. API: ' +
        (endpointErrorsSafe(error) || String(error.message || 'layanan tidak merespons')).slice(0, 220)
      );
    }
  }

  function endpointErrorsSafe(error) {
    return error?.message || '';
  }

  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
