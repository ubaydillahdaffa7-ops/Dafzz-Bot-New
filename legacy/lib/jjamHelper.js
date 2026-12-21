/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * JJAM — Alight Motion Preset Engine & Checker
 * Creator : DAFZZ BOT
 * © : DAFZZ BOT
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 */

"use strict";

const fs = require("fs");
const path = require("path");
const { execFile, execFileSync } = require("child_process");
const { promisify } = require("util");

const execFileAsync = promisify(execFile);

function isUsableBinaryFile(binPath, minBytes = 100000) {
    try {
        return Boolean(binPath && fs.existsSync(binPath) && fs.statSync(binPath).size > minBytes);
    } catch (_) {
        return false;
    }
}

function prependPathDir(binPath) {
    if (!binPath) return;
    const binDir = path.dirname(binPath);
    const entries = String(process.env.PATH || "").split(path.delimiter).filter(Boolean);
    if (!entries.includes(binDir)) {
        process.env.PATH = [binDir, ...entries].join(path.delimiter);
    }
}

function resolveMediaBinary(envKeys = [], pkgResolvers = [], systemPaths = []) {
    const candidates = [];
    for (const k of envKeys) {
        if (process.env[k]) candidates.push(process.env[k]);
    }
    for (const resolver of pkgResolvers) {
        try {
            const p = resolver();
            if (typeof p === "string" && p) candidates.push(p);
        } catch (_) {}
    }
    candidates.push(...systemPaths);

    for (const c of candidates) {
        if (isUsableBinaryFile(c, 100000)) {
            if (c.includes("node_modules")) amEnsureExecutablePerm(c);
            prependPathDir(c);
            return c;
        }
    }
    return null;
}

/**
 * Sets headless Linux EGL_PLATFORM, AM_FFMPEG, and AM_FFPROBE env defaults for am-render.
 */
function amConfigureNativeEnv() {
    if (process.platform === "linux" && !process.env.EGL_PLATFORM) {
        process.env.EGL_PLATFORM = "surfaceless";
    }
    const ffmpegBin = resolveMediaBinary(
        ["AM_FFMPEG", "FFMPEG_PATH"],
        [() => require("ffmpeg-static"), () => require("@ffmpeg-installer/ffmpeg")?.path],
        ["/usr/local/bin/ffmpeg", "/usr/bin/ffmpeg"]
    );
    if (ffmpegBin && !process.env.AM_FFMPEG) {
        process.env.AM_FFMPEG = ffmpegBin;
    }
    const ffprobeBin = resolveMediaBinary(
        ["AM_FFPROBE", "FFPROBE_PATH"],
        [() => require("@ffprobe-installer/ffprobe")?.path, () => require("ffprobe-static")?.path],
        ["/usr/local/bin/ffprobe", "/usr/bin/ffprobe"]
    );
    if (ffprobeBin && !process.env.AM_FFPROBE) {
        process.env.AM_FFPROBE = ffprobeBin;
    }
}

/**
 * Resolves the installed am-render root directory without importing unexported package.json.
 */
function amGetPackageDir() {
    try {
        const entry = require.resolve("am-render");
        return path.resolve(path.dirname(entry), "..");
    } catch (_) {
        return path.join(process.cwd(), "node_modules", "am-render");
    }
}

function amGetSetupBackend(amDir = amGetPackageDir()) {
    const envBackend = String(process.env.AM_RENDER_BACKEND || "").trim();
    if (envBackend === "default" || envBackend === "android-system") {
        return envBackend;
    }
    try {
        const backendCfg = path.join(amDir, ".native", "backend.json");
        if (fs.existsSync(backendCfg)) {
            const parsed = JSON.parse(fs.readFileSync(backendCfg, "utf8"));
            if (parsed?.backend === "default" || parsed?.backend === "android-system") {
                return parsed.backend;
            }
        }
    } catch (_) {}
    const isTermux =
        process.platform === "android" ||
        String(process.env.PREFIX || "").includes("com.termux");
    return isTermux ? "android-system" : "default";
}

/**
 * Returns the expected path to am-render's compiled native GLES addon.
 */
function amGetNativeBindingPath() {
    if (process.env.AM_NATIVE_GLES) {
        return path.resolve(process.env.AM_NATIVE_GLES);
    }
    const amDir = amGetPackageDir();
    const backend = amGetSetupBackend(amDir);
    if (backend === "android-system") {
        return path.join(amDir, ".native", "android-system", "package", "dist", "gles.node");
    }
    return path.join(amDir, ".native", "package", "dist", "gles.node");
}

function amEnsureExecutablePerm(filePath) {
    if (!filePath || !fs.existsSync(filePath)) return;
    try {
        fs.chmodSync(filePath, 0o755);
    } catch (_) {}
}

/**
 * Synchronously ensures am-render's native GLES addon exists, running setup if missing.
 */
function amEnsureNativeReadySync({ force = false, quiet = false } = {}) {
    amConfigureNativeEnv();
    const amDir = amGetPackageDir();
    const glesPath = amGetNativeBindingPath();
    if (!force && isUsableBinaryFile(glesPath, 10240)) {
        amEnsureExecutablePerm(glesPath);
        return glesPath;
    }

    const cliPath = path.join(amDir, "dist", "cli.mjs");
    if (!fs.existsSync(cliPath)) {
        throw new Error(`am-render CLI setup tidak ditemukan: ${cliPath}`);
    }

    const backend = amGetSetupBackend(amDir);
    const args = backend === "default" ? [cliPath, "setup"] : [cliPath, "setup", "--backend", backend];
    console.log(`[AM-RENDER] Native GLES binding belum tersedia (${glesPath}), menjalankan setup (${backend})...`);
    execFileSync(process.execPath, args, {
        cwd: amDir,
        stdio: quiet ? "pipe" : "inherit"
    });

    if (!isUsableBinaryFile(glesPath, 10240)) {
        throw new Error(`Native GLES binding tetap tidak ditemukan setelah setup: ${glesPath}`);
    }
    amEnsureExecutablePerm(glesPath);
    return glesPath;
}

/**
 * Asynchronously ensures am-render's native GLES addon exists, deduplicating concurrent setups.
 */
async function amEnsureNativeReady({ force = false } = {}) {
    amConfigureNativeEnv();
    const glesPath = amGetNativeBindingPath();
    if (!force && isUsableBinaryFile(glesPath, 10240)) {
        amEnsureExecutablePerm(glesPath);
        return glesPath;
    }

    if (global.__amNativeSetupPromise) {
        return await global.__amNativeSetupPromise;
    }

    global.__amNativeSetupPromise = (async () => {
        const amDir = amGetPackageDir();
        const backend = amGetSetupBackend(amDir);
        const cliPath = path.join(amDir, "dist", "cli.mjs");
        console.log(`[AM-RENDER] Native GLES binding belum tersedia (${glesPath}), menjalankan setup (${backend})...`);

        let amMod = null;
        try {
            amMod = require("am-render");
        } catch (_) {}

        if (amMod && typeof amMod.setupNative === "function") {
            await amMod.setupNative({
                backend,
                onLog: (msg) => {
                    if (msg) console.log("[AM-RENDER SETUP]", msg);
                }
            });
        } else if (fs.existsSync(cliPath)) {
            const args = backend === "default" ? [cliPath, "setup"] : [cliPath, "setup", "--backend", backend];
            await execFileAsync(process.execPath, args, { cwd: amDir });
        } else {
            throw new Error(`am-render belum terpasang atau CLI setup tidak ditemukan: ${cliPath}`);
        }

        if (!isUsableBinaryFile(glesPath, 10240)) {
            throw new Error(`Native GLES binding tetap tidak ditemukan setelah setup: ${glesPath}`);
        }
        amEnsureExecutablePerm(glesPath);
        return glesPath;
    })().finally(() => {
        global.__amNativeSetupPromise = null;
    });

    return await global.__amNativeSetupPromise;
}

