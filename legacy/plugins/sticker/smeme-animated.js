/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const Jimp = require('jimp');
const config = require('../../settings');
const { downloadMediaMessage, getContentType } = require('@whiskeysockets/baileys');

const pluginConfig = {
  name: 'smeme-animated',
  alias: [],
  category: 'sticker',
  description: 'Buat stiker meme dari gambar',
  usage: '.smeme <teks_atas>|<teks_bawah> (reply gambar)',
  example: '.smeme atas|bawah (sambil balas gambar)',
  cooldown: 5,
  energi: 2,
};

function wrapText(value, maxChars = 20) {
  const words = String(value || '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';

  for (const word of words) {
    const candidate = line ? line + ' ' + word : word;
    if (candidate.length > maxChars && line) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 4);
}

async function drawMeme(buffer, top, bottom) {
  const image = await Jimp.read(buffer);
  image.contain(512, 512);

  const canvas = new Jimp(512, 512, 0x00000000);
  canvas.composite(image, Math.round((512 - image.bitmap.width) / 2), Math.round((512 - image.bitmap.height) / 2));

  const blackFont = await Jimp.loadFont(Jimp.FONT_SANS_32_BLACK);
  const whiteFont = await Jimp.loadFont(Jimp.FONT_SANS_32_WHITE);

  const drawBlock = (value, position) => {
    const lines = wrapText(value);
    if (!lines.length) return;

    const lineHeight = 38;
    const totalHeight = lines.length * lineHeight;
    const startY = position === 'top' ? 8 : 504 - totalHeight;

    lines.forEach((line, index) => {
      const y = startY + index * lineHeight;
      const options = {
        text: line.toUpperCase(),
        alignmentX: Jimp.HORIZONTAL_ALIGN_CENTER,
        alignmentY: Jimp.VERTICAL_ALIGN_MIDDLE
      };

      // Lapisan hitam di belakang memberi efek outline sederhana.
      for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) {
        canvas.print(blackFont, dx, y + dy, options, 512, lineHeight);
      }
      canvas.print(whiteFont, 0, y, options, 512, lineHeight);
    });
  };

  drawBlock(top, 'top');
  drawBlock(bottom, 'bottom');
  return canvas.getBufferAsync(Jimp.MIME_PNG);
}

async function handler(m, { sock }) {
  const text = m.text?.trim() || '';
  if (!text.includes('|')) {
    return m.reply(`▲ Format: teks_atas|teks_bawah\nContoh: ${m.prefix}${m.command} atas|bawah (reply gambar)`);
  }

  const [top, bottom] = text.split('|', 2).map(value => value.trim());
  if (!top && !bottom) return m.reply('▲ Isi minimal salah satu teks meme.');

  const quotedRaw = m.quoted?.raw || m.quoted;
  const currentRaw = m.raw || m.message;
  const isQuotedImage = !!m.quoted && (
    getContentType(quotedRaw?.message) === 'imageMessage' ||
    m.quoted.mtype === 'imageMessage'
  );
  const isImage = getContentType(currentRaw?.message) === 'imageMessage' ||
    getContentType(currentRaw) === 'imageMessage' ||
    m.mtype === 'imageMessage';

  if (!isImage && !isQuotedImage) {
    return m.reply(`▲ Reply gambar dengan caption ${m.prefix}${m.command} atas|bawah`);
  }

  try {
    const targetMsg = isQuotedImage ? quotedRaw : currentRaw;
    const buffer = await downloadMediaMessage(targetMsg, 'buffer', {}, { logger: console });

    if (!Buffer.isBuffer(buffer) || buffer.length < 16) {
      throw new Error('Gambar tidak berhasil diunduh atau kosong.');
    }

    const memeBuffer = await drawMeme(buffer, top, bottom);
    const stickerConfig = config.sticker || {};

    // Adapter legacy mengubah PNG ke WebP memakai FFmpeg + node-webpmux.
    await sock.sendImageAsSticker(m.chat, memeBuffer, m, {
      packname: stickerConfig.packname || config.packname || 'DAFZZ BOT',
      author: stickerConfig.author || config.author || 'DAFZZ BOT'
    });

    await m.react('✓');
  } catch (error) {
    console.error('[smeme] Gagal membuat sticker:', error?.stack || error);
    await m.react('✕').catch(() => {});
    return m.reply(`✕ Gagal membuat meme: ${error?.message || 'Kesalahan tidak diketahui'}`);
  }
}

module.exports = { config: pluginConfig, handler };
