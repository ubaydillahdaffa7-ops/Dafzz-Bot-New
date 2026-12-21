// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { adapt } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  let handler = async (m, { conn, command }) => {
  let user = global.db.data.users[m.sender]

  if (command == 'endorse') {
  let income = Math.floor(Math.random() * 500000) + 100000
  let exp = Math.floor(Math.random() * 300) + 50

  let brand = [
  'Nike',
  'Adidas',
  'Samsung',
  'Xiaomi',
  'Tokopedia',
  'Shopee',
  'Gojek',
  'Grab',
  'Indomie',
  'Teh Botol'
  ]

  let chosen = brand[Math.floor(Math.random() * brand.length)]

  user.money += income
  user.exp += exp

  conn.reply(m.chat, `❀ ENDORSEMENT DEAL ❀

📢 Kamu mendapat sponsor dari ${chosen}

💰 Bayaran : +${income}
Exp : +${exp}

Brand sangat puas dengan promosi kamu!`, global.fstatus)
  }

  if (command == 'fyp') {
  let followers = Math.floor(Math.random() * 2000) + 500
  let money = Math.floor(Math.random() * 300000) + 100000
  let exp = Math.floor(Math.random() * 200) + 50

  user.money += money
  user.exp += exp

  conn.reply(m.chat, `❀ KONTEN MASUK FYP ❀

🔥 Konten kamu viral!

👥 Followers baru : +${followers}

💰 Money : +${money}
Exp : +${exp}`, global.fstatus)
  }

  if (command == 'verified') {
  if (user.money < 500000) {
  return conn.reply(m.chat, `Untuk membeli centang biru kamu butuh 500000 money`, global.fstatus)
  }

  user.money -= 500000
  user.verified = true

  conn.reply(m.chat, `❀ VERIFIED ACCOUNT ❀

Akun kamu sekarang memiliki centang biru ✔️

Sekarang kamu terlihat lebih profesional!`, global.fstatus)
  }
  }

  handler.help = ['rpg-endorse endorse', 'rpg-endorse fyp', 'rpg-endorse verified']
  handler.tags = ['rpg']
  handler.command = ['rpg-endorse', 'endorse', 'fyp', 'verified']
  handler.as = 'endorse'
  handler.limit = true

  const rbPlugin = adapt(handler, { category: 'rpg' })
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("rpg/rpg-endorse", feature)

let handler = (m, ctx) => rbRun("rpg/rpg-endorse", m, ctx)

handler.command = ['rpg-endorse', 'endorse', 'fyp', 'verified']
handler.help = ['rpg-endorse endorse', 'rpg-endorse fyp', 'rpg-endorse verified']
handler.tags = ['rpg']
handler.as = 'endorse'

export default handler