const EFFECT_LABEL_MAP = {
    // Color & Tone / CC Effects
    "com.alightcreative.effects.lift": { label: "Copy Background (Adjustment)", isCC: true, isColor: false },
    "com.alightcreative.effects.exposure": { label: "Exposure / Gamma", isCC: true, isColor: true },
    "com.alightcreative.effects.exposure2": { label: "Exposure / Gamma", isCC: true, isColor: true },
    "com.alightcreative.effects.satvib": { label: "Saturation / Vibrance", isCC: true, isColor: true },
    "com.alightcreative.effects.colorhot": { label: "Hot Color", isCC: true, isColor: true },
    "com.alightcreative.effects.colorize": { label: "Colorize", isCC: true, isColor: true },
    "com.alightcreative.effects.hueshift": { label: "Hue Shift", isCC: true, isColor: true },
    "com.alightcreative.effects.hue": { label: "Hue Shift", isCC: true, isColor: true },
    "com.alightcreative.effects.channelmap": { label: "Channel Remap (RGB)", isCC: true, isColor: true },
    "com.alightcreative.effects.channelremap": { label: "Channel Remap (RGB)", isCC: true, isColor: true },
    "com.alightcreative.effects.colorbalance": { label: "Color Balance", isCC: true, isColor: true },
    "com.alightcreative.effects.colorgrade": { label: "Color Grading", isCC: true, isColor: true },
    "com.alightcreative.effects.curves": { label: "Tone Curves", isCC: true, isColor: true },
    "com.alightcreative.effects.levels": { label: "Levels", isCC: true, isColor: true },
    "com.alightcreative.effects.lut": { label: "3D LUT", isCC: true, isColor: true },
    "com.alightcreative.effects.vignette": { label: "Vignette", isCC: true, isColor: true },
    "com.alightcreative.effects.sharpen": { label: "Sharpen", isCC: true, isColor: true },
    "com.alightcreative.effects.sepia": { label: "Sepia", isCC: true, isColor: true },
    "com.alightcreative.effects.invert": { label: "Invert Color", isCC: true, isColor: true },
    "com.alightcreative.effects.threshold": { label: "Threshold", isCC: true, isColor: true },
    "com.alightcreative.effects.posterize": { label: "Posterize", isCC: true, isColor: true },
    "com.alightcreative.effects.replacecolor": { label: "Replace Color", isCC: true, isColor: true },
    "com.alightcreative.effects.colorreplace": { label: "Replace Color", isCC: true, isColor: true },
    "com.alightcreative.gradientoverlay": { label: "Gradient Overlay", isCC: true, isColor: true },
    "com.alightcreative.gradientoverlay2": { label: "Gradient Overlay", isCC: true, isColor: true },
    "com.alightcreative.fourcolorgradient": { label: "4-Color Gradient", isCC: true, isColor: true },
    "com.alightcreative.solidcolor": { label: "Solid Color Overlay", isCC: true, isColor: true },
    "com.alightcreative.glow": { label: "Glow", isCC: true, isColor: true },
    "com.alightcreative.effects.edgeglow": { label: "Edge Glow", isCC: true, isColor: true },
    "com.alightcreative.effects.glowscan": { label: "Glow Scan", isCC: true, isColor: true },
    "com.alightcreative.effects.rgbsep": { label: "RGB Split (Chromatic)", isCC: true, isColor: true },
    // Blur / Finishing / Motion / Distortion
    "com.alightcreative.effects.gaussianblur": { label: "Gaussian Blur", isCC: false, isColor: false },
    "com.alightcreative.effects.lensblur": { label: "Lens Blur", isCC: false, isColor: false },
    "com.alightcreative.effects.lensblur2": { label: "Lens Blur", isCC: false, isColor: false },
    "com.alightcreative.effects.innerblur": { label: "Inner Blur", isCC: false, isColor: false },
    "com.alightcreative.effects.zoomblur3": { label: "Zoom Blur", isCC: false, isColor: false },
    "com.alightcreative.effects.dblur": { label: "Directional Blur", isCC: false, isColor: false },
    "com.alightcreative.effects.motionblur": { label: "Motion Blur", isCC: false, isColor: false },
    "com.alightcreative.effects.motionblur2": { label: "Motion Blur", isCC: false, isColor: false },
    "com.alightcreative.effects.motionblur3": { label: "Motion Blur", isCC: false, isColor: false },
    "com.alightcreative.effects.motionblur4": { label: "Motion Blur", isCC: false, isColor: false },
    "com.alightcreative.effects.tile": { label: "Tiles", isCC: false, isColor: false },
    "com.alightcreative.effects.mirror": { label: "Mirror", isCC: false, isColor: false },
    "com.alightcreative.effects.oscillate": { label: "Oscillate", isCC: false, isColor: false },
    "com.alightcreative.effects.oscillate3": { label: "Oscillate", isCC: false, isColor: false },
    "com.alightcreative.effects.swing": { label: "Swing", isCC: false, isColor: false },
    "com.alightcreative.effects.swing2": { label: "Swing", isCC: false, isColor: false },
    "com.alightcreative.effects.shake": { label: "Shake", isCC: false, isColor: false },
    "com.alightcreative.effects.shake2": { label: "Shake", isCC: false, isColor: false },
    "com.alightcreative.effects.wavewarp2": { label: "Wave Warp", isCC: false, isColor: false },
    "com.alightcreative.effects.turbulentdisplace": { label: "Turbulent Displace", isCC: false, isColor: false },
    "com.alightcreative.effects.turbulentdisplace3": { label: "Turbulent Displace", isCC: false, isColor: false },
    "com.alightcreative.effects.randomdisplace": { label: "Random Displacement", isCC: false, isColor: false },
    "com.alightcreative.effects.displacemap3": { label: "Displacement Map", isCC: false, isColor: false },
    "com.alightcreative.effects.circularripple": { label: "Circular Ripple", isCC: false, isColor: false },
    "com.alightcreative.effects.circularripple2": { label: "Circular Ripple", isCC: false, isColor: false },
    "com.alightcreative.effects.fractalwarp4": { label: "Fractal Warp", isCC: false, isColor: false },
    "com.alightcreative.effects.stretch2": { label: "Stretch Segment", isCC: false, isColor: false },
    "com.alightcreative.effects.squeeze": { label: "Squeeze", isCC: false, isColor: false },
    "com.alightcreative.effects.pinchbulge2": { label: "Pinch / Bulge", isCC: false, isColor: false },
    "com.alightcreative.effects.swirl3": { label: "Swirl", isCC: false, isColor: false },
    "com.alightcreative.effects.pulsate2": { label: "Pulsate", isCC: false, isColor: false },
    "com.alightcreative.effects.fade": { label: "Fade In / Out", isCC: false, isColor: false },
    "com.alightcreative.effects.blink2": { label: "Blink", isCC: false, isColor: false },
    "com.alightcreative.effects.wipe2": { label: "Wipe", isCC: false, isColor: false },
    "com.alightcreative.effects.lumakey3": { label: "Luma Key", isCC: false, isColor: false },
    "com.alightcreative.effects.streaks": { label: "Light Streaks", isCC: false, isColor: false },
    "com.alightcreative.effects.stripes": { label: "Stripes", isCC: false, isColor: false },
    "com.alightcreative.effects.halftonelines": { label: "Halftone Lines", isCC: false, isColor: false },
    "com.alightcreative.effects.findedges": { label: "Find Edges", isCC: false, isColor: false },
    "com.alightcreative.effects.longshadow2": { label: "Long Shadow", isCC: false, isColor: false },
    "com.alightcreative.effects.offset": { label: "Offset", isCC: false, isColor: false },
    "com.alightcreative.effects.repeat.scatter": { label: "Scatter Repeat", isCC: false, isColor: false },
    "com.alightcreative.effects.textspacing": { label: "Text Spacing", isCC: false, isColor: false },
    "com.alightcreative.effects.texttransform": { label: "Text Transform", isCC: false, isColor: false }
};

