const GAME_URL = "https://ubaydillahdaffa7-ops.github.io/Dafzz-Bot-New/dafpark/?v=22"

export default {
  name: "dafpark",
  category: "game",
  desc: "DAF PARK — Blip's Grove pixel platformer multiplayer",
  usage: "",
  run: async ({ m }) => {
    // WhatsApp AIRich HTML buttons are not reliably actionable on all clients.
    // Send a normal HTTPS URL so WhatsApp renders its native clickable link.
    return m.reply(
      "🐤 *DAF PARK — BLIP'S GROVE*\n\n" +
      "Game HTML5 sudah tersedia. Buka melalui tautan ini untuk memainkan game dan menggunakan kontrol sentuh:\n\n" +
      GAME_URL +
      "\n\n*Multiplayer:* buat room, bagikan kode 6 karakter, lalu temanmu pilih JOIN dan masukkan kodenya."
    )
  }
}
