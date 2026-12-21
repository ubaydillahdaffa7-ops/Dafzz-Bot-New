/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const EFFECTS = [
    'glitchtext',
    'writetext',
    'advancedglow',
    'typographytext',
    'pixelglitch',
    'neonglitch',
    'flagtext',
    'flag3dtext',
    'deletingtext',
    'blackpinkstyle',
    'glowingtext',
    'underwatertext',
    'logomaker',
    'cartoonstyle',
    'papercutstyle',
    'watercolortext',
    'effectclouds',
    'blackpinklogo',
    'gradienttext',
    'summerbeach',
    'luxurygold',
    'multicoloredneon',
    'sandsummer',
    'galaxywallpaper',
    '1917style',
    'makingneon',
    'royaltext',
    'freecreate',
    'galaxystyle',
    'amongustext',
    'rainytext',
    'lighteffects',
]

let handler = async (m, { reply, prefix }) => {
    const list = EFFECTS.map(e => `• \`${prefix}${e}\``).join('\n')

    return reply(
        `◈ *ᴇᴘʜᴏᴛᴏ ᴇꜰꜰᴇᴄᴛs*\n\n` +
        `> Buat efek text keren!\n\n` +
        `╭┈┈⬡「 ☰ *ᴅᴀꜰᴛᴀʀ ᴇꜰᴇᴋ* 」\n${list}\n╰┈┈┈┈┈┈┈┈⬡\n\n` +
        `> *Contoh:* ${prefix}glitchtext DAFZZ BOT`
    )
}

handler.help = ['ephoto']
handler.tags = ['ephoto']
handler.command = ['ephoto']

export default handler
