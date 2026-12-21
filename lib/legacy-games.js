// ═══════════════════════════════════════════════════════════
// lib/legacy-games.js • pengecek jawaban game tebak-tebakan V15
//
// Plugin game V15 (tebakkata, family100, dst.) hanya MEMULAI sesi di
// global.gameSessions[chat]. Pengecekan jawabannya dulu ada di handler
// utama V15, jadi dipindahkan ke sini sebagai hook handler DINO.
// Jawab dengan membalas (reply) soal, atau `.jawab <jawaban>`. `.nyerah` = menyerah.
// ═══════════════════════════════════════════════════════════
import fs from 'fs'
import path from 'path'
import { createRequire } from 'module'
import config from '../config.js'
import { restyle, head } from './style.js'

const require = createRequire(import.meta.url)

function gameLib() {
  try {
    return require(path.join(config.legacy.dir, 'lib', 'game.js'))
  } catch {
    return null
  }
}

const clean = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\w\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

function isMatch(input, answer) {
  const a = clean(input)
  const b = clean(answer)
  if (!a || !b) return false
  if (a === b) return true
  if (a.split(' ').includes(b)) return true
  if (b.includes(' ') && a.includes(b)) return true
  if (b.length >= 4 && a.includes(b)) return true
  if (a.length >= 4 && b.length >= 4 && b.includes(a)) return true
  return false
}

function giveBonus(sender, amount) {
  const lib = gameLib()
  if (!lib?.limitBonusPath) return
  try {
    const bonus = lib.safeReadJSON(lib.limitBonusPath, {})
    const today = lib.getWIBTime().toISOString().split('T')[0]
    if (!bonus[sender] || bonus[sender].date !== today) bonus[sender] = { bonus: 0, date: today }
    bonus[sender].bonus += amount
    fs.mkdirSync(path.dirname(lib.limitBonusPath), { recursive: true })
    fs.writeFileSync(lib.limitBonusPath, JSON.stringify(bonus, null, 2))
  } catch {}
}

const tag = (jid) => `@${String(jid).split('@')[0]}`

function isReplyToGame(m, session) {
  if (!m.quoted) return false
  const ids = session.messageIds || (session.messageId ? [session.messageId] : [])
  if (m.quoted.id && ids.includes(m.quoted.id)) return true
  const t = String(m.quoted.text || '').toLowerCase()
  return (
    (session.soal && t.includes(String(session.soal).toLowerCase())) ||
    t.includes('cara jawab') ||
    t.includes('ᴄᴀʀᴀ ᴊᴀᴡᴀʙ') ||
    t.includes('balas/reply') ||
    (session.gameType && t.includes(String(session.gameType).toLowerCase()))
  )
}

/** Hook handler: return true bila pesan dipakai sebagai jawaban/aksi game */
export async function gameHook({ sock, m, parsed }) {
  const sessions = globalThis.gameSessions
  const session = sessions?.[m.chat]
  if (!session) return false

  const reply = (text, mentions = []) =>
    sock.sendMessage(m.chat, { text: restyle(text, { title: session.gameType }), mentions }, { quoted: m.raw })

  // ── .nyerah ──
  if (parsed?.command === 'nyerah') {
    clearTimeout(session.timeout)
    delete sessions[m.chat]
    const ans = Array.isArray(session.jawaban) ? session.jawaban.join(' / ') : session.jawaban
    await reply(`${head('', 'menyerah')}\n\n▸ *Jawaban* : ${ans}`)
    return true
  }

  const viaCommand = parsed?.command === 'jawab'
  if (parsed && !viaCommand) return false // command lain jalan normal
  if (!viaCommand && !isReplyToGame(m, session)) return false

  const input = (viaCommand ? parsed.text : m.text || '').trim()
  if (!input) return false

  // ── Family100: banyak jawaban ──
  if (session.gameType === 'family100' && Array.isArray(session.jawaban)) {
    session.terjawab ||= Array(session.jawaban.length).fill(false)
    session.penjawab ||= Array(session.jawaban.length).fill(null)
    const idx = session.jawaban.findIndex((j) => isMatch(input, j))
    if (idx === -1) {
      await reply(`✕ Jawaban *"${input}"* salah! Coba cari yang lain.`)
      return true
    }
    if (session.terjawab[idx]) {
      const who = session.penjawab[idx] ? tag(session.penjawab[idx]) : 'pemain lain'
      await reply(`▲ Jawaban *"${session.jawaban[idx]}"* sudah ditebak oleh ${who}!`, session.penjawab[idx] ? [session.penjawab[idx]] : [])
      return true
    }
    session.terjawab[idx] = true
    session.penjawab[idx] = m.sender
    const reward = 1 + Math.floor(Math.random() * 3)
    giveBonus(m.sender, reward)

    const board = session.jawaban
      .map((j, i) => (session.terjawab[i] ? `(${i + 1}) *${j}* ✓ ${tag(session.penjawab[i])}` : `(${i + 1}) `))
      .join('\n')
    const mentions = [...new Set([...session.penjawab.filter(Boolean), m.sender])]
    const remaining = session.terjawab.filter((t) => !t).length

    if (!remaining) {
      clearTimeout(session.timeout)
      delete sessions[m.chat]
      await reply(`${head('✦', 'semua tertebak')}\n\n▸ *Soal* : ${session.soal}\n\n${board}\n\n_Hebat kalian!_ `, mentions)
      return true
    }
    const sent = await reply(
      `${head('✓', 'benar')} (+${reward} limit)\n\n▸ *Jawaban* : ${session.jawaban[idx]}\n▸ *Soal* : ${session.soal}\n\n${board}\n\n◌ Sisa *${remaining}* jawaban.\n*◈ CARA JAWAB: Balas/Reply pesan ini!*`,
      mentions
    )
    if (sent?.key?.id) {
      session.messageIds ||= []
      session.messageIds.push(sent.key.id)
      session.messageId = sent.key.id
    }
    return true
  }

  // ── Jawaban tunggal ──
  const answers = [].concat(session.jawaban)
  if (answers.some((j) => isMatch(input, j))) {
    clearTimeout(session.timeout)
    delete sessions[m.chat]
    const reward = 1 + Math.floor(Math.random() * 5)
    giveBonus(m.sender, reward)
    await reply(
      `${head('✓', 'jawaban benar')}\n\n▸ *Jawaban* : ${answers.join(' / ')}\n▸ *Pemenang* : ${tag(m.sender)}\n▸ *Hadiah* : +${reward} limit ▣`,
      [m.sender]
    )
  } else {
    await reply('✕ *Jawaban salah!* Coba lagi ya.')
  }
  return true
}
