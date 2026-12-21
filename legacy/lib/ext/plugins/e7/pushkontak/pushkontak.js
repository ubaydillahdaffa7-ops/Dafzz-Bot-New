'use strict'
Object.defineProperty(exports, "__esModule", { value: true });
const __vxDef = (m) => (m && m.__esModule ? m.default : m);
const __vxExports = {};
const fs = __vxDef(require("fs"));
const path = __vxDef(require("path"));
const { getDatabase } = require("../../../src/lib/dinomd-database.e4.js");
const { getGroupMode } = require("../group/botmode.js");
const te = __vxDef(require("../../../src/lib/dinomd-error.e7.js"));
const config = __vxDef(require("../../../config.e7.js"));
const { resolveAnyLidToJid, isLidConverted, getCachedJid } = require("../../../src/lib/dinomd-lid.e4.js");

const pluginConfig = {
  name: "pushkontak",
  alias: [
    "puskontak",
    "push",
    "stoppush",
    "setjedapush",
    "pushkontak_start",
    "kelolapush",
    "autovcf_on",
    "autovcf_off",
    "kodeunik_on",
    "kodeunik_off",
    "vcftarget_private",
    "vcftarget_group",
    "skipadmin_on",
    "skipadmin_off",
  ],
  category: "pushkontak",
  description: "Push pesan ke semua member grup + auto simpan kontak VCF",
  usage: ".pushkontak",
  example: ".pushkontak",
  isOwner: true,
  isPremium: false,
  isGroup: true,
  isPrivate: false,
  cooldown: 10,
  energi: 0,
  isEnabled: true,
};

if (!global.pushkontakSessions) global.pushkontakSessions = {};

const SESSION_TIMEOUT = 300000;
const SERIAL_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

const axios = __vxDef(require("axios"));
const { getAssetBuffer } = require("../../../src/lib/dinomd-asset-manager.e7.js");

let cachedThumb = null;
let cachedDoc = null;
try {
  if (getAssetBuffer("DAFZZ BOT")) {
    cachedThumb = getAssetBuffer("DAFZZ BOT");
  }
  cachedDoc = fs.readFileSync("./package.json");
} catch { }

function serial(len) {
  let r = "";
  for (let i = 0; i < len; i++)
    r += SERIAL_CHARS[Math.floor(Math.random() * SERIAL_CHARS.length)];
  return r;
}

function buildVcf(contacts) {
  return contacts
    .map((jid) => {
      const num = jid.split("@")[0];
      return `BEGIN:VCARD\nVERSION:3.0\nFN:WA[${serial(2)}] ${num}\nTEL;type=CELL;type=VOICE;waid=${num}:+${num}\nEND:VCARD\n`;
    })
    .join("");
}

function resolveParticipants(metadata, botId, senderJid, skipAdmin = false) {
  return metadata.participants
    .filter((p) => {
      if (skipAdmin && (p.admin === "admin" || p.admin === "superadmin"))
        return false;
      return true;
    })
    .map((p) => {
      if (p.phoneNumber) return p.phoneNumber;
      if (p.jid && !p.jid.endsWith("@lid")) return p.jid;
      if (p.id && !p.id.endsWith("@lid")) return p.id;
      const resolved = resolveAnyLidToJid(p.jid || p.id, metadata.participants);
      if (resolved && !resolved.endsWith("@lid") && !isLidConverted(resolved))
        return resolved;
      const cached = getCachedJid(p.jid || p.id || p.lid || "");
      if (cached && !cached.endsWith("@lid") && !isLidConverted(cached))
        return cached;
      return null;
    })
    .filter((id) => id && id !== botId && !id.includes(senderJid));
}

function getSession(jid) {
  return global.pushkontakSessions[jid] || null;
}

function clearSession(jid) {
  const s = global.pushkontakSessions[jid];
  if (s?.timeout) clearTimeout(s.timeout);
  delete global.pushkontakSessions[jid];
}

function createSession(jid, chatJid) {
  clearSession(jid);
  const session = {
    step: "message",
    message: null,
    chatJid,
    promptId: null,
    startedAt: Date.now(),
    timeout: setTimeout(() => {
      delete global.pushkontakSessions[jid];
    }, SESSION_TIMEOUT),
  };
  global.pushkontakSessions[jid] = session;
  return session;
}

