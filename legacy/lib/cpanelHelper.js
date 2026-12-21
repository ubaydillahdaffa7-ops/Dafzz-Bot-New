/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const fetch = require("node-fetch");

const DB_DIR = path.join(process.cwd(), "library/database");
const DB_USERS = path.join(DB_DIR, "panel_users.json");
const DB_PANELS = path.join(DB_DIR, "panel_panels.json");
const DB_NOTIF = path.join(DB_DIR, "panel_notif.json");

function ensureDB() {
  if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
  if (!fs.existsSync(DB_USERS)) fs.writeFileSync(DB_USERS, "[]", "utf8");
  if (!fs.existsSync(DB_PANELS)) fs.writeFileSync(DB_PANELS, "[]", "utf8");
  if (!fs.existsSync(DB_NOTIF)) fs.writeFileSync(DB_NOTIF, "[]", "utf8");
}

function readJSON(file) {
  ensureDB();
  try {
    const raw = fs.readFileSync(file, "utf8");
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeJSON(file, data) {
  ensureDB();
  fs.writeFileSync(file, JSON.stringify(data, null, 2), "utf8");
}

function loadPanelDB() {
  return readJSON(DB_PANELS);
}

function savePanelDB(db) {
  writeJSON(DB_PANELS, db);
}

function loadUsersDB() {
  return readJSON(DB_USERS);
}

function saveUsersDB(db) {
  writeJSON(DB_USERS, db);
}

function loadNotifDB() {
  return readJSON(DB_NOTIF);
}

function saveNotifDB(db) {
  writeJSON(DB_NOTIF, db);
}

function upsertPanel(serverId, patch) {
  const db = loadPanelDB();
  const idx = db.findIndex((x) => String(x.serverId) === String(serverId));
  if (idx >= 0) db[idx] = { ...db[idx], ...patch, serverId: Number(serverId) || serverId };
  else db.push({ ...patch, serverId: Number(serverId) || serverId });
  savePanelDB(db);
  return db;
}

const fallbackPrefix = typeof global.prefix === "string" ? global.prefix : ".";

function normalizePhone(n) {
  n = String(n || "").replace(/\D/g, "");
  if (n.startsWith("0")) n = "62" + n.slice(1);
  if (!n.startsWith("62")) n = "62" + n;
  return n;
}

function toServerName(username) {
  let up = String(username || "").toUpperCase().trim();
  if (up.endsWith("STORE") && !up.includes(" ")) up = up.replace(/STORE$/, " STORE");
  return up;
}

const isResellerFn = typeof global.isReseller === "function" ? global.isReseller : () => false;
const DAY_MS = 24 * 60 * 60 * 1000;

function daysLeftFromExpiry(expiresAt) {
  const exp = Number(expiresAt || 0);
  if (!exp) return 0;
  return Math.ceil((exp - Date.now()) / DAY_MS);
}

function getApiHeaders() {
  return {
    "Authorization": `Bearer ${global.apikey}`,
    "Accept": "application/vnd.pterodactyl.v1+json",
    "Content-Type": "application/json"
  };
}

async function apiGET(endpoint) {
  const url = endpoint.startsWith("http") ? endpoint : `${global.domain}/api/application${endpoint}`;
  const res = await fetch(url, { method: "GET", headers: getApiHeaders() });
  return res;
}

async function apiPOST(endpoint, body = null) {
  const url = endpoint.startsWith("http") ? endpoint : `${global.domain}/api/application${endpoint}`;
  const options = { method: "POST", headers: getApiHeaders() };
  if (body) options.body = JSON.stringify(body);
  const res = await fetch(url, options);
  return res;
}

async function apiDELETE(endpoint) {
  const url = endpoint.startsWith("http") ? endpoint : `${global.domain}/api/application${endpoint}`;
  const res = await fetch(url, { method: "DELETE", headers: getApiHeaders() });
  return res;
}

async function apiPATCH(endpoint, body) {
  const url = endpoint.startsWith("http") ? endpoint : `${global.domain}/api/application${endpoint}`;
  const res = await fetch(url, { method: "PATCH", headers: getApiHeaders(), body: JSON.stringify(body) });
  return res;
}

async function suspendServer(serverId) {
  try {
    const res = await apiPOST(`/servers/${serverId}/suspend`);
    return res.ok;
  } catch {
    return false;
  }
}

async function unsuspendServer(serverId) {
  try {
    const res = await apiPOST(`/servers/${serverId}/unsuspend`);
    return res.ok;
  } catch {
    return false;
  }
}

async function deleteServer(serverId) {
  try {
    const res = await apiDELETE(`/servers/${serverId}/force`);
    return res.ok;
  } catch {
    return false;
  }
}

async function deleteUser(userId) {
  try {
    const res = await apiDELETE(`/users/${userId}`);
    return res.ok;
  } catch {
    return false;
  }
}

async function checkServerExists(serverId) {
  try {
    const res = await apiGET(`/servers/${serverId}`);
    return res.ok;
  } catch {
    return false;
  }
}

async function getServerDetails(serverId) {
  try {
    const res = await apiGET(`/servers/${serverId}?include=allocations,user`);
    if (!res.ok) return null;
    const json = await res.json();
    return json?.attributes || null;
  } catch {
    return null;
  }
}

async function fetchAllServers() {
  try {
    let servers = [];
    let page = 1;
    let totalPages = 1;
    while (page <= totalPages && page <= 10) {
      const res = await apiGET(`/servers?page=${page}`);
      if (!res.ok) break;
      const json = await res.json();
      if (Array.isArray(json?.data)) {
        servers = servers.concat(json.data.map(x => x.attributes));
      }
      totalPages = json?.meta?.pagination?.total_pages || 1;
      page++;
    }
    return servers;
  } catch {
    return [];
  }
}

async function fetchAllUsers() {
  try {
    let users = [];
    let page = 1;
    let totalPages = 1;
    while (page <= totalPages && page <= 10) {
      const res = await apiGET(`/users?page=${page}`);
      if (!res.ok) break;
      const json = await res.json();
      if (Array.isArray(json?.data)) {
        users = users.concat(json.data.map(x => x.attributes));
      }
      totalPages = json?.meta?.pagination?.total_pages || 1;
      page++;
    }
    return users;
  } catch {
    return [];
  }
}

async function powerActionServer(serverIdentifier, action) {
  try {
    const url = `${global.domain}/api/client/servers/${serverIdentifier}/power`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${global.capikey || global.apikey}`,
        "Accept": "application/json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ signal: action })
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function reinstallServer(serverId) {
  try {
    const res = await apiPOST(`/servers/${serverId}/reinstall`);
    return res.ok;
  } catch {
    return false;
  }
}

async function getServerAllocations(nodeId) {
  try {
    const res = await apiGET(`/nodes/${nodeId}/allocations`);
    if (!res.ok) return [];
    const data = await res.json();
    return data.data || [];
  } catch {
    return [];
  }
}

function getNotifState(serverId) {
  const db = loadNotifDB();
  const s = db.find((x) => String(x.serverId) === String(serverId));
  return { db, state: s || null };
}

function hasSent(serverId, key) {
  const { state } = getNotifState(serverId);
  if (!state) return false;
  const arr = Array.isArray(state.sent) ? state.sent : [];
  return arr.includes(String(key));
}

function markSent(serverId, key) {
  const { db, state } = getNotifState(serverId);
  const k = String(key);
  if (!state) {
    db.push({ serverId: Number(serverId) || serverId, sent: [k], updatedAt: Date.now() });
  } else {
    const sent = Array.isArray(state.sent) ? state.sent : [];
    if (!sent.includes(k)) sent.push(k);
    state.sent = sent;
    state.updatedAt = Date.now();
  }
  saveNotifDB(db);
}

const DB_NOTIF_CFG = path.join(DB_DIR, "notif_settings.json");
let nodemailer;
try {
  nodemailer = require("nodemailer");
} catch (e) {
  nodemailer = null;
}

function getNotifConfig() {
  const def = {
    mode: "both",
    smtp: {
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      user: "",
      pass: ""
    }
  };
  try {
    if (fs.existsSync(DB_NOTIF_CFG)) {
      return { ...def, ...JSON.parse(fs.readFileSync(DB_NOTIF_CFG, "utf8")) };
    }
  } catch {}
  return def;
}

function saveNotifConfig(cfg) {
  try {
    fs.writeFileSync(DB_NOTIF_CFG, JSON.stringify(cfg, null, 2), "utf8");
  } catch (err) {
    console.error("Gagal simpan notif_settings.json:", err.message);
  }
}

async function sendNotificationEmail(toEmail, subject, textContent, htmlContent) {
  try {
    if (!toEmail || !toEmail.includes("@")) return false;
    const config = getNotifConfig();
    const smtp = config.smtp || {};
    if (!smtp.user || !smtp.pass) {
      console.log(`[AutoNotify Email] SMTP belum disetel. Melewati pengiriman email ke ${toEmail}`);
      return false;
    }
    if (!nodemailer) {
      console.log(`[AutoNotify Email] Module nodemailer tidak tersedia.`);
      return false;
    }
    const transporter = nodemailer.createTransport({
      host: smtp.host || "smtp.gmail.com",
      port: Number(smtp.port) || 465,
      secure: smtp.secure !== false,
      auth: {
        user: smtp.user,
        pass: smtp.pass
      }
    });
    await transporter.sendMail({
      from: `"${global.botname || 'Server Notification'}" <${smtp.user}>`,
      to: toEmail,
      subject: subject,
      text: textContent,
      html: htmlContent || `<p>${textContent.replace(/\n/g, '<br>')}</p>`
    });
    console.log(`[AutoNotify Email] Sukses kirim email pengingat ke ${toEmail}`);
    return true;
  } catch (err) {
    console.error(`[AutoNotify Email Error] Gagal kirim email ke ${toEmail}:`, err.message);
    return false;
  }
}

function buildReminderEmailHtml({ daysLeft, serverName, serverId, username }) {
  const isExp = daysLeft <= 0;
  const lead = isExp
    ? `Masa aktif server Anda telah <b>EXPIRED</b> dan server telah dinonaktifkan (suspended). Silakan segera lakukan perpanjangan agar server dapat diaktifkan kembali.`
    : `Server Anda akan mencapai batas masa aktif dalam waktu <b>${daysLeft} hari lagi</b>. Mohon segera lakukan perpanjangan agar tidak mengalami penghentian layanan.`;

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: Arial, sans-serif; background-color: #f7fafc; margin: 0; padding: 20px;">
  <div style="max-width: 560px; margin: auto; background: #ffffff; border-radius: 10px; border: 1px solid #e2e8f0; overflow: hidden;">
    <div style="background: ${isExp ? '#e53e3e' : '#dd6b20'}; color: #ffffff; padding: 20px; text-align: center;">
      <h2 style="margin: 0;">▲ Peringatan Masa Aktif Server</h2>
    </div>
    <div style="padding: 24px; color: #2d3748; line-height: 1.6;">
      <p>Halo <b>${username || 'Pelanggan'}</b>,</p>
      <p>${lead}</p>
      <div style="background: #edf2f7; border-radius: 8px; padding: 14px; margin: 18px 0;">
        <div style="padding: 4px 0;"> <b>Nama Server:</b> ${serverName}</div>
        <div style="padding: 4px 0;">◈ <b>Server ID:</b> #${serverId}</div>
        <div style="padding: 4px 0;">◌ <b>Sisa Hari:</b> <span style="color: ${isExp ? '#e53e3e' : '#dd6b20'}; font-weight: bold;">${isExp ? 'EXPIRED (Suspended)' : daysLeft + ' Hari'}</span></div>
      </div>
      <p>Untuk memperpanjang server, silakan gunakan perintah <code>${fallbackPrefix}renew ${serverId}</code> pada WhatsApp Bot atau hubungi admin.</p>
    </div>
    <div style="background: #f7fafc; padding: 14px; text-align: center; font-size: 12px; color: #718096; border-top: 1px solid #e2e8f0;">
      &copy; 2026 ${global.botname || 'DAFZZ BOT'} - Automated Notification System
    </div>
  </div>
</body>
</html>`;
}

function clearNotifState(serverId) {
  const db = loadNotifDB().filter((x) => String(x.serverId) !== String(serverId));
  saveNotifDB(db);
}

function buildReminderText({ daysLeft, serverName, serverId, mentionTag }) {
  if (daysLeft > 0) {
    const lines = [
      `Halo Kak ${mentionTag}, panel *${serverName}* kamu akan expired dalam waktu *${daysLeft} hari*.`,
      `Pastikan kamu segera melakukan perpanjangan ya agar data tetap aman.`,
      `Untuk renew, silakan gunakan perintah *${fallbackPrefix}renew ${serverId}* atau hubungi admin.`,
      `— ${global.botname || "Bot"}`,
    ];
    if (daysLeft === 7) lines[1] = `Waktu masih cukup, namun kami sarankan untuk segera memperpanjang.`;
    if (daysLeft === 5) lines[1] = `Masa aktif hampir habis, jangan sampai lupa ya.`;
    if (daysLeft === 3) lines[1] = `Hanya tersisa 3 hari. Segera renew untuk menghindari penangguhan.`;
    if (daysLeft === 1) lines[1] = `Peringatan terakhir: Panel kamu akan expired besok.`;
    return lines.join("\n");
  }

  return [
    `Pemberitahuan untuk Kak ${mentionTag},`,
    `Masa aktif panel *${serverName}* kamu telah *EXPIRED*.`,
    `Saat ini server telah di-suspend. Apabila ingin mengaktifkannya kembali, silakan lakukan perpanjangan.`,
    `Ketik: *${fallbackPrefix}renew ${serverId}* atau hubungi admin.`,
  ].join("\n");
}

async function checkAndSuspendExpiredServers(client) {
  const sock = client || global.dinomd;
  const panelDB = loadPanelDB();
  const notifCfg = getNotifConfig();
  const mode = notifCfg.mode || "both";
  const thresholds = [7, 5, 3, 1, 0];
  let updated = false;

  for (const p of panelDB) {
    if (!p.expiresAt) continue;

    const dLeft = daysLeftFromExpiry(p.expiresAt);
    let key = null;
    if (dLeft <= 0) key = 0;
    else if (thresholds.includes(dLeft)) key = dLeft;

    if (key === null) continue;

    if (hasSent(p.serverId, key)) continue;

    if (key === 0 && !p.suspended) {
      const exists = await checkServerExists(p.serverId);
      if (exists) {
        const ok = await suspendServer(p.serverId);
        if (ok) {
          p.suspended = true;
          updated = true;
        }
      } else {
        p.suspended = true;
        updated = true;
      }
    }

    const ownerPhone = normalizePhone(p.owner || "");
    const serverName = p.name || "Unnamed";
    const serverId = p.serverId;
    const userEmail = p.email || null;
    const username = p.username || "User";

    if ((mode === "dm" || mode === "both") && ownerPhone && sock) {
      try {
        const jid = `${ownerPhone}@s.whatsapp.net`;
        const mentionTag = `@${ownerPhone}`;
        const teks = buildReminderText({
          daysLeft: dLeft <= 0 ? 0 : dLeft,
          serverName,
          serverId,
          mentionTag,
        });
        await sock.sendMessage(jid, { text: teks, mentions: [jid] });
      } catch (e) {
        console.error(`[AutoNotify DM Error] Gagal kirim ke ${ownerPhone}:`, e.message);
      }
    }

    if ((mode === "email" || mode === "both") && userEmail) {
      try {
        const isExp = dLeft <= 0;
        const subject = isExp
          ? `[EXPIRED] Pemberitahuan Masa Aktif Server #${serverId} (${serverName})`
          : `[PERINGATAN] Sisa ${dLeft} Hari Masa Aktif Server #${serverId} (${serverName})`;
        const textEmail = buildReminderText({
          daysLeft: dLeft <= 0 ? 0 : dLeft,
          serverName,
          serverId,
          mentionTag: username,
        });
        const htmlEmail = buildReminderEmailHtml({
          daysLeft: dLeft <= 0 ? 0 : dLeft,
          serverName,
          serverId,
          username,
        });
        await sendNotificationEmail(userEmail, subject, textEmail, htmlEmail);
      } catch (e) {
        console.error(`[AutoNotify Email Error] Gagal kirim ke ${userEmail}:`, e.message);
      }
    }

    markSent(p.serverId, key);
  }

  if (updated) savePanelDB(panelDB);
}

async function checkAndCleanupExpiredServers() {
  const panelDB = loadPanelDB();
  const now = Date.now();
  const CLEANUP_DAYS = 14;
  let updated = false;

  for (const p of panelDB) {
    if (!p.expiresAt) continue;

    const expiredSince = now - p.expiresAt;
    const expiredDays = Math.floor(expiredSince / DAY_MS);

    if (expiredDays > CLEANUP_DAYS && p.suspended) {
      const exists = await checkServerExists(p.serverId);
      if (exists) {
        const ok = await deleteServer(p.serverId);
        if (ok) {
          updated = true;
          clearNotifState(p.serverId);
        }
      } else {
        updated = true;
        clearNotifState(p.serverId);
      }
    }
  }

  if (updated) {
    const newDB = loadPanelDB().filter((p) => {
      if (!p.expiresAt) return true;
      const expiredSince = now - p.expiresAt;
      const expiredDays = Math.floor(expiredSince / DAY_MS);
      return expiredDays <= CLEANUP_DAYS || !p.suspended;
    });
    savePanelDB(newDB);
  }
}

let expirationInterval = null;
let cleanupInterval = null;

function startExpirationWatcher(client) {
  const sock = client || global.dinomd;
  if (expirationInterval) clearInterval(expirationInterval);
  if (cleanupInterval) clearInterval(cleanupInterval);

  expirationInterval = setInterval(() => {
    checkAndSuspendExpiredServers(sock).catch(console.error);
  }, 60 * 1000);

  cleanupInterval = setInterval(() => {
    checkAndCleanupExpiredServers().catch(console.error);
  }, 3600 * 1000);
}

module.exports = {
  ensureDB,
  loadPanelDB,
  savePanelDB,
  loadUsersDB,
  saveUsersDB,
  loadNotifDB,
  saveNotifDB,
  upsertPanel,
  fallbackPrefix,
  normalizePhone,
  toServerName,
  isResellerFn,
  DAY_MS,
  daysLeftFromExpiry,
  apiGET,
  apiPOST,
  apiDELETE,
  apiPATCH,
  suspendServer,
  unsuspendServer,
  deleteServer,
  deleteUser,
  checkServerExists,
  getServerDetails,
  fetchAllServers,
  fetchAllUsers,
  powerActionServer,
  reinstallServer,
  getServerAllocations,
  getNotifState,
  hasSent,
  markSent,
  clearNotifState,
  buildReminderText,
  buildReminderEmailHtml,
  getNotifConfig,
  saveNotifConfig,
  sendNotificationEmail,
  startExpirationWatcher,
};
