import config from '../config.js'
import { registry } from '../lib/plugins.js'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { AIRich } = require('../legacy/lib/MessageBuilder.js')

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char])

const safeJson = (value) => JSON.stringify(value)
  .replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026')

function buildDashboard(data, info) {
  const json = safeJson(data)
  const html = [
'<!doctype html><html lang="id"><head><meta charset="utf-8">',
'<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">',
'<meta name="theme-color" content="#07101e"><title>DAFZZ BOT Command Dashboard</title>',
'<style>',
'*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}body{margin:0;padding:13px;background:radial-gradient(ellipse at 50% -10%,#15395a,#07101e 55%);font-family:system-ui,Arial,sans-serif;color:#edf6ff}',
'.wrap{max-width:760px;margin:auto}.shell{overflow:hidden;border:1px solid #29415b;border-radius:22px;background:#091626;box-shadow:0 20px 55px #0008}',
'.top{padding:20px 17px;background:linear-gradient(125deg,#17324d,#0b1728);border-bottom:1px solid #20384f}',
'.brand{display:flex;align-items:center;gap:13px}.logo{width:64px;height:64px;flex:0 0 64px;border:1px solid #5ed5ed66;border-radius:18px;background:#071626;display:grid;place-items:center}',
'.logo svg{width:54px;height:54px;fill:none;stroke:#72e3f3;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}',
'.eyebrow{font-size:9px;letter-spacing:2.5px;color:#63d7ee;font-weight:900}h1{font-size:20px;margin:5px 0}.sub{font-size:11px;color:#a9bbce;line-height:1.5}',
'.welcome{margin-top:16px;padding:12px;border:1px solid #294966;border-radius:13px;background:#10263a}.welcome b{display:block;font-size:13px}.welcome span{font-size:11px;color:#a9bdd0}',
'.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:13px 13px 3px}.stat{padding:11px 9px;border:1px solid #20384f;border-radius:12px;background:#102137}.stat strong{display:block;font-size:21px;color:#63d7ee}.stat small{font-size:9px;color:#91a5bb;text-transform:uppercase}',
'.section{padding:14px 13px 0}.head{display:flex;justify-content:space-between;align-items:end;gap:8px;margin-bottom:9px}.head h2{font-size:13px;margin:0}.head p{font-size:10px;color:#91a5bb;margin:3px 0 0}.count{font-size:10px;color:#63d7ee}',
'.search{width:100%;padding:12px;border:1px solid #29435d;border-radius:11px;background:#081526;color:#edf6ff;font-size:12px;outline:none}.search:focus{border-color:#63d7ee}',
'.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.cat{display:flex;align-items:center;gap:8px;min-width:0;text-align:left;padding:10px;border:1px solid #263c55;border-radius:12px;background:#102137;color:#edf6ff}',
'.cat.active,.cat:active{border-color:#58cce4;background:#102d40}.mark{width:29px;height:29px;flex:0 0 29px;display:grid;place-items:center;border:1px solid #3b6680;border-radius:9px;color:#63d7ee}.catinfo{min-width:0;flex:1}.catinfo b{display:block;font-size:10px;line-height:1.3}.catinfo small{font-size:9px;color:#91a5bb}.arrow{color:#6d91ad}',
'.pager{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:9px}.pager button,.mini{border:1px solid #34536e;border-radius:8px;padding:7px 9px;background:#142b42;color:#d9efff;font-size:9px}.pager button:disabled{opacity:.3}.page{font-size:10px;color:#91a5bb}',
'.panel{margin-top:14px;border:1px solid #29435d;border-radius:14px;overflow:hidden;background:#091626}.panelhead{padding:12px;background:linear-gradient(100deg,#123149,#0c1d30);border-bottom:1px solid #29435d}.panelhead h3{font-size:13px;margin:0}.panelhead p{font-size:10px;color:#a6bbcf;margin:4px 0 0}',
'.commands{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;padding:10px;max-height:58vh;overflow:auto}.cmd{padding:10px;border:1px solid #203950;border-radius:10px;background:#0e1e30}.cmdtop{display:flex;align-items:center;gap:7px}.cmdname{flex:1;min-width:0;font-size:11px;font-weight:800;color:#aeeeff;overflow-wrap:anywhere}.actions{display:flex;gap:5px}.desc{font-size:10px;color:#a7b8c9;margin-top:6px;line-height:1.5}.detail{display:none;margin-top:8px;padding-top:8px;border-top:1px solid #263d53;font-size:10px;color:#9fb4c9;white-space:pre-wrap;overflow-wrap:anywhere}.detail.show{display:block}.empty{padding:18px;text-align:center;font-size:11px;color:#91a5bb}',
'.service{margin:14px 13px;padding:12px;border:1px solid #263f56;border-radius:12px;background:#0b1a2a}.service b{color:#63d7ee;font-size:10px;letter-spacing:1.5px}.servicegrid{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:8px}.servicegrid span{font-size:10px;color:#a8bacb}.servicegrid strong{color:#e5f5ff}',
'.foot{padding:13px;text-align:center;border-top:1px solid #20364d;color:#7f95aa;font-size:9px;line-height:1.7;letter-spacing:.5px}@media(min-width:600px){body{padding:22px}.section{padding-left:17px;padding-right:17px}.stats{padding-left:17px;padding-right:17px}.commands{max-height:620px}}',
'</style></head><body><div class="wrap"><main class="shell">',
'<header class="top"><div class="brand"><div class="logo"><svg viewBox="0 0 64 64" aria-label="Sonic outline mark"><path d="M11 25 4 12l16 7 3-13 10 11 10-10 1 15 14-4-9 14c3 4 4 9 2 14-3 8-13 12-25 10-11-2-18-9-17-18 0-5 2-9 6-13Z"/><path d="m22 26 5 2 4-3 6 2 4 6-2 9-8 5-9-3-4-8 4-10Z"/><path d="m27 31 5 1m5 2 4 1m-17 10 8 2 7-3m-22 6-8 7m16-4-3 7m20-8 6 6"/></svg></div>',
'<div><div class="eyebrow">DAFZZ SYSTEM • COMMAND CENTER</div><h1>'+esc(info.botName)+'</h1><div class="sub">Full command dashboard · live registry overview</div></div></div>',
'<div class="welcome"><b>Welcome, '+esc(info.userName)+'!</b><span>Jelajahi seluruh kategori dan command aktif. Pilih kategori atau gunakan pencarian untuk menemukan fitur.</span></div></header>',
'<section class="stats"><div class="stat"><strong id="total">0</strong><small>Total command</small></div><div class="stat"><strong id="cats">0</strong><small>Kategori menu</small></div><div class="stat"><strong id="aliases">0</strong><small>Alias command</small></div></section>',
'<section class="section"><div class="head"><div><h2>COMMAND SEARCH</h2><p>Cari nama command, alias, atau deskripsi.</p></div><span class="count" id="searchcount"></span></div><input class="search" id="search" type="search" placeholder="Cari command, contoh: ping, sticker, play..." autocomplete="off"></section>',
'<section class="section"><div class="head"><div><h2>ALL CATEGORIES</h2><p>28 kategori · 8 kategori per halaman</p></div><span class="count" id="range"></span></div><div class="grid" id="grid"></div><div class="pager"><button id="prev" type="button">‹ Sebelumnya</button><span class="page" id="page"></span><button id="next" type="button">Selanjutnya ›</button></div></section>',
'<section class="section"><div class="panel"><div class="panelhead"><h3 id="ctitle">SEMUA COMMAND</h3><p id="csubtitle">Pilih kategori untuk melihat seluruh command.</p></div><div class="commands" id="commands"><div class="empty">Pilih salah satu kategori di atas untuk melihat daftar command.</div></div><div class="pager" id="commandPager" hidden><button id="commandPrev" type="button">‹ Sebelumnya</button><span class="page" id="commandPageLabel"></span><button id="commandNext" type="button">Selanjutnya ›</button></div></div></section>',
'<section class="service"><b>SYSTEM INFORMATION</b><div class="servicegrid"><span>Versi <strong>'+esc(info.version)+'</strong></span><span>Mode <strong>'+esc(info.mode)+'</strong></span><span>Runtime <strong>'+esc(info.runtime)+'</strong></span><span>Prefix <strong>'+esc(info.prefix)+'</strong></span></div></section>',
'<footer class="foot">BUILT FOR '+esc(info.botName)+'<br>FAST · STABLE · MODULAR · ALL COMMANDS FROM LIVE REGISTRY</footer></main></div>',
'<script>(function(){',
'var D='+json+',page=0,commandPage=0,selected="",query="";function $(id){return document.getElementById(id)}',
'$("total").textContent=D.commands.length.toLocaleString("id-ID");$("cats").textContent=D.categories.length.toLocaleString("id-ID");$("aliases").textContent=D.commands.reduce(function(n,c){return n+c.aliases.length},0).toLocaleString("id-ID");',
'function renderCats(){var start=page*8,items=D.categories.slice(start,start+8);$("grid").innerHTML=items.map(function(c){return \'<button type="button" class="cat\'+(selected===c.id?" active":"")+\'" data-cat="\'+encodeURIComponent(c.id)+\'"><span class="mark">\'+c.icon+\'</span><span class="catinfo"><b>\'+c.title+\'</b><small>\'+c.count+\' command</small></span><span class="arrow">›</span></button>\'}).join("");$("range").textContent=(start+1)+"–"+Math.min(start+8,D.categories.length)+" / "+D.categories.length;$("page").textContent="Halaman "+(page+1)+" dari "+Math.max(1,Math.ceil(D.categories.length/8));$("prev").disabled=page===0;$("next").disabled=start+8>=D.categories.length}',
'function renderCommands(){var q=query.trim().toLowerCase(),items;if(q){items=D.commands.filter(function(c){return [c.name,c.description,c.usage].concat(c.aliases).join(" ").toLowerCase().indexOf(q)!==-1});$("ctitle").textContent="HASIL PENCARIAN";$("csubtitle").textContent=items.length+" command cocok dengan \\""+query+"\\""}else if(selected){var cat=D.categories.find(function(c){return c.id===selected});items=D.commands.filter(function(c){return c.categoryId===selected});$("ctitle").textContent=cat?cat.title.toUpperCase():"COMMANDS";$("csubtitle").textContent=items.length+" command · seluruh fitur kategori ini"}else{items=[];$("ctitle").textContent="SEMUA COMMAND";$("csubtitle").textContent="Pilih kategori atau cari command untuk menampilkan daftar."}$("searchcount").textContent=q?items.length+" hasil":"";',
'if(!items.length){$("commands").innerHTML=\'<div class="empty">\'+(q?"Tidak ada command yang cocok.":selected?"Belum ada command aktif di kategori ini.":"Pilih kategori untuk membuka daftar command.")+\'</div>\';$("commandPager").hidden=true;return}var totalPages=Math.max(1,Math.ceil(items.length/20));commandPage=Math.min(commandPage,totalPages-1);var visibleItems=items.slice(commandPage*20,(commandPage+1)*20);$("commandPager").hidden=items.length<=20;$("commandPageLabel").textContent="Halaman "+(commandPage+1)+" dari "+totalPages;$("commandPrev").disabled=commandPage===0;$("commandNext").disabled=commandPage>=totalPages-1;',
'$("commands").innerHTML=visibleItems.map(function(c,i){var id="detail-"+i,usage="Cara pakai: "+D.prefix+c.name+(c.usage?" "+c.usage:""),alias=c.aliases.length?"Alias: "+c.aliases.map(function(a){return D.prefix+a}).join(", "):"Alias: tidak ada";return \'<article class="cmd"><div class="cmdtop"><span class="cmdname">\'+D.prefix+c.name+\'</span><span class="actions"><button class="mini" data-copy="\'+encodeURIComponent(D.prefix+c.name)+\'">Salin</button><button class="mini" data-detail="\'+id+\'">Detail</button></span></div><div class="desc">\'+(c.description||"Deskripsi belum tersedia.")+\'</div><div class="detail" id="\'+id+\'">\'+usage+"\\n"+alias+"\\\\nAkses: "+c.access+\'</div></article>\'}).join("")}',
'function selectCat(id){selected=id;commandPage=0;query="";$("search").value="";renderCats();renderCommands();$("commands").scrollIntoView({behavior:"smooth",block:"start"})}',
'$("grid").addEventListener("click",function(e){var b=e.target.closest("[data-cat]");if(b)selectCat(decodeURIComponent(b.getAttribute("data-cat")))});$("prev").addEventListener("click",function(){if(page>0){page--;renderCats()}});$("next").addEventListener("click",function(){if((page+1)*8<D.categories.length){page++;renderCats()}});$("search").addEventListener("input",function(){query=this.value;selected="";commandPage=0;renderCats();renderCommands()});$("commandPrev").addEventListener("click",function(){if(commandPage>0){commandPage--;renderCommands()}});$("commandNext").addEventListener("click",function(){commandPage++;renderCommands()});',
'$("commands").addEventListener("click",function(e){var b=e.target.closest("[data-copy]");if(b){var value=decodeURIComponent(b.getAttribute("data-copy")),done=function(){b.textContent="Tersalin";setTimeout(function(){b.textContent="Salin"},1200)};if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(value).then(done).catch(function(){fallback(value,done)});else fallback(value,done);return}var d=e.target.closest("[data-detail]");if(d){var el=$(d.getAttribute("data-detail"));el.classList.toggle("show");d.textContent=el.classList.contains("show")?"Tutup":"Detail"}});',
'function fallback(value,done){var el=document.createElement("textarea");el.value=value;el.style.position="fixed";el.style.opacity="0";document.body.appendChild(el);el.select();try{document.execCommand("copy");done()}catch(e){}el.remove()}renderCats();renderCommands();})();</script></body></html>'
  ].join('')
  return html
}

