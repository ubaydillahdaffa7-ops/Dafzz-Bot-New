/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const fs = require('fs');
const path = require('path');
const chalk = require('chalk');
const sambungKataSessions = new Map();
const TIME_LIMIT = 30000;
const MAX_ERRORS = 3;

function getLastLetters(word) {
    word = word.toLowerCase();
    const letters = [];
    if (word.length > 0) {
        letters.push(word.slice(-1));
    }
    if (word.length >= 2) {
        letters.push(word.slice(-2));
    }
    return letters;
}

function getNextPlayer(currentPlayerJid, session) {
    const players = session.players;
    const currentIndex = players.indexOf(currentPlayerJid);
    const nextIndex = (currentIndex + 1) % players.length;
    return players[nextIndex];
}

function endSession(chatId) {
    const session = sambungKataSessions.get(chatId);
    if (session && session.timeout) {
        clearTimeout(session.timeout);
    }
    sambungKataSessions.delete(chatId);
}

async function handleTimeout(dinomd, chatId) {
    const session = sambungKataSessions.get(chatId);
    if (!session || session.status !== 'playing') return;
    const currentPlayerJid = session.currentPlayer;
    session.errors++;
    let message = `◌ *Waktu @${currentPlayerJid.split('@')[0]} habis!* Kata sebelumnya: *${session.currentWord.toUpperCase()}*.`;

    if (session.errors >= MAX_ERRORS) {
        message += `\n\n✕ Batas kesalahan game telah mencapai ${MAX_ERRORS}. *@${currentPlayerJid.split('@')[0]}* kalah!`;
        message += `\n\n*Permainan Sambung Kata selesai!*`;
        await dinomd.sendMessage(chatId, { text: message, mentions: session.players });
        endSession(chatId);
        return;
    } else {
        message += `\nTotal kesalahan game: ${session.errors}/${MAX_ERRORS}.\n`;
        const prevPlayer = session.currentPlayer;
        session.currentPlayer = getNextPlayer(prevPlayer, session);
        const nextPlayerJid = session.currentPlayer;
        const requiredLetters = getLastLetters(session.currentWord);

        message += `\nGiliran selanjutnya: *@${nextPlayerJid.split('@')[0]}*.\n`;
        message += `Anda harus menjawab dengan kata yang berawalan *${requiredLetters.join('*, atau *')}*.\n`;
        message += `*Waktu 30 detik dimulai!*`;
        session.timeout = setTimeout(() => handleTimeout(dinomd, chatId), TIME_LIMIT);

        await dinomd.sendMessage(chatId, { text: message, mentions: session.players });
    }
}

async function handleIncorrectSubmission(dinomd, m, session, errorMessage) {
    session.errors++;
    clearTimeout(session.timeout);

    const currentPlayerJid = session.currentPlayer;
    let message = `${errorMessage}\n`;
    message += `Kesalahan: ${session.errors}/${MAX_ERRORS}.`;

    if (session.errors >= MAX_ERRORS) {
        message += `\n\n✕ Batas kesalahan game telah mencapai ${MAX_ERRORS}. *@${currentPlayerJid.split('@')[0]}* kalah!`;
        message += `\n\n*Permainan Sambung Kata selesai!*`;
        await dinomd.sendMessage(m.chat, { text: message, mentions: session.players });
        endSession(m.chat);
        return;
    } else {
        const requiredLetters = getLastLetters(session.currentWord);
        message += `\nAnda masih punya kesempatan!\n`;
        message += `Anda harus menjawab dengan kata yang berawalan *${requiredLetters.join('*, atau *')}*.\n`;
        message += `*Waktu 30 detik dimulai!*`;

        session.timeout = setTimeout(() => handleTimeout(dinomd, m.chat), TIME_LIMIT);

        await dinomd.sendMessage(m.chat, {
            text: message,
            contextInfo: {
                externalAdReply: {
                    title: ` — ${global.botname} v${require('../package.json').version}`,
                    body: `© Powered by ${global.namaOwner}`,
                    thumbnailUrl: global.image?.reply || null,
                    sourceUrl: global.linkMenu || null,
                    mediaType: 1
                }
            }
        });
    }
}

