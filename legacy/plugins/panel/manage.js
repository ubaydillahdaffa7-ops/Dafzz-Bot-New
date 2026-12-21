/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = fileURLToPath(new URL('.', import.meta.url));
let module = { exports: {} };
let exports = module.exports;

const {
  ensureDB,
  loadPanelDB,
  savePanelDB,
  loadUsersDB,
  saveUsersDB,
  isResellerFn,
  fallbackPrefix,
  suspendServer,
  unsuspendServer,
  deleteServer,
  deleteUser,
  getServerDetails,
  fetchAllServers,
  fetchAllUsers,
  powerActionServer,
  reinstallServer
} = require("../../lib/cpanelHelper");

let handler = async (m, { lena, command, text, isCreator, Reply }) => {
  ensureDB();

  const domain = global.domain;
  const apikey = global.apikey;
  if (!domain || !apikey) {
    return Reply("Maaf, pengaturan panel belum lengkap (global.domain & global.apikey).");
  }

  const isReseller = isResellerFn(m.sender);
  const cmd = String(command || "").toLowerCase();
  const args = (text || "").trim().split(/\s+/);
  const targetId = args[0];

  const requireAdmin = () => {
    if (!isCreator && !isReseller) {
      Reply("Maaf, akses ditolak. Fitur ini terbatas untuk Reseller dan Owner.");
      return false;
    }
    return true;
  };

  switch (cmd) {
    case "suspend": {
      if (!requireAdmin()) return;
      if (!targetId) return Reply(`Format penggunaan: ${fallbackPrefix}suspend <ID Server>`);
      await m.reply(`◌ Memproses suspend server ID: ${targetId}...`);
      const ok = await suspendServer(targetId);
      if (ok) {
        return Reply(`✓ Server #${targetId} berhasil di-suspend.`);
      } else {
        return Reply(`✕ Gagal men-suspend server #${targetId}. Pastikan ID benar.`);
      }
    }

    case "unsuspend": {
      if (!requireAdmin()) return;
      if (!targetId) return Reply(`Format penggunaan: ${fallbackPrefix}unsuspend <ID Server>`);
      await m.reply(`◌ Memproses unsuspend server ID: ${targetId}...`);
      const ok = await unsuspendServer(targetId);
      if (ok) {
        return Reply(`✓ Server #${targetId} berhasil di-unsuspend (aktif kembali).`);
      } else {
        return Reply(`✕ Gagal meng-unsuspend server #${targetId}. Pastikan ID benar.`);
      }
    }

    case "delusr": {
      if (!isCreator) return Reply("Maaf, perintah ini khusus Owner Bot.");
      if (!targetId) return Reply(`Format penggunaan: ${fallbackPrefix}delusr <ID User>`);
      await m.reply(`◌ Memproses penghapusan user #${targetId}...`);
      const ok = await deleteUser(targetId);
      if (ok) {
        const users = loadUsersDB().filter(u => String(u.id) !== String(targetId));
        saveUsersDB(users);
        return Reply(`✓ User #${targetId} berhasil dihapus dari panel.`);
      } else {
        return Reply(`✕ Gagal menghapus user #${targetId}. Periksa ID atau pastikan server milik user sudah dihapus terlebih dahulu.`);
      }
    }

    case "cekserver":
    case "detailsrv": {
      if (!requireAdmin()) return;
      if (!targetId) return Reply(`Format penggunaan: ${fallbackPrefix}cekserver <ID Server>`);
      await m.reply(`⌕ Mengambil data server #${targetId}...`);
      const srv = await getServerDetails(targetId);
      if (!srv) return Reply(`✕ Server #${targetId} tidak ditemukan.`);

      const lim = srv.limits || {};
      const user = srv.relationships?.user?.attributes || {};
      const alloc = srv.relationships?.allocations?.data?.[0]?.attributes || {};

      const msg = `▣ *DETAIL SERVER #${srv.id}*
────────────────────────
 *Nama*: ${srv.name}
 *Deskripsi*: ${srv.description || "-"}
◈ *Identifier*: \`${srv.identifier}\`
◉ *Pemilik*: ${user.username || "-"} (${user.email || "-"})
◎ *Alokasi / IP*: ${alloc.ip_alias || alloc.ip || "-"}:${alloc.port || "-"}
⌁ *Status*: ${srv.suspended ? " Suspended" : " Active"}

 *SPESIFIKASI LIMIT*:
 RAM: ${lim.memory === 0 ? "Unlimited" : lim.memory + " MB"}
 Disk: ${lim.disk === 0 ? "Unlimited" : lim.disk + " MB"}
⌬ CPU: ${lim.cpu === 0 ? "Unlimited" : lim.cpu + "%"}
▣ Swap: ${lim.swap} MB
────────────────────────`;
      return Reply(msg);
    }

    case "totalserver": {
      if (!requireAdmin()) return;
      await m.reply(`◌ Menghitung statistik panel...`);
      const servers = await fetchAllServers();
      const users = await fetchAllUsers();

      const totalSrv = servers.length;
      const suspendedSrv = servers.filter(s => s.suspended).length;
      const activeSrv = totalSrv - suspendedSrv;
      const totalUser = users.length;

      const stats = ` *STATISTIK PANEL CPANEL*
────────────────────────
◎ *Domain*: ${domain}
▣ *Total Server*: ${totalSrv}
 *Server Aktif*: ${activeSrv}
 *Server Suspended*: ${suspendedSrv}
◉ *Total Pengguna*: ${totalUser}
────────────────────────`;
      return Reply(stats);
    }

    case "listsrvoff": {
      if (!requireAdmin()) return;
      await m.reply(`⌕ Memeriksa server yang offline / suspended...`);
      const servers = await fetchAllServers();
      const offServers = servers.filter(s => s.suspended);

      if (offServers.length === 0) {
        return Reply(`✓ Tidak ada server yang sedang suspended / offline.`);
      }

      let resText = ` *DAFTAR SERVER SUSPENDED / OFF (${offServers.length})*\n────────────────────────\n`;
      offServers.forEach((s, i) => {
        resText += `*${i + 1}.* [ID: ${s.id}] *${s.name}*\n> Identifier: \`${s.identifier}\`\n\n`;
      });
      resText += `_Gunakan ${fallbackPrefix}clearoff untuk membersihkan semua server ini._`;
      return Reply(resText);
    }

    case "clearoff": {
      if (!isCreator) return Reply("Fitur pembersihan massal (clearoff) khusus Owner.");
      await m.reply(`◌ Memulai pembersihan server offline / suspended...`);
      const servers = await fetchAllServers();
      const offServers = servers.filter(s => s.suspended);

      if (offServers.length === 0) {
        return Reply(`✓ Tidak ada server suspended untuk dibersihkan.`);
      }

      let deleted = 0;
      let failed = 0;
      for (const s of offServers) {
        const ok = await deleteServer(s.id);
        if (ok) deleted++;
        else failed++;
        await new Promise(r => setTimeout(r, 1000));
      }

      return Reply(` *HASIL CLEAROFF*:
────────────────────────
✓ Berhasil Dihapus: *${deleted}*
✕ Gagal: *${failed}*
 Total: *${offServers.length}* server suspended
────────────────────────`);
    }

    case "startsrv":
    case "restartsrv":
    case "stopsrv": {
      if (!requireAdmin()) return;
      if (!targetId) return Reply(`Format penggunaan: ${fallbackPrefix}${cmd} <ID / Identifier Server>`);

      let identifier = targetId;
      if (/^\d+$/.test(targetId)) {
        const srv = await getServerDetails(targetId);
        if (srv && srv.identifier) identifier = srv.identifier;
      }

      const signal = cmd === "startsrv" ? "start" : cmd === "restartsrv" ? "restart" : "stop";
      await m.reply(`◌ Mengirim sinyal *${signal.toUpperCase()}* ke server \`${identifier}\`...`);
      const ok = await powerActionServer(identifier, signal);
      if (ok) {
        return Reply(`✓ Sinyal *${signal.toUpperCase()}* berhasil dikirim ke server \`${identifier}\`.`);
      } else {
        return Reply(`✕ Gagal mengirim sinyal ke server. Pastikan global.capikey valid dan server aktif.`);
      }
    }

    case "reinstallsrv": {
      if (!requireAdmin()) return;
      if (!targetId) return Reply(`Format penggunaan: ${fallbackPrefix}reinstallsrv <ID Server>`);
      await m.reply(`◌ Mengirim perintah Reinstall ke server #${targetId}...`);
      const ok = await reinstallServer(targetId);
      if (ok) {
        return Reply(`✓ Server #${targetId} sedang di-reinstall.`);
      } else {
        return Reply(`✕ Gagal mengirim perintah reinstall.`);
      }
    }
  }
};

handler.command = ['suspend', 'unsuspend', 'delusr', 'cekserver', 'startsrv', 'restartsrv', 'stopsrv', 'reinstallsrv'];

module.exports = handler;

export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
