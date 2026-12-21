// DAFZZ BOT
import '../../lib/dinomd-shim.mjs'
// @dinomd md
let handler = async (m, { usedPrefix }) => {
  const p = usedPrefix || '.'
  const caption = `╭━━━〔 ୨ৎ ⚔️ *DAFZZ BOT RPG & ECONOMY* ୨ৎ 〕━━━╮
┇
┇ 🌸 *SISTEM REGISTRASI & PROFIL*
┇ ├ ${p}register <nama>.<umur> ─ Registrasi akun DAFZZ BOT\n┇ ├ ${p}daftar <nama> ─ Buat karakter RPG
┇ ├ ${p}profile / ${p}me ─ Lihat profil & statistik
┇ ├ ${p}unreg ─ Batalkan registrasi akun
┇ └ ${p}leaderboard ─ Peringkat pemain teratas
┇
┇ 💰 *EKONOMI & KEUANGAN*
┇ ├ ${p}balance / ${p}saldo ─ Cek saldo dompet
┇ ├ ${p}limit ─ Cek sisa limit penggunaan bot
┇ ├ ${p}daily ─ Klaim limit & uang harian (streak)
┇ ├ ${p}work ─ Bekerja untuk mendapatkan uang & exp
┇ ├ ${p}beg ─ Minta receh di jalanan
┇ ├ ${p}transfer <@user> <nominal> ─ Transfer saldo
┇ └ ${p}transactions ─ Riwayat transaksi terakhir
┇
┇ 🛒 *TOKO & BELANJA*
┇ ├ ${p}shop ─ Daftar paket limit bot
┇ ├ ${p}buylimit <id_paket> ─ Beli paket limit
┇ └ ${p}rpgshop ─ Toko ramuan, elixir & perlengkapan
┇
┇ ⚔️ *PETUALANGAN & PERTEMPURAN RPG*
┇ ├ ${p}selectjob <kelas> ─ Pilih kelas karakter
┇ ├ ${p}rpgstatus ─ Status tempur & statistik lengkap
┇ ├ ${p}heal ─ Pulihkan HP & stamina
┇ ├ ${p}hunt ─ Berburu monster di rimba liar
┇ ├ ${p}adventure ─ Menjelajahi kuil & gua misterius
┇ ├ ${p}dungeon ─ Taklukkan lantai menara dungeon
┇ ├ ${p}boss ─ Bertarung melawan World Boss Naga
┇ ├ ${p}inventory / ${p}inv ─ Tas penyimpanan item
┇ ├ ${p}equip <id_item> ─ Pasang senjata atau zirah
┇ ├ ${p}craft <id_resep> ─ Tempa perlengkapan baru
┇ ├ ${p}quest ─ Daftar misi & klaim hadiah
┇ └ ${p}achievements ─ Daftar gelar & piala
┇
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯`

  await m.reply(caption.trim())
}

handler.help = ['rpg', 'rpgmenu']
handler.tags = ['rpg']
handler.command = ['rpg', 'rpgmenu']

export default handler