function amHumanizeEffect(effectObj) {
    const id = String(effectObj?.id || "").trim();
    const mapped = EFFECT_LABEL_MAP[id];
    if (mapped) return mapped;

    const rawName = String(effectObj?.name || "").trim();
    if (rawName && !rawName.startsWith("@")) {
        const isColor = /color|cc|lut|hue|sat|vib|expos|vignette|sharp|tone|grade|glow|gradient/i.test(
            `${id} ${rawName}`
        );
        return { label: rawName, isCC: isColor, isColor };
    }

    const tail = id
        .replace(/^com\.alightcreative\.(?:effects\.)?/i, "")
        .replace(/\d+$/, "")
        .replace(/[._-]+/g, " ")
        .trim();
    const label = tail
        ? tail.replace(/\b\w/g, (c) => c.toUpperCase())
        : "Unknown Effect";
    const isColor = /color|cc|lut|hue|sat|vib|expos|vignette|sharp|tone|grade|glow|gradient/i.test(id);
    const isLift = /lift/i.test(id);
    return { label, isCC: isColor || isLift, isColor };
}

function gcd(a, b) {
    let x = Math.abs(Math.round(a)) || 1;
    let y = Math.abs(Math.round(b)) || 1;
    while (y) {
        const t = x % y;
        x = y;
        y = t;
    }
    return x || 1;
}

function amComputeAspectRatio(width, height) {
    const w = Number(width) || 0;
    const h = Number(height) || 0;
    if (!w || !h) return "-";
    const d = gcd(w, h);
    const rw = Math.round(w / d);
    const rh = Math.round(h / d);
    if (rw <= 32 && rh <= 32) return `${rw}:${rh}`;
    const ratio = w / h;
    const common = [
        ["9:16", 9 / 16],
        ["16:9", 16 / 9],
        ["1:1", 1],
        ["4:5", 4 / 5],
        ["5:4", 5 / 4],
        ["3:4", 3 / 4],
        ["4:3", 4 / 3],
        ["2:3", 2 / 3],
        ["3:2", 3 / 2],
        ["9:21", 9 / 21],
        ["21:9", 21 / 9]
    ];
    for (const [label, target] of common) {
        if (Math.abs(ratio - target) < 0.03) return label;
    }
    return `${rw}:${rh}`;
}

function amNormalizeRatioQuery(raw) {
    const m = String(raw || "")
        .trim()
        .match(/^(\d{1,2})\s*[:/x]\s*(\d{1,2})$/i);
    if (!m) return null;
    const w = parseInt(m[1], 10);
    const h = parseInt(m[2], 10);
    if (!w || !h) return null;
    const d = gcd(w, h);
    return `${Math.round(w / d)}:${Math.round(h / d)}`;
}

function amResolveProjectChoice(projects = [], selector = "") {
    const list = Array.isArray(projects) ? projects : [];
    const q = String(selector ?? "").trim();
    if (!q || list.length === 0) {
        return { project: null, index: -1, ambiguous: false, matches: [] };
    }

    if (/^\d+$/.test(q)) {
        const idx = parseInt(q, 10);
        if (list[idx]) {
            return { project: list[idx], index: idx, ambiguous: false, matches: [list[idx]] };
        }
        return { project: null, index: -1, ambiguous: false, matches: [] };
    }

    const qLow = q.toLowerCase();
    const exactIdx = list.findIndex(
        (p) =>
            String(p?.name || "").trim().toLowerCase() === qLow ||
            String(p?.title || "").trim().toLowerCase() === qLow
    );
    if (exactIdx >= 0) {
        return { project: list[exactIdx], index: exactIdx, ambiguous: false, matches: [list[exactIdx]] };
    }

    const normRatio = amNormalizeRatioQuery(q);
    if (normRatio) {
        const matches = list
            .map((p, idx) => ({ p, idx }))
            .filter(({ p }) => amNormalizeRatioQuery(p?.aspectRatio) === normRatio);
        if (matches.length === 1) {
            return { project: matches[0].p, index: matches[0].idx, ambiguous: false, matches: [matches[0].p] };
        }
        if (matches.length > 1) {
            return {
                project: null,
                index: -1,
                ambiguous: true,
                matches: matches.map(({ p, idx }) => ({ ...p, index: idx }))
            };
        }
        return { project: null, index: -1, ambiguous: false, matches: [] };
    }

    const partial = list
        .map((p, idx) => ({ p, idx }))
        .filter(
            ({ p }) =>
                String(p?.title || "").toLowerCase().includes(qLow) ||
                String(p?.name || "").toLowerCase().includes(qLow)
        );
    if (partial.length === 1) {
        return { project: partial[0].p, index: partial[0].idx, ambiguous: false, matches: [partial[0].p] };
    }
    if (partial.length > 1) {
        return {
            project: null,
            index: -1,
            ambiguous: true,
            matches: partial.map(({ p, idx }) => ({ ...p, index: idx }))
        };
    }

    return { project: null, index: -1, ambiguous: false, matches: [] };
}

/**
 * Computes even output video dimensions for H.264/libx264 so odd heights
 * (e.g. resolution=480 on 9:16 -> 480x853) do not fail with H.264 AssertionError.
 */
function amComputeEvenRenderOptions(state, targetShortSide = 540) {
    const sw = Number(state?.width) || 1080;
    const sh = Number(state?.height) || 1920;
    const shortTarget = Math.max(120, Math.round(Number(targetShortSide) || 540));
    const toEven = (n) => {
        const rounded = Math.max(2, Math.round(n));
        return rounded % 2 === 0 ? rounded : rounded + 1;
    };

    if (sh >= sw) {
        // Portrait or square: short side is width, pass even explicit height
        const estWidth = toEven(shortTarget);
        const estHeight = toEven((estWidth * sh) / sw);
        const verifyWidth = Math.round((estHeight * sw) / sh);
        if (verifyWidth % 2 === 0) {
            return { height: estHeight, width: verifyWidth, resolution: shortTarget };
        }
        // Adjust height by +2 so computed width is also even
        const adjHeight = estHeight + 2;
        return {
            height: adjHeight,
            width: Math.round((adjHeight * sw) / sh),
            resolution: shortTarget
        };
    }

    // Landscape: short side is height
    const estHeight = toEven(shortTarget);
    const verifyWidth = Math.round((estHeight * sw) / sh);
    if (verifyWidth % 2 === 0) {
        return { height: estHeight, width: verifyWidth, resolution: shortTarget };
    }
    const adjHeight = estHeight + 2;
    return {
        height: adjHeight,
        width: Math.round((adjHeight * sw) / sh),
        resolution: shortTarget
    };
}

