// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { adapt } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  let handler = async (m) => {
    let user = global.db.data.users[m.sender]
    if (!user?.rpg) return m.reply('⚠️ Belum mulai RPG.')

    const cooldown = 1000 * 60 * 5
    user.rpg.skillCooldown = user.rpg.skillCooldown || 0

    if (Date.now() < user.rpg.skillCooldown)
      return m.reply(`⏳ Skill cooldown! Tunggu ${Math.ceil((user.rpg.skillCooldown - Date.now()) / 60000)} menit lagi.`)

    const efek = Math.random() < 0.5 ? 'heal' : 'gold'
    let hasil = ''

    if (efek === 'heal') {
      user.rpg.hp += 100
      hasil = '❤️ Kamu menggunakan skill *Regen* dan memulihkan 100 HP!'
    } else {
      let g = Math.floor(Math.random() * 100 + 50)
      user.rpg.gold += g
      hasil = `💰 Kamu menggunakan skill *Harta Karun* dan mendapatkan ${g} gold!`
    }

    user.rpg.skillCooldown = Date.now() + cooldown

    m.reply(`🔥 SKILL AKTIF!\n${hasil}`)
  }

  handler.help = ['skill']
  handler.tags = ['rpg']
  handler.command = /^skill$/i

  const rbPlugin = adapt(handler, { category: 'rpg' })
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("rpg/skill", feature)

let handler = (m, ctx) => rbRun("rpg/skill", m, ctx)

handler.command = ['skill']
handler.help = ['skill']
handler.tags = ['rpg']

export default handler