function nativeFlowMsg(m, title, buttons) {
  return {
    interactiveMessage: {
      title,
      footer: config.bot?.name || "DAFZZ BOT",
      image: cachedThumb,
      contextInfo: {
        mentionedJid: [m.sender],
        forwardingScore: 7,
        isForwarded: true,
      },
      nativeFlowMessage: {
        messageParamsJson: JSON.stringify({
          limited_time_offer: {
            text: config.bot?.name || "DAFZZ BOT",
            url: "",
            copy_code: "Push Kontak",
            expiration_time: Date.now() * 7,
          },
          bottom_sheet: {
            in_thread_buttons_limit: 2,
            divider_indices: [1, 2, 3, 4, 5, 999],
            list_title: "Push Kontak",
            button_title: "[info] Pilih Fitur",
          },
          tap_target_configuration: {
            title: " X ",
            description: "bomboclard",
            canonical_url: "https://t.me/DAFZZ BOT",
            domain: "shop.example.com",
            button_index: 0,
          },
        }),
        buttons,
      },
    },
  };
}

async function sendVcf(sock, ownerJid, contacts, groupName) {
  const tmpDir = path.join(process.cwd(), "tmp");
  if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });
  const vcfPath = path.join(tmpDir, `pushkontak_${Date.now()}.vcf`);
  fs.writeFileSync(vcfPath, buildVcf(contacts), "utf8");
  await sock.sendMessage(ownerJid, {
    document: fs.readFileSync(vcfPath),
    fileName: `Kontak_${groupName || "Group"}_${contacts.length}.vcf`,
    mimetype: "text/vcard",
    caption:
      `[save] *AUTO-SAVE KONTAK*\n\n` +
      `[grafik] *Total:* ${contacts.length} kontak\n` +
      `[group] *Grup:* ${groupName || "Unknown"}\n\n` +
      `[WA] _Import file ini ke HP untuk menyimpan semua kontak_`,
  });
  try {
    fs.unlinkSync(vcfPath);
  } catch { }
}

async function handleStop(m) {
  if (!global.statuspush) {
    return m.reply(
      `✕ *GAGAL*\n\n✕ *Tidak ada push kontak yang berjalan saat ini*`,
    );
  }
  global.stoppush = true;
  m.react("[]");
  return m.reply(
    `[] *PUSH DIHENTIKAN*\n\n✓ *Proses push kontak akan segera berhenti*`,
  );
}

function getPushSettings(db) {
  return {
    autoVcf: db.setting("pushAutoVcf") !== false,
    kodeUnik: db.setting("pushKodeUnik") !== false,
    vcfTarget: db.setting("pushVcfTarget") || "private",
    skipAdmin: db.setting("pushSkipAdmin") === true,
    jeda: db.setting("jedaPush") || 5000,
  };
}