function amDetectSlotKind(slot) {
    const name = String(slot?.name || slot?.id || "").toLowerCase();
    if (slot?.type === "video" || /\.(mp4|mov|webm|mkv|avi|m4v|gif)(\?|$)/i.test(name)) {
        return "video";
    }
    return "image";
}

function amAnalyzePreset(info = {}, rawXml = null) {
    const state = info.state || {};
    const projects = Array.isArray(info.projects) ? info.projects : [];
    const slots = Array.isArray(info.slots) ? info.slots : [];
    const layers = Array.isArray(info.layers) ? info.layers : [];
    const texts = Array.isArray(info.texts) ? info.texts : [];
    const audioTracks = Array.isArray(info.audioTracks) ? info.audioTracks : [];
    const fonts = Array.isArray(info.fonts) ? info.fonts : [];

    const width = Number(state.width) || 0;
    const height = Number(state.height) || 0;
    const fps = Number(state.fps) || 30;
    const durationMs = Number(state.durationMs) || 0;
    const aspectRatio = amComputeAspectRatio(width, height);

    // Media usage map across layers
    const layerUsageByMediaId = new Map();
    for (const l of layers) {
        if (l?.mediaId) {
            layerUsageByMediaId.set(l.mediaId, (layerUsageByMediaId.get(l.mediaId) || 0) + 1);
        }
    }

    const slotDetails = slots.map((s, i) => {
        const idx = s.index !== undefined && s.index !== null ? s.index : i;
        const kind = amDetectSlotKind(s);
        const rawName = String(s.name || s.id || `Slot ${idx}`).replace(/^amproj:/i, "");
        const usedInLayers = layerUsageByMediaId.get(s.id) || 0;
        return {
            index: idx,
            id: s.id,
            name: rawName,
            kind,
            isReplaceable: s.isReplaceable !== false,
            usedInLayers
        };
    });

    const photoSlotCount = slotDetails.filter((s) => s.kind === "image").length;
    const videoSlotCount = slotDetails.filter((s) => s.kind === "video").length;
    const replaceableCount = slotDetails.filter((s) => s.isReplaceable).length;

    // Layer breakdown
    const layerStats = {
        total: layers.length,
        shape: 0,
        text: 0,
        audio: 0,
        group: 0,
        other: 0,
        hidden: 0
    };
    for (const l of layers) {
        if (l?.hidden) layerStats.hidden++;
        const t = String(l?.type || "").toLowerCase();
        if (t === "shape" || t === "image" || t === "video") layerStats.shape++;
        else if (t === "text") layerStats.text++;
        else if (t === "audio") layerStats.audio++;
        else if (t === "embedscene" || t === "group") layerStats.group++;
        else layerStats.other++;
    }

    // CC / Coloring and Effect analysis
    const ccNameRegex = /(\bcc\b|color(ing|grade|correction)?|colour(ing)?|lut|tone|filter|hdr|cinematic|adjust(ment)?|vignette|preset\s*warna|glow\s*cc)/i;
    const ccLayers = [];
    const hiddenCcLayers = [];
    const colorEffectCounts = new Map();
    const allEffectCounts = new Map();
    let totalEffects = 0;
    let failedEffects = 0;

    for (const l of layers) {
        const effects = Array.isArray(l?.effects) ? l.effects : [];
        const activeEffects = effects.filter((e) => e && e.enabled !== false);
        const layerColorEffects = [];
        let hasCopyBg = false;

        for (const ef of effects) {
            totalEffects++;
            if (ef?.failed) failedEffects++;
            if (!ef || ef.enabled === false) continue;

            const infoEf = amHumanizeEffect(ef);
            allEffectCounts.set(infoEf.label, (allEffectCounts.get(infoEf.label) || 0) + 1);
            if (/lift$/i.test(String(ef.id || ""))) hasCopyBg = true;
            if (infoEf.isColor) {
                layerColorEffects.push(infoEf.label);
                if (!l.hidden) {
                    colorEffectCounts.set(infoEf.label, (colorEffectCounts.get(infoEf.label) || 0) + 1);
                }
            }
        }

        const isNonMediaShape = !l?.mediaId && String(l?.type || "").toLowerCase() === "shape";
        const nameLooksCC = ccNameRegex.test(String(l?.name || ""));
        const spanMs = Math.max(0, (Number(l?.endMs) || 0) - (Number(l?.startMs) || 0));
        const hasCcBehavior =
            isNonMediaShape &&
            ((hasCopyBg && layerColorEffects.length > 0) ||
                (nameLooksCC && (activeEffects.length > 0 || (durationMs > 0 && spanMs >= durationMs * 0.4))));

        if (hasCcBehavior) {
            const entry = {
                name: String(l.name || l.id || "CC Layer"),
                startMs: Number(l.startMs) || 0,
                endMs: Number(l.endMs) || 0,
                hasCopyBg,
                colorEffects: [...new Set(layerColorEffects)],
                effectCount: activeEffects.length
            };
            if (l.hidden) hiddenCcLayers.push(entry);
            else ccLayers.push(entry);
        }
    }

    const colorEffectsList = [...colorEffectCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([name, count]) => ({ name, count }));

    const topEffectsList = [...allEffectCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([name, count]) => ({ name, count }));

    let ccStatus = "none";
    let ccSummary = "Tidak ada";
    if (ccLayers.length > 0) {
        ccStatus = "layer";
        ccSummary = `Ada (${ccLayers.length} layer CC${colorEffectsList.length ? " + Efek Coloring" : ""})`;
    } else if (colorEffectsList.length > 0) {
        ccStatus = "effect";
        ccSummary = `Ada (Efek Coloring pada layer: ${colorEffectsList.slice(0, 3).map((e) => e.name).join(", ")})`;
    } else if (hiddenCcLayers.length > 0) {
        ccStatus = "hidden";
        ccSummary = `Ada ${hiddenCcLayers.length} layer CC (hidden / nonaktif)`;
    }

    // Audio analysis
    const audioDetails = audioTracks.map((a, idx) => ({
        index: idx,
        name: String(a?.name || a?.id || `Track ${idx + 1}`).replace(/^amproj:/i, ""),
        type: a?.type || "audio",
        startMs: Number(a?.startMs) || 0,
        endMs: Number(a?.endMs) || 0,
        volume: a?.volume !== undefined ? Number(a.volume) : 1,
        loop: Boolean(a?.loop),
        hidden: Boolean(a?.hidden)
    }));
    const hasAudio = Boolean(state.hasAudio || audioDetails.length > 0);
    const hasLoopedAudio = audioDetails.some((a) => a.loop);

    // XML extras if available (bookmarks, amver)
    let bookmarkCount = 0;
    let amVersion = null;
    if (typeof rawXml === "string" && rawXml.includes("<scene")) {
        const bmMatches = rawXml.match(/<bookmark\b/gi);
        bookmarkCount = bmMatches ? bmMatches.length : 0;
        const verMatch = rawXml.match(/\bam="[^"]*?\/([^"]+)"/i) || rawXml.match(/\bamver="([^"]+)"/i);
        if (verMatch) amVersion = verMatch[1];
    }

    const normalizedProjects = projects.map((p, idx) => {
        const isSelected = Boolean(p?.selected);
        const pWidth = Number(p?.width) || (isSelected ? width : 0);
        const pHeight = Number(p?.height) || (isSelected ? height : 0);
        const pAspect = p?.aspectRatio && p.aspectRatio !== "-" ? p.aspectRatio : amComputeAspectRatio(pWidth, pHeight);
        const pFps = Number(p?.fps) || (isSelected ? fps : 0);
        const pDurationMs = Number(p?.durationMs) || (isSelected ? durationMs : 0);
        const pSlotCount =
            p?.slotCount !== undefined && p?.slotCount !== null
                ? Number(p.slotCount)
                : isSelected
                  ? replaceableCount || slotDetails.length
                  : null;
        return {
            index: idx,
            name: p?.name || `project_${idx}`,
            title: p?.title || p?.name || `Project ${idx + 1}`,
            selected: isSelected,
            width: pWidth,
            height: pHeight,
            aspectRatio: pAspect,
            fps: pFps,
            durationMs: pDurationMs,
            slotCount: pSlotCount
        };
    });

    const availableRatios = [];
    for (const p of normalizedProjects) {
        if (p.aspectRatio && p.aspectRatio !== "-" && !availableRatios.includes(p.aspectRatio)) {
            availableRatios.push(p.aspectRatio);
        }
    }
    if (availableRatios.length === 0 && aspectRatio && aspectRatio !== "-") {
        availableRatios.push(aspectRatio);
    }
    const totalProjects = normalizedProjects.length || 1;
    const totalRatios = availableRatios.length || (aspectRatio !== "-" ? 1 : 0);
    const activeProjObj = normalizedProjects.find((p) => p.selected) || normalizedProjects[0] || null;

    return {
        title: state.title || "AM Preset",
        width,
        height,
        aspectRatio,
        fps,
        durationMs,
        durationSec: durationMs ? (durationMs / 1000).toFixed(1) : "-",
        projects: normalizedProjects,
        totalProjects,
        availableRatios,
        totalRatios,
        activeProject: activeProjObj?.title || activeProjObj?.name || null,
        slots: slotDetails,
        photoSlotCount,
        videoSlotCount,
        replaceableCount,
        layerStats,
        cc: {
            status: ccStatus,
            summary: ccSummary,
            layers: ccLayers,
            hiddenLayers: hiddenCcLayers,
            colorEffects: colorEffectsList
        },
        audio: {
            hasAudio,
            hasLoopedAudio,
            tracks: audioDetails
        },
        texts: texts.map((t, i) => ({
            index: i,
            key: t.key || t.id,
            text: String(t.text || t.name || "").replace(/\s+/g, " ").trim(),
            hidden: Boolean(t.hidden)
        })),
        fonts: fonts.map((f) => ({
            family: f.family || f.name || "Font",
            loaded: Boolean(f.loaded)
        })),
        effects: {
            total: totalEffects,
            unique: topEffectsList.length,
            failed: failedEffects,
            top: topEffectsList
        },
        bookmarkCount,
        amVersion
    };
}

