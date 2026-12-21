// store/addstok — satu file: metadata + kode fitur (gabungan dari engine7/plugins/store/addstok.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "addstok",
  "command": [
    "addstok",
    "addstock",
    "importstok",
    "importstock"
  ],
  "category": "store",
  "desc": "[box] Tambah stok item ke produk (hanya di private chat)",
  "usage": ".addstok <nomor_produk>|<detail> atau .addstok <nomor> <jumlah> (fisik)",
  "owner": true,
  "group": false,
  "private": true,
  "premium": false,
  "cooldown": 3,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/store").split('\\').join('/')
module.exports = __vx.plugin("store/addstok", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/addstok.js'
  const __vxExports = {};
  const { getDatabase } = require("../../lib/ext/src/lib/dinomd-database.e4.js");
  
  const pluginConfig = {
    name: "addstok",
    alias: ["addstock", "importstok", "importstock"],
    category: "store",
    description: "[box] Tambah stok item ke produk (hanya di private chat)",
    usage:
      ".addstok <nomor_produk>|<detail> atau .addstok <nomor> <jumlah> (fisik)",
    example: ".addstok 1|Email: user@mail.com;;Password: pass123",
    isOwner: true,
    isPremium: false,
    isGroup: false,
    isPrivate: true,
    cooldown: 3,
    energi: 0,
    isEnabled: true,
  };
  
  async function handler(m, { sock }) {
    if (m.isGroup) {
      return m.reply(
        `✕ *Akses Ditolak*\n\n` +
          `Untuk menjaga privasi data stok [perisai], penambahan stok hanya dapat dilakukan di *private chat*.\n\n` +
          `Silakan chat bot secara langsung [WA]`,
      );
    }
  
    const db = getDatabase();
    const products = db.setting("storeProducts") || [];
  
    if (products.length === 0) {
      return m.reply(
        `[objek] *Belum ada produk.*\n\nTambahkan produk terlebih dahulu: \`${m.prefix}addproduk\` +`,
      );
    }
  
    const text = m.text?.trim() || "";
    const pipeIdx = text.indexOf("|");
  
    if (pipeIdx === -1) {
      const productNo = parseInt(text.split(/\s+/)[0]) - 1;
  
      if (!isNaN(productNo) && productNo >= 0 && productNo < products.length) {
        const product = products[productNo];
  
        if (product.type === "fisik") {
          const addCount = parseInt(text.split(/\s+/)[1]);
          if (!isNaN(addCount) && addCount > 0) {
            product.stock = (product.stock === -1 ? 0 : product.stock) + addCount;
            db.setting("storeProducts", products);
            await m.react("✓");
            return m.reply(
              `[box] *STOK FISIK DITAMBAHKAN*\n\n` +
                `[label] Produk: *${product.name}*\n` +
                `+ Ditambahkan: *${addCount} pcs*\n` +
                `[grafik] Total stok: *${product.stock} pcs*\n\n` +
                `_Tambah lagi: \`${m.prefix}addstok ${productNo + 1} <jumlah>\`_`,
            );
          }
  
          return m.reply(
            `[box] *TAMBAH STOK FISIK*\n\n` +
              `Produk *${product.name}* bertipe **Fisik** [box]\n\n` +
              `Format: \`${m.prefix}addstok ${productNo + 1} <jumlah>\`\n\n` +
              `[txt] *Contoh:*\n` +
              `\`${m.prefix}addstok ${productNo + 1} 8\` — Tambah 8 pcs\n\n` +
              `Stok saat ini: *${product.stock === -1 ? "[tak hingga] Unlimited" : product.stock + " pcs"}*`,
          );
        }
  
        if (m.quoted) {
          const quotedType = m.quoted.type || m.quoted.mtype;
          const isDocument =
            quotedType === "documentMessage" ||
            quotedType === "documentWithCaptionMessage";
          const fileName =
            m.quoted.fileName ||
            m.quoted.message?.documentMessage?.fileName ||
            "";
  
          if (isDocument && fileName.toLowerCase().endsWith(".txt")) {
            await m.reply(`[wait] _Memproses file..._`);
            let fileBuffer;
            try {
              fileBuffer = await m.quoted.download();
            } catch {
              return m.reply(
                `✕ *Gagal membaca file.*\n\nPastikan file tidak kosong dan dapat diunduh [doc]`,
              );
            }
            if (!fileBuffer || fileBuffer.length === 0)
              return m.reply(`✕ *File kosong.* [doc]`);
  
            const fileContent = fileBuffer.toString("utf-8").trim();
            const lines = [];
            if (fileContent.includes(";;")) {
              const rawLines = fileContent
                .split(/[\n\r]+/)
                .map((l) => l.trim())
                .filter((l) => l.length > 0);
              for (const raw of rawLines) {
                const subItems = raw
                  .split(/\s{2,}/)
                  .map((s) => s.trim())
                  .filter((s) => s.length >= 3);
                if (subItems.length > 1) lines.push(...subItems);
                else lines.push(raw);
              }
            } else {
              const tokens = fileContent
                .split(/[\s\n\r]+/)
                .map((t) => t.trim())
                .filter((t) => t.length >= 3);
              lines.push(...tokens);
            }
            if (lines.length === 0)
              return m.reply(`✕ *File tidak berisi data valid.* [doc]`);
            if (lines.length > 1000)
              return m.reply(
                `✕ *Terlalu banyak item.* Maksimal 1.000 per import [doc]`,
              );
  
            if (!product.stockItems) product.stockItems = [];
            const existingDetails = new Set(
              product.stockItems.map((item) => item.detail),
            );
            let added = 0,
              skipped = 0;
  
            for (let i = 0; i < lines.length; i++) {
              const detail = lines[i].replace(/;;/g, "\n");
              if (detail.length < 3) continue;
              if (existingDetails.has(detail)) {
                skipped++;
                continue;
              }
              product.stockItems.push({
                id: Date.now() + i,
                detail,
                addedAt: new Date().toISOString(),
              });
              existingDetails.add(detail);
              added++;
            }
  
            product.stock = product.stockItems.length;
            db.setting("storeProducts", products);
            await m.react("✓");
            return m.reply(
              `✓ *IMPORT STOK SELESAI*\n\n` +
                `[label] Produk: *${product.name}*\n` +
                `+ Ditambahkan: *${added}* akun [key]\n` +
                (skipped > 0 ? `|> Duplikat dilewati: *${skipped}*\n` : "") +
                `\n[grafik] Total stok: *${product.stockItems.length}* akun\n\n` +
                `_Lihat daftar stok: \`${m.prefix}liststok ${productNo + 1}\`_`,
            );
          }
        }
      }
  
      return m.reply(
        `[box] *TAMBAH STOK*\n\n` +
          `[key] *Produk Digital* — Tambah data akun/key:\n` +
          `\`${m.prefix}addstok <nomor_produk>|<detail>\`\n\n` +
          `[doc] *Import dari file .txt:*\n` +
          `\`${m.prefix}addstok <nomor_produk>\` (reply file .txt)\n\n` +
          `[box] *Produk Fisik* — Tambah jumlah stok:\n` +
          `\`${m.prefix}addstok <nomor_produk> <jumlah>\`\n\n` +
          `[txt] *Contoh digital:*\n` +
          `\`${m.prefix}addstok 1|Email: user@mail.com;;Password: pass123\`\n\n` +
          `[txt] *Contoh fisik:*\n` +
          `\`${m.prefix}addstok 2 8\` — Tambah 8 pcs untuk produk #2\n\n` +
          `• Gunakan \`;;\` untuk baris baru dalam detail [key]\n` +
          `• Setiap baris di file .txt = 1 stok item [doc]\n` +
          `• Maksimal 1.000 item per import [grafik]\n\n` +
          `_Data stok digital bersifat rahasia [lock] dan hanya dikirim ke pembeli setelah pembayaran dikonfirmasi_`,
      );
    }
  
    const productNo = parseInt(text.substring(0, pipeIdx).trim()) - 1;
    const detail = text
      .substring(pipeIdx + 1)
      .trim()
      .replace(/;;/g, "\n");
  
    if (isNaN(productNo) || productNo < 0 || productNo >= products.length) {
      return m.reply(
        `✕ *Nomor produk tidak valid.*\n\nLihat daftar produk: \`${m.prefix}liststok\` [doc]`,
      );
    }
  
    const product = products[productNo];
  
    if (product.type === "fisik") {
      const addCount = parseInt(detail);
      if (isNaN(addCount) || addCount <= 0) {
        return m.reply(
          `[box] *Produk ini bertipe Fisik*\n\n` +
            `Gunakan format: \`${m.prefix}addstok ${productNo + 1} <jumlah>\`\n\n` +
            `[txt] Contoh: \`${m.prefix}addstok ${productNo + 1} 8\` — Tambah 8 pcs`,
        );
      }
      product.stock = (product.stock === -1 ? 0 : product.stock) + addCount;
      db.setting("storeProducts", products);
      await m.react("✓");
      return m.reply(
        `[box] *STOK FISIK DITAMBAHKAN*\n\n` +
          `[label] Produk: *${product.name}*\n` +
          `+ Ditambahkan: *${addCount} pcs*\n` +
          `[grafik] Total stok: *${product.stock} pcs*`,
      );
    }
  
    if (!detail || detail.length < 3) {
      return m.reply(
        `✕ *Detail stok terlalu pendek.*\n\nMinimal 3 karakter diperlukan agar data stok dapat digunakan [key]`,
      );
    }
  
    if (!product.stockItems) product.stockItems = [];
  
    const isDuplicate = product.stockItems.some((item) => item.detail === detail);
    if (isDuplicate) {
      return m.reply(
        `[!] *Data stok sudah ada.*\n\nItem dengan detail yang sama sudah terdaftar di produk *${product.name}* [key]`,
      );
    }
  
    product.stockItems.push({
      id: Date.now(),
      detail,
      addedAt: new Date().toISOString(),
    });
    product.stock = product.stockItems.length;
    db.setting("storeProducts", products);
  
    await m.react("✓");
    return m.reply(
      `✓ *STOK DITAMBAHKAN*\n\n` +
        `[label] Produk: *${product.name}*\n` +
        `[key] Total stok saat ini: *${product.stockItems.length}* akun\n\n` +
        `_Tambah lagi: \`${m.prefix}addstok ${productNo + 1}|<detail>\`_`,
    );
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
