// ═══════════════════════════════════════════════════════════
//  lib/plugins.js • loader plugin dari folder /plugins
//
//  Format plugin (export default array):
//    {
//      name: 'ping',               // wajib
//      alias: ['p'],               // opsional
//      category: 'main',           // main|owner|group|downloader|ai|tools|fun
//      desc: 'Cek kecepatan bot',  // tampil di menu
//      usage: '<teks>',            // contoh argumen
//      needsText: false,           // true = wajib ada argumen
//      owner / group / private / admin / botAdmin: true,  // permission
//      customPrefix: ['>', '=>'],  // trigger tanpa prefix (khusus owner)
//      display: ['>', '=>'],       // teks di menu (opsional)
//      hidden: false,              // sembunyikan dari menu
//      run: async (ctx) => {}      // wajib
//    }
// ═══════════════════════════════════════════════════════════
import fs from 'fs'
import path from 'path'
import { fileURLToPath, pathToFileURL } from 'url'
import log from './logger.js'
import config from '../config.js'

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'plugins')

export const registry = {
  commands: new Map(), // nama/alias -> command
  list: [], // command unik
  custom: [], // [{ prefix, cmd }] diurutkan dari prefix terpanjang
  matchers: [], // [{ re, cmd }] command berbasis RegExp (plugin legacy)
  hooks: [] // fungsi yang dijalankan untuk setiap pesan non-command (plugin legacy: before/all)
}

export function registerCommand(cmd, file) {
  if (!cmd || typeof cmd.name !== 'string' || typeof cmd.run !== 'function') {
    log.warn(`Plugin tidak valid di ${file} (butuh name & run)`)
    return
  }
  const entry = { category: path.basename(String(file), '.js'), alias: [], ...cmd, name: cmd.name.toLowerCase() }
  registry.list.push(entry)

  const names = [...new Set([entry.name, ...(entry.alias || []).map((a) => String(a).toLowerCase())].filter(Boolean))]
  if (entry.match instanceof RegExp) registry.matchers.push({ re: entry.match, cmd: entry })
  for (const n of names) {
    if (registry.commands.has(n)) log.warn(`Command ganda "${n}" di ${file} menimpa yang lama`)
    registry.commands.set(n, entry)
  }

  for (const p of entry.customPrefix || []) registry.custom.push({ prefix: p, cmd: entry })
}

// Jumlah command aktif: hitung definisi unik yang benar-benar terdaftar.
// Alias tidak dihitung sebagai command terpisah dan plugin hidden tidak ditampilkan.
export const totalCommandCount = () => new Set(
  [...registry.commands.values()].filter((cmd) => !cmd.hidden)
).size

export async function loadPlugins() {
  registry.commands.clear()
  registry.list.length = 0
  registry.custom.length = 0
  registry.matchers.length = 0
  registry.hooks.length = 0

  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js')).sort()
  for (const file of files) {
    try {
      const mod = await import(pathToFileURL(path.join(dir, file)).href)
      for (const cmd of [].concat(mod.default || [])) registerCommand(cmd, file)
    } catch (e) {
      log.err(`Gagal memuat plugin ${file}`, e)
    }
  }
  registry.custom.sort((a, b) => b.prefix.length - a.prefix.length)

  // Plugin V15 (legacy) dimuat setelah plugin native
  if (config.legacy?.enabled) {
    try {
      const { loadLegacy } = await import('./legacy.js')
      await loadLegacy()
    } catch (e) {
      log.err('Gagal memuat legacy bridge (plugin V15 dilewati)', e)
    }
  }
  return registry
}
