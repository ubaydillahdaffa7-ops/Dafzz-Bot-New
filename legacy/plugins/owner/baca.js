// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  let handler = async (m, { sock, reply }) => {
      const key = m.quoted?.fakeKey || m.key
      try {
          await sock.readMessages([key])
          return reply('📖 Pesan ditandai sudah dibaca.')
      } catch (e) {
          return reply(`Gagal menandai pesan: ${e?.message || e}`)
      }
  }

  handler.command = ['baca', 'read', 'markread']
  handler.help = ['baca (reply pesan)']
  handler.tags = ['owner']
  handler.owner = true

  handler.native = true
  return handler
}

rbRegister("owner/baca", feature)

let handler = (m, ctx) => rbRun("owner/baca", m, ctx)

handler.command = ['baca', 'read', 'markread']
handler.help = ['baca (reply pesan)']
handler.tags = ['owner']
handler.owner = true

export default handler
