// ═══════════════════════════════════════════════════════════
// lib/logger.js • tampilan console (banner, pairing, log chat)
// ═══════════════════════════════════════════════════════════
import chalk from 'chalk'
import os from 'os'
import config from '../config.js'

const C = {
  dim: chalk.hex('#6b7280'),
  text: chalk.hex('#e5e7eb'),
  cyan: chalk.hex('#22d3ee'),
  green: chalk.hex('#34d399'),
  yellow: chalk.hex('#fbbf24'),
  red: chalk.hex('#f87171'),
  purple: chalk.hex('#a78bfa'),
  pink: chalk.hex('#f472b6'),
  orange: chalk.hex('#fb923c')
}

const TIME_FORMATTER = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
const time = () => TIME_FORMATTER.format(new Date())
const badge = (label, bg) => chalk.bgHex(bg).hex('#0b0f19').bold(` ${label} `)
const trunc = (s, n) => {
  s = String(s ?? '').replace(/\s+/g, ' ').trim()
  return s.length > n ? s.slice(0, n - 1) + '…' : s
}

const lerp = (a, b, t) => Math.round(a + (b - a) * t)
export function gradient(text, from = [34, 211, 238], to = [168, 85, 247]) {
  const chars = [...text]
  const n = Math.max(chars.length - 1, 1)
  return chars
    .map((ch, i) =>
      ch === ' ' ? ch : chalk.rgb(lerp(from[0], to[0], i / n), lerp(from[1], to[1], i / n), lerp(from[2], to[2], i / n))(ch)
    )
    .join('')
}

const DAFZZ = [
  '██████╗  █████╗ ███████╗███████╗███████╗',
  '██╔══██╗██╔══██╗██╔════╝╚══███╔╝╚══███╔╝',
  '██║  ██║███████║█████╗    ███╔╝   ███╔╝ ',
  '██║  ██║██╔══██║██╔══╝   ███╔╝   ███╔╝  ',
  '██████╔╝██║  ██║██║     ███████╗███████╗',
  '╚═════╝ ╚═╝  ╚═╝╚═╝     ╚══════╝╚══════╝'
]

function box(title, rows, width = 58) {
  const inner = width - 2
  const line = '─'.repeat(inner)
  const row = (colored, rawLen) => C.dim(' │') + colored + ' '.repeat(Math.max(0, inner - rawLen)) + C.dim('│')
  const out = []
  out.push(C.dim(' ╭' + line + '╮'))
  out.push(row(' ' + chalk.bold(gradient(title, [251, 191, 36], [244, 114, 182])), [...title].length + 1))
  out.push(C.dim(' ├' + line + '┤'))
  for (const [k, v] of rows) {
    const key = String(k).padEnd(10)
    const val = trunc(v, inner - 14)
    out.push(row(' ' + C.cyan(key) + C.dim('▸ ') + C.text(val), 1 + key.length + 2 + [...val].length))
  }
  out.push(C.dim(' ╰' + line + '╯'))
  return out.join('\n')
}

export function banner(info = {}) {
  console.log()
  for (const line of DAFZZ) console.log(' ' + gradient(line))
  console.log(' ' + gradient('M U L T I D E V I C E • W H A T S A P P B O T', [34, 211, 238], [244, 114, 182]))
  console.log()
  console.log(
    box(config.botName + ' // SYSTEM INFO', [
      ['Bot', config.botName],
      ['Owner', `${config.ownerName} (+${config.owner[0] || '-'})`],
      ['Prefix', `[ ${config.prefix.join(' ')} ]`],
      ['Mode', info.mode || config.mode],
      ['Plugins', `${info.commands ?? 0} command`],
      ['Library', `Baileys ${info.baileys || ''}`],
      ['Runtime', `Node ${process.version} • ${os.platform()}/${os.arch()}`],
      ['Zona', 'Asia/Jakarta (WIB)']
    ])
  )
  console.log()
}

function pad(s, n) {
  return s + ' '.repeat(Math.max(0, n - [...s].length))
}

