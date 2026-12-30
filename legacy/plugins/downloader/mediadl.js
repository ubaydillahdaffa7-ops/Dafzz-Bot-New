// download/mediadl — satu file: metadata + kode fitur (gabungan dari engine8/plugins/download/mediadl.js)
const __vx = require("../../lib/adapter/e8.js")
const __meta = {
  "name": "mediadl",
  "command": [
    "mediadl",
    "mediadlget",
    "mdl",
    "alldl",
    "universaldl"
  ],
  "category": "downloader",
  "desc": "Download media dari berbagai platform (YouTube, TikTok, dll)",
  "usage": ".mediadl <url>",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 10,
  "energi": 1,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/download").split('\\').join('/')
module.exports = __vx.plugin("download/mediadl", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/mediadl.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const __vxm0 = require("../../lib/ext/src/scraper/mediadl.js"); const mediaDownloader = __vxDef(__vxm0); const { fetchMediaBuffer } = __vxm0;
  
  const pluginConfig = {
    name: ["mediadl", "mediadlget"],
    alias: ["mdl", "alldl", "universaldl"],
    category: "download",
    description: "Download media dari berbagai platform (YouTube, TikTok, dll)",
    usage: ".mediadl <url>",
    example: ".mediadl https://vt.tiktok.com/xxx",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 10,
    energi: 1,
    isEnabled: true,
  };
  
  const mediaDlSessions = new Map();
  setInterval(() => {
    const now = Date.now();
    for (const [key, val] of mediaDlSessions) {
      if (now - val.ts > 15 * 60 * 1000) mediaDlSessions.delete(key);
    }
  }, 5 * 60 * 1000);
  
  function genKey() {
    return Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  }
  
  function pickBestDownload(downloads) {
    const rank = (d) => {
      const l = `${d.label} ${d.quality} ${d.type}`.toLowerCase();
      if (l.includes("hd") && l.includes("no_watermark")) return 0;
      if (l.includes("no_watermark") || l.includes("nowatermark")) return 1;
      if (d.type === "video" && l.includes("1080")) return 2;
      if (d.type === "video") return 3;
      if (d.type === "unknown") return 4;
      return 5;
    };
    return [...downloads].sort((a, b) => rank(a) - rank(b))[0];
  }
  
  function inferKindLabel(dl) {
    if (dl.type === "audio") return "audio";
    if (dl.type === "photo" || dl.type === "image") return "foto";
    return "video";
  }
  
  function buildCaption({ platform, title, owner, duration }, dl) {
    let caption = `╭─「 ✦ *Media Downloader* ✦ 」\n`;
    caption += `│  [web]  ${platform}\n`;
    if (title && title !== "-") caption += `│  [txt]  ${title.length > 60 ? title.slice(0, 60) + "..." : title}\n`;
    if (owner && owner !== "-") caption += `│  [user]  ${owner}\n`;
    if (duration) caption += `│  [waktu]  ${duration}\n`;
    caption += `│  [film]  ${inferKindLabel(dl)}\n`;
    caption += `╰────────────────────────`;
    return caption;
  }
  
  async function sendByType(m, sock, dl, caption, buttons) {
    const extra = buttons?.length ? { interactiveButtons: buttons } : {};
  
    const buffer = await fetchMediaBuffer(dl.url);
  
    if (dl.type === "audio") {
      await sock.sendMessage(
        m.chat,
        { audio: buffer, mimetype: "audio/mpeg", ptt: false },
        { quoted: m },
      );
    } else if (dl.type === "photo" || dl.type === "image") {
      await sock.sendMessage(
        m.chat,
        { image: buffer, caption, ...extra },
        { quoted: m },
      );
    } else {
      
      await sock.sendMessage(
        m.chat,
        { video: buffer, caption, ...extra },
        { quoted: m },
      );
    }
  }
  
  async function handler(m, { sock }) {
    const prefix = m.prefix || ".";
    const command = m?.command?.toLowerCase() || "mediadl";
    const args = (m.text || "").trim();
  
    if (command === "mediadlget") {
      const [key, idxStr] = args.split("|");
      const idx = parseInt(idxStr, 10);
      const session = mediaDlSessions.get(key);
  
      if (!session) {
        return m.reply("✕ Sesi sudah kadaluarsa, kirim ulang link-nya ya.");
      }
      const dl = session.downloads[idx];
      if (!dl) {
        return m.reply("✕ Opsi tidak ditemukan.");
      }
  
      await m.react("[jam]");
      try {
        const caption = buildCaption(session.info, dl);
        await sendByType(m, sock, dl, caption);
        await m.react("✓");
      } catch (err) {
        await m.react("✕");
        await m.reply(`✕ Gagal mengunduh: ${err.message}`);
      }
      return;
    }
  
    const url = args;
  
    if (!url) {
      return m.reply(
        `[web] *ᴍᴇᴅɪᴀ ᴅᴏᴡɴʟᴏᴀᴅᴇʀ*\n\n` +
          `Download video/audio dari berbagai platform (YouTube, TikTok, dll).\n\n` +
          `> \`${prefix}${command} <url>\`\n\n` +
          `*ᴄᴏɴᴛᴏʜ:*\n` +
          `> \`${prefix}${command} https://vt.tiktok.com/xxx\`\n` +
          `> \`${prefix}${command} https://youtube.com/watch?v=xxx\``,
      );
    }
  
    if (!/^https?:\/\//i.test(url)) {
      return m.reply(`✕ URL tidak valid.`);
    }
  
    await m.react("[jam]");
  
    if (/^(https?:\/\/)?(www\.)?(m\.)?(youtube\.com|youtu\.be|music\.youtube\.com)\//i.test(url)) {
      await m.react("[jam]");
      try {
        const { ProfileStore, downloadAudio, downloadVideo } = require("@ytdlm/ytdlm");
        const store = new ProfileStore({ configDir: require("node:path").join(process.cwd(), "database", "ytdlm") });
        const userId = "dafzz-bot-owner";
        const mapping = await store.getUserProfile(userId);
        if (!mapping?.id) throw new Error("Akun YouTube belum terhubung. Owner jalankan .ytlogin satu kali.");
        const audioMode = /\b(mp3|audio)\b/i.test(url);
        const target = url.replace(/\s+(mp3|audio|mp4|video)\s*$/i, "");
        const options = { profileStore: store, userId, guest: false, fallbackToGuest: false };
        if (audioMode) {
          const result = await downloadAudio(target, null, { ...options, container: "webm" });
          if (!Buffer.isBuffer(result?.buffer) || !result.buffer.length) throw new Error("Audio YouTube tidak tersedia.");
          if (result.buffer.length > 100 * 1024 * 1024) throw new Error("Audio melebihi batas 100 MB.");
          const ext = result.info?.ext || (result.info?.container === "mp4" ? "m4a" : "opus");
          const safeName = String(result.info?.title || "YouTube").replace(/[\\/:*?"<>|]/g, "").slice(0, 80);
          await sock.sendMessage(m.chat, { audio: result.buffer, mimetype: ext === "m4a" ? "audio/mp4" : "audio/ogg; codecs=opus", fileName: safeName + "." + ext, ptt: false }, { quoted: m });
        } else {
          const result = await downloadVideo(target, null, { ...options, container: "mp4", quality: "720p", maxHeight: 720 });
          if (!Buffer.isBuffer(result?.buffer) || !result.buffer.length) throw new Error("Video YouTube tidak tersedia.");
          if (result.buffer.length > 100 * 1024 * 1024) throw new Error("Video melebihi batas 100 MB.");
          const ext = result.ext === "webm" ? "webm" : "mp4";
          await sock.sendMessage(m.chat, { video: result.buffer, mimetype: ext === "webm" ? "video/webm" : "video/mp4", caption: "❖ " + (result.info?.title || "YouTube") + "\n✦ " + (result.info?.author || "DAFZZ BOT") }, { quoted: m });
        }
        await m.react("✓");
      } catch (err) {
        await m.react("✕");
        return m.reply("✕ Gagal mengunduh YouTube: " + err.message);
      }
      return;
    }

    try {
      const result = await mediaDownloader(url);
  
      if (!result.downloads.length) {
        await m.react("✕");
        return m.reply(`✕ Tidak ada media yang bisa diunduh dari link ini.`);
      }
  
      const key = genKey();
      mediaDlSessions.set(key, {
        ts: Date.now(),
        downloads: result.downloads,
        info: {
          platform: result.platform,
          title: result.title,
          owner: result.owner,
          duration: result.duration,
          kind: result.kind,
        },
      });
  
      const best = pickBestDownload(result.downloads);
      const bestIndex = result.downloads.indexOf(best);
      const caption = buildCaption(result, best);
  
      const audioIdx = result.downloads.findIndex((d) => d.type === "audio");
      const buttons =
        audioIdx !== -1 && audioIdx !== bestIndex
          ? [
              {
                name: "quick_reply",
                buttonParamsJson: JSON.stringify({
                  display_text: "♪ Download MP3",
                  id: `${prefix}mediadlget ${key}|${audioIdx}`,
                }),
              },
            ]
          : [];
  
      await sendByType(m, sock, best, caption, buttons);
  
      await m.react("✓");
    } catch (err) {
      await m.react("✕");
      return m.reply(`✕ *ɢᴀɢᴀʟ ᴍᴇɴɢᴜɴᴅᴜʜ*\n\n> ${err.message}`);
    }
  }
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
