// Menu Rich HTML (V13): tema biru + dino
import fs from 'fs'
import path from 'path'
import config from '../config.js'

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

let banner
function bannerSrc() {
  if (banner === undefined) {
    try { banner = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(config.root, 'legacy/source/media/foto/menu-rich.jpg')).toString('base64') } catch { banner = '' }
  }
  return banner
}

export function buildRichMenu({ botName, info, cats, open }) {
  const rows = info.map(([k, v]) => `<div class="row"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')
  const list = cats.map((c) => `<details${open === c.id || open === 'all' ? ' open' : ''}><summary>${esc(c.title)}<i>${c.cmds.length}</i></summary><div class="cmds">${c.cmds.map((x) => `<code>${esc(x)}</code>`).join('')}</div></details>`).join('')
  const img = bannerSrc()
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:system-ui,sans-serif;color:#eaf4ff;background:radial-gradient(circle at 80% 0,#0b3fbf 0,#04102e 45%,#01040c 100%);padding:10px}
.card{border:1px solid #1e7bff;border-radius:14px;overflow:hidden;box-shadow:0 0 18px #0a6cff99;background:#020817cc}
img{width:100%;display:block}
h1{text-align:center;font-style:italic;letter-spacing:3px;font-size:24px;padding:10px 0 2px;text-shadow:0 0 6px #fff,0 0 18px #1e90ff,0 0 32px #0050ff}
p{text-align:center;font-size:11px;color:#7fbfff;letter-spacing:4px;padding-bottom:10px}
.box{margin:8px;padding:8px 10px;border-left:3px solid #27a7ff;background:#0a1c4480;border-radius:6px}
.row{display:flex;justify-content:space-between;gap:8px;font-size:13px;padding:3px 0}
.row span{color:#7fbfff}
details{margin:8px;border:1px solid #1557c9;border-radius:9px;background:linear-gradient(90deg,#071a45,#030a1f)}
summary{list-style:none;cursor:pointer;padding:11px 12px;font-weight:700;font-size:13px;display:flex;justify-content:space-between}
details[open]{box-shadow:0 0 12px #1e90ff88}
summary i{font-style:normal;background:#0d6efd;border-radius:20px;padding:1px 9px;font-size:11px}
.cmds{display:flex;flex-wrap:wrap;gap:5px;padding:0 10px 10px}
code{font-size:11px;background:#0c2a66;border:1px solid #2b7de9;border-radius:5px;padding:3px 7px}
</style></head><body><div class="card">${img ? `<img src="${img}" alt="">` : ''}
<h1>${esc(botName)}</h1><p>FAST &bull; STABLE &bull; POWERFUL</p><div class="box">${rows}</div>${list}<p style="padding-top:6px">Ketik perintah di chat</p></div></body></html>`
}