function amFormatCheckerReport(analysis, { prefix = ".", command = "jjam", presetHint = "<link_preset>" } = {}) {
    const a = analysis;
    const lines = [];

    lines.push("`⌜ ᴊᴊᴀᴍ ᴘʀᴇsᴇᴛ ᴄʜᴇᴄᴋᴇʀ ⌟`");
    lines.push(`> ◦  ᴊᴜᴅᴜʟ : *${a.title}*`);
    lines.push(`> ◦  ʀᴇsᴏʟᴜsɪ : ${a.width || "?"}x${a.height || "?"} (${a.aspectRatio}) @ ${a.fps}fps`);
    lines.push(`> ◦  ᴅᴜʀᴀsɪ : ${a.durationSec}s (${a.durationMs}ms)`);
    if (a.amVersion) {
        lines.push(`> ◦  ᴠᴇʀsɪ ᴀᴍ : ${a.amVersion}`);
    }
    const ratioInfo = a.availableRatios?.length
        ? `${a.totalRatios} rasio (${a.availableRatios.join(", ")})`
        : `${a.aspectRatio || "-"}`;
    lines.push(`> ◦  ʀᴀsɪᴏ ᴘʀᴇsᴇᴛ : *${ratioInfo}*`);
    lines.push(
        `> ◦  ᴛᴏᴛᴀʟ ᴘʀᴏᴊᴇᴄᴛ : ${a.totalProjects || 1}${a.activeProject ? ` (Aktif: ${a.activeProject} • ${a.aspectRatio})` : ""}`
    );
    lines.push("`⌞─────────────────⌟`");

    // Slot Foto & Video
    lines.push("");
    lines.push("`⌜ sʟᴏᴛ ᴍᴇᴅɪᴀ / ғᴏᴛᴏ ⌟`");
    lines.push(`> ◦  ᴛᴏᴛᴀʟ sʟᴏᴛ : *${a.slots.length} slot* (${a.replaceableCount} bisa diganti)`);
    lines.push(`> ◦  sʟᴏᴛ ғᴏᴛᴏ : *${a.photoSlotCount} foto*`);
    if (a.videoSlotCount > 0) {
        lines.push(`> ◦  sʟᴏᴛ ᴠɪᴅᴇᴏ : *${a.videoSlotCount} video/mentahan*`);
    }
    if (a.slots.length > 0) {
        a.slots.slice(0, 15).forEach((s) => {
            const kindLbl = s.kind === "video" ? "Video" : "Foto";
            const rep = s.isReplaceable ? "Replaceable" : "Fixed";
            const layerUse = s.usedInLayers > 1 ? ` - ${s.usedInLayers} layer` : "";
            lines.push(`> ◦  [${s.index}] [${kindLbl}] ${s.name.slice(0, 32)} (${rep}${layerUse})`);
        });
        if (a.slots.length > 15) {
            lines.push(`> ◦  ... dan ${a.slots.length - 15} slot lainnya`);
        }
    } else {
        lines.push("> ◦  Preset ini tidak memiliki slot media replaceable.");
    }
    lines.push("`⌞─────────────────⌟`");

    // CC / Coloring
    lines.push("");
    lines.push("`⌜ ᴄᴄ & ᴄᴏʟᴏʀɪɴɢ ⌟`");
    lines.push(`> ◦  sᴛᴀᴛᴜs ᴄᴄ : ${a.cc.summary}`);
    if (a.cc.layers.length > 0) {
        const ccNames = a.cc.layers
            .slice(0, 5)
            .map((c) => {
                const dur = ((c.endMs - c.startMs) / 1000).toFixed(1);
                return `${c.name.slice(0, 22)} (${dur}s)`;
            })
            .join(", ");
        lines.push(`> ◦  ʟᴀʏᴇʀ ᴄᴄ : ${ccNames}${a.cc.layers.length > 5 ? ` (+${a.cc.layers.length - 5})` : ""}`);
    }
    if (a.cc.colorEffects.length > 0) {
        lines.push(
            `> ◦  ᴇғᴇᴋ ᴡᴀʀɴᴀ : ${a.cc.colorEffects
                .slice(0, 8)
                .map((e) => `${e.name} (${e.count}x)`)
                .join(", ")}`
        );
    }
    lines.push("`⌞─────────────────⌟`");

    // Audio
    lines.push("");
    lines.push("`⌜ ᴀᴜᴅɪᴏ / ʙᴀᴄᴋsᴏᴜɴᴅ ⌟`");
    lines.push(
        `> ◦  ᴀᴜᴅɪᴏ ʙᴀᴡᴀᴀɴ : ${
            a.audio.hasAudio ? `Ada (${a.audio.tracks.length} track)` : "Tidak ada"
        }`
    );
    if (a.audio.tracks.length > 0) {
        a.audio.tracks.slice(0, 4).forEach((t) => {
            const dur = ((t.endMs - t.startMs) / 1000).toFixed(1);
            const vol = Math.round((t.volume ?? 1) * 100);
            const flags = [
                t.type === "audio" ? "Audio" : "Video Sound",
                `${dur}s`,
                `Vol ${vol}%`,
                t.loop ? "Loop" : null,
                t.hidden ? "Muted" : null
            ]
                .filter(Boolean)
                .join(" | ");
            lines.push(`> ◦  [${t.index}] ${t.name.slice(0, 30)} (${flags})`);
        });
        if (a.audio.hasLoopedAudio) {
            lines.push("> ◦  Catatan : Audio loop/retime mungkin fallback ke silent/custom audio.");
        }
    }
    lines.push("`⌞─────────────────⌟`");

    // Layer, Teks, Font, Efek & Lainnya
    lines.push("");
    lines.push("`⌜ ʟᴀʏᴇʀ, ᴛᴇᴋs & ᴇғᴇᴋ ⌟`");
    lines.push(
        `> ◦  ᴛᴏᴛᴀʟ ʟᴀʏᴇʀ : ${a.layerStats.total} (Media/Shape: ${a.layerStats.shape}, Group: ${a.layerStats.group}, Teks: ${a.layerStats.text}, Audio: ${a.layerStats.audio}${a.layerStats.hidden ? `, Hidden: ${a.layerStats.hidden}` : ""})`
    );
    lines.push(
        `> ◦  ᴛᴏᴛᴀʟ ᴇғᴇᴋ : ${a.effects.total} terpasang (${a.effects.unique} jenis unik${a.effects.failed ? `, ${a.effects.failed} unsupported` : ""})`
    );
    if (a.effects.top.length > 0) {
        lines.push(
            `> ◦  ᴇғᴇᴋ ᴜᴛᴀᴍᴀ : ${a.effects.top
                .slice(0, 8)
                .map((e) => `${e.name} (${e.count})`)
                .join(", ")}`
        );
    }
    if (a.bookmarkCount > 0) {
        lines.push(`> ◦  ʙᴇᴀᴛ ᴍᴀʀᴋᴇʀ : ${a.bookmarkCount} bookmark`);
    }

    if (a.texts.length > 0) {
        lines.push(`> ◦  ʟᴀʏᴇʀ ᴛᴇᴋs : ${a.texts.length} teks bisa diedit`);
        a.texts.slice(0, 5).forEach((t) => {
            lines.push(`> ◦     [${t.index}] "${t.text.slice(0, 40)}"`);
        });
        if (a.texts.length > 5) {
            lines.push(`> ◦     ... dan ${a.texts.length - 5} layer teks lainnya`);
        }
    } else {
        lines.push("> ◦  ʟᴀʏᴇʀ ᴛᴇᴋs : Tidak ada");
    }

    if (a.fonts.length > 0) {
        lines.push(
            `> ◦  ғᴏɴᴛ : ${a.fonts
                .slice(0, 6)
                .map((f) => `${f.family}${f.loaded ? " (Loaded)" : " (Default/Missing)"}`)
                .join(", ")}`
        );
    }
    lines.push("`⌞─────────────────⌟`");

    if (a.projects.length > 1) {
        lines.push("");
        lines.push(`\`⌜ ᴅᴀғᴛᴀʀ ᴘʀᴏᴊᴇᴄᴛ & ʀᴀsɪᴏ (${a.projects.length} project • ${a.totalRatios || 1} rasio) ⌟\``);
        a.projects.slice(0, 10).forEach((p, idx) => {
            const ratioLbl = p.aspectRatio && p.aspectRatio !== "-" ? `*${p.aspectRatio}*` : "-";
            const dimLbl = p.width && p.height ? `${p.width}x${p.height}` : "?";
            const slotLbl = p.slotCount !== null && p.slotCount !== undefined ? ` • ${p.slotCount} slot` : "";
            lines.push(
                `> ◦  [${idx}] ${p.selected ? "[AKTIF] " : ""}${ratioLbl} (${dimLbl}) — ${p.title || p.name}${slotLbl}`
            );
        });
        lines.push("`⌞─────────────────⌟`");
    }

    lines.push("");
    lines.push("`⌜ ᴄᴀʀᴀ ᴘᴀᴋᴀɪ ⌟`");
    lines.push(`> ◦  Mode Sesi : *${prefix}${command} ${presetHint}*`);
    lines.push(`> ◦  Mode Pipe : *${prefix}${command} ${presetHint}|-|url_foto|-|540|30|high*`);
    lines.push("`⌞─────────────────⌟`");
    lines.push("");
    lines.push("_Creator: DAFZZ BOT_");

    return lines.join("\n");
}