async function handleKelola(m, sock) {
  const db = getDatabase();
  const s = getPushSettings(db);
  const p = m.prefix;

  const buttons = [
    {
      name: "single_select",
      buttonParamsJson: JSON.stringify({ has_multiple_buttons: true }),
    },
    {
      name: "single_select",
      buttonParamsJson: JSON.stringify({
        title: "[set] Kelola Push Kontak",
        sections: [
          {
            title: "[save] Auto VCF",
            highlight_label: s.autoVcf ? "ON" : "OFF",
            rows: [
              {
                title: `${s.autoVcf ? "[merah]" : "[hijau]"} Auto VCF: ${s.autoVcf ? "Matikan" : "Nyalakan"}`,
                id: `${p}${s.autoVcf ? "autovcf_off" : "autovcf_on"}`,
                description: "Simpan kontak ke VCF otomatis setelah push",
              },
            ],
          },
          {
            title: "[key] Kode Unik",
            highlight_label: s.kodeUnik ? "ON" : "OFF",
            rows: [
              {
                title: `${s.kodeUnik ? "[merah]" : "[hijau]"} Kode Unik: ${s.kodeUnik ? "Matikan" : "Nyalakan"}`,
                id: `${p}${s.kodeUnik ? "kodeunik_off" : "kodeunik_on"}`,
                description: "Tambah kode random di akhir pesan",
              },
            ],
          },
          {
            title: "[WA] Target VCF",
            highlight_label: s.vcfTarget === "private" ? "Private" : "Group",
            rows: [
              {
                title: `${s.vcfTarget === "private" ? "✓" : "□"} Kirim ke Private Chat`,
                id: `${p}vcftarget_private`,
                description: "VCF dikirim ke chat pribadi owner",
              },
              {
                title: `${s.vcfTarget === "group" ? "✓" : "□"} Kirim ke Group Chat`,
                id: `${p}vcftarget_group`,
                description: "VCF dikirim ke group chat",
              },
            ],
          },
          {
            title: "[owner] Skip Admin",
            highlight_label: s.skipAdmin ? "ON" : "OFF",
            rows: [
              {
                title: `${s.skipAdmin ? "[merah]" : "[hijau]"} Skip Admin: ${s.skipAdmin ? "Matikan" : "Nyalakan"}`,
                id: `${p}${s.skipAdmin ? "skipadmin_off" : "skipadmin_on"}`,
                description: "Lewati admin grup saat push",
              },
            ],
          },
          {
            title: "[waktu] Jeda Push",
            highlight_label: `${(s.jeda / 1000).toFixed(0)}s`,
            rows: [
              {
                title: "[cepat] 3 Detik",
                id: `${p}setjedapush 3000`,
                description: "Cepat, risiko ban tinggi",
              },
              {
                title: "[ulang] 5 Detik",
                id: `${p}setjedapush 5000`,
                description: "Normal, rekomendasi",
              },
              {
                title: "[perisai] 10 Detik",
                id: `${p}setjedapush 10000`,
                description: "Aman dari ban",
              },
              {
                title: "[kura-kura] 15 Detik",
                id: `${p}setjedapush 15000`,
                description: "Sangat aman",
              },
            ],
          },
        ],
        has_multiple_buttons: true,
      }),
    },
    {
      name: "quick_reply",
      buttonParamsJson: JSON.stringify({
        display_text: "[info] Mulai Push",
        id: `${p}pushkontak_start`,
      }),
    },
  ];

  return sock.sendMessage(
    m.chat,
    nativeFlowMsg(
      m,
      `[set] *KELOLA PUSH KONTAK*

` +
      `[doc] *SETTING SAAT INI*\n\n` +
      `[save] Auto VCF: *${s.autoVcf ? "✓ ON" : "✕ OFF"}*\n` +
      `[key] Kode Unik: *${s.kodeUnik ? "✓ ON" : "✕ OFF"}*\n` +
      `[WA] VCF Target: *${s.vcfTarget === "private" ? "Private" : "Group"}*\n` +
      `[owner] Skip Admin: *${s.skipAdmin ? "✓ ON" : "✕ OFF"}*\n` +
      `[waktu] Jeda: *${s.jeda}ms (${(s.jeda / 1000).toFixed(1)}s)*\n\n` +
      `[pin] *Pilih dari tombol di bawah untuk mengubah setting*`,
      buttons,
    ),
    { quoted: m },
  );
}

async function handleSettingToggle(m, settingKey, label, onVal, offVal) {
  const db = getDatabase();
  const cmd = m.command?.toLowerCase();
  const isOn = cmd.endsWith("_on");
  db.setting(settingKey, isOn ? onVal : offVal);
  m.react(isOn ? "✓" : "[merah]");
  await m.reply(
    `${isOn ? "✓" : "[merah]"} *${label} ${isOn ? "DINYALAKAN" : "DIMATIKAN"}*

` + `[set] *${label}:* ${isOn ? "ON" : "OFF"}`,
  );
}

