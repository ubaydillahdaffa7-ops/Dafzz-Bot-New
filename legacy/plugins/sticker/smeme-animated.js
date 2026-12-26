/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const sharp = require("sharp");
const config = require('../../settings');
const { downloadMediaMessage, getContentType } = require("@whiskeysockets/baileys");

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

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapText(value, maxChars = 18) {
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

function makeTextBlock(value, position) {
  const lines = wrapText(value);
  if (!lines.length) return '';

  const longest = Math.max(...lines.map(line => line.length));
  const fontSize = Math.max(20, Math.min(54, Math.floor(440 / longest)));
  const lineHeight = Math.round(fontSize * 1.08);
  const startY = position === 'top'
    ? 18 + fontSize
    : 512 - 18 - (lines.length - 1) * lineHeight;

  const tspans = lines.map((line, index) =>
    `<tspan x="256" y="${startY + index * lineHeight}">${escapeXml(line)}</tspan>`
  ).join('');

  return `<text text-anchor="middle" font-family="Impact,Arial Black,sans-serif"
    font-size="${fontSize}" font-weight="900" fill="#fff" stroke="#000"
    stroke-width="${Math.max(3, Math.round(fontSize / 10))}"
    stroke-linejoin="round" paint-order="stroke">${tspans}</text>`;
}

function buildOverlay(top, bottom) {
  return Buffer.from(`<svg width="512" height="512" viewBox="0 0 512 512">
    ${makeTextBlock(top, 'top')}
    ${makeTextBlock(bottom, 'bottom')}
  </svg>`);
}

async function handler(m, { sock }) {
  const text = m.text?.trim() || '';
  if (!text.includes('|')) {
    return m.reply(`▲ Format: teks_atas|teks_bawah\nContoh: ${m.prefix}${m.command} atas|bawah (reply gambar)`);
  }

  const [top, bottom] = text.split('|', 2).map(value => value.trim());
  if (!top && !bottom) {
    return m.reply('▲ Isi minimal salah satu teks meme.');
  }

  const msg = m.message;
  const isQuotedImage = !!m.quoted && (
    getContentType(m.quoted.message) === 'imageMessage' ||
    m.quoted.mtype === 'imageMessage'
  );
  const isImage = getContentType(msg) === 'imageMessage' || m.mtype === 'imageMessage';

  if (!isImage && !isQuotedImage) {
    return m.reply(`▲ Reply gambar dengan caption ${m.prefix}${m.command} atas|bawah`);
  }

  try {
    const targetMsg = isQuotedImage ? m.quoted : m;
    const buffer = await downloadMediaMessage(
      targetMsg,
      'buffer',
      {},
      { logger: console }
    );

    if (!Buffer.isBuffer(buffer) || buffer.length < 16) {
      throw new Error('Gambar tidak berhasil diunduh atau kosong.');
    }

    const overlay = buildOverlay(top, bottom);
    const memeBuffer = await sharp(buffer, { failOn: 'none' })
      .rotate()
      .resize(512, 512, {
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 0 }
      })
      .composite([{ input: overlay, blend: 'over' }])
      .png()
      .toBuffer();

    const stickerConfig = config.sticker || {};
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