function amBuildProjectPickerPayload(analysis, { prefix = ".", command = "jjam", headerNote = null } = {}) {
    const projects = Array.isArray(analysis?.projects) ? analysis.projects : [];
    const availableRatios = Array.isArray(analysis?.availableRatios) ? analysis.availableRatios : [];
    const totalRatios = Number(analysis?.totalRatios) || availableRatios.length || 1;
    const totalProjects = Number(analysis?.totalProjects) || projects.length || 1;

    const rows = projects.slice(0, 20).map((p, idx) => {
        const ratioTxt = p.aspectRatio && p.aspectRatio !== "-" ? p.aspectRatio : "Default";
        const dimTxt = p.width && p.height ? `${p.width}x${p.height}` : "?";
        const slotTxt = p.slotCount !== null && p.slotCount !== undefined ? ` | ${p.slotCount} slot` : "";
        const durTxt = p.durationMs ? ` | ${(p.durationMs / 1000).toFixed(1)}s` : "";
        const titleTxt = p.title || p.name || `Project ${idx + 1}`;
        const defPrefix = p.selected ? "[Default] " : "";
        return {
            title: `[${idx}] ${ratioTxt} (${dimTxt})`,
            description: `${defPrefix}${titleTxt}${slotTxt}${durTxt}`.slice(0, 72),
            id: `${prefix}${command} set project ${idx}`
        };
    });
    rows.push({
        title: "Batalkan",
        description: "Batalkan sesi JJAM ini",
        id: `${prefix}${command} batal`
    });

    const ratioSummary = availableRatios.length
        ? `*${totalRatios} rasio* (${availableRatios.join(", ")})`
        : `*${totalProjects} project*`;

    const listLines = projects.slice(0, 15).map((p, idx) => {
        const ratioTxt = p.aspectRatio && p.aspectRatio !== "-" ? `*${p.aspectRatio}*` : "-";
        const dimTxt = p.width && p.height ? `${p.width}x${p.height}` : "?";
        const nameTxt = p.title || p.name || `Project ${idx + 1}`;
        const slotTxt = p.slotCount !== null && p.slotCount !== undefined ? ` • ${p.slotCount} slot` : "";
        const defTxt = p.selected ? " _(Default)_" : "";
        return `> ◦  *[${idx}]* ${ratioTxt} (${dimTxt}) — ${nameTxt}${slotTxt}${defTxt}`;
    });

    const caption =
        (headerNote ? `${headerNote}\n\n` : "") +
        `\`⌜ ᴊᴊᴀᴍ - ᴘɪʟɪʜ ʀᴀsɪᴏ & ᴘʀᴏᴊᴇᴄᴛ ⌟\`\n` +
        `> ◦  ᴘᴀᴋᴇᴛ : *${analysis?.title || "AM Package"}*\n` +
        `> ◦  ʀᴀsɪᴏ ᴘʀᴇsᴇᴛ : ${ratioSummary}\n` +
        `> ◦  ᴛᴏᴛᴀʟ ᴘʀᴏᴊᴇᴄᴛ : *${totalProjects} project*\n` +
        `\`⌞─────────────────⌟\`\n\n` +
        `\`⌜ ᴅᴀғᴛᴀʀ ʀᴀsɪᴏ ᴛᴇʀsᴇᴅɪᴀ ⌟\`\n` +
        listLines.join("\n") +
        (projects.length > 15 ? `\n> ◦  ... dan ${projects.length - 15} project lainnya` : "") +
        `\n\`⌞─────────────────⌟\`\n\n` +
        `Preset ini memiliki *${totalProjects} project*${availableRatios.length ? ` (${availableRatios.join(" / ")})` : ""}.\n` +
        `Pilih lewat menu *Pilih Rasio / Project* di bawah, atau balas dengan:\n` +
        `• Nomor: *0-${Math.max(0, projects.length - 1)}*\n` +
        (availableRatios.length > 1 ? `• Rasio: ${availableRatios.map((r) => `*${r}*`).join(" / ")}\n` : "") +
        `\n_Creator: DAFZZ BOT_`;

    return {
        caption,
        buttonTitle: "Pilih Rasio / Project",
        sections: [{ title: "Pilih Rasio & Project", rows }],
        fallbackText: caption
    };
}

