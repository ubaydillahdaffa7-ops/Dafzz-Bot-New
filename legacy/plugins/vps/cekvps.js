// vps/cekvps — satu file: metadata + kode fitur (gabungan dari engine8/plugins/vps/cekvps.js)
const __vx = require("../../lib/adapter/e8.js")
const __meta = {
  "name": "cekvps",
  "command": [
    "cekvps",
    "cekdroplet",
    "vpsstatus",
    "infovps"
  ],
  "category": "vps",
  "desc": "Cek detail VPS DigitalOcean",
  "usage": ".cekvps <id>",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 5,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/vps").split('\\').join('/')
module.exports = __vx.plugin("vps/cekvps", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/cekvps.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxNs = (m) => (m && m.__esModule ? m : (m !== null && (typeof m === 'object' || typeof m === 'function') ? Object.assign(Object.create(null), m, { default: m }) : { default: m }));
  const __vxExports = {};
  const axios = __vxDef(require("axios"));
  const config = __vxDef(require("../../lib/ext/config.e8.js"));
  const timeHelper = __vxNs(require("../../lib/ext/src/lib/dinomd-time.e8.js"));
  const te = __vxDef(require("../../lib/ext/src/lib/dinomd-error.e8.js"));
  const pluginConfig = {
    name: ["cekvps", "cekdroplet", "vpsstatus", "infovps"],
    alias: [],
    category: "vps",
    description: "Cek detail VPS DigitalOcean",
    usage: ".cekvps <id>",
    example: ".cekvps 123456789",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 0,
    isEnabled: true,
  };
  
  function hasAccess(sender, isOwner) {
    if (isOwner) return true;
    const cleanSender = sender?.split("@")[0];
    if (!cleanSender) return false;
    const doConfig = config.digitalocean || {};
    return (
      (doConfig.sellers || []).includes(cleanSender) ||
      (doConfig.ownerPanels || []).includes(cleanSender)
    );
  }
  
  async function handler(m, { sock }) {
    const token = config.digitalocean?.token;
  
    if (!token) {
      return m.reply(`[!] *ᴅɪɢɪᴛᴀʟᴏᴄᴇᴀɴ ʙᴇʟᴜᴍ ᴅɪsᴇᴛᴜᴘ*`);
    }
  
    if (!hasAccess(m.sender, m.isOwner)) {
      return m.reply(`✕ *ᴀᴋsᴇs ᴅɪᴛᴏʟᴀᴋ*`);
    }
  
    const dropletId = m.text?.trim();
    if (!dropletId) {
      return m.reply(`[!] *ᴄᴀʀᴀ ᴘᴀᴋᴀɪ*\n\n> \`${m.prefix}cekvps <droplet_id>\``);
    }
  
    try {
      const response = await axios.get(
        `https://api.digitalocean.com/v2/droplets/${dropletId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
  
      const droplet = response.data.droplet;
      const ip =
        droplet.networks?.v4?.find((n) => n.type === "public")?.ip_address || "-";
      const ipv6 = droplet.networks?.v6?.[0]?.ip_address || "-";
      const status =
        droplet.status === "active" ? "[hijau] Active" : "[merah] " + droplet.status;
  
      let txt = `[doc] *ᴅᴇᴛᴀɪʟ ᴠᴘs*\n\n`;
      txt += `╭─「 [PC] *ɪɴꜰᴏ* 」\n`;
      txt += `┃ [ID] \`ɪᴅ\`: *${droplet.id}*\n`;
      txt += `┃ [label] \`ɴᴀᴍᴇ\`: *${droplet.name}*\n`;
      txt += `┃ [grafik] \`sᴛᴀᴛᴜs\`: *${status}*\n`;
      txt += `┃ [web] \`ɪᴘᴠ4\`: *${ip}*\n`;
      txt += `┃ [web] \`ɪᴘᴠ6\`: *${ipv6}*\n`;
      txt += `╰───────────────\n\n`;
      txt += `╭─「 [otak] *sᴘᴇᴄ* 」\n`;
      txt += `┃ [save] \`ʀᴀᴍ\`: *${droplet.memory} MB*\n`;
      txt += `┃ [cepat] \`ᴄᴘᴜ\`: *${droplet.vcpus} vCPU*\n`;
      txt += `┃ [disk] \`ᴅɪsᴋ\`: *${droplet.disk} GB*\n`;
      txt += `┃ [web] \`ʀᴇɢɪᴏɴ\`: *${droplet.region?.name || droplet.region?.slug}*\n`;
      txt += `┃ [PC] \`ᴏs\`: *${droplet.image?.distribution} ${droplet.image?.name}*\n`;
      txt += `╰───────────────\n\n`;
      txt += `> [date] Created: ${timeHelper.fromTimestamp(droplet.created_at, "DD MMMM YYYY HH:mm:ss")}`;
  
      await m.reply(txt);
    } catch (err) {
      return m.reply(te(m.prefix, m.command, m.pushName))
    }
  }
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
