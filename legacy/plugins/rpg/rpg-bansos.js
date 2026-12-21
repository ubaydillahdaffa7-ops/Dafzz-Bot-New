// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { adapt, clockString } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  let handler = async (m) => {
      try {
          const user = global.db.data.users[m.sender];
          const randomAku = Math.floor(Math.random() * 101);
          const randomKamu = Math.floor(Math.random() * 81);

          const now = Date.now();
          const cooldown = 604800000;
          const diff = now - user.lastbansos;
          const timers = clockString(cooldown - diff);

          if (diff < cooldown) return m.reply(`Kamu Sudah Melakukan Korupsi Keuangan!\nTunggu Selama:\n${timers}\nAgar Tidak Tertangkap Oleh KPK`);
          if (randomAku > randomKamu) {
              m.reply('Kamu Tertangkap Setelah Kamu Korupsi Dana Rakyat,\nDan Kamu Harus Membayar Denda Sebesar *Rp. 5.000.000* Agar Bisa Terbebas Dari Penjara');
              user.money -= 5000000;
              user.lastbansos = now;
          } else if (randomAku < randomKamu) {
              user.money += 2000000;
              m.reply('Kamu Berhasil Korupsi Dana Rakyat!\nKamu Mendapatkan *Rp. 2.000.000*');
              user.lastbansos = now;
          } else {
              m.reply('Kamu Tidak Berhasil Melakukan Korupsi,\nTetapi Kamu Tidak Masuk Penjara Karena Kamu *Menyuap Pihak Tertentu*.');
              user.lastbansos = now;
          }
      } catch (e) {
          console.error(e);
          m.reply('Error');
      }
  };

  handler.help = ['rpg-bansos']
  handler.tags = ['rpg']
  handler.command = ['rpg-bansos']
  handler.group = true;

  const rbPlugin = adapt(handler, { category: 'rpg' })
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("rpg/rpg-bansos", feature)

let handler = (m, ctx) => rbRun("rpg/rpg-bansos", m, ctx)

handler.command = ['rpg-bansos']
handler.help = ['rpg-bansos']
handler.tags = ['rpg']
handler.group = true

export default handler