function amBuildExportMenuPayload(sess, { prefix = ".", command = "jjam" } = {}) {
    const analysis = sess?.analysis || {};
    const state = sess?.info?.state || {};
    const res = Number(sess?.resolution) || 540;
    const fps = Number(sess?.fps) || 30;
    const quality = String(sess?.quality || "high").toLowerCase();
    const audioEnabled = sess?.audioEnabled !== false;
    const targetSlots = Number(sess?.targetSlots) || 0;
    const mediaCount = Array.isArray(sess?.mediaInputs) ? sess.mediaInputs.length : 0;
    const textEditsCount = Array.isArray(sess?.textEdits) ? sess.textEdits.length : 0;

    const currentDims = amComputeEvenRenderOptions(state, res);
    const dimLabel = `${currentDims.width}x${currentDims.height}`;
    const audioStatus = !audioEnabled
        ? "Dimatikan (Mute)"
        : sess?.audioInput
          ? "Custom Audio (Terpasang)"
          : analysis?.audio?.hasAudio
            ? "Bawaan Preset (ON)"
            : "Tanpa Audio";
    const qualityMap = {
        high: "High (Jernih - CRF 18)",
        medium: "Medium (Seimbang - CRF 20)",
        low: "Low (Ringan & Cepat - CRF 26)"
    };

    const resChoices = [
        { val: 360, label: "360p", desc: "Render paling cepat & ukuran kecil" },
        { val: 480, label: "480p", desc: "Standar ringan & cepat" },
        { val: 540, label: "540p", desc: "Seimbang & jernih (Recommended)" },
        { val: 720, label: "720p", desc: "HD tajam (proses lebih lama)" },
        { val: 1080, label: "1080p", desc: "Full HD maksimal (berat & lama)" }
    ];

    const fpsChoices = [
        { val: 24, label: "24 fps", desc: "Cinematic & lebih cepat" },
        { val: 30, label: "30 fps", desc: "Standar mulus (Recommended)" },
        { val: 60, label: "60 fps", desc: "Sangat halus (2x lebih lama)" }
    ];

    const qualityChoices = [
        { val: "high", label: "High", desc: "Kualitas maksimal (CRF 18)" },
        { val: "medium", label: "Medium", desc: "Ukuran file hemat (CRF 20)" },
        { val: "low", label: "Low", desc: "Kompresi ringan & cepat (CRF 26)" }
    ];

    const sections = [
        {
            title: "Ekspor Video",
            rows: [
                {
                    title: "Mulai Ekspor Video Sekarang",
                    description: `${res}p (${dimLabel}) | ${fps}fps | ${quality.toUpperCase()} | ${audioEnabled ? "Audio ON" : "Mute"}`,
                    id: `${prefix}${command} export`
                }
            ]
        },
        {
            title: "Resolusi (Resolution)",
            rows: resChoices.map((r) => {
                const d = amComputeEvenRenderOptions(state, r.val);
                const active = res === r.val ? "[AKTIF] " : "";
                return {
                    title: `${active}${r.label} (${d.width}x${d.height})`,
                    description: r.desc,
                    id: `${prefix}${command} set res ${r.val}`
                };
            })
        },
        {
            title: "Frame Rate (FPS)",
            rows: fpsChoices.map((f) => ({
                title: `${fps === f.val ? "[AKTIF] " : ""}${f.label}`,
                description: f.desc,
                id: `${prefix}${command} set fps ${f.val}`
            }))
        },
        {
            title: "Kualitas (Quality)",
            rows: qualityChoices.map((q) => ({
                title: `${quality === q.val ? "[AKTIF] " : ""}${q.label}`,
                description: q.desc,
                id: `${prefix}${command} set quality ${q.val}`
            }))
        },
        {
            title: "Audio & Opsi Lain",
            rows: [
                {
                    title: `${audioEnabled ? "[AKTIF] " : ""}Audio ON`,
                    description: sess?.audioInput ? "Gunakan audio custom yang dipasang" : "Gunakan audio bawaan preset",
                    id: `${prefix}${command} set audio on`
                },
                {
                    title: `${!audioEnabled ? "[AKTIF] " : ""}Audio OFF (Mute)`,
                    description: "Ekspor video tanpa suara (lebih aman untuk preset retime)",
                    id: `${prefix}${command} set audio off`
                },
                ...((analysis?.totalProjects || analysis?.projects?.length || 1) > 1
                    ? [
                          {
                              title: "Ganti Rasio / Project",
                              description: `Aktif: ${analysis?.aspectRatio || "-"} (${analysis?.totalRatios || 1} rasio / ${analysis?.totalProjects || analysis?.projects?.length} project)`,
                              id: `${prefix}${command} project`
                          }
                      ]
                    : []),
                {
                    title: "Batalkan Sesi",
                    description: "Hapus sesi & batalkan ekspor",
                    id: `${prefix}${command} batal`
                }
            ]
        }
    ];

    const slotText =
        targetSlots > 0
            ? `*${mediaCount}/${targetSlots} slot*${mediaCount >= targetSlots ? " (Lengkap)" : ""}`
            : "Tanpa slot media";

    const multiRatioNote =
        (analysis?.totalProjects || 1) > 1
            ? ` (${analysis.totalRatios || 1} rasio / ${analysis.totalProjects} project)`
            : "";

    const caption =
        `\`⌜ ᴀʟɪɢʜᴛ ᴍᴏᴛɪᴏɴ - ᴇxᴘᴏʀᴛ sᴇᴛᴛɪɴɢs ⌟\`\n` +
        `> ◦  ᴘʀᴏᴊᴇᴄᴛ : *${analysis.title || sess?.presetLabel || "AM Preset"}*${sess?.projectName ? ` (${sess.projectName})` : ""}\n` +
        `> ◦  ʀᴀsɪᴏ : *${analysis.aspectRatio || "-"}*${multiRatioNote} | ᴅᴜʀᴀsɪ : ${analysis.durationSec || "-"}s\n` +
        `> ◦  ᴍᴇᴅɪᴀ : ${slotText} | ᴄᴄ : ${analysis?.cc?.status && analysis.cc.status !== "none" ? "Ada" : "Tidak ada"}\n` +
        (textEditsCount > 0 ? `> ◦  ᴛᴇᴋs ᴅɪᴜʙᴀʜ : ${textEditsCount} layer\n` : "") +
        `\`⌞─────────────────⌟\`\n\n` +
        `\`⌜ ᴘᴇɴɢᴀᴛᴜʀᴀɴ ᴇᴋsᴘᴏʀ ⌟\`\n` +
        `> ◦  ғᴏʀᴍᴀᴛ : MP4 (H.264 / AAC)\n` +
        `> ◦  ʀᴇsᴏʟᴜsɪ : *${res}p* (${dimLabel})\n` +
        `> ◦  ғʀᴀᴍᴇ ʀᴀᴛᴇ : *${fps} fps*\n` +
        `> ◦  ᴋᴜᴀʟɪᴛᴀs : *${qualityMap[quality] || quality}*\n` +
        `> ◦  ᴀᴜᴅɪᴏ : *${audioStatus}*\n` +
        `\`⌞─────────────────⌟\`\n\n` +
        `Atur resolusi/FPS/kualitas lewat menu *Pengaturan Ekspor* di bawah, lalu pilih *Mulai Ekspor Video Sekarang*.\n` +
        `_Shortcut chat: ketik *export* untuk mulai, atau *720 60fps medium* / *noaudio* untuk ubah cepat._\n\n` +
        `_Creator: DAFZZ BOT_`;

    return {
        caption,
        buttonTitle: "Pengaturan Ekspor",
        sections,
        fallbackText: caption
    };
}

