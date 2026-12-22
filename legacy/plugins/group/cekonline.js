// group/cekonline — satu file: metadata + kode fitur (gabungan dari engine3/plugins/group/cekonline.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "cekonline",
  "command": [
    "cekonline",
    "checkonline",
    "online",
    "siapayangonline",
    "whosonline"
  ],
  "category": "group",
  "desc": "Cek member yang online di grup",
  "usage": ".cekonline",
  "owner": false,
  "group": true,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 60,
  "energi": 1,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/group").split('\\').join('/')
module.exports = __vx.plugin("group/cekonline", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/cekonline.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const te = __vxDef(require("../../lib/ext/src/lib/dinomd-error.js"));
  const pluginConfig = {
      name: 'cekonline',
      alias: ['checkonline', 'online', 'siapayangonline', 'whosonline'],
      category: 'group',
      description: 'Cek member yang online di grup',
      usage: '.cekonline',
      example: '.cekonline',
      isOwner: false,
      isPremium: false,
      isGroup: true,
      isPrivate: false,
      cooldown: 60,
      energi: 1,
      isEnabled: true
  }
  
  async function handler(m, { sock }) {
      if (!m.isGroup && !String(m.chat || "").endsWith("@g.us")) {
          return m.reply("Perintah ini hanya dapat digunakan di dalam grup.");
      }

      m.react('[cari]');
      let presenceHandler;
      let listening = false;

      try {
          // Jangan bergantung pada properti adapter yang bisa tidak terisi.
          const groupMetadata = m.groupMetadata || await sock.groupMetadata(m.chat);
          const participants = Array.isArray(m.groupMembers) && m.groupMembers.length
              ? m.groupMembers
              : (Array.isArray(groupMetadata?.participants) ? groupMetadata.participants : []);

          if (!participants.length) {
              m.react('✕');
              return m.reply("Gagal membaca daftar anggota grup. Coba lagi setelah bot memuat metadata grup.");
          }

          const memberIds = participants
              .map(p => typeof p === "string" ? p : p?.id || p?.jid)
              .filter(id => typeof id === "string" && id.includes("@"));

          if (!memberIds.length) {
              m.react('✕');
              return m.reply("Data anggota grup tidak valid atau belum tersedia.");
          }

          await m.reply(`[cari] *ᴍᴇɴᴄᴀʀɪ ᴍᴇᴍʙᴇʀ ᴏɴʟɪɴᴇ...*\n\n> Memeriksa ${memberIds.length} anggota grup\n> Mohon tunggu sebentar.`);

          const presences = Object.create(null);
          presenceHandler = (update) => {
              if (update?.id !== m.chat || !update.presences) return;
              for (const [jid, presence] of Object.entries(update.presences)) {
                  const state = presence?.lastKnownPresence;
                  if (state === "available" || state === "composing" || state === "recording") {
                      presences[jid] = state;
                  }
              }
          };

          sock.ev.on("presence.update", presenceHandler);
          listening = true;

          // Subscribe bertahap agar grup besar tidak membanjiri socket.
          const batchSize = 10;
          for (let i = 0; i < memberIds.length; i += batchSize) {
              const batch = memberIds.slice(i, i + batchSize);
              await Promise.all(batch.map(jid =>
                  Promise.resolve(sock.presenceSubscribe(jid)).catch(() => null)
              ));
              if (i + batchSize < memberIds.length) {
                  await new Promise(resolve => setTimeout(resolve, 350));
              }
          }

          await new Promise(resolve => setTimeout(resolve, 5000));

          const onlineMembers = Object.keys(presences);
          let output = `[grafik] *ᴄᴇᴋ ᴏɴʟɪɴᴇ*\n\n`;
          output += `╭┈┈⬡「 [doc] *ɪɴꜰᴏ ɢʀᴜᴘ* 」\n`;
          output += `┃ [group] ɴᴀᴍᴀ: *${groupMetadata?.subject || "Grup"}*\n`;
          output += `┃ [user] ᴛᴏᴛᴀʟ: \`${memberIds.length}\` member\n`;
          output += `┃ [hijau] ᴏɴʟɪɴᴇ: \`${onlineMembers.length}\` member\n`;
          output += `╰┈┈⬡\n\n`;

          if (!onlineMembers.length) {
              output += "> Tidak ada anggota yang terdeteksi online selama pemeriksaan.\n";
              output += "> Status online WhatsApp tidak selalu dibagikan ke bot.";
          } else {
              output += `╭┈┈⬡「 [hijau] *ᴍᴇᴍʙᴇʀ ᴏɴʟɪɴᴇ* 」\n`;
              for (const jid of onlineMembers.slice(0, 50)) {
                  const participant = participants.find(p => (typeof p === "string" ? p : p?.id || p?.jid) === jid);
                  const isAdmin = participant?.admin === "admin" || participant?.admin === "superadmin";
                  const status = presences[jid] === "composing" ? "[PC]"
                      : presences[jid] === "recording" ? "[mic]" : "[hijau]";
                  output += `┃ ${status} @${jid.split("@")[0]}${isAdmin ? " [admin]" : ""}\n`;
              }
              if (onlineMembers.length > 50) {
                  output += `┃ ... dan ${onlineMembers.length - 50} anggota lainnya\n`;
              }
              output += `╰┈┈⬡\n\n> [hijau] Online | [PC] Mengetik | [mic] Merekam audio`;
          }

          m.react('✓');
          await m.reply(output, { mentions: onlineMembers });
      } catch (error) {
          console.error("[cekonline] gagal:", {
              name: error?.name || "Error",
              message: String(error?.message || error).slice(0, 240),
              chat: m.chat
          });
          m.react('[nuklir]');
          return m.reply("Gagal memeriksa status anggota grup. Pastikan bot masih terhubung, lalu coba lagi. Detail error sudah dicatat di log bot.");
      } finally {
          if (listening && presenceHandler) {
              sock.ev.off("presence.update", presenceHandler);
          }
      }
  }
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