async function handleSetJeda(m, sock) {
  const db = getDatabase();
  const val = parseInt(m.args[1] || m.args[0]);

  if (!val || isNaN(val)) {
    const current = db.setting("jedaPush") || 5000;
    const buttons = [
      {
        name: "single_select",
        buttonParamsJson: JSON.stringify({ has_multiple_buttons: true }),
      },
      {
        name: "single_select",
        buttonParamsJson: JSON.stringify({
          title: "[waktu] Pilih Jeda",
          sections: [
            {
              title: "[waktu] Rekomendasi Jeda Push Kontak",
              highlight_label: "Rekomendasi",
              rows: [
                {
                  title: "[cepat] 3 Detik (Cepat)",
                  id: `${m.prefix}setjedapush 3000`,
                  description: "Risiko ban lebih tinggi",
                },
                {
                  title: "[ulang] 5 Detik (Normal)",
                  id: `${m.prefix}setjedapush 5000`,
                  description: "Rekomendasi untuk pemakaian umum",
                },
                {
                  title: "[perisai] 10 Detik (Aman)",
                  id: `${m.prefix}setjedapush 10000`,
                  description: "Paling aman dari risiko ban",
                },
                {
                  title: "[kura-kura] 15 Detik (Sangat Aman)",
                  id: `${m.prefix}setjedapush 15000`,
                  description: "Untuk grup besar 500+ member",
                },
                {
                  title: "[alam] 30 Detik (Maksimal)",
                  id: `${m.prefix}setjedapush 30000`,
                  description: "Jeda paling lama",
                },
              ],
            },
          ],
          has_multiple_buttons: true,
        }),
      },
    ];
    return sock.sendMessage(
      m.chat,
      nativeFlowMsg(
        m,
        `[waktu] *SET JEDA PUSH KONTAK*\n\n` +
        `[doc] *Mengatur interval antar pengiriman pesan*\n\n` +
        `[waktu] *Jeda saat ini:* ${current}ms (${(current / 1000).toFixed(1)} detik)\n\n` +
        `*PENGGUNAAN:*\n` +
        `[txt] *${m.prefix}setjedapush <milidetik>* — Mengubah jeda push\n\n` +
        `*PENJELASAN:*\n` +
        `1. Jeda adalah waktu tunggu antar pengiriman pesan ke setiap member\n` +
        `2. Semakin kecil jeda, semakin cepat push selesai, tapi risiko ban lebih tinggi\n` +
        `3. Rekomendasi minimal *3000ms* (3 detik) agar aman\n` +
        `4. Nilai maksimal *30000ms* (30 detik)\n\n` +
        `[pin] *Pilih jeda dari tombol di bawah atau ketik manual*`,
        buttons,
      ),
      { quoted: m },
    );
  }

  if (val < 1000 || val > 30000) {
    return m.reply(`✕ *GAGAL*\n\n✕ *Jeda harus antara 1000ms - 30000ms*`);
  }

  db.setting("jedaPush", val);
  m.react("✓");
  return m.reply(
    `✓ *JEDA DIUBAH*\n\n` +
    `[waktu] *Jeda baru:* ${val}ms (${(val / 1000).toFixed(1)} detik)`,
  );
}

