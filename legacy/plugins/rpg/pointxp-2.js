// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { adapt } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  let handler = async (m, { conn, args }) => {
    let user = global.db.data.users[m.sender];
    if (!user) throw "Data pengguna tidak ditemukan. Pastikan Anda terdaftar!";

    if (!args[0]) return m.reply("Gunakan format: `.expoint [type]|[jumlah]`\nContoh: `.expoint mana|1`");
    const [type, jumlahStr] = args[0].split('|');
    if (!type || !jumlahStr) return m.reply("Format salah. Gunakan format `.expoint [type]|[jumlah]`.");

    let jumlah = parseInt(jumlahStr);
    if (isNaN(jumlah) || jumlah <= 0) return m.reply("Jumlah harus berupa angka positif.");

    const validTypes = ['mana', 'health', 'stamina'];
    if (!validTypes.includes(type)) return m.reply(`Tipe tidak valid. Pilih salah satu: ${validTypes.join(', ')}`);

    const pricePerPoint = 100;
    const totalCost = jumlah * pricePerPoint;

    if (user.money < totalCost) {
      return m.reply(`Uang kamu tidak cukup! Kamu butuh Rp ${new Intl.NumberFormat('id-ID').format(totalCost)} untuk membeli ${jumlah} ${type}.`);
    }

    user.money -= totalCost;
    user[type] = (user[type] || 0) + jumlah;

    m.reply(`Pembelian berhasil! Kamu membeli ${jumlah} ${type} seharga Rp ${new Intl.NumberFormat('id-ID').format(totalCost)}.\nSaldo tersisa: Rp ${new Intl.NumberFormat('id-ID').format(user.money)}.`);
  };

  handler.help = ['pointxp']
  handler.tags = ['rpg']
  handler.command = ['pointxp']

  const rbPlugin = adapt(handler, { category: 'rpg' })
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("rpg/pointxp", feature)

let handler = (m, ctx) => rbRun("rpg/pointxp", m, ctx)

handler.command = ['pointxp']
handler.help = ['pointxp']
handler.tags = ['rpg']

export default handler
