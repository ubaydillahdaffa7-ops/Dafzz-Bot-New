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

// Alias singkatan otomatis untuk semua command native dan legacy.
const ALIAS_WORDS = [
  'downloader','instagram','whatsapp','telegram','youtube','sticker','channel',
  'translate','converter','download','premium','profile','weather','random',
  'search','image','video','audio','music','anime','owner','group','game',
  'tools','maker','wiki','menu','info','text','play','song','qr','cek',
  'check','make','create','remove','delete','clear','close','open','start',
  'stop','list','all','get','set','add','kick','mute','unmute','promote',
  'demote','tag','hide','show','brat','joke','quote','truth','dare','bot',
  'stalk','convert','short','long','number','phone','contact','location',
  'weather','horoscope','zodiac','primbon','calculate','calculator','math',
  'document','sticker','voice','speech','speech','caption','font','emoji',
  'react','reaction','report','feedback','owner','admin','member','online',
  'offline','status','story','view','save','forward','send','reply','read',
  'write','edit','reset','backup','restore','ping','speed','runtime'
];

function splitAliasWords(value) {
  const input = String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!input) return [];
  const words = [...new Set(ALIAS_WORDS)].sort((a, b) => b.length - a.length);
  const memo = new Map();
  function solve(index) {
    if (index === input.length) return [];
    if (memo.has(index)) return memo.get(index);
    for (const word of words) {
      if (input.startsWith(word, index)) {
        const tail = solve(index + word.length);
        if (tail) {
          const result = [word, ...tail];
          memo.set(index, result);
          return result;
        }
      }
    }
    memo.set(index, null);
    return null;
  }
  return solve(0) || [input];
}

function commandAliasCandidates(name) {
  const compact = String(name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!compact) return [];
  const parts = splitAliasWords(compact);
  const candidates = [];
  if (parts.length > 1) {
    candidates.push(parts.map((part) => part[0]).reverse().join(''));
    candidates.push(parts.map((part) => part[0]).join(''));
    candidates.push(parts.map((part) => part.slice(0, 2)).join('').slice(0, 5));
  }
  // Bentuk yang mudah diketik: awalan, konsonan, dan kombinasi huruf nama command.
  for (let size = 2; size <= Math.min(5, compact.length); size++) candidates.push(compact.slice(0, size));
  const consonants = compact.replace(/[aeiou]/g, '');
  for (let size = 2; size <= Math.min(5, consonants.length); size++) candidates.push(consonants.slice(0, size));
  if (compact.length >= 3) {
    candidates.push(compact[0] + compact[compact.length - 1]);
    candidates.push(compact[0] + compact.slice(-2));
    candidates.push(compact.slice(-2));
  }
  for (let i = 0; i < compact.length - 1; i++) candidates.push(compact[i] + compact[i + 1]);
  return [...new Set(candidates)].filter((value) => /^[a-z0-9]{2,6}$/.test(value) && value !== compact);
}

function assignGeneratedCommandAliases() {
  const commands = [...new Set(registry.commands.values())];
  // Kunci semua nama utama dan alias yang sudah ada sebelum membuat alias baru.
  const reserved = new Set(registry.commands.keys());
  for (const cmd of commands) reserved.add(String(cmd.name).toLowerCase());

  let added = 0;
  let completed = 0;
  for (const cmd of commands) {
    if (!Array.isArray(cmd.alias)) cmd.alias = [];
    const owned = new Set(cmd.alias.map((alias) => String(alias).toLowerCase())
      .filter((alias) => registry.commands.get(alias) === cmd));
    let needed = Math.max(0, 3 - owned.size);
    const candidates = commandAliasCandidates(cmd.name);
    for (const candidate of candidates) {
      if (!needed) break;
      if (reserved.has(candidate)) continue;
      reserved.add(candidate);
      cmd.alias.push(candidate);
      registry.commands.set(candidate, cmd);
      owned.add(candidate);
      needed--;
      added++;
    }
    // Nama sangat pendek / bentrok total: gunakan turunan deterministik agar tetap unik.
    const stem = String(cmd.name).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 3) || 'cmd';
    let suffix = 2;
    while (needed) {
      const candidate = `${stem}${suffix++}`;
      if (reserved.has(candidate)) continue;
      reserved.add(candidate);
      cmd.alias.push(candidate);
      registry.commands.set(candidate, cmd);
      owned.add(candidate);
      needed--;
      added++;
    }
    if (owned.size >= 3) completed++;
  }
  return { commands: commands.length, completed, added };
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
  if (typeof entry.onMessage === 'function') registry.hooks.push(entry.onMessage)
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

  // Buat alias setelah semua plugin selesai dimuat agar tidak mendahului nama command asli.
  const aliasStats = assignGeneratedCommandAliases()
  log.ok(`Alias command: ${aliasStats.completed}/${aliasStats.commands} command memiliki minimal 3 alias (${aliasStats.added} alias baru)`)

  return registry
}