export function pairing(code, num) {
  const formatted = String(code).match(/.{1,4}/g)?.join('-') || code
  const w = 46
  const bar = '═'.repeat(w)
  console.log()
  console.log(C.yellow(' ╔' + bar + '╗'))
  console.log(C.yellow(' ║') + ' '.repeat(w) + C.yellow('║'))
  console.log(C.yellow(' ║') + chalk.bold(C.pink(pad(' ◆ PAIRING CODE • ' + config.botName, w - 1))) + C.yellow('║'))
  console.log(C.yellow(' ║') + ' '.repeat(w) + C.yellow('║'))
  const codeLine = ' ' + formatted
  console.log(C.yellow(' ║') + chalk.bgHex('#111827').hex('#34d399').bold(pad(codeLine, w)) + C.yellow('║'))
  console.log(C.yellow(' ║') + ' '.repeat(w) + C.yellow('║'))
  console.log(C.yellow(' ║') + C.dim(pad(' Nomor : +' + num, w)) + C.yellow('║'))
  console.log(C.yellow(' ╚' + bar + '╝'))
  console.log()
  console.log(C.text(' Cara memasukkan kode:'))
  console.log(C.cyan(' 1.') + C.text(' Buka WhatsApp di HP → ') + chalk.bold('Perangkat tertaut'))
  console.log(C.cyan(' 2.') + C.text(' Ketuk ') + chalk.bold('Tautkan perangkat') + C.text(' → ') + chalk.bold('Tautkan dengan nomor telepon'))
  console.log(C.cyan(' 3.') + C.text(' Masukkan kode di atas'))
  console.log()
}

const stamp = () => C.dim(`[${time()}]`)

const log = {
  banner,
  pairing,
  gradient,
  info: (msg) => console.log(`${stamp()} ${badge('INFO', '#22d3ee')} ${C.text(msg)}`),
  ok: (msg) => console.log(`${stamp()} ${badge(' OK ', '#34d399')} ${C.green(msg)}`),
  warn: (msg) => console.log(`${stamp()} ${badge('WARN', '#fbbf24')} ${C.yellow(msg)}`),
  sys: (tag, msg) => console.log(`${stamp()} ${badge(String(tag).toUpperCase().slice(0, 6).padEnd(4), '#a78bfa')} ${C.text(msg)}`),
  ask: (msg) => console.log(`${stamp()} ${badge('INPUT', '#f472b6')} ${chalk.bold(C.pink(msg))}`),
  err: (tag, err) => {
    const msg = err instanceof Error ? err.message : String(err ?? '')
    console.log(`${stamp()} ${badge('ERROR', '#f87171')} ${C.red(tag)}${msg ? C.dim(' → ') + C.red(msg) : ''}`)
    if (err instanceof Error && err.stack) {
      const lines = err.stack.split('\n').slice(1, 4).map((l) => C.dim(' ' + l.trim()))
      console.log(lines.join('\n'))
    }
  },
  cmd: (command, ms, ok = true) =>
    console.log(
      `${stamp()} ${badge('CMD', ok ? '#34d399' : '#f87171')} ${chalk.bold(C.pink(command))} ${C.dim(ok ? `selesai • ${ms}ms` : `gagal • ${ms}ms`)}`
    ),
  chat({ isGroup, groupName, name, num, type, text, command, fromMe }) {
    const where = isGroup ? badge('GROUP', '#a78bfa') + ' ' + C.purple(trunc(groupName || 'Group', 30)) : badge('PRIVATE', '#34d399')
    const typeLabel = String(type || 'unknown').replace('Message', '').toLowerCase()
    const header = `${C.dim('┌─')}${stamp()} ${where} ${C.dim('•')} ${C.orange(typeLabel)}${fromMe ? ' ' + C.dim('(me)') : ''}`
    const identity = `${C.dim('│')} ${C.yellow('◉')} ${chalk.bold(C.text(trunc(name || 'Unknown', 24)))} ${C.dim('(+' + num + ')')}`
    const body = text
      ? command
        ? C.pink('⌨ ') + chalk.bold(C.pink(trunc(text, 90)))
        : C.text('◈ ') + C.text(trunc(text, 90))
      : C.dim('(tanpa teks)')
    // Satu write console untuk satu pesan masuk, bukan tiga write terpisah.
    console.log(`${header}\n${identity}\n${C.dim('└─')} ${body}`)
  }
}

export default log