async function handleCreate(dinomd, m) {
    const chatId = m.chat;
    const sender = m.sender;

    if (sambungKataSessions.has(chatId)) {
        await dinomd.sendMessage(chatId, {
            text: '✕ Game Sambung Kata sudah ada di grup ini. Ketik *.sambungkata2 join* untuk bergabung.',
            contextInfo: {
                externalAdReply: {
                    title: ` — ${global.botname} v${require('../package.json').version}`,
                    body: `© Powered by ${global.namaOwner}`,
                    thumbnailUrl: global.image?.reply || null,
                    sourceUrl: global.linkMenu || null,
                    mediaType: 1
                }
            }
        });
        return;
    }

    const newSession = {
        chatId: chatId,
        status: 'pending',
        creator: sender,
        players: [sender],
        currentWord: null,
        usedWords: new Set(),
        currentPlayer: null,
        errors: 0,
        timeout: null
    };

    sambungKataSessions.set(chatId, newSession);

    const message = `◈ *Game Sambung Kata Dibuat!* ◈\n\n◉ Pembuat: *@${sender.split('@')[0]}*\n\nKetik *.sambungkata2 join* untuk bergabung.\nMinimal ${MAX_ERRORS-1} pemain untuk memulai.\n\nSetelah cukup, ketik *.sambungkata2 start <kata_pertama>* untuk memulai permainan.`;
    await dinomd.sendMessage(chatId, {
        text: message,
        mentions: [sender],
        contextInfo: {
            externalAdReply: {
                title: ` — ${global.botname} v${require('../package.json').version}`,
                body: `© Powered by ${global.namaOwner}`,
                thumbnailUrl: global.image?.reply || null,
                sourceUrl: global.linkMenu || null,
                mediaType: 1
            }
        }
    });
}

async function handleJoin(dinomd, m) {
    const chatId = m.chat;
    const sender = m.sender;

    const session = sambungKataSessions.get(chatId);

    if (!session) {
        await dinomd.sendMessage(chatId, {
            text: '✕ Tidak ada Game Sambung Kata yang aktif. Ketik *.sambungkata2 create* untuk membuat game baru.',
            contextInfo: {
                externalAdReply: {
                    title: ` — ${global.botname} v${require('../package.json').version}`,
                    body: `© Powered by ${global.namaOwner}`,
                    thumbnailUrl: global.image?.reply || null,
                    sourceUrl: global.linkMenu || null,
                    mediaType: 1
                }
            }
        });
        return;
    }
    if (session.status !== 'pending') {
        await dinomd.sendMessage(chatId, {
            text: '✕ Game sudah dimulai. Anda tidak bisa bergabung sekarang.',
            contextInfo: {
                externalAdReply: {
                    title: ` — ${global.botname} v${require('../package.json').version}`,
                    body: `© Powered by ${global.namaOwner}`,
                    thumbnailUrl: global.image?.reply || null,
                    sourceUrl: global.linkMenu || null,
                    mediaType: 1
                }
            }
        });
        return;
    }
    if (session.players.includes(sender)) {
        await dinomd.sendMessage(chatId, {
            text: 'Anda sudah bergabung dalam permainan ini.',
            contextInfo: {
                externalAdReply: {
                    title: ` — ${global.botname} v${require('../package.json').version}`,
                    body: `© Powered by ${global.namaOwner}`,
                    thumbnailUrl: global.image?.reply || null,
                    sourceUrl: global.linkMenu || null,
                    mediaType: 1
                }
            }
        });
        return;
    }

    session.players.push(sender);

    const message = `✓ *${session.players.length}. *@${sender.split('@')[0]}* berhasil bergabung!\n\nTotal pemain: ${session.players.length} orang.\nKetik *.sambungkata2 start <kata_pertama>* untuk memulai.`;
    await dinomd.sendMessage(chatId, {
        text: message,
        mentions: session.players,
        contextInfo: {
            externalAdReply: {
                title: ` — ${global.botname} v${require('../package.json').version}`,
                body: `© Powered by ${global.namaOwner}`,
                thumbnailUrl: global.image?.reply || null,
                sourceUrl: global.linkMenu || null,
                mediaType: 1
            }
        }
    });
}

