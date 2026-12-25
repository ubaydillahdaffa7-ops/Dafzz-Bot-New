import game from "../legacy/plugins/game/dafpark.js"

export default {
  name: "dafpark",
  category: "game",
  desc: "DAF PARK — arena ayam solo dan multiplayer room",
  usage: "",
  run: async ({ sock, m }) => game.run({ sock, m })
}
