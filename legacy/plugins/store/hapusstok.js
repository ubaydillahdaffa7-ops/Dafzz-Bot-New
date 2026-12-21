// store/hapusstok — satu file: metadata + kode fitur (gabungan dari engine7/plugins/store/hapusstok.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "hapusstok",
  "command": [
    "hapusstok",
    "delstok",
    "delstock",
    "deletestok"
  ],
  "category": "store",
  "desc": "[hapus] Hapus stok item dari produk",
  "usage": ".hapusstok <nomor_produk> <nomor_item>",
  "owner": true,
  "group": false,
  "private": false,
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
module.exports = __vx.plugin("store/hapusstok", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/hapusstok.js'
  const __vxExports = {};
  const { getDatabase } = require("../../lib/ext/src/lib/dinomd-database.e4.js");
  
  const pluginConfig = {
      name: 'hapusstok',
      alias: ['delstok', 'delstock', 'deletestok'],
      category: 'store',
      description: '[hapus] Hapus stok item dari produk',
      usage: '.hapusstok <nomor_produk> <nomor_item>',
      example: '.hapusstok 1 3',
      isOwner: true,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 3,
      energi: 0,
      isEnabled: true
  }
  
  async function handler(m, { sock }) {
      const db = getDatabase()
      const products = db.setting('storeProducts') || []
  
      if (products.length === 0) {
          return m.reply(`[objek] *Belum ada produk.*\n\nTambahkan produk terlebih dahulu: \`${m.prefix}addproduk\` +`)
      }
  
      const args = m.text?.trim().split(/\s+/) || []
      const productNo = parseInt(args[0]) - 1
      const itemNo = parseInt(args[1]) - 1
  
      if (args.length < 2 || isNaN(productNo) || isNaN(itemNo)) {
          return m.reply(
              `[hapus] *HAPUS STOK*\n\n` +
              `Format: \`${m.prefix}hapusstok <nomor_produk> <nomor_item>\`\n\n` +
              `[txt] *Contoh:*\n` +
              `\`${m.prefix}hapusstok 1 3\` — Hapus item ke-3 dari produk ke-1\n\n` +
              `[doc] Lihat nomor item: \`${m.prefix}liststok <nomor_produk>\``
          )
      }
  
      if (productNo < 0 || productNo >= products.length) {
          return m.reply(`✕ *Nomor produk tidak valid.*\n\nRentang: 1-${products.length} [doc]`)
      }
  
      const product = products[productNo]
  
      if (product.type === 'fisik') {
          const reduceCount = parseInt(args[1])
          if (isNaN(reduceCount) || reduceCount <= 0) {
              return m.reply(
                  `[box] *Produk Fisik*\n\n` +
                  `Untuk mengurangi stok fisik, gunakan:\n` +
                  `\`${m.prefix}editproduk ${productNo + 1} stok <jumlah_baru>\`\n\n` +
                  `Stok saat ini: *${product.stock === -1 ? '[tak hingga] Unlimited' : product.stock + ' pcs'}*`
              )
          }
          if (product.stock !== -1) {
              product.stock = Math.max(0, product.stock - reduceCount)
              db.setting('storeProducts', products)
              await m.react('✓')
              return m.reply(
                  `[box] *STOK FISIK DIKURANGI*\n\n` +
                  `[label] Produk: *${product.name}*\n` +
                  `- Dikurangi: *${reduceCount} pcs*\n` +
                  `[grafik] Sisa stok: *${product.stock} pcs*`
              )
          }
          return m.reply(`[tak hingga] *Stok unlimited tidak bisa dikurangi.*\n\nUbah tipe stok terlebih dahulu: \`${m.prefix}editproduk ${productNo + 1} stok <jumlah>\``)
      }
  
      const stockItems = product.stockItems || []
  
      if (itemNo < 0 || itemNo >= stockItems.length) {
          return m.reply(`✕ *Nomor item tidak valid.*\n\nRentang: 1-${stockItems.length}\n\n[doc] Lihat daftar: \`${m.prefix}liststok ${productNo + 1}\``)
      }
  
      const deleted = stockItems.splice(itemNo, 1)[0]
      product.stock = stockItems.length
      db.setting('storeProducts', products)
  
      await m.react('✓')
      return m.reply(
          `[hapus] *STOK DIHAPUS*\n\n` +
          `[label] Produk: *${product.name}*\n` +
          `[key] Item: \`${deleted.detail.replace(/\n/g, ' ').substring(0, 50)}\`\n` +
          `[grafik] Sisa stok: *${stockItems.length}* akun`
      )
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