async function handleStart(dinomd, m, args) {
    const chatId = m.chat;
    const sender = m.sender;

    const session = sambungKataSessions.get(chatId);

    if (!session) {
        await dinomd.sendMessage(chatId, {
            text: '✕ Tidak ada Game Sambung Kata yang aktif. Ketik *.sambungkata2 create* untuk membuat game baru.',
            contextInfo: {
                externalAdReply: {
                    title: ` — ${global.botname} v${require('../package.json').version}`,
                    body: `© Powered by ${global.namaOwner}`,
                    thumbnailUrl: global.image?.reply || null,
                    sourceUrl: global.linkMenu || null,
                    mediaType: 1
                }
            }
        });
        return;
    }
    if (session.status === 'playing') {
        await dinomd.sendMessage(chatId, {
            text: '✕ Game sudah berjalan.',
            contextInfo: {
                externalAdReply: {
                    title: ` — ${global.botname} v${require('../package.json').version}`,
                    body: `© Powered by ${global.namaOwner}`,
                    thumbnailUrl: global.image?.reply || null,
                    sourceUrl: global.linkMenu || null,
                    mediaType: 1
                }
            }
        });
        return;
    }
    if (session.creator !== sender) {
        await dinomd.sendMessage(chatId, {
            text: '✕ Hanya pembuat game (@' + session.creator.split('@')[0] + ') yang dapat memulai permainan.',
            mentions: [session.creator],
            contextInfo: {
                externalAdReply: {
                    title: ` — ${global.botname} v${require('../package.json').version}`,
                    body: `© Powered by ${global.namaOwner}`,
                    thumbnailUrl: global.image?.reply || null,
                    sourceUrl: global.linkMenu || null,
                    mediaType: 1
                }
            }
        });
        return;
    }
    if (session.players.length < 2) {
        await dinomd.sendMessage(chatId, {
            text: '✕ Minimal harus ada 2 pemain untuk memulai permainan. Saat ini baru ada ' + session.players.length + ' pemain.',
            contextInfo: {
                externalAdReply: {
                    title: ` — ${global.botname} v${require('../package.json').version}`,
                    body: `© Powered by ${global.namaOwner}`,
                    thumbnailUrl: global.image?.reply || null,
                    sourceUrl: global.linkMenu || null,
                    mediaType: 1
                }
            }
        });
        return;
    }

    let firstWord = args[0] || 'bot';
    firstWord = firstWord.toLowerCase().trim();
    if (firstWord.length < 3) {
        await dinomd.sendMessage(chatId, {
            text: '✕ Kata pertama minimal harus 3 huruf. Contoh: *.sambungkata2 start batu*',
            contextInfo: {
                externalAdReply: {
                    title: ` — ${global.botname} v${require('../package.json').version}`,
                    body: `© Powered by ${global.namaOwner}`,
                    thumbnailUrl: global.image?.reply || null,
                    sourceUrl: global.linkMenu || null,
                    mediaType: 1
                }
            }
        });
        return;
    }
    session.status = 'playing';
    session.currentWord = firstWord;
    session.usedWords.add(firstWord);
    session.currentPlayer = session.players[Math.floor(Math.random() * session.players.length)];

    const nextPlayerJid = session.currentPlayer;
    const requiredLetters = getLastLetters(firstWord);

    let message = `★ *Game Sambung Kata Dimulai!* ★\n`;
    message += `Pemain: ${session.players.length} orang.\n`;
    message += `Kata pertama: *${firstWord.toUpperCase()}*\n`;
    message += `\nGiliran pertama: *@${nextPlayerJid.split('@')[0]}*.\n`;
    message += `Anda harus menjawab dengan kata yang berawalan *${requiredLetters.join('*, atau *')}*.\n`;
    message += `\n*PERHATIAN: Tanpa API KBBI, bot hanya memeriksa aturan sambung kata dan duplikasi kata.*\n\n*Waktu 30 detik dimulai!*`;
    session.timeout = setTimeout(() => handleTimeout(dinomd, chatId), TIME_LIMIT);

    await dinomd.sendMessage(chatId, {
        text: message,
        mentions: session.players,
        contextInfo: {
            externalAdReply: {
                title: ` — ${global.botname} v${require('../package.json').version}`,
                body: `© Powered by ${global.namaOwner}`,
                thumbnailUrl: global.image?.reply || null,
                sourceUrl: global.linkMenu || null,
                mediaType: 1
            }
        }
    });
}