function amParseExportShortcut(rawText) {
    const cleaned = String(rawText || "").trim().toLowerCase();
    if (!cleaned) return { matched: false };

    const tokens = cleaned.split(/\s+/).filter(Boolean);
    const updates = {};
    let triggerExport = false;
    let unknownCount = 0;

    for (const tok of tokens) {
        if (["export", "ekspor", "gas", "render", "mulai", "selesai", "done", "ok", "lanjut"].includes(tok)) {
            triggerExport = true;
            continue;
        }
        const resM = tok.match(/^(?:res=?)?(360|480|540|720|1080)p?$/i);
        if (resM) {
            updates.resolution = parseInt(resM[1], 10);
            continue;
        }
        const fpsM = tok.match(/^(?:fps=?)?(24|30|60)fps$/i) || tok.match(/^fps=(24|30|60)$/i);
        if (fpsM) {
            updates.fps = parseInt(fpsM[1], 10);
            continue;
        }
        if (["low", "medium", "med", "high"].includes(tok)) {
            updates.quality = tok === "med" ? "medium" : tok;
            continue;
        }
        if (["noaudio", "no-audio", "mute", "off", "silent"].includes(tok)) {
            updates.audioEnabled = false;
            continue;
        }
        if (["audio", "audioon", "unmute", "sound"].includes(tok)) {
            updates.audioEnabled = true;
            continue;
        }
        unknownCount++;
    }

    const hasUpdates = Object.keys(updates).length > 0;
    if (unknownCount > 0 || (!hasUpdates && !triggerExport)) {
        return { matched: false };
    }
    return { matched: true, updates, triggerExport };
}

function amParseSimpleFlags(tokens = []) {
    const cleanTokens = [];
    let resolution = 540;
    let fps = 30;
    let quality = "high";
    let audioEnabled = true;
    let projectName = null;
    let autoExport = false;

    for (const tok of tokens) {
        const s = String(tok || "").trim();
        if (!s) continue;
        if (/^--(export|ekspor|now|langsung)$/i.test(s)) {
            autoExport = true;
            continue;
        }
        if (/^--(noaudio|no-audio|mute)$/i.test(s) || /^noaudio$/i.test(s)) {
            audioEnabled = false;
            continue;
        }
        const resMatch = s.match(/^(?:--res=|--height=)?(360|480|540|720|1080)p?$/i);
        if (resMatch) {
            resolution = parseInt(resMatch[1], 10);
            continue;
        }
        const fpsMatch = s.match(/^(?:--fps=)?(24|30|60)fps$/i) || s.match(/^--fps=(24|30|60)$/i);
        if (fpsMatch) {
            fps = parseInt(fpsMatch[1], 10);
            continue;
        }
        const qualMatch = s.match(/^--?(?:q|quality)=(low|medium|high)$/i);
        if (qualMatch) {
            quality = qualMatch[1].toLowerCase();
            continue;
        }
        const projMatch = s.match(/^--?(?:p|project|r|ratio|rasio)=(.+)$/i);
        if (projMatch) {
            projectName = projMatch[1].trim();
            continue;
        }
        if (/^\d{1,2}\s*[:/x]\s*\d{1,2}$/i.test(s)) {
            projectName = amNormalizeRatioQuery(s) || s;
            continue;
        }
        cleanTokens.push(s);
    }

    return { cleanTokens, resolution, fps, quality, audioEnabled, projectName, autoExport };
}

function amFormatRenderError(err, { timedOut = false, maxMinutes = 30, progressPct = 0 } = {}) {
    const raw =
        (typeof err === "string" ? err : err?.msg || err?.message || err?.error || String(err || "Unknown error"))
            .trim();

    if (timedOut || /melebihi batas waktu|timed?\s*out/i.test(raw)) {
        const pctNote = progressPct > 0 ? ` (terhenti di ${progressPct}%)` : "";
        return `Render melebihi batas waktu ${maxMinutes} menit${pctNote}. Preset terlalu berat/panjang — coba turunkan resolusi ke 480p/360p atau 24fps.`;
    }

    const httpMatch = raw.match(/\bHTTP\s*(5\d{2})\b/i);
    if (httpMatch || /<!doctype html|<html/i.test(raw)) {
        const code = httpMatch ? httpMatch[1] : "502";
        return `Server preset sementara gangguan (HTTP ${code} Bad Gateway). Tunggu sebentar lalu coba kirim ulang link preset.`;
    }

    const cleaned = raw.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    if (/Native GLES binding missing/i.test(cleaned)) {
        return `Native GLES binding (am-render) belum terpasang (${cleaned}). Jalankan "npx am-render setup" atau restart bot.`;
    }
    if (/(?:libEGL\.so|libGLESv2\.so|libGLdispatch\.so).*cannot open shared object/i.test(cleaned)) {
        return `Library sistem OpenGL ES belum tersedia di container/server (${cleaned}). Install paket: libegl1 libgles2 libgl1-mesa-dri.`;
    }
    if (/Could not create an offscreen GLES context/i.test(cleaned)) {
        return `Gagal inisialisasi konteks OpenGL ES headless (${cleaned}). Pastikan EGL_PLATFORM=surfaceless dan paket libegl1/libgles2/libgl1-mesa-dri tersedia (atau coba LIBGL_ALWAYS_SOFTWARE=1).`;
    }
    if (/spawnSync?\s+ffprobe\s+ENOENT/i.test(cleaned)) {
        return `Binary ffprobe tidak ditemukan di server/container (${cleaned}). Pastikan @ffprobe-installer/ffprobe atau ffprobe terpasang.`;
    }
    if (!cleaned) return "Terjadi kesalahan saat memproses preset AM.";
    return cleaned.length > 280 ? `${cleaned.slice(0, 277)}...` : cleaned;
}

module.exports = {
    amConfigureNativeEnv,
    amGetPackageDir,
    amGetNativeBindingPath,
    amEnsureNativeReadySync,
    amEnsureNativeReady,
    amHumanizeEffect,
    amComputeAspectRatio,
    amNormalizeRatioQuery,
    amResolveProjectChoice,
    amComputeEvenRenderOptions,
    amDetectSlotKind,
    amAnalyzePreset,
    amFormatCheckerReport,
    amBuildProjectPickerPayload,
    amBuildExportMenuPayload,
    amParseExportShortcut,
    amParseSimpleFlags,
    amFormatRenderError
};