async function handlePush(m, sock) {
  const db = getDatabase();
  const groupMode = getGroupMode(m.chat, db);

  if (groupMode !== "pushkontak" && groupMode !== "all") {
    const buttons = [
      {
        name: "quick_reply",
        buttonParamsJson: JSON.stringify({
          display_text: "[unlock] Aktifkan Mode Pushkontak",
          id: `${m.prefix}botmode pushkontak`,
        }),
      },
    ];
    return sock.sendMessage(
      m.chat,
      nativeFlowMsg(
        m,
        `✕ *MODE TIDAK SESUAI*\n\n` +
        `[lock] *Grup ini belum dalam mode pushkontak*\n\n` +
        `*CARA AKTIVASI:*\n` +
        `1. Tekan tombol di bawah untuk mengaktifkan mode pushkontak\n` +
        `2. Setelah mode berubah, ulangi perintah push kontak`,
        buttons,
      ),
      { quoted: m },
    );
  }

  const text = m.text?.trim();

  if (text) {
    return startPush(m, sock, text);
  }

  const s = getPushSettings(db);
  const buttons = [
    {
      name: "single_select",
      buttonParamsJson: JSON.stringify({ has_multiple_buttons: true }),
    },
    {
      name: "single_select",
      buttonParamsJson: JSON.stringify({
        title: "[doc] Pilih Fitur",
        sections: [
          {
            title: "[info] Aksi",
            highlight_label: "Push Kontak",
            rows: [
              {
                title: "[info] Mulai Push (Sesi Input)",
                id: `${m.prefix}pushkontak_start`,
                description: "Input pesan lalu push ke semua member",
              },
              {
                title: "[] Stop Push",
                id: `${m.prefix}stoppush`,
                description: "Hentikan push yang sedang berjalan",
              },
            ],
          },
          {
            title: "[set] Kelola Cepat",
            highlight_label: "Setting",
            rows: [
              {
                title: "[set] Kelola Push Kontak",
                id: `${m.prefix}kelolapush`,
                description: `VCF:${s.autoVcf ? "ON" : "OFF"} | Kode:${s.kodeUnik ? "ON" : "OFF"} | Jeda:${(s.jeda / 1000).toFixed(0)}s`,
              },
              {
                title: "[waktu] Set Jeda Push",
                id: `${m.prefix}setjedapush`,
                description: `Jeda saat ini: ${s.jeda}ms`,
              },
            ],
          },
        ],
        has_multiple_buttons: true,
      }),
    },
    {
      name: "quick_reply",
      buttonParamsJson: JSON.stringify({
        display_text: "[set] Kelola",
        id: `${m.prefix}kelolapush`,
      }),
    },
    {
      name: "quick_reply",
      buttonParamsJson: JSON.stringify({
        display_text: "[info] Mulai Push",
        id: `${m.prefix}pushkontak_start`,
      }),
    },
  ];
  return sock.sendMessage(
    m.chat,
    nativeFlowMsg(
      m,
      `[info] *PUSH KONTAK*\n\n` +
      `[doc] *Kirim pesan ke semua member grup secara otomatis + simpan kontak ke file VCF*\n\n` +
      `*PENGGUNAAN:*\n` +
      `[txt] *${m.prefix}pushkontak <pesan>* — Push langsung dengan pesan\n` +
      `[info] *${m.prefix}pushkontak* — Buka menu interaktif\n` +
      `[] *${m.prefix}stoppush* — Hentikan push yang sedang berjalan\n` +
      `[waktu] *${m.prefix}setjedapush <ms>* — Atur jeda antar pengiriman\n\n` +
      `*PENJELASAN ALUR PENGGUNAAN:*\n` +
      `1. Pastikan grup dalam mode pushkontak: *${m.prefix}botmode pushkontak*\n` +
      `2. Ketik *${m.prefix}pushkontak* lalu pilih "Mulai Push" dari menu\n` +
      `3. Bot akan meminta kamu menginput pesan yang ingin dikirim via reply\n` +
      `4. Setelah konfirmasi, bot mengirim pesan ke setiap member satu per satu\n` +
      `5. Setiap pesan ditambahkan kode unik agar terdeteksi berbeda oleh WhatsApp\n` +
      `6. Setelah selesai, bot otomatis mengirimkan file VCF berisi semua kontak member\n\n` +
      `*INFO:*\n` +
      `[doc] *SETTING*\n\n` +
      `[save] Auto VCF: *${s.autoVcf ? "✓ ON" : "✕ OFF"}*\n` +
      `[key] Kode Unik: *${s.kodeUnik ? "✓ ON" : "✕ OFF"}*\n` +
      `[WA] VCF Target: *${s.vcfTarget === "private" ? "Private" : "Group"}*\n` +
      `[owner] Skip Admin: *${s.skipAdmin ? "✓ ON" : "✕ OFF"}*\n` +
      `[waktu] Jeda: *${s.jeda}ms (${(s.jeda / 1000).toFixed(1)}s)*\n\n` +
      `[key] *Akses:* Owner only`,
      buttons,
    ),
    { quoted: m },
  );
}

async function handleStartSession(m, sock) {
  const db = getDatabase();
  const groupMode = getGroupMode(m.chat, db);

  if (groupMode !== "pushkontak" && groupMode !== "all") {
    return m.reply(
      `✕ *GAGAL*\n\n[lock] *Aktifkan mode pushkontak terlebih dahulu*\n\n[txt] *${m.prefix}botmode pushkontak*`,
    );
  }

  if (global.statuspush) {
    return m.reply(
      `✕ *GAGAL*\n\n[ulang] *Push kontak sedang berjalan*\n\n[] *Ketik* ${m.prefix}stoppush *untuk menghentikan*`,
    );
  }

  if (getSession(m.sender)) {
    return m.reply(
      `[txt] *Sesi push sudah aktif*\n\n[msg] *Reply pesan sebelumnya dengan pesan yang ingin di-push*\n\n✕ *Atau reply* \`batal\` *untuk membatalkan*`,
    );
  }

  const session = createSession(m.sender, m.chat);

  const sent = await m.reply(
    `[info] *SESI PUSH KONTAK*\n\n` +
    `[txt] *Langkah 1/2 — Input Pesan*\n\n` +
    `Abc *Kirim pesan yang ingin di-push ke semua member*\n\n` +
    `[msg] *Reply pesan ini dengan pesan yang ingin dikirim*\n\n` +
    `✕ *Reply* \`batal\` *untuk membatalkan sesi*`,
  );

  session.promptId = sent?.key?.id || null;
  m.react("[txt]");
}

