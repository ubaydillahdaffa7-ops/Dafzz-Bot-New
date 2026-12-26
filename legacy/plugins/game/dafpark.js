const GAME_URL = "https://ubaydillahdaffa7-ops.github.io/Dafzz-Bot-New/dafpark/?v=24"

export default {
  name: "dafpark",
  category: "game",
  desc: "DAF PARK — Blip's Grove pixel platformer multiplayer",
  usage: "",
  run: async ({ m }) => {
    // WhatsApp AIRich HTML buttons are not reliably actionable on all clients.
    // Send a normal HTTPS URL so WhatsApp renders its native clickable link.
    return m.reply(
      "`⌜ DAF PARK ⌟`\\n" +
      "> ◦ game : platformer pixel dengan petualangan solo dan multiplayer\\n" +
      "> ◦ kontrol : sentuh layar atau gunakan keyboard\\n" +
      "> ◦ mabar : buat room, bagikan kode 6 karakter, lalu teman pilih JOIN\\n\\n" +
      "`⌜ TAUTAN PERMAINAN ⌟`\\n" +
      GAME_URL
    )
  }
}
