import { createRequire } from "module"
const require = createRequire(import.meta.url)
const { AIRich } = require("../../lib/MessageBuilder.js")

const GAME_URL = "https://ubaydillahdaffa7-ops.github.io/Dafzz-Bot-New/dafpark/"

export default {
  name: "dafpark",
  category: "game",
  desc: "DAF PARK — Blip's Grove pixel platformer multiplayer",
  usage: "",
  run: async ({ sock, m }) => {
    const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>DAF PARK</title><style>
      *{box-sizing:border-box}body{margin:0;padding:18px;background:#0b1020;color:#fff4d6;font-family:Arial,sans-serif}.card{max-width:520px;margin:auto;padding:22px;border:2px solid #7ff2e2;background:#17243a;border-radius:14px;text-align:center}.logo{font-size:26px;font-weight:900;letter-spacing:3px;color:#7ff2e2}.sub{color:#c6d7e7;font-size:13px;line-height:1.6}.go{display:block;margin:18px auto 8px;padding:15px 20px;border-radius:9px;background:#2dd4bf;color:#0b1020;font-weight:900;text-decoration:none;letter-spacing:1px}.note{font-size:11px;color:#a9b8ca}
      </style></head><body><main class="card"><div class="logo">DAF PARK</div><h2>BLIP'S GROVE</h2><p class="sub">Pixel-art platformer • 4 pemain online • Room code • Co-op • 4 biome</p><a class="go" href="${GAME_URL}" target="_blank" rel="noopener">BUKA GAME</a><p class="note">Game dibuka di browser agar kontrol sentuh dan multiplayer berjalan lebih stabil.</p></main></body></html>`
    const rich = new AIRich(sock).addSection(AIRich.newLayout("Single", {
      __typename: "GenAIaeacdsnwHtmlPrimitive", payload: html, trusted_sources: []
    }))
    try {
      await rich.send(m.chat, { quoted: m })
      return { handled: true }
    } catch (e) {
      console.error("[DAFPARK]", e)
      try { await m.react("✕") } catch {}
      return m.reply("✕ Gagal membuka kartu DAF PARK: " + e.message)
    }
  }
}