async function startPush(m, sock, text) {
  if (global.statuspush) {
    return m.reply(
      `✕ *GAGAL*\n\n[ulang] *Push kontak sedang berjalan*\n\n[] *Ketik* ${m.prefix}stoppush *untuk menghentikan*`,
    );
  }

  m.react("[info]");

  try {
    const db = getDatabase();
    const metadata = m.groupMetadata;
    const botId = sock.user.id.split(":")[0] + "@s.whatsapp.net";
    const s = getPushSettings(db);
    const participants = resolveParticipants(
      metadata,
      botId,
      m.sender,
      s.skipAdmin,
    );

    if (participants.length === 0) {
      m.react("✕");
      return m.reply(
        `✕ *GAGAL*\n\n✕ *Tidak ada member yang bisa dikirim pesan*`,
      );
    }

    const jedaPush = s.jeda;
    const estimasi = Math.ceil((participants.length * jedaPush) / 60000);

    const buttons = [
      {
        name: "quick_reply",
        buttonParamsJson: JSON.stringify({
          display_text: "[] Stop Push",
          id: `${m.prefix}stoppush`,
        }),
      },
    ];

    await sock.sendMessage(
      m.chat,
      nativeFlowMsg(
        m,
        `[info] *PUSH KONTAK DIMULAI*\n\n` +
        `[txt] *Pesan:* ${text.substring(0, 80)}${text.length > 80 ? "..." : ""}\n` +
        `[group] *Target:* ${participants.length} member\n` +
        `[waktu] *Jeda:* ${jedaPush}ms\n` +
        `[grafik] *Estimasi:* ${estimasi} menit\n` +
        `[save] *Auto VCF:* ${s.autoVcf ? "ON" : "OFF"} | [key] *Kode Unik:* ${s.kodeUnik ? "ON" : "OFF"}\n\n` +
        `[ulang] *Memulai push...*`,
        buttons,
      ),
      { quoted: m },
    );

    global.statuspush = true;
    let success = 0;
    let failed = 0;
    const saved = [];

    for (const member of participants) {
      if (global.stoppush) {
        delete global.stoppush;
        delete global.statuspush;
        await m.reply(
          `[] *PUSH DIHENTIKAN*\n\n` +
          `✓ *Berhasil:* ${success}\n` +
          `✕ *Gagal:* ${failed}\n` +
          `|| *Sisa:* ${participants.length - success - failed}`,
        );
        if (saved.length > 0 && s.autoVcf) {
          const vcfTarget = s.vcfTarget === "group" ? m.chat : m.sender;
          await sendVcf(sock, vcfTarget, saved, metadata.subject);
        }
        return;
      }

      try {
        const msgText = s.kodeUnik ? `${text}\n\n#${serial(6)}` : text;
        await sock.sendMessage(member, { text: msgText });
        saved.push(member);
        success++;
      } catch {
        failed++;
      }

      await new Promise((r) => setTimeout(r, jedaPush));
    }

    delete global.statuspush;
    if (saved.length > 0 && s.autoVcf) {
      const vcfTarget = s.vcfTarget === "group" ? m.chat : m.sender;
      await sendVcf(sock, vcfTarget, saved, metadata.subject);
    }

    m.react("✓");

    const doneButtons = [
      {
        name: "quick_reply",
        buttonParamsJson: JSON.stringify({
          display_text: "[info] Push Ulang",
          id: `${m.prefix}pushkontak_start`,
        }),
      },
    ];

    await sock.sendMessage(
      m.chat,
      nativeFlowMsg(
        m,
        `✓ *PUSH SELESAI*\n\n` +
        `✓ *Berhasil:* ${success}\n` +
        `✕ *Gagal:* ${failed}\n` +
        `[grafik] *Total:* ${participants.length}\n` +
        `[save] *Kontak:* ${saved.length} disimpan\n\n` +
        `[WA] *File VCF telah dikirim ke chat pribadi*`,
        doneButtons,
      ),
      { quoted: m },
    );
  } catch (error) {
    delete global.statuspush;
    m.react("[nuklir]");
    m.reply(te(m.prefix, m.command, m.pushName));
  }
}

