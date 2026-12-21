// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { wrapPlugin, te, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const _githubdl = (() => {
  const pluginConfig = {
      name: 'githubdl',
      alias: [],
      category: 'download',
      description: 'Download repository GitHub sebagai ZIP',
      usage: '.githubdl <user> <repo> <branch>',
      example: '.githubdl niceplugin NiceBot main',
      isOwner: false,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 15,
      energi: 1,
      isEnabled: true
  }

  async function handler(m, { sock }) {
      const args = m.args || []
      let username, repo, branch

      if (args[0]?.includes('github.com')) {
          const urlMatch = args[0].match(/github\.com\/([^\/]+)\/([^\/]+)/i)
          if (urlMatch) {
              username = urlMatch[1]
              repo = urlMatch[2].replace(/\.git$/, '')
              branch = args[1] || 'main'
          }
      } else {
          username = args[0]
          repo = args[1]
          branch = args[2] || 'main'
      }

      if (!username) {
          return m.reply(
              `🐙 *GITHUB DOWNLOADER*\n\nDownload repository GitHub sebagai ZIP.\n\n*COMMAND:*\n- \`${m.prefix}githubdl\` — Download repo sebagai ZIP.\n\n*PENGGUNAAN:*\n\`${m.prefix}githubdl <user> <repo> <branch>\`\n\`${m.prefix}githubdl https://github.com/user/repo\``
          )
      }

      if (!repo) {
          return m.reply(`❌ *ʀᴇᴘᴏ ᴅɪʙᴜᴛᴜʜᴋᴀɴ*\n\n> Masukkan nama repository`)
      }

      await m.react('🕕')

      try {
          const repoInfo = await fetch(`https://api.github.com/repos/${username}/${repo}`)

          if (!repoInfo.ok) {
              await m.react('❌')
              return m.reply(`❌ *ʀᴇᴘᴏ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ*\n\n> \`${username}/${repo}\` tidak ada`)
          }

          const repoData = await repoInfo.json()
          const defaultBranch = repoData.default_branch || 'main'
          branch = branch || defaultBranch

          const zipUrl = `https://github.com/${username}/${repo}/archive/refs/heads/${branch}.zip`

          const checkRes = await fetch(zipUrl, { method: 'HEAD' })
          if (!checkRes.ok) {
              await m.react('❌')
              return m.reply(`❌ *ʙʀᴀɴᴄʜ ᴛɪᴅᴀᴋ ᴀᴅᴀ*\n\n> Branch \`${branch}\` tidak ditemukan\n> Default: \`${defaultBranch}\``)
          }

          await sock.sendMedia(m.chat, zipUrl, null, m, {
              type: 'document',
              fileName: `${repo} - Branch: ${branch}.zip`,
              mimetype: 'application/zip',
              contextInfo: {
                  forwardingScore: 99,
                  isForwarded: true
              }
          })

          await m.react('✅')
      } catch (e) {
          await m.react('☢')
          m.reply(te(m.prefix, m.command, m.pushName))
      }
  }

  const __plugin = wrapPlugin(pluginConfig, handler)

    return __plugin
  })()

  _githubdl.tags = ['download']

  _githubdl.limit = true

  const rbPlugin = oneCommand(_githubdl, 'githubdl')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("download/githubdl", feature)

let handler = (m, ctx) => rbRun("download/githubdl", m, ctx)

handler.command = ['githubdl']
handler.help = ['githubdl']
handler.tags = ['download']
handler.description = 'Download repository GitHub sebagai ZIP'
handler.example = '.githubdl niceplugin NiceBot main'
handler.limit = true

export default handler