export default [{
  name: 'menudash',
  alias: ['dashboardmenu'],
  category: 'main',
  desc: 'Dashboard HTML berisi semua kategori dan command aktif',
  run: async ({ sock, m, config: ctxConfig, registry: ctxRegistry }) => {
    const prefix = (ctxConfig?.prefix || config.prefix || ['.'])[0]
    const sourceMap = ctxRegistry?.commands instanceof Map ? ctxRegistry.commands : registry.commands
    const source = [...new Set(sourceMap.values())]
    const commands = source.filter((cmd) => !cmd.hidden).map((cmd) => {
      const category = config.menuCategories.find((item) => item.categories.includes(String(cmd.category || '').toLowerCase()))
      return {
        name: String(cmd.name || '').toLowerCase(),
        categoryId: category?.id || 'other',
        description: esc(cmd.desc || cmd.description || ''),
        usage: esc(cmd.usage || ''),
        aliases: Array.isArray(cmd.alias) ? cmd.alias.map((x) => esc(String(x).toLowerCase())) : [],
        access: cmd.owner ? 'Owner' : cmd.premium ? 'Premium' : cmd.admin ? 'Admin' : 'Umum'
      }
    }).sort((a, b) => a.name.localeCompare(b.name))
    // Entri HTML game yang belum tercatat sebagai command registry tetap ditampilkan di Game Menu.
    if (!commands.some((cmd) => cmd.name === 'guitarhero')) {
      commands.push({
        name: 'guitarhero', categoryId: 'game',
        description: 'Guitar Hero HTML rhythm game', usage: '', aliases: [], access: 'Umum'
      })
      commands.sort((a, b) => a.name.localeCompare(b.name))
    }
    const categories = config.menuCategories.map((cat) => ({
      id: cat.id, title: esc(cat.title), icon: esc(cat.icon),
      count: commands.filter((cmd) => cmd.categoryId === cat.id).length
    }))
    const runtime = Math.floor(process.uptime() / 3600) + 'j ' + Math.floor(process.uptime() % 3600 / 60) + 'm'
    const html = buildDashboard({ categories, commands, prefix }, {
      botName: config.botName, userName: m.pushName || m.number || 'Pengguna',
      version: 'v2.1.0', mode: 'Live', runtime, prefix
    })
    const aiRich = new AIRich(sock).addSection(
      AIRich.newLayout('Single', {
        __typename: 'GenAIaeacdsnwHtmlPrimitive',
        payload: html,
        trusted_sources: []
      })
    )
    await aiRich.send(m.chat, { quoted: m })
  }
}]
