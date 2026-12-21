/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const fs = require('fs');
const moment = require('moment-timezone');
const cron = require('node-cron');

const jadwalFile = './library/database/jadwalgc.json';

const pesanClose = `
╭╼ 🄶🅁🅄🄿 🄳🄸🅃🅄🅃🅄🄿
  ╰╼ ׅ ֹ𔖰᷼𔖮 *GRUP DITUTUP*
╭╼─┈───┈──⏣╼╯
┆𖢷 ׁ 𖹭₊ Mode : Hanya Admin
┆𖢷 ׁ 𖹭₊ Status : Grup Ditutup
┆𖢷 ׁ 𖹭₊ Waktu : @waktu
╰─╼𔕬─┈───┈───┈`;

const pesanOpen = `
╭╼ 🄶🅁🅄🄿 🄳🄸🄱🅄🄺🄰
  ╰╼ ׅ ֹ𔖰᷼𔖮 *GRUP DIBUKA*
╭╼─┈───┈──⏣╼╯
┆𖢷 ׁ 𖹭₊ Mode : Semua Member
┆𖢷 ׁ 𖹭₊ Status : Grup Dibuka
┆𖢷 ׁ 𖹭₊ Waktu : @waktu
╰─╼𔕬─┈───┈───┈`;

const pesanCloseCustom = `
╭╼ 🄿🄴🅁🄷🄰🅃🄸🄰🄽 🄶🅁🅄🄿
  ╰╼ ׅ ֹ𔖰᷼𔖮 *PERHATIAN GRUP*
╭╼─┈───┈──⏣╼╯
┆𖢷 ׁ 𖹭₊ Info : @message
┆𖢷 ׁ 𖹭₊ Waktu : @waktu
╰─╼𔕬─┈───┈───┈`;

const pesanOpenCustom = `
╭╼ 🄸🄽🄵🄾🅁🄼🄰🅂🄸 🄶🅁🅄🄿
  ╰╼ ׅ ֹ𔖰᷼𔖮 *INFORMASI GRUP*
╭╼─┈───┈──⏣╼╯
┆𖢷 ׁ 𖹭₊ Info : @message
┆𖢷 ׁ 𖹭₊ Waktu : @waktu
╰─╼𔕬─┈───┈───┈`;

function loadJadwal() {
    try {
        if (fs.existsSync(jadwalFile)) {
            return JSON.parse(fs.readFileSync(jadwalFile));
        }
    } catch (e) {}
    return {};
}

function saveJadwal(data) {
    try {
        fs.writeFileSync(jadwalFile, JSON.stringify(data, null, 2));
    } catch (e) {}
}

if (!global.autoGcTaskQueue) {
    global.autoGcTaskQueue = [];
    global.autoGcQueueProcessing = false;
}

async function processQueue() {
    if (global.autoGcQueueProcessing) return;
    global.autoGcQueueProcessing = true;

    while (global.autoGcTaskQueue.length > 0) {
        const task = global.autoGcTaskQueue.shift();
        try {
            await task();
        } catch (e) {
            console.error('[AutoGC] Task error:', e);
        }
        await new Promise(resolve => setTimeout(resolve, 3000));
    }

    global.autoGcQueueProcessing = false;
}

global.runAutoGcCheck = async () => {
    const sock = global.socket;
    if (!sock || typeof sock.groupSettingUpdate !== 'function') return;

    const db = loadJadwal();
    const nowJkt = moment().tz('Asia/Jakarta');
    const todayStr = nowJkt.format('YYYY-MM-DD');
    const currentJam = nowJkt.hour();
    const currentMenit = nowJkt.minute();

    let isUpdated = false;

    for (const jid in db) {
        const grup = db[jid];
        if (!grup) continue;

        if (grup.closeTime) {
            const [jam, menit] = grup.closeTime.split(':').map(Number);
            if (jam === currentJam && menit === currentMenit && grup.lastClose !== todayStr) {
                global.autoGcTaskQueue.push(async () => {
                    try {
                        const currentSock = global.socket || sock;
                        await currentSock.groupSettingUpdate(jid, 'announcement');
                        const waktuStr = moment().tz('Asia/Jakarta').format('HH:mm') + ' WIB';
                        let teksClose = grup.closeMessage ? pesanCloseCustom.replace('@message', grup.closeMessage).replace('@waktu', waktuStr) : pesanClose.replace('@waktu', waktuStr);
                        await currentSock.sendMessage(jid, { text: teksClose }).catch(() => {});
                    } catch (err) { }
                });
                grup.lastClose = todayStr;
                grup.lastCloseTime = nowJkt.format('HH:mm') + ' WIB';
                isUpdated = true;
            }
        }

        if (grup.openTime) {
            const [jam, menit] = grup.openTime.split(':').map(Number);
            if (jam === currentJam && menit === currentMenit && grup.lastOpen !== todayStr) {
                global.autoGcTaskQueue.push(async () => {
                    try {
                        const currentSock = global.socket || sock;
                        await currentSock.groupSettingUpdate(jid, 'not_announcement');
                        const waktuStr = moment().tz('Asia/Jakarta').format('HH:mm') + ' WIB';
                        let teksOpen = grup.openMessage ? pesanOpenCustom.replace('@message', grup.openMessage).replace('@waktu', waktuStr) : pesanOpen.replace('@waktu', waktuStr);
                        await currentSock.sendMessage(jid, { text: teksOpen }).catch(() => {});
                    } catch (err) { }
                });
                grup.lastOpen = todayStr;
                grup.lastOpenTime = nowJkt.format('HH:mm') + ' WIB';
                isUpdated = true;
            }
        }
    }

    if (isUpdated) {
        saveJadwal(db);
    }

    if (global.autoGcTaskQueue.length > 0) {
        processQueue();
    }
};

if (!global.autoGcJob) {
    global.autoGcJob = cron.schedule('* * * * *', () => {
        if (typeof global.runAutoGcCheck === 'function') {
            global.runAutoGcCheck().catch(() => {});
        }
    }, {
        scheduled: true,
        timezone: 'Asia/Jakarta',
        recoverMissedExecutions: false
    });
}

module.exports = {
    loadJadwal,
    saveJadwal,
    pesanClose,
    pesanOpen,
    pesanCloseCustom,
    pesanOpenCustom
};
