// main/menuhtml — HTML launcher menggunakan mekanisme AIRich yang sama dengan XOZO.
const __vx = require("../../lib/adapter/e4.js")
const __meta = {
  "name": "menuhtml",
  "command": ["menuhtml", "htmlmenu", "menugamehtml"],
  "category": "info",
  "desc": "Launcher HTML untuk game DAFZZ BOT",
  "usage": ".menuhtml",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "cooldown": 5,
  "energi": 0,
  "needs": { "apikeys": [], "scrapers": [], "assets": [] }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/main").split('\\').join('/')
module.exports = __vx.plugin("main/menuhtml", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/menuhtml.js'
  const __vxExports = {};
  const { AIRich } = require("../../lib/MessageBuilder.js");
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const config = __vxDef(require("../../lib/ext/config.e4.js"));
  const pluginConfig = {
    name: "menuhtml",
    alias: ["htmlmenu", "menugamehtml"],
    category: "main",
    description: "Launcher HTML untuk game DAFZZ BOT",
    usage: ".menuhtml",
    example: ".menuhtml",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 0,
    isEnabled: true,
  };

  const HTML_GAMES = [
    { title: "Flappy Bird", description: "Terbang melewati pipa", command: "flappybird", icon: "🐦" },
    { title: "Catur", description: "Permainan strategi klasik", command: "catur", icon: "♟️" },
    { title: "XOZO", description: "Tic Tac Toe melawan robot", command: "xozo", icon: "⭕" },
    { title: "Dino Run", description: "Endless runner", command: "dinogame", icon: "🦖" },
    { title: "PINZO", description: "Piano dengan tujuh tuts", command: "pinzo", icon: "🎹" },
    { title: "KJZO", description: "Chase runner", command: "kjzo", icon: "🏃" },
    { title: "PIXZO", description: "Pixel maze", command: "pixzo", icon: "🧩" },
    { title: "ZONIC", description: "Speed adventure", command: "zonic", icon: "💨" },
    { title: "ZONIC V2", description: "Speed adventure versi 2", command: "zonicv2", icon: "⚡" },
  ];

  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);

  async function handler(m, { sock }) {
    const prefix = m.prefix || config.command?.prefix || ".";
    const botName = config.bot?.name || "DAFZZ BOT";
    const botNumber = String(sock?.user?.id || "").split(":")[0].split("@")[0].replace(/\D/g, "");
    const cards = HTML_GAMES.map((game, index) => {
      const command = prefix + game.command;
      return '<button class="game" type="button" data-command="' + escapeHtml(command) + '">' +
        '<span class="number">' + String(index + 1).padStart(2, "0") + '</span>' +
        '<span class="icon">' + game.icon + '</span>' +
        '<span class="info"><strong>' + escapeHtml(game.title) + '</strong><small>' +
        escapeHtml(game.description) + '</small><code>' + escapeHtml(command) + '</code></span>' +
        '<span class="arrow">›</span></button>';
    }).join("");

    const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>DAFZZ BOT • HTML Games</title>
<style>
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0;min-height:100%;background:transparent;color:#f7f8ff;font-family:Arial,sans-serif}
body{padding:12px}
.wrap{width:100%;max-width:560px;margin:0 auto}
.panel{overflow:hidden;border:1px solid rgba(255,255,255,.14);border-radius:20px;background:linear-gradient(155deg,#171d31,#0b1020);box-shadow:0 12px 32px rgba(0,0,0,.28)}
.head{padding:20px 18px 16px;background:linear-gradient(120deg,#222e50,#11182b);border-bottom:1px solid rgba(255,255,255,.1)}
.eyebrow{font-size:10px;letter-spacing:2px;color:#9eadd0;font-weight:800}
h1{font-size:23px;line-height:1.2;margin:7px 0 5px}
.sub{font-size:12px;color:#aeb9d1;line-height:1.5}
.games{display:grid;gap:9px;padding:13px}
.game{width:100%;display:flex;align-items:center;gap:11px;text-align:left;padding:12px;border:1px solid rgba(255,255,255,.1);border-radius:14px;background:#151d31;color:#fff;cursor:pointer}
.game:active{transform:scale(.985);background:#202d49}
.number{font-size:10px;color:#7283a9;font-weight:800;width:18px}
.icon{font-size:24px;width:30px;text-align:center}
.info{display:flex;flex:1;min-width:0;flex-direction:column;gap:3px}
.info strong{font-size:14px}
.info small{font-size:11px;color:#9daac5}
.info code{font-size:10px;color:#8db8ff}
.arrow{font-size:24px;color:#8496bd}
.foot{padding:2px 16px 16px;color:#9ca9c4;font-size:11px;line-height:1.5}
#status{margin:0 13px 13px;padding:10px 12px;border-radius:10px;background:#0b1427;color:#a9caff;font-size:12px;min-height:36px}
</style>
</head>
<body>
<div class="wrap"><section class="panel">
<header class="head">
<div class="eyebrow">GAME CENTER • ${escapeHtml(botName)}</div>
<h1>HTML GAME LAUNCHER</h1>
<div class="sub">Pilih game untuk membuka chat bot dengan command yang sudah disiapkan. Tekan Kirim untuk memulai game.</div>
</header>
<div class="games">${cards}</div>
<div id="status" role="status">Pilih salah satu game di atas.</div>
<div class="foot">Tap game → chat bot terbuka dengan command siap kirim. WhatsApp tetap meminta konfirmasi Kirim; halaman HTML tidak diizinkan mengirim pesan otomatis.</div>
</section></div>
<script>
(function(){
  var status = document.getElementById("status");
  function fallbackCopy(value) {
    var area = document.createElement("textarea");
    area.value = value;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    var copied = false;
    try { copied = document.execCommand("copy"); } catch (error) {}
    area.remove();
    return copied;
  }
  document.querySelectorAll("[data-command]").forEach(function(button) {
    button.addEventListener("click", async function() {
      var command = button.getAttribute("data-command");
      var botNumber = ${JSON.stringify(botNumber)};
      if (botNumber) {
        status.textContent = "Membuka chat bot dengan " + command + " siap dikirim...";
        window.location.href = "https://wa.me/" + botNumber + "?text=" + encodeURIComponent(command);
        return;
      }
      var copied = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(command);
          copied = true;
        }
      } catch (error) {}
      if (!copied) copied = fallbackCopy(command);
      status.textContent = copied
        ? command + " disalin. Kirim command di chat bot."
        : "Command: " + command + " — salin lalu kirim di chat bot.";
    });
  });
})();
</script>
</body>
</html>`;

    const aiRich = new AIRich(sock).addSection(
      AIRich.newLayout("Single", {
        __typename: "GenAIaeacdsnwHtmlPrimitive",
        payload: html,
        trusted_sources: [],
      })
    );

    return aiRich.send(m.chat, { quoted: m });
  }

  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
