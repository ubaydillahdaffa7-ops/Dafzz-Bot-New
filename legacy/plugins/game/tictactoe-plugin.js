/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = fileURLToPath(new URL('.', import.meta.url));
let module = { exports: {} };
let exports = module.exports;


const tictactoe = require('../../lib/tictactoe.js');

module.exports = async (m, { dinomd, Reply, command, isCreator, isRegistered, isPrem, checkLimit, addLimit, args, text }) => {
    switch (command) {
        case 'tictactoe':
        case 'ttt':
        case 'tttplay': {
            const result = await tictactoe.handleNewGame(m, args, Reply, dinomd, isCreator, checkLimit, addLimit, isRegistered, isPrem, global.mess);
            if (result) Reply(result);
            break;
        }

        case 'tttmove': {
            const result = await tictactoe.handleMove(m, text, Reply, dinomd);
            if (result) Reply(result);
            break;
        }

        case 'tttresign':
        case 'tttsurrender': {
            const result = await tictactoe.handleResign(m, Reply);
            if (result) Reply(result);
            break;
        }

        case 'tttboard':
        case 'tttstatus': {
            const result = await tictactoe.handleBoard(m, Reply);
            if (result) Reply(result);
            break;
        }

        case 'tttclean':
        case 'tttcleanup': {
            if (!isCreator) return Reply('Command owner only');
            const result = await tictactoe.handleCleanup(Reply);
            if (result) Reply(result);
            break;
        }
    }
};

module.exports.command = [
    'tictactoe', 'tttmove', 'tttresign',
    'tttboard', 'tttclean'
];

module.exports.before = async (m, { dinomd, Reply, isCmd }) => {

};


export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
