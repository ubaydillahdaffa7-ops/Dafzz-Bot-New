// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import axios from 'axios'
import { config, wrapPlugin, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const _ttp = (() => {
  const pluginConfig = {
    name: "ttp",
    alias: [],
    category: "maker",
    description: "Membuat stiker keren dari teks",
    usage: ".ttp <teks>",
    example: ".ttp Hai Cantik",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true,
  };

  async function handler(m, { sock }) {
    const text = m.args.join(" ") || m.text?.trim();

    if (!text) {
      return m.reply(`🔤 *TTP*\n\nMembuat sticker dari teks.\n\n*COMMAND:*\n- \`.ttp\` — Sticker teks.\n\n*PENGGUNAAN:*\n\`.ttp <teks>\``);
    }

    await m.react("🕕");

    try {
      const apiUrl = `https://api.nexray.eu.cc/maker/ttp?text=${encodeURIComponent(text)}`;

      const res = await axios.get(apiUrl, {
        responseType: "arraybuffer",
        timeout: 30000
      });

      const imageBuffer = Buffer.from(res.data);

      await sock.sendImageAsSticker(m.chat, imageBuffer, m, {
        packname: config.sticker.packname,
        author: config.sticker.author,
      });

      await m.react("✅");
    } catch (err) {
      console.error("[TTP Maker]", err.message);
      await m.react("☢");
      m.reply("😔 *Terjadi masalah di sistem kami.* \n\nSistem gagal menghubungi server pembuat stiker. Silakan coba beberapa saat lagi ya.");
    }
  }

  const __plugin = wrapPlugin(pluginConfig, handler)

    return __plugin
  })()

  _ttp.tags = ['sticker']

  _ttp.limit = true

  const rbPlugin = oneCommand(_ttp, 'ttp')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("sticker/ttp", feature)

let handler = (m, ctx) => rbRun("sticker/ttp", m, ctx)

handler.command = ['ttp']
handler.help = ['ttp']
handler.tags = ['sticker']
handler.description = 'Membuat stiker keren dari teks'
handler.example = '.ttp Hai Cantik'
handler.limit = true

export default handler
