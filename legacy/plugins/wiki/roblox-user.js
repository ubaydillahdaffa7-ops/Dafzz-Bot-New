// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { wrapClassic, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {

  const _plugin = (() => {
  const handler = async (m, { text, usedPrefix, command }) => {
      const q = String(text || '').trim().replace(/^@/, '')
      if (!q) return m.reply(`*Profil Roblox*\n\nContoh: *${usedPrefix}${command} Roblox*`)
      if (!/^[A-Za-z0-9_]{3,20}$/.test(q)) return m.reply('Username Roblox harus 3-20 karakter: huruf, angka, atau garis bawah.')
      const getJson = async (url, opt = {}) => {
          const res = await fetch(url, { ...opt, signal: AbortSignal.timeout(10000) })
          if (!res.ok) throw new Error(`HTTP ${res.status}`)
          return res.json()
      }
      try {
          const found = await getJson('https://users.roblox.com/v1/usernames/users', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ usernames: [q], excludeBannedUsers: false })
          })
          const u = found?.data?.[0]
          if (!u) return m.reply(`User Roblox "${q}" tidak ditemukan.`)
          const [info, friends, followers] = await Promise.all([
              getJson(`https://users.roblox.com/v1/users/${u.id}`),
              getJson(`https://friends.roblox.com/v1/users/${u.id}/friends/count`).catch(() => null),
              getJson(`https://friends.roblox.com/v1/users/${u.id}/followers/count`).catch(() => null)
          ])
          const dibuat = info.created ? new Date(info.created).toLocaleDateString('id-ID', { timeZone: 'Asia/Makassar', day: 'numeric', month: 'long', year: 'numeric' }) : '-'
          const bio = String(info.description || '').trim().slice(0, 300)
          return m.reply(
              `*${info.displayName || info.name}* (@${info.name})${info.isBanned ? ' ⛔ banned' : ''}\n\n` +
              `• ID: ${info.id}\n` +
              `• Dibuat: ${dibuat}\n` +
              (friends ? `• Teman: ${friends.count}\n` : '') +
              (followers ? `• Pengikut: ${followers.count}\n` : '') +
              (bio ? `\n${bio}\n` : '') +
              `\nhttps://www.roblox.com/users/${info.id}/profile`
          )
      } catch (e) {
          return m.reply(`Gagal mengambil data Roblox: ${e?.message || e}`)
      }
  }
  handler.help = ['roblox-user <username>']
  handler.tags = ['wiki']
  handler.command = ['roblox-user']
  handler.register = true
  handler.limit = true
  return wrapClassic(handler)
  })()

  _plugin.tags = ['wiki']


  const rbPlugin = oneCommand(_plugin, 'roblox-user')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("wiki/roblox-user", feature)

let handler = (m, ctx) => rbRun("wiki/roblox-user", m, ctx)

handler.command = ['roblox-user']
handler.help = ['roblox-user']
handler.tags = ['wiki']

export default handler