async function handleWordSubmission(dinomd, m, text) {
    const chatId = m.chat;
    const sender = m.sender;

    const session = sambungKataSessions.get(chatId);

    if (!session || session.status !== 'playing') {
        return;
    }

    const newWord = text.toLowerCase().trim();
    if (newWord.length < 2) return;

    if (session.currentPlayer !== sender) {
        return;
    }

    const currentWord = session.currentWord;
    const requiredLetters = getLastLetters(currentWord);
    if (session.usedWords.has(newWord)) {
        return handleIncorrectSubmission(dinomd, m, session, `✕ Kata *${newWord.toUpperCase()}* sudah digunakan! Coba kata lain.`);
    }
    if (newWord.length < 3) {
        return handleIncorrectSubmission(dinomd, m, session, `✕ Kata minimal harus 3 huruf.`);
    }
    const isSambung = requiredLetters.some(letters => newWord.startsWith(letters));
    if (!isSambung) {
        return handleIncorrectSubmission(dinomd, m, session, `✕ Kata *${newWord.toUpperCase()}* tidak nyambung! Harus berawalan *${requiredLetters.join('*, atau *')}* dari kata sebelumnya (*${currentWord.toUpperCase()}*).`);
    }
    clearTimeout(session.timeout);

    session.currentWord = newWord;
    session.usedWords.add(newWord);
    const prevPlayer = session.currentPlayer;
    session.currentPlayer = getNextPlayer(prevPlayer, session);
    const nextPlayerJid = session.currentPlayer;

    const nextRequiredLetters = getLastLetters(newWord);

    let message = `✓ Jawaban benar dari *@${prevPlayer.split('@')[0]}*:\nKata: *${newWord.toUpperCase()}*\n`;
    message += `\nGiliran selanjutnya: *@${nextPlayerJid.split('@')[0]}*.\n`;
    message += `Anda harus menjawab dengan kata yang berawalan *${nextRequiredLetters.join('*, atau *')}*.\n`;
    message += `*Waktu 30 detik dimulai!*`;
    session.timeout = setTimeout(() => handleTimeout(dinomd, chatId), TIME_LIMIT);

    await dinomd.sendMessage(chatId, {
        text: message,
        mentions: session.players,
        contextInfo: {
            externalAdReply: {
                title: ` — ${global.botname} v${require('../package.json').version}`,
                body: `© Powered by ${global.namaOwner}`,
                thumbnailUrl: global.image?.reply || null,
                sourceUrl: global.linkMenu || null,
                mediaType: 1
            }
        }
    });
}

function isWordSubmission(m, text, prefix) {
    const session = sambungKataSessions.get(m.chat);
    return session && session.status === 'playing' && text.length > 0 && !text.startsWith(prefix);
}

