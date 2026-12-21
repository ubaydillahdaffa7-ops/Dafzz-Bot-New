/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

'use strict';

const Module = require('module');
const HOOK_FLAG = Symbol.for('dinomd.chalkSafe.hooked');

function createChalkFallback() {
    const fn = function (...args) {
        return args.join(' ');
    };
    fn.level = 0;
    fn.supportsColor = false;
    fn.Instance = function ChalkFallbackInstance() {
        return proxy;
    };
    fn.Chalk = fn.Instance;

    const proxy = new Proxy(fn, {
        get(target, prop) {
            if (prop in target) return target[prop];
            if (prop === 'default') return proxy;
            if (prop === '__esModule') return true;
            if (prop === 'then' || typeof prop === 'symbol') return undefined;
            if (['hex', 'rgb', 'hsl', 'hsv', 'hwb', 'ansi', 'ansi256', 'bgHex', 'bgRgb', 'bgHsl', 'bgHsv', 'bgHwb', 'bgAnsi', 'bgAnsi256', 'visible'].includes(prop)) {
                return () => proxy;
            }
            return proxy;
        },
        apply(_target, _thisArg, args) {
            return args.join(' ');
        },
        construct() {
            return proxy;
        }
    });
    return proxy;
}

function createGradientFallback() {
    const apply = (text) => (text === undefined || text === null ? '' : String(text));
    const factory = () => Object.assign((txt) => apply(txt), { multiline: (txt) => apply(txt) });
    return new Proxy(factory, {
        get(target, prop) {
            if (prop in target) return target[prop];
            if (prop === 'default') return factory;
            if (prop === '__esModule') return true;
            if (prop === 'then' || typeof prop === 'symbol') return undefined;
            return factory();
        }
    });
}

let cachedChalk = null;
let cachedGradient = null;

function resolveChalk(loader) {
    if (cachedChalk) return cachedChalk;
    try {
        const mod = loader('chalk');
        const unwrapped = (typeof mod === 'function')
            ? mod
            : (mod && typeof mod.default === 'function' ? mod.default : null);
        if (unwrapped && typeof unwrapped.hex === 'function' && typeof unwrapped.red === 'function') {
            cachedChalk = unwrapped;
            return cachedChalk;
        }
    } catch (_) {}
    cachedChalk = createChalkFallback();
    return cachedChalk;
}

function resolveGradient(loader) {
    if (cachedGradient) return cachedGradient;
    try {
        const mod = loader('gradient-string');
        const unwrapped = (typeof mod === 'function')
            ? mod
            : (mod && typeof mod.default === 'function' ? mod.default : null);
        if (unwrapped) {
            cachedGradient = unwrapped;
            return cachedGradient;
        }
    } catch (_) {}
    cachedGradient = createGradientFallback();
    return cachedGradient;
}

function install() {
    if (!Module.prototype.require[HOOK_FLAG]) {
        const origRequire = Module.prototype.require;
        const wrapped = function (id) {
            if (id === 'chalk') {
                return resolveChalk((target) => origRequire.call(this, target));
            }
            if (id === 'gradient-string') {
                return resolveGradient((target) => origRequire.call(this, target));
            }
            return origRequire.apply(this, arguments);
        };
        wrapped[HOOK_FLAG] = true;
        Module.prototype.require = wrapped;
    }
    return resolveChalk((target) => require(target));
}

module.exports = {
    install,
    resolveChalk,
    resolveGradient
};
