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


let handler = async (m, { dinomd, text, command, isCreator, Reply }) => {
    if (!isCreator) return Reply("✕ Fitur ini khusus untuk Owner Bot!");

    const cmd = String(command || "").toLowerCase();

    if (cmd === "setpanelurl") {
        if (!text) return Reply("◈ Format: .setpanelurl https://panel-kamu.com");
        global.panelBaseUrl = text.trim().replace(/\/+$/, "");
        return Reply(`✓ global.panelBaseUrl diubah jadi:\n${global.panelBaseUrl}\n\n_(sementara, biar permanen ubah juga di settings.js)_`);
    }

    if (cmd === "setapikeynotifam") {
        if (!text) return Reply("◈ Format: .setapikeynotifam API_KEY_DARI_PANEL");
        global.apikeyNotifAm = text.trim();
        return Reply(`✓ global.apikeyNotifAm berhasil diset.\n\n_(sementara, biar permanen ubah juga di settings.js)_`);
    }

    if (cmd === "amnotifstatus") {
        const panelUrl = global.panelBaseUrl || "";
        const apiKey = global.apikeyNotifAm || "";
        const interval = global.amNotifIntervalMs || 30000;

        let msg = "☰ *STATUS AUTO NOTIF AM PREMIUM*\n\n";
        msg += `◎ Panel URL: ${panelUrl ? "✓ " + panelUrl : "✕ belum diset"}\n`;
        msg += `⌗ API Key: ${apiKey ? "✓ (" + apiKey.length + " karakter)" : "✕ belum diset"}\n`;
        msg += `◷ Interval polling: ${Math.round(interval / 1000)} detik\n`;
        msg += `◈ Endpoint: ${panelUrl || "(panel url)"}/api/v1/alightmotion/notifications\n\n`;

        if (!panelUrl || !apiKey) {
            msg += "▲ Belum lengkap, notif otomatis belum jalan.\n";
            msg += "Set dulu:\n";
            msg += "• .setpanelurl https://panel-kamu.com\n";
            msg += "• .setapikeynotifam API_KEY (buat lewat halaman API Key panel, developer/owner)";
        } else {
            msg += "✓ Konfigurasi lengkap, bot bakal auto-cek notif tiap interval di atas.";
        }

        return Reply(msg);
    }

    if (cmd === "amnotiftest") {
        const panelUrl = String(global.panelBaseUrl || "").replace(/\/+$/, "");
        const apiKey = global.apikeyNotifAm;
        if (!panelUrl || !apiKey) {
            return Reply("✕ Panel URL / API key belum diset. Cek .amnotifstatus dulu.");
        }

        await dinomd.sendMessage(m.chat, { react: { text: "◌", key: m.key } });
        try {
            const axios = require("axios");
            const res = await axios.get(`${panelUrl}/api/v1/alightmotion/notifications`, {
                params: { since: 0 },
                headers: { "x-api-key": apiKey },
                timeout: 15000
            });
            const body = res.data;
            if (!body || body.success !== true) {
                await dinomd.sendMessage(m.chat, { react: { text: "✕", key: m.key } });
                return Reply(`✕ Panel merespons tapi gagal: ${(body && body.message) || "response tidak valid"}`);
            }
            const events = Array.isArray(body.data) ? body.data : [];
            await dinomd.sendMessage(m.chat, { react: { text: "✓", key: m.key } });
            return Reply(`✓ Koneksi ke panel OK!\n▣ Total event tersimpan: ${events.length}\n◈ lastId: ${body.lastId}`);
        } catch (err) {
            await dinomd.sendMessage(m.chat, { react: { text: "✕", key: m.key } });
            const errorMsg = err.response?.data?.message || err.message;
            if (err.response?.status === 401) {
                return Reply("✕ API key tidak valid/nonaktif. Cek lagi API Key di panel.");
            }
            if (err.response?.status === 403) {
                return Reply("✕ Role API key ini gak boleh akses endpoint notif (harus developer/owner).");
            }
            return Reply(`✕ Gagal konek ke panel: ${errorMsg}`);
        }
    }
};

handler.command = ['setpanelurl', 'setapikeynotifam', 'amnotifstatus', 'amnotiftest'];
handler.owner = true;

module.exports = handler;


export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
