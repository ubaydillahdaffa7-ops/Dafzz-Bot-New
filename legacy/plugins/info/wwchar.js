// info/wwchar — satu file: metadata + kode fitur (gabungan dari engine7/plugins/info/wwchar.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "wwchar",
  "command": [
    "wwchar"
  ],
  "category": "info",
  "desc": "Informasi karakter Wuthering Waves",
  "usage": ".wwchar <nama karakter>",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "cooldown": 10,
  "energi": 1,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/info").split('\\').join('/')
module.exports = __vx.plugin("info/wwchar", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/wwchar.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const scrapeWWCharacter = __vxDef(require("../../lib/ext/src/scraper/wwchar.e4.js"));
  const pluginConfig = {
      name: 'wwchar',
      alias: [],
      category: 'info',
      description: 'Informasi karakter Wuthering Waves',
      usage: '.wwchar <nama karakter>',
      example: '.wwchar Chisa',
      isOwner: false,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 10,
      energi: 1,
      isEnabled: true
  }
  
  async function handler(m, { sock }) {
      const name = m.args.join(' ')
      if (!name) {
          return m.reply(`[air] *ᴡᴜᴛʜᴇʀɪɴɢ ᴡᴀᴠᴇs*\n\n> Masukkan nama karakter\n\n\`Contoh: ${m.prefix}wwchar Chisa\``)
      }
      
      m.react('[cari]')
      
      try {
          const data = await scrapeWWCharacter(name)
          
          if (!data || !data.title) {
              m.react('✕')
              return m.reply(`✕ *ɢᴀɢᴀʟ*\n\n> Karakter "${name}" tidak ditemukan`)
          }
          
          m.react('[air]')
          
          const profile = data.profile || {}
          let caption = `[air] *ᴡᴜᴛʜᴇʀɪɴɢ ᴡᴀᴠᴇs*\n\n`
          caption += `╭┈┈⬡「 [user] *${data.title.toUpperCase()}* 」\n`
          
          if (profile.real_name) caption += `┃ [label] ɴᴀᴍᴇ: \`${profile.real_name}\`\n`
          if (profile.class) caption += `┃ [pedang] ᴄʟᴀss: \`${profile.class}\`\n`
          if (profile.gender) caption += `┃ [user] ɢᴇɴᴅᴇʀ: \`${profile.gender}\`\n`
          if (profile.age) caption += `┃ [date] ᴀɢᴇ: \`${profile.age}\`\n`
          if (profile.birthplace) caption += `┃ [rumah] ʙɪʀᴛʜᴘʟᴀᴄᴇ: \`${profile.birthplace}\`\n`
          if (profile.nation) caption += `┃ [web] ɴᴀᴛɪᴏɴ: \`${profile.nation}\`\n`
          if (profile.affiliations) caption += `┃ [kastil] ᴀꜰꜰɪʟɪᴀᴛɪᴏɴ: \`${profile.affiliations}\`\n`
          
          caption += `╰┈┈⬡\n\n`
          
          if (profile.english || profile.japanese) {
              caption += `[mic] *ᴠᴏɪᴄᴇ ᴀᴄᴛᴏʀs*\n`
              if (profile.english) caption += `> [US] EN: \`${profile.english}\`\n`
              if (profile.japanese) caption += `> [JP] JP: \`${profile.japanese}\`\n`
              if (profile.chinese) caption += `> [CN] CN: \`${profile.chinese}\`\n`
              if (profile.korean) caption += `> [KR] KR: \`${profile.korean}\`\n`
              caption += `\n`
          }
          
          if (data.bio) {
              caption += `[doc] *ʙɪᴏ*\n> ${data.bio}\n\n`
          }
          
          caption += `> [link] \`${data.url}\``
          
          const imageUrl = data.images?.[0] || null
          
          if (imageUrl) {
              await sock.sendMessage(m.chat, {
                  image: { url: imageUrl },
                  caption
              }, { quoted: m })
          } else {
              await m.reply(caption)
          }
          
      } catch (error) {
          m.react('✕')
          m.reply(`✕ *ᴇʀʀᴏʀ*\n\n> ${error.message}`)
      }
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