async function pushkontakAnswerHandler(m, sock) {
  if (!m.body) return false;
  if (m.isCommand) return false;

  const session = getSession(m.sender);
  if (!session) return false;
  if (m.chat !== session.chatJid) return false;

  const text = m.body.trim();
  const lowText = text.toLowerCase();

  if (["batal", "cancel", "batalkan"].includes(lowText)) {
    clearSession(m.sender);
    await m.reply(
      `✕ *Sesi push kontak dibatalkan*\n\n[info] *Ketik* ${m.prefix}pushkontak *untuk memulai lagi*`,
    );
    return true;
  }

  if (session.step === "message") {
    if (text.length < 1) {
      await m.reply(
        `✕ *Pesan tidak boleh kosong*\n\n[msg] *Reply lagi dengan pesan yang valid*`,
      );
      return true;
    }

    session.message = text;
    session.step = "confirm";

    const db = getDatabase();
    const metadata = m.groupMetadata;
    const botId = sock.user.id.split(":")[0] + "@s.whatsapp.net";
    const s = getPushSettings(db);
    const participants = resolveParticipants(
      metadata,
      botId,
      m.sender,
      s.skipAdmin,
    );
    const jedaPush = s.jeda;
    const estimasi = Math.ceil((participants.length * jedaPush) / 60000);

    const sent = await m.reply(
      `✓ *LANGKAH 2/2 — KONFIRMASI*\n\n` +
      `[txt] *Pesan:* ${text.substring(0, 100)}${text.length > 100 ? "..." : ""}\n` +
      `[group] *Target:* ${participants.length} member\n` +
      `[waktu] *Jeda:* ${jedaPush}ms\n` +
      `[grafik] *Estimasi:* ${estimasi} menit\n\n` +
      `*Reply pesan ini dengan:*\n` +
      `✓ *ya* — Mulai push sekarang\n` +
      `[txt] *ubah* — Ubah pesan yang ingin dikirim\n` +
      `✕ *batal* — Batalkan sesi`,
    );

    session.promptId = sent?.key?.id || session.promptId;
    return true;
  }

  if (session.step === "confirm") {
    if (
      ["ya", "y", "iya", "yes", "lanjut", "confirm", "ok"].includes(lowText)
    ) {
      const pushMessage = session.message;
      clearSession(m.sender);
      await startPush(m, sock, pushMessage);
      return true;
    }

    if (["ubah", "edit", "ganti", "revisi"].includes(lowText)) {
      session.step = "message";
      const sent = await m.reply(
        `[txt] *UBAH PESAN*\n\n` +
        `Abc *Kirim pesan baru yang ingin di-push*\n\n` +
        `[msg] *Reply pesan ini dengan pesan baru*\n\n` +
        `✕ *Reply* \`batal\` *untuk membatalkan*`,
      );
      session.promptId = sent?.key?.id || session.promptId;
      return true;
    }

    await m.reply(
      `✕ *Reply tidak valid*\n\n[msg] *Reply dengan:* \`ya\`, \`ubah\`, atau \`batal\``,
    );
    return true;
  }

  return false;
}

async function handler(m, { sock }) {
  const cmd = m.command?.toLowerCase();
  if (cmd === "stoppush") return handleStop(m);
  if (cmd === "setjedapush") return handleSetJeda(m, sock);
  if (cmd === "pushkontak_start") return handleStartSession(m, sock);
  if (cmd === "kelolapush") return handleKelola(m, sock);
  if (cmd === "autovcf_on" || cmd === "autovcf_off")
    return handleSettingToggle(m, "pushAutoVcf", "Auto VCF", true, false);
  if (cmd === "kodeunik_on" || cmd === "kodeunik_off")
    return handleSettingToggle(m, "pushKodeUnik", "Kode Unik", true, false);
  if (cmd === "vcftarget_private")
    return handleSettingToggle(
      m,
      "pushVcfTarget",
      "VCF Target",
      "private",
      "private",
    );
  if (cmd === "vcftarget_group")
    return handleSettingToggle(
      m,
      "pushVcfTarget",
      "VCF Target",
      "group",
      "group",
    );
  if (cmd === "skipadmin_on" || cmd === "skipadmin_off")
    return handleSettingToggle(m, "pushSkipAdmin", "Skip Admin", true, false);
  return handlePush(m, sock);
}



Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
Object.defineProperty(__vxExports, "pushkontakAnswerHandler", { enumerable: true, get: () => pushkontakAnswerHandler });
Object.defineProperties(exports, Object.getOwnPropertyDescriptors(__vxExports));