async function handleSambungKata(dinomd, m, command, args) {
    if (!m.isGroup) {
        await dinomd.sendMessage(m.chat, {
            text: '✕ Fitur ini hanya bisa digunakan di *dalam grup*.',
            contextInfo: {
                externalAdReply: {
                    title: ` — ${global.botname} v${require('../package.json').version}`,
                    body: `© Powered by ${global.namaOwner}`,
                    thumbnailUrl: global.image?.reply || null,
                    sourceUrl: global.linkMenu || null,
                    mediaType: 1
                }
            }
        });
        return;
    }

    const action = args[0] ? args[0].toLowerCase() : '';

    switch (action) {
        case 'create':
            await handleCreate(dinomd, m);
            break;
        case 'join':
            await handleJoin(dinomd, m);
            break;
        case 'start':
            await handleStart(dinomd, m, args.slice(1));
            break;
        case 'end':
            const session = sambungKataSessions.get(m.chat);
            if (!session) {
                await dinomd.sendMessage(m.chat, {
                    text: '✕ Tidak ada game aktif.',
                    contextInfo: {
                        externalAdReply: {
                            title: ` — ${global.botname} v${require('../package.json').version}`,
                            body: `© Powered by ${global.namaOwner}`,
                            thumbnailUrl: global.image?.reply || null,
                            sourceUrl: global.linkMenu || null,
                            mediaType: 1
                        }
                    }
                });
                return;
            }
            if (session.creator !== m.sender && !m.isAdmin) {
                await dinomd.sendMessage(m.chat, {
                    text: '✕ Hanya pembuat game (@' + session.creator.split('@')[0] + ') atau admin grup yang dapat mengakhiri permainan.',
                    mentions: [session.creator],
                    contextInfo: {
                        externalAdReply: {
                            title: ` — ${global.botname} v${require('../package.json').version}`,
                            body: `© Powered by ${global.namaOwner}`,
                            thumbnailUrl: global.image?.reply || null,
                            sourceUrl: global.linkMenu || null,
                            mediaType: 1
                        }
                    }
                });
                return;
            }
            endSession(m.chat);
            await dinomd.sendMessage(m.chat, {
                text: '✓ Game Sambung Kata telah diakhiri.',
                contextInfo: {
                    externalAdReply: {
                        title: ` — ${global.botname} v${require('../package.json').version}`,
                        body: `© Powered by ${global.namaOwner}`,
                        thumbnailUrl: global.image?.reply || null,
                        sourceUrl: global.linkMenu || null,
                        mediaType: 1
                    }
                }
            });
            break;
        default:
            const helpMessage = `
* SAMBUNG KATA (WORD CHAIN) *

Perintah:
1. *.sambungkata2 create* - Buat sesi permainan baru.
2. *.sambungkata2 join* - Bergabung ke sesi yang sudah ada.
3. *.sambungkata2 start <kata_pertama>* - Mulai permainan (minimal 2 pemain).
4. *.sambungkata2 end* - Akhiri permainan.

Saat bermain, langsung kirim kata jawabanmu tanpa prefix command (misal: *tukang*)

*Peraturan Singkat:*
- Ambil *1 atau 2 huruf terakhir* dari kata sebelumnya (contoh: batu -> *tu* atau *u*).
- Maksimal *3 kesalahan* per game.
- Batas waktu *30 detik* per giliran.
`.trim();
            await dinomd.sendMessage(m.chat, {
                text: helpMessage,
                contextInfo: {
                    externalAdReply: {
                        title: ` — ${global.botname} v${require('../package.json').version}`,
                        body: `© Powered by ${global.namaOwner}`,
                        thumbnailUrl: global.image?.reply || null,
                        sourceUrl: global.linkMenu || null,
                        mediaType: 1
                    }
                }
            });
            break;
    }
}

module.exports = {
    handleSambungKata,
    handleWordSubmission,
    isWordSubmission,
};
