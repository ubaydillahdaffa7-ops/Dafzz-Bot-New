/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DINO MD
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

'use strict';

Object.defineProperty(exports, '__esModule', { value: true });

var baileys = require('@whiskeysockets/baileys');
var crypto$1 = require('node:crypto');
var promises = require('node:fs/promises');
var node_module = require('node:module');
var crypto = require('crypto');
var node_stream = require('node:stream');
var fs = require('node:fs');

var _documentCurrentScript = typeof document !== 'undefined' ? document.currentScript : null;
function _interopNamespaceDefault(e) {
    var n = Object.create(null);
    if (e) {
        Object.keys(e).forEach(function (k) {
            if (k !== 'default') {
                var d = Object.getOwnPropertyDescriptor(e, k);
                Object.defineProperty(n, k, d.get ? d : {
                    enumerable: true,
                    get: function () { return e[k]; }
                });
            }
        });
    }
    n.default = e;
    return Object.freeze(n);
}

var crypto__namespace = _interopNamespaceDefault(crypto$1);

const cache = new Map();

const MESSAGES = {
    sharp: 'sharp is an optional dependency. Install it with: npm i sharp',
    'fluent-ffmpeg': 'fluent-ffmpeg is an optional dependency. Install it with: npm i fluent-ffmpeg'
};

const isMissingModule = (error, name) => {
    const code = error?.code;
    if (code !== 'ERR_MODULE_NOT_FOUND' && code !== 'MODULE_NOT_FOUND') {
        return false;
    }
    const message = String(error?.message ?? '');
    return message.includes(`'${name}'`) || message.includes(`"${name}"`);
};

const loadOptional = async (name) => {
    if (!cache.has(name)) {
        try {
            const loaded = await import(name);
            cache.set(name, loaded?.default ?? loaded);
        } catch (error) {
            try {
                const loaded = require(name);
                cache.set(name, loaded?.default ?? loaded);
            } catch (err2) {
                cache.delete(name);
                if (isMissingModule(error, name) || isMissingModule(err2, name)) {
                    throw new Error(MESSAGES[name] ?? `${name} is an optional dependency. Install it with: npm i ${name}`);
                }
                throw error;
            }
        }
    }
    return cache.get(name);
};

const loadSharp = () => loadOptional('sharp');

const loadFfmpeg = () => loadOptional('fluent-ffmpeg');

const BOT_SIGNATURE_VERSION = '1';
const BOT_SIGNATURE_USE_CASE_WA_BOT_MSG = 1;
const BOT_SIGNATURE_ROOT_VERSION = '2025-10';

const BOT_SIGNATURE_ROOT_CERTIFICATE = `-----BEGIN CERTIFICATE-----
MIIC7TCCApOgAwIBAgIUAtu5QuxmVhfGT8LPkjfm40mSl0AwCgYIKoZIzj0EAwIw
dzEgMB4GA1UEAwwXTWV0YSBXQSBGZWF0dXJlIFJvb3QgQ0ExCzAJBgNVBAYTAlVT
MRMwEQYDVQQIDApDYWxpZm9ybmlhMRMwEQYDVQQHDApNZW5sbyBQYXJrMRwwGgYD
VQQKDBNNZXRhIFBsYXRmb3JtcyBJbmMuMCAXDTI1MDkwNDE3MzEyNFoYDzIwNjUw
OTA0MTczMTI0WjB3MSAwHgYDVQQDDBdNZXRhIFdBIEZlYXR1cmUgUm9vdCBDQTEL
MAkGA1UEBhMCVVMxEzARBgNVBAgMCkNhbGlmb3JuaWExEzARBgNVBAcMCk1lbmxv
IFBhcmsxHDAaBgNVBAoME01ldGEgUGxhdGZvcm1zIEluYy4wWTATBgcqhkjOPQIB
BggqhkjOPQMBBwNCAAT60blw90ebreMkw8+Wpcs0ETAkr1VQjoZoyi7PSSQbsoiP
qYRnzfRrR+xiahaXbYU83qXiTHjVUiOU9wDxI83qo4H6MIH3MA8GA1UdEwEB/wQF
MAMBAf8wHQYDVR0OBBYEFNO7KMTVSYUxkL6VS3LyWJw7m76zMIG0BgNVHSMEgaww
gamAFNO7KMTVSYUxkL6VS3LyWJw7m76zoXukeTB3MSAwHgYDVQQDDBdNZXRhIFdB
IEZlYXR1cmUgUm9vdCBDQTELMAkGA1UEBhMCVVMxEzARBgNVBAgMCkNhbGlmb3Ju
aWExEzARBgNVBAcMCk1lbmxvIFBhcmsxHDAaBgNVBAoME01ldGEgUGxhdGZvcm1z
IEluYy6CFALbuULsZlYXxk/Cz5I35uNJkpdAMA4GA1UdDwEB/wQEAwIBhjAKBggq
hkjOPQQDAgNIADBFAiAINhjk9DbP416vx/WjqdUfexgic08aQsxnpDDsNE5M0gIh
ANorq7KwCQVMtS2or5uKJAQsx1FxCHyDafq2GCk9t0AN
-----END CERTIFICATE-----`;

let rootCertificate = null;

const loadBotSignatureRoot = () => {
    if (!rootCertificate) {
        rootCertificate = new crypto.X509Certificate(BOT_SIGNATURE_ROOT_CERTIFICATE);
    }
    return rootCertificate
};

const constructSignaturePayload = ({ botFbid, messageDigest, version = BOT_SIGNATURE_VERSION }) =>
    Buffer.concat([Buffer.from(version, 'utf8'), Buffer.from(String(botFbid), 'utf8'), Buffer.from(messageDigest)]);

const isParsableCertificateChain = (chain) => {
    if (!Array.isArray(chain) || !chain.length) {
        return false
    }
    try {
        for (const entry of chain) {
            new crypto.X509Certificate(Buffer.from(entry));
        }
        return true
    }
    catch {
        return false
    }
};

const failed = reason => ({ status: 'failed', reason });

const validAt = (certificate, at) => {
    const from = Date.parse(certificate.validFrom);
    const to = Date.parse(certificate.validTo);
    return Number.isFinite(from) && Number.isFinite(to) && at >= from && at <= to
};

const verifyBotSignature = ({ botJid, unifiedResponseBytes, proof, at = Date.now(), root = loadBotSignatureRoot() } = {}) => {
    if (!proof) {
        return failed('no WA_BOT_MSG proof')
    }
    if (Number(proof.version) !== 1) {
        return failed(`unsupported signature version ${proof.version}`)
    }
    if (!proof.signature?.length) {
        return failed('proof carries no signature')
    }
    if (!proof.certificateChain?.length) {
        return failed('empty certificate chain')
    }
    if (!unifiedResponseBytes?.length) {
        return failed('no unified response bytes to verify')
    }
    const botFbid = String(botJid ?? '').split('@')[0];
    if (!botFbid) {
        return failed('no bot jid, the fbid is part of the signed payload')
    }

    let chain;
    try {
        chain = proof.certificateChain.map(entry => new crypto.X509Certificate(Buffer.from(entry)));
    }
    catch (error) {
        return failed(`certificate did not parse: ${error.message}`)
    }

    const [leaf] = chain;
    if (!validAt(leaf, at)) {
        return failed('leaf certificate is outside its validity window')
    }

    const full = [...chain, root];
    for (let index = 0; index < full.length - 1; index += 1) {
        const issuer = full[index + 1];
        if (!validAt(issuer, at)) {
            return failed(`issuer at position ${index + 1} is outside its validity window`)
        }
        let ok = false;
        try {
            ok = full[index].verify(issuer.publicKey);
        }
        catch (error) {
            return failed(`chain verification threw at position ${index}: ${error.message}`)
        }
        if (!ok) {
            return failed(`chain broken at position ${index}`)
        }
    }

    const payload = constructSignaturePayload({ botFbid, messageDigest: unifiedResponseBytes });
    let ok = false;
    try {
        ok = crypto.verify(null, payload, leaf.publicKey, Buffer.from(proof.signature));
    }
    catch (error) {
        return failed(`signature verification threw: ${error.message}`)
    }
    return ok ? { status: 'passed' } : failed('signature does not match the unified response bytes')
};

var BotSignature = Object.freeze({
    __proto__: null,
    BOT_SIGNATURE_ROOT_CERTIFICATE: BOT_SIGNATURE_ROOT_CERTIFICATE,
    BOT_SIGNATURE_ROOT_VERSION: BOT_SIGNATURE_ROOT_VERSION,
    BOT_SIGNATURE_USE_CASE_WA_BOT_MSG: BOT_SIGNATURE_USE_CASE_WA_BOT_MSG,
    BOT_SIGNATURE_VERSION: BOT_SIGNATURE_VERSION,
    constructSignaturePayload: constructSignaturePayload,
    isParsableCertificateChain: isParsableCertificateChain,
    loadBotSignatureRoot: loadBotSignatureRoot,
    verifyBotSignature: verifyBotSignature
});

const HTML_APP_MESSAGE_CEILING = 1024 * 1024;

const HTML_APP_BYTE_BUDGET = 960 * 1024;

const HTML_APP_BYTE_LIMIT = HTML_APP_BYTE_BUDGET;

const wireBytes = (html) => Buffer.byteLength(
    JSON.stringify(String(html)).replace(/[\u007f-\uffff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')),
    'utf-8'
);

const STORAGE_APIS = ['localStorage', 'sessionStorage', 'indexedDB', 'document.cookie', 'caches'];

const strip = (html) => html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/data:[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]*;base64,[A-Za-z0-9+/=]+/gi, 'data:');

const hasVisibilityGuard = (source) => /document\.(hidden|visibilityState)|visibilitychange|IntersectionObserver|cancelAnimationFrame|clearInterval/.test(source);

const checkHtmlApp = (html, { height, maxBytes = HTML_APP_BYTE_BUDGET } = {}) => {
    if (typeof html !== 'string') {
        throw new TypeError('checkHtmlApp requires an HTML string');
    }

    const bytes = Buffer.byteLength(html, 'utf-8');
    const wire = wireBytes(html);
    const source = strip(html);
    const problems = [];
    const warnings = [];

    if (wire > maxBytes) {
        problems.push(`${Math.round(wire / 1024)}KB on the wire, over the ${Math.round(maxBytes / 1024)}KB budget — a message past ${Math.round(HTML_APP_MESSAGE_CEILING / 1024)}KB is dropped by the receiving client, which logs it and renders nothing, so this one would arrive as silence`);
    }

    if (wire > bytes * 1.15) {
        warnings.push(`escaping inflates this page from ${Math.round(bytes / 1024)}KB to ${Math.round(wire / 1024)}KB — every non-ASCII character is rewritten as \\uXXXX, so emoji and accents cost up to three times their size`);
    }

    const remote = [...source.matchAll(/\b(?:src|href)\s*=\s*["']?(https?:)?\/\//gi)];
    if (remote.length) {
        problems.push(`${remote.length} remote subresource${remote.length === 1 ? '' : 's'} — the page runs in an opaque origin with no network, so every one of them fails silently; embed as data: URIs instead`);
    }

    if (/\bfetch\s*\(|XMLHttpRequest|navigator\.sendBeacon|new\s+EventSource/.test(source)) {
        problems.push('a call over the HTTP stack — fetch, XHR, sendBeacon and EventSource were measured dead in this WebView, and no securitypolicyviolation fires to tell the page why');
    }

    const socket = /new\s+WebSocket/.test(source);
    const peer = /RTCPeerConnection/.test(source);
    if (socket && !/wss:\/\//.test(source)) {
        problems.push('a WebSocket on something other than wss:// — the page is not a secure context, and a cleartext ws:// endpoint sends the room and every move in the open');
    }
    if ((socket || peer) && !hasVisibilityGuard(source)) {
        warnings.push('a live connection with nothing closing it — the bubble outlives the screen, so close or pause the socket on visibilitychange');
    }

    const storage = STORAGE_APIS.filter(api => source.includes(api));
    if (storage.length) {
        problems.push(`${storage.join(', ')} — every storage API throws SecurityError in an opaque origin, so the catch branch always runs`);
    }

    if (/crypto\.subtle/.test(source)) {
        problems.push('crypto.subtle needs a secure context and this page is not one');
    }

    const rafLoop = /requestAnimationFrame/.test(source);
    const interval = /setInterval\s*\(/.test(source);
    if ((rafLoop || interval) && !hasVisibilityGuard(source)) {
        problems.push('an animation or timer loop with nothing to stop it — the bubble stays alive while the chat scrolls, so it keeps burning CPU and battery off-screen; gate it on document.hidden or an IntersectionObserver');
    }

    const reportsHeight = /AndroidBridge\s*\.\s*updateSize/.test(source);
    if (height === undefined && !reportsHeight) {
        const pinned = /(?:html|body)[^{}]*\{[^{}]*height\s*:\s*\d/i.test(source);
        if (!pinned) {
            warnings.push('no height settled — pass height or autoHeight to sendHtmlApp, or call AndroidBridge.updateSize yourself, or the host and the page measure each other and the card shudders');
        }
    }

    if (/aspect-ratio\s*:/i.test(source)) {
        warnings.push('aspect-ratio makes the height depend on the width, which is the layout chase the host cannot settle');
    }

    if (/<canvas[^>]*style\s*=\s*["'][^"']*height\s*:\s*auto/i.test(source)) {
        warnings.push('a canvas at height:auto resizes with the bubble; give it pixel dimensions');
    }

    const dataUris = [...html.matchAll(/data:[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]*;base64,([A-Za-z0-9+/=]+)/gi)];
    const embedded = dataUris.reduce((total, match) => total + match[1].length, 0);
    if (embedded > bytes * 0.6 && dataUris.length) {
        warnings.push(`${Math.round(embedded / 1024)}KB of the page is embedded media — shrink it before the byte budget forces you to`);
    }

    return { ok: problems.length === 0, bytes, wireBytes: wire, embeddedBytes: embedded, problems, warnings };
};

var HtmlApp = Object.freeze({
    __proto__: null,
    HTML_APP_BYTE_BUDGET: HTML_APP_BYTE_BUDGET,
    HTML_APP_BYTE_LIMIT: HTML_APP_BYTE_LIMIT,
    HTML_APP_MESSAGE_CEILING: HTML_APP_MESSAGE_CEILING,
    checkHtmlApp: checkHtmlApp,
    wireBytes: wireBytes
});

function buildDefaultBizNodes$1(name = 'mixed') {
	return [
		{
			tag: 'biz',
			attrs: {
				actual_actors: '2',
				host_storage: '2',
				privacy_mode_ts: `${(Date.now() / 1_000) | 0}`,
			},
			content: [
				{
					tag: 'interactive',
					attrs: { type: 'native_flow', v: '1' },
					content: [
						{
							tag: 'native_flow',
							attrs: { v: '9', name: name || 'mixed' },
						},
					],
				},
				{
					tag: 'quality_control',
					attrs: {
						decision_id: crypto.randomBytes(20).toString('hex'),
						source_type: 'third_party',
					},
					content: [
						{
							tag: 'decision_source',
							attrs: { value: 'df' },
						},
					],
				},
			],
		},
	];
}

function formatNativeFlowButtons(buttons) {
	if (!Array.isArray(buttons)) return [];
	return buttons.map((b) => {
		if (!b || typeof b !== 'object') return null;

		if (b.nativeFlowInfo) {
			const name = b.nativeFlowInfo.name || b.name || 'quick_reply';
			const rawParams = b.nativeFlowInfo.paramsJson ?? b.nativeFlowInfo.buttonParamsJson ?? b.nativeFlowInfo.params ?? {};
			return {
				name,
				buttonParamsJson: typeof rawParams === 'string' ? rawParams : JSON.stringify(rawParams)
			};
		}

		if (b.name) {
			const rawParams = b.buttonParamsJson ?? b.paramsJson ?? b.params ?? {};
			return {
				name: b.name,
				buttonParamsJson: typeof rawParams === 'string' ? rawParams : JSON.stringify(rawParams)
			};
		}

		if (b.url || b.link) {
			const displayText = b.buttonText?.displayText || b.displayText || b.display_text || 'Link';
			const targetUrl = b.url || b.link || '';
			return {
				name: 'cta_url',
				buttonParamsJson: JSON.stringify({
					display_text: displayText,
					url: targetUrl,
					merchant_url: targetUrl
				})
			};
		}

		if (b.copy_code || b.code) {
			const displayText = b.buttonText?.displayText || b.displayText || b.display_text || 'Copy Code';
			return {
				name: 'cta_copy',
				buttonParamsJson: JSON.stringify({
					display_text: displayText,
					copy_code: b.copy_code || b.code || ''
				})
			};
		}

		if (b.phone_number || b.phone) {
			const displayText = b.buttonText?.displayText || b.displayText || b.display_text || 'Call';
			return {
				name: 'cta_call',
				buttonParamsJson: JSON.stringify({
					display_text: displayText,
					phone_number: b.phone_number || b.phone || ''
				})
			};
		}

		const displayText = b.buttonText?.displayText || b.displayText || b.display_text || b.text || 'Button';
		const id = b.buttonId || b.id || crypto.randomUUID();
		return {
			name: 'quick_reply',
			buttonParamsJson: JSON.stringify({
				display_text: displayText,
				id: id
			})
		};
	}).filter(Boolean);
}

function wrapViewOnce(interactiveMessage, contextInfo = {}, extraPayload = {}) {
	return {
		...extraPayload,
		viewOnceMessage: {
			message: {
				messageContextInfo: {
					deviceListMetadata: {},
					deviceListMetadataVersion: 2
				},
				interactiveMessage: {
					...interactiveMessage,
					contextInfo: {
						...(interactiveMessage?.contextInfo || {}),
						...(contextInfo || {})
					}
				}
			}
		}
	};
}

let _AIRichClass = null;
function setAIRichClass(cls) {
    _AIRichClass = cls;
}
function getAIRichClass() {
    if (!_AIRichClass) {
        _AIRichClass = baileys.AIRich;
    }
    return _AIRichClass;
}
const AIRich$1 = new Proxy(class {}, {
    get(target, prop) {
        const cls = getAIRichClass();
        return cls ? cls[prop] : undefined;
    },
    construct(target, args) {
        const cls = getAIRichClass();
        if (!cls) throw new Error('AIRich is not initialized');
        return new cls(...args);
    }
});
const { extractMessageContent, generateWAMessageFromContent: generateWAMessageFromContent$3, prepareWAMessageMedia: prepareWAMessageMedia$2 } = baileys;

const AI_RICH_LAYOUTS = Object.freeze([
    'Single',
    'HScroll',
    'ActionRow',
    'VStack',
    'Grid',
    'FlexibleCountGrid',
    'RichListItem',
    'AddonAction',
    'MultipleResponse',
    'IGSuggestedBloomCard'
]);

const AI_RICH_PRIMITIVES = Object.freeze([
    'GenAIMarkdownTextUXPrimitive',
    'GenAICodeUXPrimitive',
    'GenATableUXPrimitive',
    'GenAIMetadataTextPrimitive',
    'GenAISearchResultPrimitive',
    'GenAIReelPrimitive',
    'GenAIPostPrimitive',
    'GenAIProductItemCardPrimitive',
    'GenAIImaginePrimitive',
    'GenAIFollowUpSuggestionPillPrimitive',
    'FOATextPrimitive',
    'FOABloksPrimitive',
    'GenAIImagePrimitive',
    'GenAIDividerPrimitive',
    'GenAISpacerPrimitive',
    'GenAITaskPrimitive',
    'GenAILatexUXPrimitive',
    'GenAIBotThinkingStatusPrimitive',
    'GenAIBotProgressStatusPrimitive',
    'GenAIMetaSubsQuotaUpsellPrimitive',
    'GenAIMapPrimitive',
    'GenAIVideoPrimitive',
    'GenAIReminderPrimitive',
    'GenAICommentPrimitive',
    'GenAICompactEntityPrimitive',
    'GenAIActionListPrimitive',
    'GenAISportsWidgetPrimitive',
    'GenAISearchAdPrimitive',
    'GenAISearchResultV2Primitive',
    'GenAISearchPlannerStepsPrimitive',
    'GenAISearchPlannerStepSnippetPrimitive',
    'GenAIChainOfThoughtStepPrimitive',
    'GenAIChainingSuggestionPrimitive',
    'GenAILocationPermissionPrimitive',
    'GenAITimestampPlaceholderPrimitive',
    'GenAIP13NTransparencyPrimitive',
    'GenAIProfessionalConsentPrimitive',
    'GenAI3PAccountLinkingUpsellPrimitive',
    'GenAI3PExtWidgetPrimitive',
    'GenAIFilePrimitive',
    'GenAIFileLinkPrimitive',
    'GenAIFooterActionPrimitive',
    'GenAIClippyWidgetPrimitive',
    'GenAIClippyFollowUpPrimitive',
    'GenAIaeacdsnwHtmlPrimitive',
    'GenAIQuizPrimitive',
    'GenAIActionGroupPrimitive',
    'GenAIFusedComparisonTablePrimitive'
]);

const AI_RICH_PRIMITIVE_INTERFACE = 'GenAIUXPrimitive';

const AI_RICH_PRIMITIVES_WITHOUT_SCHEMA = Object.freeze([
    'GenAIClippyWidgetPrimitive',
    'GenAIClippyFollowUpPrimitive'
]);

const AI_RICH_ITEMS = Object.freeze([
    'GenAIMediaItem',
    'GenAIPlaceDetailsItem',
    'GenAIPlaceEntityItem',
    'GenAISocialEntityItem',
    'GenAIProductEntityItem',
    'GenAISourcedItem',
    'GenAITopicLinkItem',
    'GenAIThreadSurfingItem',
    'GenAISideBySideSurveyItem',
    'GenAIIGCoachSuggestedPromptItem',
    'GenAI3PExtCalendarEventItem',
    'GenAI3PAccountLinkingBottomsheetAppItem',
    'GenAIActionListRow',
    'GenAISportsTeam',
    'GenAISportsVenue',
    'GenAISportsGroup',
    'GenAIContextualSourcesViewModel'
]);

const AI_RICH_HTML_PRIMITIVE = 'GenAIaeacdsnwHtmlPrimitive';
const AI_RICH_HTML_PRIMITIVE_CLASS = 'FOAHtmlPrimitive';

const AI_RICH_INLINE_ENTITIES = Object.freeze([
    'GenAIInlineLinkItem',
    'GenAISearchCitationItem',
    'GenAILatexItem',
    'GenAIDeeplinkItem'
]);

const AI_RICH_PRIMITIVES_WEB_RENDERED = Object.freeze([
    'GenAIMarkdownTextUXPrimitive',
    'GenAICodeUXPrimitive',
    'GenAILatexUXPrimitive',
    'GenATableUXPrimitive',
    'GenAIMetadataTextPrimitive',
    'GenAIDividerPrimitive',
    'GenAISpacerPrimitive',
    'GenAIImagePrimitive',
    'GenAIImaginePrimitive',
    'GenAIReelPrimitive',
    'GenAIPostPrimitive',
    'GenAIProductItemCardPrimitive',
    'GenAISearchResultPrimitive',
    'GenAIBotThinkingStatusPrimitive',
    'GenAIBotProgressStatusPrimitive',
    'GenAIMetaSubsQuotaUpsellPrimitive',
    'FOATextPrimitive',
    'FOABloksPrimitive'
]);

const DividerType = Object.freeze({ DOT: 'DOT', HORIZONTAL_LINE: 'HORIZONTAL_LINE' });
const ImagineType = Object.freeze({ IMAGINE: 'IMAGINE', ANIMATE: 'ANIMATE', MEMU: 'MEMU' });
const ImagineStatus = Object.freeze({ GENERATING: 'GENERATING', READY: 'READY', FAILED: 'FAILED' });
const ThinkingIcon = Object.freeze({ THINKING: 'THINKING', WEB_SEARCH: 'WEB_SEARCH', META_SEARCH: 'META_SEARCH' });
const TaskStatus = Object.freeze({ PENDING: 'PENDING', RUNNING: 'RUNNING', DONE: 'DONE' });
const FooterActionType = Object.freeze({
    OPEN_FULL_VIEW: 'OPEN_FULL_VIEW',
    DOWNLOAD_MEDIA: 'DOWNLOAD_MEDIA',
    GENERATE_IMAGE: 'GENERATE_IMAGE',
    CANCEL_REASONING: 'CANCEL_REASONING',
    UPGRADE_TO_SUBS: 'UPGRADE_TO_SUBS',
    COPY_LINK: 'COPY_LINK',
    REMIX_MEDIA: 'REMIX_MEDIA',
    USE_TEMPLATE: 'USE_TEMPLATE'
});
const AddonActionType = Object.freeze({
    COPY_TO_CLIPBOARD: 'COPY_TO_CLIPBOARD',
    SEND_TO_CHAT: 'SEND_TO_CHAT',
    FOLLOW_UP_PROMPT: 'FOLLOW_UP_PROMPT'
});

const trimEmpty$1 = (object) => {
    for (const key of Object.keys(object)) {
        if (object[key] === undefined) {
            delete object[key];
        }
    }
    return object
};

const dividerSection = ({ dividerType = DividerType.HORIZONTAL_LINE } = {}) =>
    AIRich$1.newLayout('Single', {
        divider_type: dividerType,
        __typename: 'GenAIDividerPrimitive'
    });

const spacerSection = ({ spacing = 1 } = {}) =>
    AIRich$1.newLayout('Single', {
        spacing,
        __typename: 'GenAISpacerPrimitive'
    });

const imageSection = (url, { fallbackUrl, previewUrl, previewFallbackUrl } = {}) =>
    AIRich$1.newLayout('Single', {
        full_image: { url, url_fallback: fallbackUrl ?? '' },
        preview_image: { url: previewUrl ?? url, url_fallback: previewFallbackUrl ?? fallbackUrl ?? '' },
        __typename: 'GenAIImagePrimitive'
    });

const taskSection = ({ taskId, title = '', subtitle = '', status = TaskStatus.PENDING }) => {
    if (!taskId) {
        throw new TypeError('taskSection requires taskId, an empty id makes WhatsApp drop the item')
    }
    return AIRich$1.newLayout('Single', {
        task_id: String(taskId),
        title,
        subtitle,
        status,
        __typename: 'GenAITaskPrimitive'
    })
};

const latexSection = (expression, { image, width = 100, height = 100, fontHeight = 83.333333333333, padding = 15 } = {}) =>
    AIRich$1.newLayout('Single', {
        latex_expression: expression,
        ...(image
            ? {
                latex_image: { url: image, width, height },
                font_height: fontHeight,
                padding
            }
            : {}),
        __typename: 'GenAILatexUXPrimitive'
    });

const statusSection = (typename) => (title, { icon = ThinkingIcon.THINKING, inProgress = true, metaSearchApps = [], thoughtDurationSec } = {}) =>
    AIRich$1.newLayout('Single', trimEmpty$1({
        title,
        icon,
        is_in_progress: inProgress,
        meta_search_apps: metaSearchApps,
        thought_duration_sec: thoughtDurationSec === undefined ? undefined : Number(thoughtDurationSec),
        __typename: typename
    }));

const thinkingSection = statusSection('GenAIBotThinkingStatusPrimitive');
const progressSection = statusSection('GenAIBotProgressStatusPrimitive');

const lockHeight = (height) => {
    const px = Number(height);
    if (!Number.isFinite(px) || px <= 0) {
        throw new TypeError('height must be a positive number of pixels')
    }
    return '<style>html,body{margin:0;padding:0;height:' + px + 'px;max-height:' + px + 'px;overflow:hidden}'
        + '#__wrap{height:' + px + 'px;overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y}</style>'
        + '<script>document.addEventListener("DOMContentLoaded",function(){'
        + 'var w=document.createElement("div");w.id="__wrap";'
        + 'while(document.body.firstChild)w.appendChild(document.body.firstChild);'
        + 'document.body.appendChild(w)});<' + '/script>'
};

const HTML_APP_BRIDGE = 'AndroidBridge';

const dataUri = (bytes, mimetype) => {
    if (typeof mimetype !== 'string' || !mimetype.includes('/')) {
        throw new TypeError('dataUri needs a mimetype like video/mp4')
    }
    const buffer = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes);
    if (!buffer.length) {
        throw new TypeError('dataUri needs a non-empty buffer')
    }
    return 'data:' + mimetype + ';base64,' + buffer.toString('base64')
};

const MEDIA_TAGS = new Set(['video', 'audio', 'img']);

const htmlMedia = (bytes, { mimetype, tag = 'video', label = 'Tap untuk memuat media', poster, id = 'm' + crypto.randomUUID().slice(0, 8), attributes = '' } = {}) => {
    if (!MEDIA_TAGS.has(tag)) {
        throw new TypeError('htmlMedia tag must be one of ' + [...MEDIA_TAGS].join(', '))
    }
    if (typeof id !== 'string' || !/^[A-Za-z][A-Za-z0-9_-]*$/.test(id)) {
        throw new TypeError('htmlMedia id must start with a letter and stay alphanumeric')
    }

    const uri = dataUri(bytes, mimetype);
    const controls = tag === 'img' ? '' : ' controls preload="none" playsinline';
    const cover = poster && tag === 'video' ? ' poster="' + String(poster).replace(/"/g, '&quot;') + '"' : '';
    const json = JSON.stringify(uri).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');

    return '<' + tag + ' id="' + id + '"' + controls + cover + (attributes ? ' ' + attributes : '') + '></' + tag + '>'
        + '<button id="' + id + '_go" type="button">' + String(label).replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]) + '</button>'
        + '<script>(function(){'
        + 'var src=' + json + ',el=document.getElementById(' + JSON.stringify(id) + '),go=document.getElementById(' + JSON.stringify(id + '_go') + ');'
        + 'go.addEventListener("click",function(){'
        + 'if(el.src)return;el.src=src;go.disabled=true;go.textContent="\\u2713";'
        + 'if(el.play)el.play().catch(function(){})});'
        + '})();<' + '/script>'
};

const scrollControls = ({ target = '#__wrap', step = 140, holdMs = 70, size = 36, side = 'right', inset = 6 } = {}) => {
    const px = Number(step);
    const hold = Number(holdMs);
    const box = Number(size);
    const edge = Number(inset);
    if (typeof target !== 'string' || target.trim() === '') {
        throw new TypeError('scrollControls target must be a CSS selector')
    }
    if (!Number.isFinite(px) || px <= 0) {
        throw new TypeError('scrollControls step must be a positive number of pixels')
    }
    if (!Number.isFinite(hold) || hold < 16) {
        throw new TypeError('scrollControls holdMs must be at least 16')
    }
    if (!Number.isFinite(box) || box < 24) {
        throw new TypeError('scrollControls size must be at least 24 pixels')
    }
    if (side !== 'right' && side !== 'left') {
        throw new TypeError('scrollControls side must be "right" or "left"')
    }
    if (!Number.isFinite(edge) || edge < 0) {
        throw new TypeError('scrollControls inset must not be negative')
    }
    return '<style>'
        + '#__sc{position:fixed;' + side + ':' + edge + 'px;bottom:' + edge + 'px;z-index:2147483647;'
        + 'display:none;flex-direction:column;gap:' + Math.round(box / 6) + 'px}'
        + '#__sc button{width:' + box + 'px;height:' + box + 'px;padding:0;border:0;'
        + 'border-radius:' + Math.round(box / 4) + 'px;background:rgba(0,0,0,.6);color:#fff;'
        + 'font:' + Math.round(box / 2) + 'px/1 system-ui;touch-action:none;cursor:pointer;'
        + '-webkit-tap-highlight-color:transparent}'
        + '#__sc button:disabled{opacity:.3}'
        + '</style>'
        + '<script>(function(){'
        + 'var STEP=' + px + ',HOLD=' + hold + ',SEL=' + JSON.stringify(target) + ';'
        + 'var box,up,down,timer=null;'
        + 'function pane(){return document.querySelector(SEL)||document.scrollingElement||document.body}'
        + 'function room(){var p=pane();return p?p.scrollHeight-p.clientHeight:0}'
        + 'function sync(){if(!box)return;var p=pane(),r=room();'
        + 'box.style.display=r>4?"flex":"none";if(r<=4)return;'
        + 'up.disabled=p.scrollTop<=0;down.disabled=p.scrollTop>=r-1}'
        + 'function move(by){var p=pane();if(!p)return;p.scrollTop+=by;sync()}'
        + 'function stop(){if(timer!==null){clearInterval(timer);timer=null}}'
        + 'function press(e,by){e.preventDefault();e.stopPropagation();stop();move(by);'
        + 'timer=setInterval(function(){move(by)},HOLD)}'
        + 'function make(label,by){var b=document.createElement("button");b.type="button";'
        + 'b.textContent=label;b.setAttribute("aria-label",by<0?"scroll up":"scroll down");'
        + 'b.addEventListener("touchstart",function(e){press(e,by)},{passive:false});'
        + 'b.addEventListener("touchend",function(e){e.preventDefault();stop()},{passive:false});'
        + 'b.addEventListener("touchcancel",stop);'
        + 'b.addEventListener("mousedown",function(e){press(e,by)});'
        + 'b.addEventListener("mouseup",stop);b.addEventListener("mouseleave",stop);'
        + 'b.addEventListener("click",function(e){e.preventDefault();e.stopPropagation()});'
        + 'return b}'
        + 'function start(){if(box)return;'
        + 'box=document.createElement("div");box.id="__sc";'
        + 'up=make("\\u25b2",-STEP);down=make("\\u25bc",STEP);'
        + 'box.appendChild(up);box.appendChild(down);document.body.appendChild(box);'
        + 'var p=pane();if(p&&p.addEventListener)p.addEventListener("scroll",sync,{passive:true});'
        + 'if(typeof ResizeObserver==="function"){try{new ResizeObserver(sync).observe(document.body)}catch(e){}}'
        + 'addEventListener("load",sync);sync()}'
        + 'if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();'
        + 'window.__scrollControls={by:move,sync:sync};'
        + '})();<' + '/script>'
};

const autoHeight = ({ min = 60, max = 900, settleMs = 120, maxReports = 24 } = {}) => {
    const low = Number(min);
    const high = Number(max);
    const wait = Number(settleMs);
    const cap = Number(maxReports);
    if (!Number.isFinite(low) || low <= 0) {
        throw new TypeError('autoHeight min must be a positive number of pixels')
    }
    if (!Number.isFinite(high) || high <= low) {
        throw new TypeError('autoHeight max must be greater than min')
    }
    if (!Number.isFinite(wait) || wait < 0) {
        throw new TypeError('autoHeight settleMs must not be negative')
    }
    if (!Number.isFinite(cap) || cap < 1) {
        throw new TypeError('autoHeight maxReports must be at least 1')
    }
    return '<style>html,body{margin:0;padding:0}</style>'
        + '<script>(function(){'
        + 'var LOW=' + low + ',HIGH=' + high + ',WAIT=' + wait + ',CAP=' + cap + ';'
        + 'var sent=[],timer=null,stopped=false;'
        + 'function measure(){var d=document.documentElement,b=document.body;'
        + 'var h=Math.max(d?d.scrollHeight:0,b?b.scrollHeight:0,b?b.offsetHeight:0);'
        + 'return Math.min(HIGH,Math.max(LOW,Math.ceil(h)))}'
        + 'function report(){if(stopped)return;var h=measure();'
        + 'if(sent.length&&sent[sent.length-1]===h)return;'
        + 'if(sent.length>=2&&sent[sent.length-2]===h){stopped=true;return}'
        + 'sent.push(h);if(sent.length>=CAP)stopped=true;'
        + 'try{window.AndroidBridge.updateSize(h)}catch(e){stopped=true}}'
        + 'function schedule(){if(stopped)return;'
        + 'if(timer!==null)clearTimeout(timer);timer=setTimeout(function(){timer=null;report()},WAIT)}'
        + 'function start(){report();'
        + 'if(typeof ResizeObserver==="function"&&document.body){'
        + 'try{new ResizeObserver(schedule).observe(document.body)}catch(e){}}'
        + 'addEventListener("load",schedule)}'
        + 'if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();'
        + '})();<' + '/script>'
};

const htmlSection = (html, { trustedSources = [], height, typename = AI_RICH_HTML_PRIMITIVE } = {}) => {
    if (typeof html !== 'string' || html.trim() === '') {
        throw new TypeError('htmlSection requires a non-empty HTML string')
    }
    if (!Array.isArray(trustedSources)) {
        throw new TypeError('htmlSection trustedSources must be an array of strings')
    }
    if (typeof typename !== 'string' || typename.trim() === '') {
        throw new TypeError('htmlSection typename must be a non-empty string')
    }
    return AIRich$1.newLayout('Single', {
        payload: height === undefined ? html : lockHeight(height) + html,
        trusted_sources: trustedSources.map(String),
        __typename: typename
    })
};

const sendHtmlApp = async (sock, jid, html, { title = '', label, trustedSources, height, autoHeight: auto, scrollButtons, typename, id, bypassDownload = true, guard = 'warn', botJid = '867051314767696@bot', contextInfo = {}, ...options } = {}) => {
    if (!sock) {
        throw new TypeError('sendHtmlApp requires a socket as the first argument')
    }
    if (!jid) {
        throw new TypeError('sendHtmlApp requires a target jid')
    }
    if (auto && height !== undefined) {
        throw new TypeError('sendHtmlApp takes either height or autoHeight, not both')
    }

    if (auto) {
        html = autoHeight(auto === true ? undefined : auto) + html;
    }

    if (scrollButtons) {
        html += scrollControls(scrollButtons === true ? undefined : scrollButtons);
    }

    if (guard !== false) {
        const report = checkHtmlApp(html, { height });
        if (!report.ok && guard === true) {
            throw new TypeError('this html app will not behave in the WebView:\n  ' + report.problems.join('\n  '))
        }
        if (guard === 'warn') {
            for (const problem of report.problems) {
                sock.logger?.warn({ jid }, 'html app: ' + problem);
            }
            for (const warning of report.warnings) {
                sock.logger?.warn({ jid }, 'html app: ' + warning);
            }
        }
    }

    const rich = new AIRich$1(sock);

    if (title) {
        rich.setTitle(title);
    }

    rich._addContent(
        htmlSection(html, { trustedSources, height, ...(typename ? { typename } : {}) }),
        label ? { messageType: 2, messageText: String(label) } : undefined,
        id ? { id } : {}
    );

    const mergedContextInfo = {
        forwardingScore: 1,
        isForwarded: true,
        ...(botJid ? { forwardedAiBotMessageInfo: { botJid } } : {}),
        forwardOrigin: 4,
        ...(typeof global !== 'undefined' && global.owner ? {
            businessMessageForwardInfo: { businessOwnerJid: global.owner + '@s.whatsapp.net' }
        } : {}),
        ...contextInfo
    };

    return rich.send(jid, {
        bypassDownload,
        botJid,
        contextInfo: mergedContextInfo,
        ...options
    })
};

const HTML_MIME_TYPE = 'text/html';

const sendHtmlDocument = async (sock, jid, html, { fileName = 'app.html', caption, ...options } = {}) => {
    if (!sock) {
        throw new TypeError('sendHtmlDocument requires a socket as the first argument')
    }
    if (!jid) {
        throw new TypeError('sendHtmlDocument requires a target jid')
    }
    if (typeof html !== 'string' || html.trim() === '') {
        throw new TypeError('sendHtmlDocument requires a non-empty HTML string')
    }
    const name = String(fileName);
    if (!/\.html?$/i.test(name)) {
        throw new TypeError('sendHtmlDocument fileName must end with .html or .htm')
    }
    return sock.sendMessage(jid, {
        document: Buffer.from(html, 'utf-8'),
        mimetype: HTML_MIME_TYPE,
        fileName: name,
        ...(caption ? { caption: String(caption) } : {}),
        ...options
    })
};

const fileArtifact = (typename) => (url, { title = '', fileExtension = 'html', fileLength = 0, pageCount, previewImage } = {}) => {
    if (typeof url !== 'string' || url.trim() === '') {
        throw new TypeError('a file section requires a non-empty url')
    }
    return AIRich$1.newLayout('Single', trimEmpty$1({
        title: String(title),
        url,
        file_extension: String(fileExtension).replace(/^\./, ''),
        file_length: Number(fileLength) || 0,
        page_count: pageCount === undefined ? undefined : Number(pageCount) || 0,
        preview_image: previewImage,
        __typename: typename
    }))
};

const fileSection = fileArtifact('GenAIFilePrimitive');
const fileLinkSection = fileArtifact('GenAIFileLinkPrimitive');

const b64 = (value) => (value === undefined || value === null ? undefined : Buffer.isBuffer(value) || value instanceof Uint8Array ? Buffer.from(value).toString('base64') : String(value));

const botMediaMetadata = (documentMessage) => {
    if (!documentMessage) {
        throw new TypeError('botMediaMetadata requires a prepared document message')
    }
    return trimEmpty$1({
        fileSha256: b64(documentMessage.fileSha256),
        mediaKey: b64(documentMessage.mediaKey),
        fileEncSha256: b64(documentMessage.fileEncSha256),
        directPath: documentMessage.directPath,
        mediaKeyTimestamp: documentMessage.mediaKeyTimestamp ? Number(documentMessage.mediaKeyTimestamp) : undefined,
        mimetype: documentMessage.mimetype
    })
};

const prepareFileArtifact = async (sock, content, { mimetype = HTML_MIME_TYPE, fileName = 'app.html', title, id } = {}) => {
    if (!sock) {
        throw new TypeError('prepareFileArtifact requires a socket as the first argument')
    }
    const body = typeof content === 'string' ? Buffer.from(content, 'utf-8') : content;
    if (!Buffer.isBuffer(body) && !(body instanceof Uint8Array)) {
        throw new TypeError('prepareFileArtifact content must be a string or a buffer')
    }

    const prepared = await prepareWAMessageMedia$2(
        { document: Buffer.from(body), mimetype, fileName },
        { upload: sock.waUploadToServer }
    );
    const documentMessage = prepared.documentMessage;
    const media = botMediaMetadata(documentMessage);
    const mediaId = id ?? crypto.randomUUID();

    return {
        mediaId,
        media,
        documentMessage,
        section: AIRich$1.newLayout('Single', {
            title: String(title || fileName),
            url: documentMessage.url ?? '',
            file_extension: fileName.includes('.') ? fileName.split('.').pop() : '',
            file_length: Number(documentMessage.fileLength) || 0,
            preview_image: {
                media_id: mediaId,
                mime_type: mimetype,
                url: documentMessage.url ?? '',
                url_fallback: ''
            },
            __typename: 'GenAIFilePrimitive'
        }),
        mediaDetails: { id: mediaId, previewMedia: media, highResMedia: media }
    }
};

const sendHtmlArtifact = async (sock, jid, html, { fileName = 'app.html', title, label, id, bypassDownload = false, ...options } = {}) => {
    if (!jid) {
        throw new TypeError('sendHtmlArtifact requires a target jid')
    }

    const artifact = await prepareFileArtifact(sock, html, { mimetype: HTML_MIME_TYPE, fileName, title, id });
    const rich = new AIRich$1(sock);

    if (title) {
        rich.setTitle(title);
    }
    rich.setBotMetadata({ unifiedResponseMutation: { mediaDetailsMetadataList: [artifact.mediaDetails] } });
    rich._addContent(
        artifact.section,
        label ? { messageType: 2, messageText: String(label) } : undefined,
        {}
    );

    const message = await rich.send(jid, { bypassDownload, ...options });
    return { message, mediaId: artifact.mediaId }
};

const SourceProvider = Object.freeze({ UNKNOWN: 0, BING: 1, GOOGLE: 2, SUPPORT: 3, OTHER: 4 });

const botSourcesMetadata = (sources) => {
    if (!Array.isArray(sources) || sources.length === 0) {
        throw new TypeError('botSourcesMetadata requires a non-empty array of sources')
    }
    return {
        sources: sources.map((source, index) => {
            if (!source || typeof source !== 'object' || Array.isArray(source)) {
                throw new TypeError('each source must be a plain object')
            }
            if (!source.url) {
                throw new TypeError('each source requires a url')
            }
            return trimEmpty$1({
                provider: source.provider ?? SourceProvider.OTHER,
                sourceProviderUrl: String(source.url),
                sourceTitle: source.title === undefined ? undefined : String(source.title),
                sourceQuery: source.query === undefined ? undefined : String(source.query),
                faviconCdnUrl: source.favicon === undefined ? undefined : String(source.favicon),
                thumbnailCdnUrl: source.thumbnail === undefined ? undefined : String(source.thumbnail),
                citationNumber: source.citation === undefined ? index + 1 : Number(source.citation)
            })
        })
    }
};

const EMBEDDED_SCREEN_PRESENTATION = Object.freeze({
    HALF_HEIGHT: 'HALF_HEIGHT',
    FULL_HEIGHT: 'FULL_HEIGHT'
});

const EMBEDDED_SCREEN_TYPENAME = 'FOAUnifiedResponseEmbeddedScreen';
const EMBEDDED_SCREEN_TABBED_TYPENAME = 'FOAEmbeddedScreenContentTabbed';
const EMBEDDED_SCREEN_SINGLE_TYPENAME = 'FOAEmbeddedSingleScreen';
const EMBEDDED_SCREEN_CONTEXTUAL_TYPENAME = 'GenAIEmbeddedContextualScreenContent';
const EMBEDDED_SCREEN_TAB_TYPENAME = 'FOAUnifiedResponseTab';
const AI_RICH_SECTION_TYPENAME = 'GenAIUnifiedResponseSection';
const AI_RICH_UNIFIED_RESPONSE_TYPENAME = 'XMSGGenAIUnifiedResponse';
const AI_RICH_UNIFIED_RESPONSE_TYPENAME_APP = 'GenAIUnifiedResponse';
const AI_RICH_NESTED_UNIFIED_RESPONSE_TYPENAME = 'GenAINestedUnifiedResponse';

const AI_RICH_NODES = Object.freeze([
    'GenAIQuizQuestion',
    'GenAIActionButton',
    'GenAIFusedComparisonColumn',
    'GenAIFusedComparisonRow',
    'GenAIFusedComparisonCTA',
    'FOAEmbeddedSingleScreen',
    'GenAI3PAccountLinkingBottomsheet',
    'GenAI3PExtArtifactConfirmation',
    'GenAI3PExtCalendarAttendee',
    'GenAI3PExtCalendarDateSection',
    'GenAI3PExtCalendarEventList',
    'GenAI3PExtConnectorPendingToolCall',
    'GenAI3PExtWidgetCTA',
    'GenAI3PExtWidgetStandardHeader',
    'GenAI3PExtWidgetToast',
    'GenAIAmericanFootballGameContent',
    'GenAIChainOfThoughtStepMarkdownText',
    'GenAICodeBlockData',
    'GenAIEmbeddedContextualScreenContent',
    'GenAIImaginePrimitiveStatusUpdate',
    'GenAIImagineThumbnail',
    'GenAIMapItemLocation',
    'GenAIMapItemStaticMap',
    'GenAIMarketplaceMetadata',
    'GenAIMetaSubsQuotaUpsellButton',
    'GenAINestedUnifiedResponse',
    'GenAIP13nUiSignalValue',
    'GenAIP13nUiSignals',
    'GenAIPlaceDetailsItemCategory',
    'GenAIPlaceDetailsItemOpeningHours',
    'GenAIPlaceDetailsItemOpeningHoursTime',
    'GenAIPlaceDetailsItemRating',
    'GenAISearchPlannerInstruction',
    'GenAISearchPlannerStep',
    'GenAISoccerGameContent',
    'GenAISportsTeamIcon',
    'GenAISportsTeamRecord',
    'GenAIStepDeepResearchEntry',
    'GenAIStepSkillEntry',
    'GenAIStepSubagentEntry',
    'GenAIStepThoughtEntry',
    'GenAIStepWebLinkSource',
    'GenAITableCell',
    'GenAITableRow',
    'GenAITextInlineEntity',
    'GenAIThreadSurfingPrompt',
    'GenAIUnifiedResponse',
    'GenAIVideoMusicClipInfo',
    'GenAIVideoTextToSpeechInfo',
    'GenAIWidgetPlacesItemAddress'
]);

const readTypename = (label, value) => {
    if (value === undefined) {
        return undefined
    }
    if (typeof value !== 'string' || value.trim() === '') {
        throw new TypeError(label + ' typename must be a non-empty string')
    }
    return value
};

const embeddedTab = ({ id, header, tabHeader, sections = [], typename } = {}) => {
    if (!Array.isArray(sections)) {
        throw new TypeError('embeddedTab sections must be an array of sections')
    }
    return trimEmpty$1({
        __typename: readTypename('embeddedTab', typename),
        id: id ?? crypto.randomUUID(),
        header,
        tab_header: tabHeader,
        sections
    })
};

const embeddedTabbedContent = (tabs, { typename = EMBEDDED_SCREEN_TABBED_TYPENAME } = {}) => {
    if (!Array.isArray(tabs)) {
        throw new TypeError('embeddedTabbedContent tabs must be an array of tabs')
    }
    return { __typename: readTypename('embeddedTabbedContent', typename), tabs }
};

const AI_RICH_RESPONSE_KEYS = Object.freeze([
    'chunk_id', 'surface', 'product', 'thread_type', 'is_forwarded', 'is_optimistic', 'nested_responses'
]);

const embeddedScreen = ({ id, title, content, tabs, tabsTypename, typename, header, body, artifacts, steps, stepEntries, sources, pollId } = {}) => {
    if (content !== undefined && !Array.isArray(content)) {
        throw new TypeError('embeddedScreen content must be an array of sections')
    }
    if (tabs !== undefined && !Array.isArray(tabs)) {
        throw new TypeError('embeddedScreen tabs must be an array of tabs')
    }
    for (const [name, value] of [['artifacts', artifacts], ['steps', steps], ['stepEntries', stepEntries], ['sources', sources]]) {
        if (value !== undefined && !Array.isArray(value)) {
            throw new TypeError('embeddedScreen ' + name + ' must be an array')
        }
    }
    const entries = content === undefined ? [] : [...content];
    if (tabs !== undefined) {
        entries.push(embeddedTabbedContent(tabs, { typename: tabsTypename ?? EMBEDDED_SCREEN_TABBED_TYPENAME }));
    }
    return trimEmpty$1({
        __typename: readTypename('embeddedScreen', typename),
        id: id ?? crypto.randomUUID(),
        title: title === undefined ? undefined : String(title),
        content: entries.length ? entries : undefined,
        header,
        body,
        artifacts,
        steps,
        step_entries: stepEntries,
        sources,
        poll_id: pollId
    })
};

const readEmbeddedTabs = (screen) => {
    const tabs = [];
    if (Array.isArray(screen?.tabs)) {
        tabs.push(...screen.tabs);
    }
    for (const entry of Array.isArray(screen?.content) ? screen.content : []) {
        if (Array.isArray(entry?.tabs)) {
            tabs.push(...entry.tabs);
        }
    }
    return tabs
};

const readEmbeddedSections = (screen) => {
    const sections = [];
    for (const entry of Array.isArray(screen?.content) ? screen.content : []) {
        if (entry?.view_model) {
            sections.push(entry);
            continue
        }
        for (const section of Array.isArray(entry?.sections) ? entry.sections : []) {
            sections.push(section);
        }
    }
    for (const tab of readEmbeddedTabs(screen)) {
        for (const section of Array.isArray(tab?.sections) ? tab.sections : []) {
            sections.push(section);
        }
    }
    return sections
};

const footerActionSection = (actionType, { buttonText = '', url } = {}) => {
    if (!Object.values(FooterActionType).includes(actionType)) {
        throw new TypeError('footerActionSection actionType must be one of ' + Object.values(FooterActionType).join(', '))
    }
    return AIRich$1.newLayout('Single', {
        cta_text: String(buttonText),
        cta_type: actionType,
        ...(url ? { cta_url: String(url) } : {}),
        __typename: 'GenAIFooterActionPrimitive'
    })
};

const BLOKS_A2UI_TYPE = 'im_a2ui';
const BLOKS_A2UI_REPLY_ACTION = 'a2ui_reply_action';
const BLOKS_A2UI_SUPPORTED_ELEMENTS = Object.freeze(['info_card', 'list_card']);

const bloksPayloadData = (data) => {
    if (data === undefined || data === null) {
        return ''
    }
    if (typeof data === 'string') {
        return data
    }
    if (typeof data !== 'object' || Array.isArray(data)) {
        throw new TypeError('bloks data must be a JSON string or a plain object')
    }
    return JSON.stringify(data)
};

const bloksType = (type, caller) => {
    if (typeof type !== 'string' || type.trim() === '') {
        throw new TypeError(caller + ' requires a non-empty bloks type')
    }
    return type
};

const bloksSection = (type, data, { uuid, initialResponse = '', versioningId = '' } = {}) =>
    AIRich$1.newLayout('Single', {
        type: bloksType(type, 'bloksSection'),
        data: bloksPayloadData(data),
        uuid: uuid ?? crypto.randomUUID(),
        initial_response: String(initialResponse),
        versioning_id: String(versioningId),
        __typename: 'FOABloksPrimitive'
    });

const bloksWidget = ({ type, data, uuid, fallback = '' } = {}) => ({
    type: bloksType(type, 'bloksWidget'),
    data: bloksPayloadData(data),
    uuid: uuid ?? crypto.randomUUID(),
    fallback: String(fallback)
});

const A2UI_VERSION = 'v0.9';
const A2UI_BASIC_CATALOG = 'https://a2ui.org/specification/v0_9/catalogs/basic/catalog.json';
const A2UI_ROOT_ID = 'root';

const a2uiNode = (component) => (id, extra = {}) => {
    if (typeof id !== 'string' || id.trim() === '') {
        throw new TypeError('every a2ui component needs a non-empty id')
    }
    return trimEmpty$1({ id, component, ...extra })
};

const a2uiText = (id, text, { variant = 'body' } = {}) =>
    a2uiNode('Text')(id, { text: String(text), variant });

const a2uiImage = (id, url, { variant = 'header', fit = 'cover' } = {}) => {
    if (typeof url !== 'string' || url.trim() === '') {
        throw new TypeError('a2uiImage requires a url')
    }
    return a2uiNode('Image')(id, { url, variant, fit })
};

const a2uiContainer = (component) => (id, children = []) => {
    if (!Array.isArray(children)) {
        throw new TypeError('a2ui container children must be an array of component ids')
    }
    return a2uiNode(component)(id, { children: children.map(String) })
};

const a2uiColumn = a2uiContainer('Column');
const a2uiRow = a2uiContainer('Row');

const a2uiCard = (id, child) => {
    if (typeof child !== 'string' || child.trim() === '') {
        throw new TypeError('a2uiCard takes the id of one child component, not an array')
    }
    return a2uiNode('Card')(id, { child })
};

const a2uiAction = (action, data = {}) => {
    if (typeof action !== 'string' || action.trim() === '') {
        throw new TypeError('a2uiAction requires a non-empty action name')
    }
    return trimEmpty$1({ action, data })
};

const a2uiHeading = (id, text, { level = 1, variant } = {}) =>
    a2uiNode('Heading')(id, { text: String(text), level: Number(level) || 1, variant });

const a2uiButton = (id, label, { style = 'filled', enabled = true, action, icon } = {}) => {
    if (typeof label !== 'string' || label.trim() === '') {
        throw new TypeError('a2uiButton requires a label')
    }
    return a2uiNode('Button')(id, {
        label,
        style,
        enabled: !!enabled,
        icon,
        action: action ? a2uiAction(action.action ?? action, action.data) : a2uiAction(BLOKS_A2UI_REPLY_ACTION, { id })
    })
};

const a2uiDivider = (id, { axis = 'horizontal' } = {}) =>
    a2uiNode('Divider')(id, { axis });

const a2uiSpacer = (id, { size = 8 } = {}) =>
    a2uiNode('Spacer')(id, { size: Number(size) || 0 });

const a2uiIcon = (id, name, { size = 24, color } = {}) => {
    if (typeof name !== 'string' || name.trim() === '') {
        throw new TypeError('a2uiIcon requires an icon name')
    }
    return a2uiNode('Icon')(id, { name, size: Number(size) || 24, color })
};

const a2uiCheckBox = (id, label, { checked = false, value, action } = {}) =>
    a2uiNode('CheckBox')(id, {
        label: label !== undefined ? String(label) : undefined,
        checked: !!checked,
        value: value ?? id,
        action: action ? a2uiAction(action.action ?? action, action.data) : a2uiAction(BLOKS_A2UI_REPLY_ACTION, { id })
    });

const a2uiTextField = (id, { label, placeholder, value = '', multiline = false, type = 'text' } = {}) =>
    a2uiNode('TextField')(id, { label, placeholder, value: String(value), multiline: !!multiline, type });

const a2uiChip = (id, label, { selected = false, value, action } = {}) => {
    if (typeof label !== 'string' || label.trim() === '') {
        throw new TypeError('a2uiChip requires a label')
    }
    return a2uiNode('Chip')(id, {
        label,
        selected: !!selected,
        value: value ?? id,
        action: action ? a2uiAction(action.action ?? action, action.data) : a2uiAction(BLOKS_A2UI_REPLY_ACTION, { id })
    })
};

const a2uiList = (id, children = [], { axis = 'vertical', scrollable = true } = {}) => {
    if (!Array.isArray(children)) {
        throw new TypeError('a2uiList children must be an array of component ids')
    }
    return a2uiNode('List')(id, { axis, scrollable: !!scrollable, children: children.map(String) })
};

const a2uiMultipleChoice = (id, options = [], { selected = [], multiple = false, action } = {}) => {
    if (!Array.isArray(options) || options.length === 0) {
        throw new TypeError('a2uiMultipleChoice requires at least one option')
    }
    return a2uiNode('MultipleChoice')(id, {
        multiple: !!multiple,
        selected: Array.isArray(selected) ? selected.map(String) : [String(selected)],
        options: options.map(opt => trimEmpty$1({ id: String(opt.id ?? opt.value), label: String(opt.label ?? opt.id), value: opt.value ?? opt.id })),
        action: action ? a2uiAction(action.action ?? action, action.data) : a2uiAction(BLOKS_A2UI_REPLY_ACTION, { id })
    })
};

const a2uiTabs = (id, tabs = [], { selected } = {}) => {
    if (!Array.isArray(tabs) || tabs.length === 0) {
        throw new TypeError('a2uiTabs requires at least one tab')
    }
    const normalized = tabs.map(tab => {
        if (!tab || typeof tab.child !== 'string') {
            throw new TypeError('each a2uiTabs entry needs a child component id')
        }
        return trimEmpty$1({ id: String(tab.id), label: String(tab.label ?? tab.id), child: tab.child })
    });
    return a2uiNode('Tabs')(id, { tabs: normalized, selected: selected ?? normalized[0].id })
};

const a2uiModal = (id, child, { title, dismissible = true } = {}) => {
    if (typeof child !== 'string' || child.trim() === '') {
        throw new TypeError('a2uiModal takes the id of one child component')
    }
    return a2uiNode('Modal')(id, { child, title, dismissible: !!dismissible })
};

const AI_RICH_SUBMESSAGE_TEXT = 2;
const AI_RICH_SUBMESSAGE_INLINE_IMAGE = 3;
const AI_RICH_SUBMESSAGE_TABLE = 4;
const AI_RICH_SUBMESSAGE_CONTENT_ITEMS = 9;

const AI_RICH_SUBMESSAGE_FACTORIES = Object.freeze({
    text: (text) => ({
        messageType: AI_RICH_SUBMESSAGE_TEXT,
        messageText: String(text)
    }),
    inline_image: ({ previewUrl, highResUrl, sourceUrl, text = '', alignment, tapLinkUrl } = {}) => {
        if (typeof previewUrl !== 'string' || previewUrl.trim() === '') {
            throw new TypeError('inline_image requires a previewUrl')
        }
        return {
            messageType: AI_RICH_SUBMESSAGE_INLINE_IMAGE,
            imageMetadata: trimEmpty$1({
                imageUrl: trimEmpty$1({
                    imagePreviewUrl: previewUrl,
                    imageHighResUrl: highResUrl,
                    sourceUrl
                }),
                imageText: text,
                alignment,
                tapLinkUrl
            })
        }
    },
    table: ({ rows, title } = {}) => {
        if (!Array.isArray(rows) || rows.length === 0) {
            throw new TypeError('table requires a non-empty rows array')
        }
        return {
            messageType: AI_RICH_SUBMESSAGE_TABLE,
            tableMetadata: trimEmpty$1({
                rows: rows.map(row => ({ items: row.items.map(String), isHeading: !!row.isHeading })),
                title
            })
        }
    },
    content_items: ({ items, ...rest } = {}) => {
        if (!Array.isArray(items) || items.length === 0) {
            throw new TypeError('content_items requires a non-empty items array')
        }
        return {
            messageType: AI_RICH_SUBMESSAGE_CONTENT_ITEMS,
            contentItemsMetadata: { ...rest, items }
        }
    }
});

const AI_RICH_SUBMESSAGE_KINDS = Object.freeze(Object.keys(AI_RICH_SUBMESSAGE_FACTORIES));

const aiRichSubmessage = (kind, payload = {}) => {
    const factory = AI_RICH_SUBMESSAGE_FACTORIES[kind];
    if (!factory) {
        throw new TypeError('unknown AIRich submessage kind "' + kind + '"; expected one of ' + AI_RICH_SUBMESSAGE_KINDS.join(', '))
    }
    return factory(payload)
};

const aiRichText = (text) => aiRichSubmessage('text', text);
const aiRichInlineImage = (image) => aiRichSubmessage('inline_image', image);
const aiRichTable = (table) => aiRichSubmessage('table', table);
const aiRichContentItems = (content) => aiRichSubmessage('content_items', content);

const AIRichMessage = {
    SUBMESSAGE_KINDS: AI_RICH_SUBMESSAGE_KINDS,
    text: aiRichText,
    inlineImage: aiRichInlineImage,
    table: aiRichTable,
    contentItems: aiRichContentItems,
    submessage: aiRichSubmessage,
    textSection: (text) => AIRich$1.newLayout('Single', {
        __typename: 'FOABloksPrimitive',
        messageText: String(text)
    }),
    nativeFlowSection: (name, params, { uuid, initialResponse = '', versioningId = '' } = {}) =>
        bloksSection(name, params, { uuid, initialResponse, versioningId })
};

const sendAIRichMessage = async (
    sock,
    jid,
    { sections = [], text, nativeFlow, submessages = [], forwardWrapper, ...options } = {}
) => {
    if (!sock) {
        throw new TypeError('sendAIRichMessage requires a socket as the first argument')
    }
    if (!jid) {
        throw new TypeError('sendAIRichMessage requires a target jid')
    }

    const rich = new AIRich$1(sock);
    let sectionCount = 0;

    if (Array.isArray(sections)) {
        for (const section of sections) {
            rich.addSection(section);
            sectionCount++;
        }
    }

    if (text) {
        rich.addSection(AIRichMessage.textSection(text), {
            submessage: aiRichText(text)
        });
        sectionCount++;
    }

    if (nativeFlow) {
        rich.addSection(AIRichMessage.nativeFlowSection(nativeFlow.name, nativeFlow.params, nativeFlow));
        sectionCount++;
    }

    if (!sectionCount) {
        throw new TypeError('sendAIRichMessage requires at least one section or text/nativeFlow')
    }

    if (Array.isArray(submessages)) {
        for (const sub of submessages) {
            rich._submessages.push(sub);
        }
    }

    return rich.send(jid, { forwardWrapper, ...options })
};

const a2uiSurface = (components, { surfaceId, catalogId = A2UI_BASIC_CATALOG, sendDataModel = false, version = A2UI_VERSION } = {}) => {
    if (!Array.isArray(components) || components.length === 0) {
        throw new TypeError('a2uiSurface requires at least one component')
    }
    if (!components.some(component => component?.id === A2UI_ROOT_ID)) {
        throw new TypeError('a2ui components must include one with id "' + A2UI_ROOT_ID + '"')
    }
    return {
        version,
        createSurface: {
            surfaceId: surfaceId ?? 'card-' + crypto.randomUUID(),
            catalogId,
            sendDataModel: !!sendDataModel,
            components
        }
    }
};

const a2uiWidget = (components, { uuid, surfaceId, catalogId, sendDataModel, version, fallback = '' } = {}) => {
    const id = uuid ?? crypto.randomUUID();
    return bloksWidget({
        type: BLOKS_A2UI_TYPE,
        uuid: id,
        fallback,
        data: a2uiSurface(components, { surfaceId: surfaceId ?? 'card-' + id, catalogId, sendDataModel, version })
    })
};

const sendA2UI = async (sock, jid, components, { buttons = [], contextInfo, messageId, additionalNodes = [], image, headerImage, thumbnail, photo, headerTitle, ...options } = {}) => {
    if (!sock) {
        throw new TypeError('sendA2UI requires a socket as the first argument')
    }
    if (!jid) {
        throw new TypeError('sendA2UI requires a target jid')
    }
    if (!Array.isArray(buttons)) {
        throw new TypeError('sendA2UI buttons must be an array of native flow buttons')
    }

    let imageSource = headerImage || image || thumbnail || photo;
    if (!imageSource && Array.isArray(components)) {
        const imgComp = components.find(c => c?.component === 'Image' && c?.url);
        if (imgComp) imageSource = imgComp.url;
    }

    let preparedImageMessage = null;
    if (imageSource) {
        if (typeof imageSource === 'object' && imageSource.imageMessage) {
            preparedImageMessage = imageSource.imageMessage;
        } else if (typeof imageSource === 'object' && imageSource.directPath && imageSource.mediaKey) {
            preparedImageMessage = imageSource;
        } else {
            try {
                let imgBuffer = null;
                if (Buffer.isBuffer(imageSource)) {
                    imgBuffer = imageSource;
                } else if (typeof imageSource === 'string' && (imageSource.startsWith('http://') || imageSource.startsWith('https://'))) {
                    try {
                        const res = await fetch(imageSource);
                        if (res.ok) imgBuffer = Buffer.from(await res.arrayBuffer());
                    } catch (_) {}
                }
                if (imgBuffer && imgBuffer.length) {
                    const media = await prepareWAMessageMedia$2(
                        { image: imgBuffer },
                        { upload: sock.waUploadToServer }
                    );
                    preparedImageMessage = media?.imageMessage || null;
                } else if (typeof imageSource === 'string' && (imageSource.startsWith('http://') || imageSource.startsWith('https://'))) {
                    const media = await prepareWAMessageMedia$2(
                        { image: { url: imageSource } },
                        { upload: sock.waUploadToServer }
                    );
                    preparedImageMessage = media?.imageMessage || null;
                }
            } catch (err) {
                sock.logger?.warn?.('[sendA2UI prepareImage error] ' + err?.message);
            }
        }
    }

    const header = preparedImageMessage ?
        {
            hasMediaAttachment: true,
            imageMessage: preparedImageMessage,
            ...(headerTitle ? { title: headerTitle } : {})
        } :
        (headerTitle ? { hasMediaAttachment: false, title: headerTitle } : undefined);

    const widget = a2uiWidget(components, options);

    const msg = generateWAMessageFromContent$3(
        jid,
        wrapViewOnce(trimEmpty$1({
            header,
            nativeFlowMessage: {
                buttons: formatNativeFlowButtons(buttons),
                messageParamsJson: JSON.stringify({}),
                messageVersion: 1
            },
            bloksWidget: widget,
            contextInfo
        })),
        { messageId, ...options }
    );

    const finalNodes = additionalNodes && additionalNodes.length > 0
        ? additionalNodes
        : buildDefaultBizNodes$1('mixed');

    await sock.relayMessage(msg.key.remoteJid, msg.message, {
        messageId: msg.key.id,
        additionalNodes: finalNodes,
        ...options
    });

    return msg
};

const sendBloksWidget = async (sock, jid, { type, data, uuid, fallback = '', body, contextInfo, messageId, additionalNodes = [], ...options } = {}) => {
    if (!sock) {
        throw new TypeError('sendBloksWidget requires a socket as the first argument')
    }
    if (!jid) {
        throw new TypeError('sendBloksWidget requires a target jid')
    }

    const widget = bloksWidget({ type, data, uuid, fallback });
    const text = body === undefined ? widget.fallback : String(body);

    const msg = generateWAMessageFromContent$3(
        jid,
        wrapViewOnce({
            bloksWidget: widget,
            ...(text ? { body: { text } } : {}),
            ...(contextInfo ? { contextInfo } : {})
        }),
        { messageId, ...options }
    );

    const finalNodes = additionalNodes && additionalNodes.length > 0
        ? additionalNodes
        : buildDefaultBizNodes$1('mixed');

    await sock.relayMessage(msg.key.remoteJid, msg.message, {
        messageId: msg.key.id,
        additionalNodes: finalNodes,
        ...options
    });

    return msg
};

const decodeBloksWidget = (msg) => {
    const message = msg?.message ?? msg;
    const interactive =
        message?.interactiveMessage ??
        message?.viewOnceMessage?.message?.interactiveMessage ??
        message?.viewOnceMessageV2?.message?.interactiveMessage;

    const widget = interactive?.bloksWidget;
    if (!widget) {
        return null
    }

    let params = null;
    try {
        params = widget.data ? JSON.parse(widget.data) : null;
    }
    catch {
        params = null;
    }

    return {
        type: widget.type ?? '',
        uuid: widget.uuid ?? '',
        fallback: widget.fallback ?? '',
        data: widget.data ?? '',
        params
    }
};

const collectTypenames = (root, { limit = 20000 } = {}) => {
    const found = new Set();
    const stack = [root];
    let seen = 0;

    while (stack.length && seen < limit) {
        const node = stack.pop();
        seen++;
        if (Array.isArray(node)) {
            for (const entry of node) {
                if (entry && typeof entry === 'object') {
                    stack.push(entry);
                }
            }
            continue
        }
        if (!node || typeof node !== 'object') {
            continue
        }
        if (typeof node.__typename === 'string' && node.__typename) {
            found.add(node.__typename);
        }
        for (const value of Object.values(node)) {
            if (value && typeof value === 'object') {
                stack.push(value);
            }
        }
    }

    return [...found].sort()
};

const decodeAIRich = (msg) => {
    const message = msg?.message ?? msg;
    const rich =
        message?.botForwardedMessage?.message?.richResponseMessage ??
        message?.botForwardedMessage?.richResponseMessage ??
        message?.richResponseMessage;

    if (!rich) {
        return null
    }

    let unified = null;
    const data = rich.unifiedResponse?.data;
    if (data) {
        try {
            unified = JSON.parse(Buffer.from(data, 'base64').toString('utf-8'));
        }
        catch {
            unified = null;
        }
    }

    const sections = Array.isArray(unified?.sections) ? unified.sections : [];
    const footerSections = Array.isArray(unified?.footer_sections) ? unified.footer_sections : [];
    const embeddedScreens = Array.isArray(unified?.embedded_screens) ? unified.embedded_screens : [];

    const readPrimitives = (section) => {
        const view = section?.view_model;
        if (Array.isArray(view?.primitives)) return view.primitives
        if (view?.primitive) return [view.primitive]
        return []
    };

    return {
        responseId: unified?.response_id,
        layouts: sections.map(section => String(section?.view_model?.__typename ?? '').replace(/^GenAI(.*)LayoutViewModel$/, '$1')),
        typenames: [...new Set(sections.flatMap(section => readPrimitives(section).map(primitive => primitive?.__typename).filter(Boolean)))],
        footerTypenames: [...new Set(footerSections.flatMap(section => readPrimitives(section).map(primitive => primitive?.__typename).filter(Boolean)))],
        allTypenames: collectTypenames(unified),
        sections,
        footerSections,
        embeddedScreens,
        embeddedTabs: embeddedScreens.flatMap(readEmbeddedTabs),
        embeddedSections: embeddedScreens.flatMap(readEmbeddedSections),
        submessages: rich.submessages ?? [],
        unified
    }
};

const A2UI_TEXT_KEYS = Object.freeze(['text', 'label', 'title']);

const readPrimitiveText = (primitive) => {
    if (!primitive || typeof primitive !== 'object') {
        return ''
    }
    if (typeof primitive.text === 'string') {
        return primitive.text
    }
    if (typeof primitive.title === 'string') {
        return primitive.title
    }
    return ''
};

const readA2UIText = (components) => components
    .filter(component => component?.component === 'Text' || component?.component === 'Heading')
    .map(component => A2UI_TEXT_KEYS.map(key => component[key]).find(value => typeof value === 'string') ?? '')
    .filter(Boolean);

const readRichMessage = (msg) => {
    const raw = msg?.message ?? msg;
    if (!raw || typeof raw !== 'object') {
        return null
    }

    const content = extractMessageContent(raw) ?? raw;
    const rich = decodeAIRich(raw);
    const widget = decodeBloksWidget(raw);
    const interactive =
        content?.interactiveMessage ??
        raw?.interactiveMessage ??
        raw?.viewOnceMessage?.message?.interactiveMessage ??
        raw?.viewOnceMessageV2?.message?.interactiveMessage;

    if (!rich && !widget && !interactive) {
        return null
    }

    const buttons = (interactive?.nativeFlowMessage?.buttons ?? []).map(button => {
        let params = null;
        try {
            params = button?.buttonParamsJson ? JSON.parse(button.buttonParamsJson) : null;
        }
        catch {
            params = null;
        }
        return { name: button?.name ?? '', params }
    });

    const a2uiComponents = widget?.type === BLOKS_A2UI_TYPE && Array.isArray(widget.params?.createSurface?.components)
        ? widget.params.createSurface.components
        : [];

    const sectionPrimitives = sections => sections.flatMap(section => {
        const view = section?.view_model;
        if (Array.isArray(view?.primitives)) return view.primitives
        return view?.primitive ? [view.primitive] : []
    });

    const primitives = sectionPrimitives(rich?.sections ?? []);
    const embeddedPrimitives = sectionPrimitives(rich?.embeddedSections ?? []);

    const lines = [
        ...primitives.map(readPrimitiveText),
        ...readA2UIText(a2uiComponents),
        interactive?.body?.text ?? '',
        interactive?.footer?.text ?? ''
    ].filter(Boolean);

    const kind = a2uiComponents.length ? 'a2ui' : widget ? 'bloks' : rich ? 'airich' : 'interactive';

    return trimEmpty$1({
        kind,
        text: lines.join('\n'),
        title: raw?.messageContextInfo?.botMetadata?.messageDisclaimerText || interactive?.header?.title || '',
        buttons,
        html: [...primitives, ...embeddedPrimitives].filter(p => typeof p?.payload === 'string').map(p => p.payload),
        typenames: rich?.typenames ?? [],
        sections: rich?.sections ?? [],
        footerSections: rich?.footerSections ?? [],
        embeddedScreens: rich?.embeddedScreens ?? [],
        embeddedTabs: rich?.embeddedTabs ?? [],
        submessages: rich?.submessages ?? [],
        responseId: rich?.responseId,
        a2ui: a2uiComponents.length
            ? {
                surfaceId: widget.params.createSurface.surfaceId,
                catalogId: widget.params.createSurface.catalogId,
                version: widget.params.version,
                components: a2uiComponents
            }
            : undefined,
        bloks: widget ? { type: widget.type, uuid: widget.uuid, fallback: widget.fallback, params: widget.params } : undefined
    })
};

var Extras = Object.freeze({
    __proto__: null,
    A2UI_BASIC_CATALOG: A2UI_BASIC_CATALOG,
    A2UI_ROOT_ID: A2UI_ROOT_ID,
    A2UI_VERSION: A2UI_VERSION,
    AIRichMessage: AIRichMessage,
    AI_RICH_HTML_PRIMITIVE: AI_RICH_HTML_PRIMITIVE,
    AI_RICH_HTML_PRIMITIVE_CLASS: AI_RICH_HTML_PRIMITIVE_CLASS,
    AI_RICH_INLINE_ENTITIES: AI_RICH_INLINE_ENTITIES,
    AI_RICH_ITEMS: AI_RICH_ITEMS,
    AI_RICH_LAYOUTS: AI_RICH_LAYOUTS,
    AI_RICH_NESTED_UNIFIED_RESPONSE_TYPENAME: AI_RICH_NESTED_UNIFIED_RESPONSE_TYPENAME,
    AI_RICH_NODES: AI_RICH_NODES,
    AI_RICH_PRIMITIVES: AI_RICH_PRIMITIVES,
    AI_RICH_PRIMITIVES_WEB_RENDERED: AI_RICH_PRIMITIVES_WEB_RENDERED,
    AI_RICH_PRIMITIVES_WITHOUT_SCHEMA: AI_RICH_PRIMITIVES_WITHOUT_SCHEMA,
    AI_RICH_PRIMITIVE_INTERFACE: AI_RICH_PRIMITIVE_INTERFACE,
    AI_RICH_RESPONSE_KEYS: AI_RICH_RESPONSE_KEYS,
    AI_RICH_SECTION_TYPENAME: AI_RICH_SECTION_TYPENAME,
    AI_RICH_SUBMESSAGE_CONTENT_ITEMS: AI_RICH_SUBMESSAGE_CONTENT_ITEMS,
    AI_RICH_SUBMESSAGE_FACTORIES: AI_RICH_SUBMESSAGE_FACTORIES,
    AI_RICH_SUBMESSAGE_INLINE_IMAGE: AI_RICH_SUBMESSAGE_INLINE_IMAGE,
    AI_RICH_SUBMESSAGE_KINDS: AI_RICH_SUBMESSAGE_KINDS,
    AI_RICH_SUBMESSAGE_TABLE: AI_RICH_SUBMESSAGE_TABLE,
    AI_RICH_SUBMESSAGE_TEXT: AI_RICH_SUBMESSAGE_TEXT,
    AI_RICH_UNIFIED_RESPONSE_TYPENAME: AI_RICH_UNIFIED_RESPONSE_TYPENAME,
    AI_RICH_UNIFIED_RESPONSE_TYPENAME_APP: AI_RICH_UNIFIED_RESPONSE_TYPENAME_APP,
    AddonActionType: AddonActionType,
    BLOKS_A2UI_REPLY_ACTION: BLOKS_A2UI_REPLY_ACTION,
    BLOKS_A2UI_SUPPORTED_ELEMENTS: BLOKS_A2UI_SUPPORTED_ELEMENTS,
    BLOKS_A2UI_TYPE: BLOKS_A2UI_TYPE,
    DividerType: DividerType,
    EMBEDDED_SCREEN_CONTEXTUAL_TYPENAME: EMBEDDED_SCREEN_CONTEXTUAL_TYPENAME,
    EMBEDDED_SCREEN_PRESENTATION: EMBEDDED_SCREEN_PRESENTATION,
    EMBEDDED_SCREEN_SINGLE_TYPENAME: EMBEDDED_SCREEN_SINGLE_TYPENAME,
    EMBEDDED_SCREEN_TABBED_TYPENAME: EMBEDDED_SCREEN_TABBED_TYPENAME,
    EMBEDDED_SCREEN_TAB_TYPENAME: EMBEDDED_SCREEN_TAB_TYPENAME,
    EMBEDDED_SCREEN_TYPENAME: EMBEDDED_SCREEN_TYPENAME,
    FooterActionType: FooterActionType,
    HTML_APP_BRIDGE: HTML_APP_BRIDGE,
    HTML_MIME_TYPE: HTML_MIME_TYPE,
    ImagineStatus: ImagineStatus,
    ImagineType: ImagineType,
    SourceProvider: SourceProvider,
    TaskStatus: TaskStatus,
    ThinkingIcon: ThinkingIcon,
    a2uiAction: a2uiAction,
    a2uiButton: a2uiButton,
    a2uiCard: a2uiCard,
    a2uiCheckBox: a2uiCheckBox,
    a2uiChip: a2uiChip,
    a2uiColumn: a2uiColumn,
    a2uiDivider: a2uiDivider,
    a2uiHeading: a2uiHeading,
    a2uiIcon: a2uiIcon,
    a2uiImage: a2uiImage,
    a2uiList: a2uiList,
    a2uiModal: a2uiModal,
    a2uiMultipleChoice: a2uiMultipleChoice,
    a2uiRow: a2uiRow,
    a2uiSpacer: a2uiSpacer,
    a2uiSurface: a2uiSurface,
    a2uiTabs: a2uiTabs,
    a2uiText: a2uiText,
    a2uiTextField: a2uiTextField,
    a2uiWidget: a2uiWidget,
    aiRichContentItems: aiRichContentItems,
    aiRichInlineImage: aiRichInlineImage,
    aiRichSubmessage: aiRichSubmessage,
    aiRichTable: aiRichTable,
    aiRichText: aiRichText,
    autoHeight: autoHeight,
    bloksSection: bloksSection,
    bloksWidget: bloksWidget,
    botMediaMetadata: botMediaMetadata,
    botSourcesMetadata: botSourcesMetadata,
    buildDefaultBizNodes: buildDefaultBizNodes$1,
    collectTypenames: collectTypenames,
    dataUri: dataUri,
    decodeAIRich: decodeAIRich,
    decodeBloksWidget: decodeBloksWidget,
    dividerSection: dividerSection,
    embeddedScreen: embeddedScreen,
    embeddedTab: embeddedTab,
    embeddedTabbedContent: embeddedTabbedContent,
    fileLinkSection: fileLinkSection,
    fileSection: fileSection,
    footerActionSection: footerActionSection,
    formatNativeFlowButtons: formatNativeFlowButtons,
    getAIRichClass: getAIRichClass,
    htmlMedia: htmlMedia,
    htmlSection: htmlSection,
    imageSection: imageSection,
    latexSection: latexSection,
    lockHeight: lockHeight,
    prepareFileArtifact: prepareFileArtifact,
    progressSection: progressSection,
    readEmbeddedSections: readEmbeddedSections,
    readEmbeddedTabs: readEmbeddedTabs,
    readRichMessage: readRichMessage,
    scrollControls: scrollControls,
    sendA2UI: sendA2UI,
    sendAIRichMessage: sendAIRichMessage,
    sendBloksWidget: sendBloksWidget,
    sendHtmlApp: sendHtmlApp,
    sendHtmlArtifact: sendHtmlArtifact,
    sendHtmlDocument: sendHtmlDocument,
    setAIRichClass: setAIRichClass,
    spacerSection: spacerSection,
    taskSection: taskSection,
    thinkingSection: thinkingSection,
    wrapViewOnce: wrapViewOnce
});


const { generateWAMessageFromContent: generateWAMessageFromContent$2, prepareWAMessageMedia: prepareWAMessageMedia$1 } = baileys;

class A2UI {
    constructor({
        catalogId = "https://a2ui.org/specification/v0_9/catalogs/basic/catalog.json",
        version = "v0.9"
    } = {}) {
        this._version = version;
        this._catalogId = catalogId;
        this._components = new Map();
        this._counter = 0;
        this._rootChildren = [];
        this._headerImageUrl = null;
    }

    #nextId(prefix) {
        return `${prefix}_${(this._counter++).toString(36)}`;
    }

    #reg(id, component, extra = {}) {
        id ??= this.#nextId(component.toLowerCase());
        if (this._components.has(id)) throw new Error(`Component id "${id}" already used`);
        this._components.set(id, {
            id,
            component,
            ...extra
        });
        return id;
    }

    setImage(urlOrBuffer) {
        this._headerImageUrl = urlOrBuffer;
        return this;
    }

    addText(text, options = {}) {
        return this.text(text, options);
    }

    addImage(url, options = {}) {
        return this.image(url, options);
    }

    addCard(childId, options = {}) {
        return this.card(childId, options);
    }

    addButton(childId, options = {}) {
        return this.button(childId, options);
    }

    text(text, {
        id,
        variant = "body"
    } = {}) {
        return this.#reg(id, "Text", {
            text,
            variant
        });
    }

    image(url, {
        id,
        variant = "header",
        fit = "cover"
    } = {}) {
        this._headerImageUrl = url;
        return this.#reg(id, "Image", {
            url,
            ...(variant ? {
                variant
            } : {}),
            fit
        });
    }

    video(url, {
        id
    } = {}) {
        return this.#reg(id, "Video", {
            url
        });
    }

    checkbox(label, {
        id,
        value = false
    } = {}) {
        return this.#reg(id, "CheckBox", {
            label,
            value
        });
    }

    textField(label, {
        id,
        variant = "text"
    } = {}) {
        return this.#reg(id, "TextField", {
            label,
            variant
        });
    }

    button(childId, {
        id,
        variant = "primary",
        action
    } = {}) {
        if (!childId) throw new TypeError("button(childId) requires the id of a child component (e.g. from .text())");
        return this.#reg(id, "Button", {
            child: childId,
            variant,
            ...(action ? {
                action
            } : {})
        });
    }

    card(childId, {
        id
    } = {}) {
        return this.#reg(id, "Card", {
            child: childId
        });
    }

    column(children = [], {
        id,
        justify,
        align
    } = {}) {
        if (!children.length) throw new TypeError("column(children) requires at least one child id");
        return this.#reg(id, "Column", {
            children,
            ...(justify ? {
                justify
            } : {}),
            ...(align ? {
                align
            } : {})
        });
    }

    row(children = [], {
        id
    } = {}) {
        if (!children.length) throw new TypeError("row(children) requires at least one child id");
        return this.#reg(id, "Row", {
            children
        });
    }

    divider({
        id
    } = {}) {
        return this.#reg(id, "Divider", {});
    }

    heading(text, { id, level = 1, variant } = {}) {
        return this.#reg(id, "Heading", { text: String(text), level: Number(level) || 1, ...(variant ? { variant } : {}) });
    }

    addHeading(text, options = {}) {
        return this.heading(text, options);
    }

    spacer({ id, size = 8 } = {}) {
        return this.#reg(id, "Spacer", { size: Number(size) || 0 });
    }

    icon(name, { id, size = 24, color } = {}) {
        return this.#reg(id, "Icon", { name, size: Number(size) || 24, ...(color ? { color } : {}) });
    }

    chip(label, { id, selected = false, value, action } = {}) {
        return this.#reg(id, "Chip", { label, selected: !!selected, value: value ?? id, ...(action ? { action } : {}) });
    }

    list(children = [], { id, axis = "vertical", scrollable = true } = {}) {
        if (!Array.isArray(children)) throw new TypeError("list(children) requires an array of component ids");
        return this.#reg(id, "List", { children, axis, scrollable: !!scrollable });
    }

    multipleChoice(options = [], { id, selected = [], multiple = false, action } = {}) {
        if (!Array.isArray(options) || !options.length) throw new TypeError("multipleChoice requires non-empty options");
        return this.#reg(id, "MultipleChoice", { options, selected, multiple: !!multiple, ...(action ? { action } : {}) });
    }

    tabs(tabs = [], { id, selected } = {}) {
        if (!Array.isArray(tabs) || !tabs.length) throw new TypeError("tabs requires non-empty tabs array");
        return this.#reg(id, "Tabs", { tabs, selected });
    }

    modal(childId, { id, title, dismissible = true } = {}) {
        if (!childId) throw new TypeError("modal(childId) requires child component id");
        return this.#reg(id, "Modal", { child: childId, title, dismissible: !!dismissible });
    }

    choicePicker(label, options, {
        id,
        variant = "mutuallyExclusive",
        value,
        displayStyle = "checkbox",
        filterable = false
    } = {}) {
        if (!Array.isArray(options) || !options.length) {
            throw new TypeError("choicePicker(label, options) requires a non-empty options array of {label, value}");
        }
        return this.#reg(id, "ChoicePicker", {
            label,
            variant,
            ...(value !== undefined ? {
                value
            } : {}),
            options,
            displayStyle,
            filterable,
        });
    }

    root(children) {
        if (!Array.isArray(children) || !children.length) {
            throw new TypeError("root(children) requires a non-empty array of top-level component ids");
        }
        this._rootChildren = children;
        return this;
    }

    listCard({
        title,
        items,
        fallbackText,
        uuid = crypto$1.randomUUID()
    } = {}) {
        if (!title) throw new TypeError("listCard requires a title");
        if (!Array.isArray(items) || !items.length) {
            throw new TypeError("listCard requires a non-empty items array");
        }
        this._listCardPayload = {
            uuid,
            data: JSON.stringify({
                type: "list_card",
                title,
                fallback_text: fallbackText ?? "",
                items: items.map((it) => {
                    if (typeof it === "string") return { title: it, action: "" };
                    if (!it?.title) throw new TypeError("listCard item must have at least {title}");
                    return {
                        title: it.title,
                        subtitle: it.subtitle ?? "",
                        action: it.action ?? "",
                    };
                }),
            }),
            type: "im_a2ui"
        };
        return this;
    }

    build({
        type = "im_a2ui",
        wrapped = true
    } = {}) {
        if (this._listCardPayload) return this._listCardPayload;
        let rootChildren = this._rootChildren;
        if (!rootChildren || !rootChildren.length) {
            rootChildren = Array.from(this._components.keys());
        }
        if (!rootChildren.length) {
            throw new Error("No components added. Add components before build().");
        }
        const rootComp = {
            id: "root",
            component: "Column",
            children: rootChildren
        };
        const components = [rootComp, ...this._components.values()];
        const uuid = crypto$1.randomUUID();
        const data = {
            version: this._version,
            createSurface: {
                surfaceId: `starcore-widget=${uuid}`,
                catalogId: this._catalogId,
                components
            }
        };
        return {
            uuid,
            data: JSON.stringify(data),
            type
        };
    }

    async send(client, jid, options = {}) {
        return sendA2UIWidget(client, jid, { a2ui: this, ...options });
    }
}

Object.defineProperties(A2UI, {
    text: { get: () => a2uiText, configurable: true, enumerable: true },
    heading: { get: () => a2uiHeading, configurable: true, enumerable: true },
    image: { get: () => a2uiImage, configurable: true, enumerable: true },
    column: { get: () => a2uiColumn, configurable: true, enumerable: true },
    row: { get: () => a2uiRow, configurable: true, enumerable: true },
    card: { get: () => a2uiCard, configurable: true, enumerable: true },
    button: { get: () => a2uiButton, configurable: true, enumerable: true },
    divider: { get: () => a2uiDivider, configurable: true, enumerable: true },
    spacer: { get: () => a2uiSpacer, configurable: true, enumerable: true },
    icon: { get: () => a2uiIcon, configurable: true, enumerable: true },
    checkbox: { get: () => a2uiCheckBox, configurable: true, enumerable: true },
    textField: { get: () => a2uiTextField, configurable: true, enumerable: true },
    chip: { get: () => a2uiChip, configurable: true, enumerable: true },
    list: { get: () => a2uiList, configurable: true, enumerable: true },
    multipleChoice: { get: () => a2uiMultipleChoice, configurable: true, enumerable: true },
    tabs: { get: () => a2uiTabs, configurable: true, enumerable: true },
    modal: { get: () => a2uiModal, configurable: true, enumerable: true },
    action: { get: () => a2uiAction, configurable: true, enumerable: true },
    surface: { get: () => a2uiSurface, configurable: true, enumerable: true },
    widget: { get: () => a2uiWidget, configurable: true, enumerable: true },
    send: { get: () => sendA2UI, configurable: true, enumerable: true }
});

async function sendA2UIWidget(client, jid, {
    a2ui,
    bodyText = "",
    footer = "",
    buttons = [],
    contextInfo = {},
    expiration,
    quoted,
    type = "im_a2ui",
    wrapped = true,
    singleScreen = false,
    bottom_sheet = {},
    limited_time_offer = {},
    headerImage,
    image,
    thumbnail,
    photo,
    headerTitle,
    headerSubtitle,
    additionalNodes = [],
    ...options
} = {}) {
    if (!client) throw new Error("Socket is required");
    if (!(a2ui instanceof A2UI)) throw new TypeError("a2ui must be an A2UI instance");

    let imageSource = headerImage || image || thumbnail || photo;
    if (!imageSource && a2ui) {
        if (a2ui._headerImageUrl) {
            imageSource = a2ui._headerImageUrl;
        } else if (a2ui._components) {
            for (const comp of a2ui._components.values()) {
                if (comp.component === "Image" && comp.url) {
                    imageSource = comp.url;
                    break;
                }
            }
        }
    }

    let preparedImageMessage = null;
    if (imageSource) {
        if (typeof imageSource === "object" && imageSource.imageMessage) {
            preparedImageMessage = imageSource.imageMessage;
        } else if (typeof imageSource === "object" && imageSource.directPath && imageSource.mediaKey) {
            preparedImageMessage = imageSource;
        } else {
            try {
                let imgBuffer = null;
                if (Buffer.isBuffer(imageSource)) {
                    imgBuffer = imageSource;
                } else if (typeof imageSource === "string") {
                    if (imageSource.startsWith("http://") || imageSource.startsWith("https://")) {
                        try {
                            const res = await fetch(imageSource);
                            if (res.ok) {
                                imgBuffer = Buffer.from(await res.arrayBuffer());
                            }
                        } catch (_) {}
                    } else if (imageSource.startsWith("data:image")) {
                        const base64Data = imageSource.split(",")[1] || imageSource;
                        imgBuffer = Buffer.from(base64Data, "base64");
                    } else if (fs.existsSync(imageSource)) {
                        imgBuffer = fs.readFileSync(imageSource);
                    }
                } else if (imageSource.image && Buffer.isBuffer(imageSource.image)) {
                    imgBuffer = imageSource.image;
                } else if (imageSource.url) {
                    try {
                        const res = await fetch(imageSource.url);
                        if (res.ok) {
                            imgBuffer = Buffer.from(await res.arrayBuffer());
                        }
                    } catch (_) {}
                }

                if (imgBuffer && imgBuffer.length) {
                    const media = await prepareWAMessageMedia$1(
                        { image: imgBuffer },
                        { upload: client.waUploadToServer }
                    );
                    preparedImageMessage = media?.imageMessage || null;
                } else if (typeof imageSource === "string" && (imageSource.startsWith("http://") || imageSource.startsWith("https://"))) {
                    const media = await prepareWAMessageMedia$1(
                        { image: { url: imageSource } },
                        { upload: client.waUploadToServer }
                    );
                    preparedImageMessage = media?.imageMessage || null;
                }
            } catch (err) {
                console.warn("[sendA2UIWidget prepareImage error]", err?.message || err);
            }
        }
    }

    const header = preparedImageMessage ?
        {
            hasMediaAttachment: true,
            imageMessage: preparedImageMessage,
            ...(headerTitle ? { title: headerTitle } : {}),
            ...(headerSubtitle ? { subtitle: headerSubtitle } : {})
        } :
        (headerTitle ?
            {
                hasMediaAttachment: false,
                title: headerTitle,
                ...(headerSubtitle ? { subtitle: headerSubtitle } : {})
            } :
            (footer !== undefined ? {
                hasMediaAttachment: false
            } : undefined)
        );

    const params = {};
    const validButtons = (buttons || []).filter(b => b && Object.keys(b).length > 0 && b.name !== '');
    const nativeFlowMessage = {
        buttons: formatNativeFlowButtons(validButtons),
        messageParamsJson: "{}",
        messageVersion: 1
    };

    if (typeof bottom_sheet === "object" && bottom_sheet?.name) {
        params.bottom_sheet = {
            in_thread_buttons_limit: 1,
            divider_indices: [1, 2],
            list_title: bottom_sheet.name,
            button_title: bottom_sheet.name
        };
    }
    if (typeof limited_time_offer === "object" && limited_time_offer?.time) {
        params.limited_time_offer = {
            text: limited_time_offer.text || "",
            url: '',
            copy_code: '',
            expiration_time: Date.now() + limited_time_offer.time
        };
    }
    nativeFlowMessage.messageParamsJson = JSON.stringify(params);

    const interactiveMessage = singleScreen ?
        {
            ...(header ? { header } : {}),
            nativeFlowMessage,
            bloksWidget: a2ui.build({
                type,
                wrapped
            }),
            ...(expiration || Object.keys(contextInfo).length ? {
                contextInfo: {
                    ...(expiration ? {
                        expiration
                    } : {}),
                    ...contextInfo
                }
            } : {})
        } :
        {
            ...(header ? { header } : {}),
            ...(bodyText !== undefined && bodyText !== "" ? {
                body: {
                    text: bodyText
                }
            } : {}),
            ...(footer !== undefined && footer !== "" ? {
                footer: {
                    text: footer
                }
            } : {}),
            nativeFlowMessage,
            bloksWidget: a2ui.build({
                type,
                wrapped
            }),
            ...(expiration || Object.keys(contextInfo).length ? {
                contextInfo: {
                    ...(expiration ? {
                        expiration
                    } : {}),
                    ...contextInfo
                }
            } : {})
        };

    const msg = generateWAMessageFromContent$2(
        jid,
        wrapViewOnce(interactiveMessage),
        { quoted }
    );

    const finalAdditionalNodes = additionalNodes && additionalNodes.length > 0
        ? additionalNodes
        : [{
            tag: "biz",
            attrs: {},
            content: [{
                tag: "interactive",
                attrs: {
                    type: "native_flow",
                    v: "1"
                },
                content: [{
                    tag: "native_flow",
                    attrs: {
                        v: "9",
                        name: "mixed"
                    }
                }]
            }]
        }];

    await client.relayMessage(msg.key.remoteJid, msg.message, {
        messageId: msg.key.id,
        additionalNodes: finalAdditionalNodes,
        ...options
    });
    return msg;
}

const { generateWAMessageFromContent: generateWAMessageFromContent$1 } = baileys;

const MapQueryStatus = Object.freeze({ FETCHING: 'FETCHING', FETCHED: 'FETCHED', FAILED: 'FAILED' });
const MapItemMarkerType = Object.freeze({ PIN: 'PIN', RADIUS: 'RADIUS' });
const PlaceDetailsItemType = Object.freeze({ PLACE: 'PLACE', MARKETPLACE_LISTING: 'MARKETPLACE_LISTING' });
const PlaceOpeningStatus = Object.freeze({ OPEN: 'OPEN', CLOSED: 'CLOSED' });
const PlacePriceLevel = Object.freeze({ CHEAP: 'CHEAP', MODERATE: 'MODERATE', EXPENSIVE: 'EXPENSIVE', SPLURGE: 'SPLURGE' });

const ClippyArtifactType = Object.freeze({ MINI_APP: 'MINI_APP', STATIC_HTML: 'STATIC_HTML' });

const SportsLeague = Object.freeze({ NFL: 'NFL', EURO: 'EURO', WORLD_CUP: 'WORLD_CUP' });
const SportsGameStatus = Object.freeze({ SCHEDULED: 'SCHEDULED', LIVE: 'LIVE', FINAL: 'FINAL' });
const SportsSeasonType = Object.freeze({ PRESEASON: 'PRESEASON', REGULAR: 'REGULAR', POSTSEASON: 'POSTSEASON' });

const CompactEntityType = Object.freeze({
    PERSON: 'PERSON',
    PAGE: 'PAGE',
    GROUP: 'GROUP',
    INSTAGRAM_ACCOUNT: 'INSTAGRAM_ACCOUNT',
    CALENDAR_EVENT: 'CALENDAR_EVENT'
});
const CompactEntityActionType = Object.freeze({
    FOLLOW: 'FOLLOW',
    UNFOLLOW: 'UNFOLLOW',
    JOIN: 'JOIN',
    LEAVE: 'LEAVE',
    MESSAGE: 'MESSAGE',
    VIEW_DETAILS: 'VIEW_DETAILS'
});

const ActionListRowType = Object.freeze({ ACTION: 'ACTION', NAVIGATION: 'NAVIGATION' });

const SocialEntityItemType = Object.freeze({
    FB_PROFILE: 'FB_PROFILE',
    FB_PAGE: 'FB_PAGE',
    FB_GROUP: 'FB_GROUP',
    IG_PROFILE: 'IG_PROFILE',
    THREADS_PROFILE: 'THREADS_PROFILE'
});

const SourceApp = Object.freeze({ FACEBOOK: 'FACEBOOK', INSTAGRAM: 'INSTAGRAM', THREADS: 'THREADS' });
const PostType = Object.freeze({ PAGE_POST: 'PAGE_POST', GROUP_POST: 'GROUP_POST' });
const PostOrientation = Object.freeze({ PORTRAIT: 'PORTRAIT', LANDSCAPE: 'LANDSCAPE' });
const ProductSourceType = Object.freeze({ CATALOG: 'CATALOG', MARKETPLACE: 'MARKETPLACE' });

const SearchPlannerStepStatus = Object.freeze({
    PLANNED: 'PLANNED',
    IN_PROGRESS: 'IN_PROGRESS',
    COMPLETED: 'COMPLETED',
    STOPPED: 'STOPPED'
});
const OrchestratorSearchEngine = Object.freeze({
    BING: 'BING',
    BRAVE: 'BRAVE',
    GOOGLE: 'GOOGLE',
    HELP_CENTER: 'HELP_CENTER',
    IN_HOUSE: 'IN_HOUSE',
    KSS: 'KSS',
    MASE: 'MASE'
});

const ProfessionalConsentStatus = Object.freeze({ ALLOWED: 'ALLOWED', NEEDS_CONSENT: 'NEEDS_CONSENT' });

const AccountLinkingIntegration = Object.freeze({
    APPLE_HEALTH: 'APPLE_HEALTH',
    GMAIL: 'GMAIL',
    GOOGLE_CALENDAR: 'GOOGLE_CALENDAR',
    GOOGLE_CONTACTS: 'GOOGLE_CONTACTS',
    GOOGLE_DRIVE: 'GOOGLE_DRIVE',
    GOOGLE_HEALTH_CONNECT: 'GOOGLE_HEALTH_CONNECT',
    OUTLOOK_CALENDAR: 'OUTLOOK_CALENDAR',
    OUTLOOK_CONTACTS: 'OUTLOOK_CONTACTS',
    OUTLOOK_MAIL: 'OUTLOOK_MAIL'
});
const AccountLinkingStatus = Object.freeze({ INITIATED: 'INITIATED', LINKED: 'LINKED', UNLINKED: 'UNLINKED' });

const CalendarEventOperation = Object.freeze({ CREATE: 'CREATE', UPDATE: 'UPDATE', DELETE: 'DELETE' });
const CalendarEventState = Object.freeze({ PENDING: 'PENDING', CONFIRMED: 'CONFIRMED', CANCELLED: 'CANCELLED' });
const WidgetCtaKind = Object.freeze({ CONFIRM: 'CONFIRM', CANCEL: 'CANCEL', OTHER: 'OTHER' });
const WidgetCtaState = Object.freeze({ PENDING: 'PENDING', CONFIRMED: 'CONFIRMED', CANCELLED: 'CANCELLED' });

const MultipleResponseLayoutType = Object.freeze({ IN_THREAD: 'IN_THREAD', BOTTOM_SHEET: 'BOTTOM_SHEET' });

const ThreadSurfingEntityType = Object.freeze({
    CELEBRITY: 'CELEBRITY',
    INFO_TERM: 'INFO_TERM',
    MOVIE: 'MOVIE',
    RESTAURANT: 'RESTAURANT',
    SPORTS_TEAM: 'SPORTS_TEAM',
    TV_SHOWS: 'TV_SHOWS'
});
const ThreadSurfingActionType = Object.freeze({ AI_LOOKUP: 'AI_LOOKUP', CONTEXTUAL_MENU: 'CONTEXTUAL_MENU' });

const MediaShape = Object.freeze({ CIRCLE: 'CIRCLE', SQUARE: 'SQUARE', VERTICAL: 'VERTICAL' });
const MediaHorizontalAlignment = Object.freeze({ START: 'START', END: 'END' });
const MediaVerticalAlignment = Object.freeze({ TOP: 'TOP', CENTER: 'CENTER' });
const AddonActionAlignment = Object.freeze({ START: 'START', END: 'END' });
const ImageAssetQueryStatus = Object.freeze({ FETCHING: 'FETCHING', FETCHED: 'FETCHED', FAILED: 'FAILED' });

const CodeBlockType = Object.freeze({
    DEFAULT: 'DEFAULT',
    COMMENT: 'COMMENT',
    KEYWORD: 'KEYWORD',
    METHOD: 'METHOD',
    NUMBER: 'NUMBER',
    STR: 'STR'
});

const FollowUpSuggestionCategory = Object.freeze({
    ADD: 'ADD',
    ANIMATE: 'ANIMATE',
    FRAME: 'FRAME',
    LIGHT: 'LIGHT',
    OTHER: 'OTHER',
    RETOUCH: 'RETOUCH',
    SCENE: 'SCENE',
    STYLE: 'STYLE'
});

const InformTreatmentRenderingType = Object.freeze({
    GEOBLOCK: 'GEOBLOCK',
    MEDIA_LABEL: 'MEDIA_LABEL',
    POST_COVER: 'POST_COVER',
    POST_LABEL: 'POST_LABEL',
    WARNING_SCREENS: 'WARNING_SCREENS'
});

const UnifiedResponseSectionType = Object.freeze({ REASONING: 'REASONING', RESPONDING: 'RESPONDING' });
const UnifiedResponseMessageGroupKind = Object.freeze({ COMMENTARY: 'COMMENTARY', PRIMARY_RESPONSE: 'PRIMARY_RESPONSE' });

const trimEmpty = (object) => {
    for (const key of Object.keys(object)) {
        if (object[key] === undefined) {
            delete object[key];
        }
    }
    return object
};

const typed = (typename, fields) => trimEmpty({ ...fields, __typename: typename });

const layoutSection = (name, data, viewModelFields = {}) => {
    const section = AIRich.newLayout(name, data);
    Object.assign(section.view_model, trimEmpty({ ...viewModelFields }));
    return section
};

const url = (value, fallback) => (value === undefined ? undefined : { url: value, url_fallback: fallback ?? value });

const customSection = (typename, fields = {}, { layout = 'Single' } = {}) => {
    if (typeof typename !== 'string' || !typename) {
        throw new TypeError('customSection needs a __typename, that is the only thing the client dispatches on')
    }
    return AIRich.newLayout(layout, typed(typename, fields))
};

const placeItem = ({
    id,
    name,
    description,
    imageUrl,
    itemType = PlaceDetailsItemType.PLACE,
    categoryId,
    categoryName,
    priceLevel,
    openingStatus,
    openingHours,
    rating,
    latitude,
    longitude,
    streetAddress,
    street,
    locality,
    region,
    country,
    postalCode,
    timezone,
    marketplace
} = {}) => typed('GenAIPlaceDetailsItem', {
    id: id === undefined ? undefined : String(id),
    name,
    description,
    image_url: imageUrl,
    item_type: itemType,
    category: categoryId === undefined && categoryName === undefined
        ? undefined
        : typed('GenAIPlaceDetailsItemCategory', { category_id: categoryId, display_name: categoryName }),
    price_level: priceLevel,
    opening_status: openingStatus,
    opening_hours: openingHours?.map(hours => typed('GenAIPlaceDetailsItemOpeningHours', {
        day: hours.day,
        time: hours.time,
        open: hours.open === undefined ? undefined : typed('GenAIPlaceDetailsItemOpeningHoursTime', { time: hours.open }),
        close: hours.close === undefined ? undefined : typed('GenAIPlaceDetailsItemOpeningHoursTime', { time: hours.close })
    })),
    rating: rating === undefined ? undefined : typed('GenAIPlaceDetailsItemRating', { avg_rating: Number(rating) }),
    address: trimEmpty({
        latitude,
        longitude,
        street_address: streetAddress,
        street,
        locality,
        region,
        country,
        postal_code: postalCode,
        timezone
    }),
    marketplace_metadata: marketplace === undefined
        ? undefined
        : typed('GenAIMarketplaceMetadata', {
            price: marketplace.price,
            sale_price: marketplace.salePrice,
            is_unavailable: marketplace.unavailable
        })
});

const mapSection = ({ items = [], motivation, staticMapUrl, staticMapDarkUrl, queryStatus = MapQueryStatus.FETCHED } = {}) =>
    AIRich.newLayout('Single', typed('GenAIMapPrimitive', {
        map_query_status: queryStatus,
        static_map: staticMapUrl === undefined
            ? undefined
            : typed('GenAIMapItemStaticMap', { default_url: staticMapUrl, dark_theme_url: staticMapDarkUrl ?? staticMapUrl }),
        items,
        motivation
    }));

const locationPermissionSection = (placeholder = '') =>
    AIRich.newLayout('Single', typed('GenAILocationPermissionPrimitive', { placeholder }));

const timestampPlaceholderSection = (placeholder = '') =>
    AIRich.newLayout('Single', typed('GenAITimestampPlaceholderPrimitive', { placeholder }));

const sportsTeam = (team = {}) => typed('GenAISportsTeam', {
    name: team.name,
    abbreviation: team.abbreviation,
    country_code: team.countryCode,
    icon: team.icon === undefined ? undefined : typed('GenAISportsTeamIcon', { image: url(team.icon, team.iconFallback) })
});

const sportsRecord = (record) => (record === undefined
    ? undefined
    : typed('GenAISportsTeamRecord', { wins: record.wins, losses: record.losses, ties: record.ties }));

const sportsSection = ({
    gameId,
    league = SportsLeague.NFL,
    status = SportsGameStatus.SCHEDULED,
    statusDetail,
    startTime,
    venue,
    group,
    groupName,
    homeTeam,
    awayTeam,
    homeScore,
    awayScore,
    homeRecord,
    awayRecord,
    seasonType,
    week,
    contentTypename = 'GenAIAmericanFootballGameContent'
} = {}) => {
    if (!gameId) {
        throw new TypeError('sportsSection requires gameId, the widget is keyed on it')
    }
    return AIRich.newLayout('Single', typed('GenAISportsWidgetPrimitive', {
        game_id: String(gameId),
        league,
        status,
        status_detail: statusDetail,
        start_time_utc_seconds: startTime === undefined ? undefined : Number(startTime),
        venue: venue === undefined
            ? undefined
            : typed('GenAISportsVenue', { name: venue.name, city: venue.city, state: venue.state, country: venue.country }),
        group: group === undefined && groupName === undefined
            ? undefined
            : typed('GenAISportsGroup', { group_name: groupName ?? group }),
        content: typed(contentTypename, {
            home_team: homeTeam === undefined ? undefined : sportsTeam(homeTeam),
            away_team: awayTeam === undefined ? undefined : sportsTeam(awayTeam),
            home_score: homeScore,
            away_score: awayScore,
            home_record: sportsRecord(homeRecord),
            away_record: sportsRecord(awayRecord),
            season_type: seasonType,
            week
        })
    }))
};

const videoSection = ({
    postId,
    title,
    url: reelsUrl,
    thumbnailUrl,
    creator,
    avatarUrl,
    contentHash,
    likes,
    comments,
    shares,
    isVerified,
    sourceApp,
    progressiveUrls = [],
    dashManifests = []
} = {}) => AIRich.newLayout('Single', typed('GenAIVideoPrimitive', {
    post_id: postId === undefined ? undefined : String(postId),
    reels_title: title,
    reels_url: reelsUrl,
    thumbnail_url: thumbnailUrl,
    creator,
    avatar_url: avatarUrl,
    content_hash: contentHash,
    likes_count: likes,
    comments_count: comments,
    shares_count: shares,
    is_verified: isVerified,
    source_app: sourceApp,
    video_delivery_response: typed('GenAIVideoDeliveryResponse', {
        progressive_urls: progressiveUrls.map(value => typed('GenAIProgressiveUrlResponse', { progressive_url: value })),
        dash_manifests: dashManifests.map(value => typed('GenAIDashManifestResponse', { manifest_xml: value }))
    })
}));

const reminderSection = ({
    reminderId,
    title,
    triggerType,
    triggerTime,
    createTime,
    isDeleted,
    thumbnailUrl,
    fullSizeUrl,
    mediaKey
} = {}) => {
    if (!reminderId) {
        throw new TypeError('reminderSection requires reminderId')
    }
    return AIRich.newLayout('Single', typed('GenAIReminderPrimitive', {
        reminder_id: String(reminderId),
        title,
        trigger_type: triggerType,
        trigger_time: triggerTime,
        create_time: createTime,
        is_deleted: isDeleted,
        thumbnail_url: thumbnailUrl,
        full_size_url: fullSizeUrl,
        reminder_media_key: mediaKey
    }))
};

const commentSection = ({
    text,
    url: commentUrl,
    actorName,
    profileImage,
    subtitle,
    likes,
    replies,
    isVerified
} = {}) => AIRich.newLayout('Single', typed('GenAICommentPrimitive', {
    comment_text: text,
    comment_url: commentUrl,
    actor_name: actorName,
    profile_image: profileImage,
    subtitle,
    likes_count: likes,
    replies_count: replies,
    is_verified: isVerified
}));

const compactEntitySection = ({
    title,
    subtitle,
    secondarySubtitle,
    image,
    entityId,
    entityUrl,
    entityType = CompactEntityType.PERSON,
    actionType,
    isVerified
} = {}) => AIRich.newLayout('Single', typed('GenAICompactEntityPrimitive', {
    title,
    subtitle,
    secondary_subtitle: secondarySubtitle,
    image,
    entity_id: entityId === undefined ? undefined : String(entityId),
    entity_url: entityUrl,
    entity_type: entityType,
    action_type: actionType,
    is_verified: isVerified
}));

const actionListRow = ({ title, subtitle, action, icon, url: rowUrl, rowType = ActionListRowType.ACTION } = {}) =>
    typed('GenAIActionListRow', {
        title,
        subtitle,
        action,
        icon,
        url: rowUrl,
        row_type: rowType
    });

const actionListSection = (rows = []) =>
    AIRich.newLayout('Single', typed('GenAIActionListPrimitive', { rows }));

const plannerFields = ({ sources = [], steps = [], queryUrl, queryFavicon, searchEngine, facepileFavicons = [], responseId } = {}) => ({
    response_id: responseId,
    sources,
    steps,
    query_url: queryUrl,
    query_favicon: queryFavicon,
    search_engine: searchEngine,
    facepile_favicons: facepileFavicons
});

const plannerStep = ({ title, instruction, status = SearchPlannerStepStatus.PLANNED } = {}) =>
    typed('GenAISearchPlannerStep', {
        title,
        status,
        instruction: instruction === undefined
            ? undefined
            : typed('GenAISearchPlannerInstruction', { text: instruction })
    });

const searchPlannerSection = (options = {}) =>
    AIRich.newLayout('Single', typed('GenAISearchPlannerStepsPrimitive', plannerFields(options)));

const searchResultV2Section = (options = {}) =>
    AIRich.newLayout('Single', typed('GenAISearchResultV2Primitive', plannerFields(options)));

const plannerSnippetSection = ({ header, currentStep, totalSteps, status = SearchPlannerStepStatus.IN_PROGRESS } = {}) =>
    AIRich.newLayout('Single', typed('GenAISearchPlannerStepSnippetPrimitive', {
        header,
        current_step: currentStep,
        total_steps: totalSteps,
        status
    }));

const chainOfThoughtSection = ({ header, subtitle, plannerState, imageArtifacts, text } = {}) =>
    AIRich.newLayout('Single', typed('GenAIChainOfThoughtStepPrimitive', {
        header,
        subtitle,
        planner_state: plannerState,
        image_artifacts: imageArtifacts,
        markdown_text: text === undefined ? undefined : typed('GenAIChainOfThoughtStepMarkdownText', { text })
    }));

const searchAdSection = ({ storyId, actorName, actorImageUrl, imageUrl, message } = {}) =>
    AIRich.newLayout('Single', typed('GenAISearchAdPrimitive', {
        story_id: storyId === undefined ? undefined : String(storyId),
        actor_name: actorName,
        actor_image_url: actorImageUrl,
        image_url: imageUrl,
        message
    }));

const transparencySignal = ({ id, signalType, value, memory } = {}) =>
    typed('GenAIP13nUiSignalValue', {
        id: id === undefined ? undefined : String(id),
        signal_type: signalType,
        value,
        memory
    });

const transparencySection = ({ annotation, signals = [], responseId } = {}) =>
    AIRich.newLayout('Single', typed('GenAIP13NTransparencyPrimitive', {
        annotation,
        signals: typed('GenAIP13nUiSignals', { signals }),
        response_id: responseId
    }));

const professionalConsentSection = ({
    title,
    body,
    status = ProfessionalConsentStatus.NEEDS_CONSENT,
    providerLabel,
    providerIconUrl,
    ctaLabel,
    allowedLabel,
    allowedCtaLabel,
    allowedProviderLabel,
    allowedDescription,
    description,
    primaryLabel,
    secondaryLabel,
    subtitle,
    originalPrompt,
    learnMoreLabel,
    learnMoreUrl
} = {}) => AIRich.newLayout('Single', typed('GenAIProfessionalConsentPrimitive', {
    title,
    body,
    subtitle,
    description,
    status,
    provider_label: providerLabel,
    provider_icon_url: providerIconUrl,
    cta_label: ctaLabel,
    allowed_label: allowedLabel,
    allowed_cta_label: allowedCtaLabel,
    allowed_provider_label: allowedProviderLabel,
    allowed_description: allowedDescription,
    primary_label: primaryLabel,
    secondary_label: secondaryLabel,
    original_prompt: originalPrompt,
    learn_more_label: learnMoreLabel,
    learn_more_url: learnMoreUrl
}));

const accountLinkingApp = ({ label, integrationFbid, integrationSlug, iconUrl } = {}) =>
    typed('GenAI3PAccountLinkingBottomsheetAppItem', {
        label,
        integration_fbid: integrationFbid === undefined ? undefined : String(integrationFbid),
        integration_slug: integrationSlug,
        icon_url: iconUrl
    });

const accountLinkingSection = ({
    title,
    subtitle,
    imageUrl,
    ctaLabel,
    ctaUrl,
    originalPrompt,
    integrationType = AccountLinkingIntegration.GOOGLE_CALENDAR,
    integrationStatus = AccountLinkingStatus.UNLINKED,
    integrationId,
    apps
} = {}) => AIRich.newLayout('Single', typed('GenAI3PAccountLinkingUpsellPrimitive', {
    title,
    subtitle,
    image_url: imageUrl,
    cta_label: ctaLabel,
    cta_url: ctaUrl,
    original_prompt: originalPrompt,
    integration_type: integrationType,
    integration_status: integrationStatus,
    integration_id: integrationId === undefined ? undefined : String(integrationId),
    bottomsheet: apps === undefined ? undefined : typed('GenAI3PAccountLinkingBottomsheet', { apps })
}));

const calendarEvent = ({
    title,
    startTime,
    endTime,
    location,
    description,
    recurrenceText,
    deeplink,
    attendees = []
} = {}) => typed('GenAI3PExtCalendarEventItem', {
    title,
    start_time: startTime,
    end_time: endTime,
    location,
    description,
    recurrence_text: recurrenceText,
    deeplink,
    attendees: attendees.map(attendee => typed('GenAI3PExtCalendarAttendee', {
        email: attendee.email,
        display_name: attendee.displayName ?? attendee.name
    }))
});

const calendarWidgetSection = ({ title, iconUrls = [], sections = [], ctas = [], toast } = {}) =>
    AIRich.newLayout('Single', typed('GenAI3PExtWidgetPrimitive', {
        header: typed('GenAI3PExtWidgetStandardHeader', { title, leading_items: iconUrls }),
        sections: sections.map(section => typed('GenAI3PExtCalendarDateSection', {
            date: section.date,
            events: typed('GenAI3PExtCalendarEventList', { events: section.events ?? [] })
        })),
        ctas: ctas.map(cta => typed('GenAI3PExtWidgetCTA', {
            label: cta.label,
            kind: cta.kind ?? WidgetCtaKind.CONFIRM,
            state: cta.state ?? WidgetCtaState.PENDING,
            tool_call_id: cta.toolCallId,
            tool_name: cta.toolName,
            analytics_action: cta.analyticsAction
        })),
        toast: toast === undefined ? undefined : typed('GenAI3PExtWidgetToast', { label: toast })
    }));

const chainingSuggestionSection = ({ promptText, title, imageUri, externalConversationId, topic, cardId } = {}) =>
    AIRich.newLayout('Single', typed('GenAIChainingSuggestionPrimitive', {
        prompt_text: promptText,
        title,
        image_uri: imageUri,
        external_conversation_id: externalConversationId,
        topic,
        card_id: cardId
    }));

const mediaItem = ({
    previewUrl,
    fullUrl,
    darkPreviewUrl,
    darkFullUrl,
    source,
    contentHash,
    assetQueryStatus = ImageAssetQueryStatus.FETCHED,
    followUpPills = []
} = {}) => typed('GenAIMediaItem', {
    preview_image: url(previewUrl),
    full_image: url(fullUrl),
    dark_mode_preview_image: url(darkPreviewUrl),
    dark_mode_full_image: url(darkFullUrl),
    source,
    content_hash: contentHash,
    asset_query_status: assetQueryStatus,
    follow_up_pills: followUpPills.map(pill => typed('GenAIFollowUpSuggestionPillPrimitive', {
        prompt_text: typeof pill === 'string' ? pill : pill.promptText,
        category: typeof pill === 'string' ? FollowUpSuggestionCategory.OTHER : pill.category ?? FollowUpSuggestionCategory.OTHER
    }))
});

const mediaGridSection = (items = []) => AIRich.newLayout('Grid', items);

const contextualSourcesSection = (sources = []) =>
    AIRich.newLayout('Single', typed('GenAIContextualSourcesViewModel', {
        contextual_sources: sources.map(source => trimEmpty({
            uri: source.uri ?? source.url,
            display_name: source.displayName ?? source.title,
            favicon_uri: source.favicon
        }))
    }));

const threadSurfingItem = ({ entity, entityType = ThreadSurfingEntityType.INFO_TERM, prompts = [] } = {}) =>
    typed('GenAIThreadSurfingItem', {
        entity,
        entity_type: entityType,
        prompts: prompts.map((prompt, index) => typed('GenAIThreadSurfingPrompt', {
            prompt: typeof prompt === 'string' ? prompt : prompt.prompt,
            prompt_id: typeof prompt === 'string' ? String(index) : String(prompt.promptId ?? index)
        }))
    });

const socialEntityItem = ({ entityId, name, fullName, pictureUrl, entityUrl, entityType, isVerified } = {}) =>
    typed('GenAISocialEntityItem', {
        entity_id: entityId === undefined ? undefined : String(entityId),
        entity_name: name,
        entity_full_name: fullName,
        entity_picture_url: pictureUrl,
        entity_url: entityUrl,
        entity_type: entityType,
        is_verified: isVerified
    });

const placeEntityItem = ({ placeId, name, imageUrl, motivation } = {}) =>
    typed('GenAIPlaceEntityItem', {
        place_id: placeId === undefined ? undefined : String(placeId),
        name,
        image_url: imageUrl,
        motivation
    });

const productEntityItem = ({
    productId,
    title,
    productUrl,
    imageUrl,
    additionalImages = [],
    price,
    salePrice,
    brand,
    sourceType = ProductSourceType.CATALOG,
    isUnavailable,
    adTrackingCode
} = {}) => typed('GenAIProductEntityItem', {
    product_id: productId === undefined ? undefined : String(productId),
    title,
    product_url: productUrl,
    image: url(imageUrl),
    additional_images: additionalImages.map(value => url(value)),
    price,
    sale_price: salePrice,
    brand,
    source_type: sourceType,
    is_unavailable: isUnavailable,
    ad_tracking_code: adTrackingCode
});

const sideBySideSurveyItem = ({
    surveyId,
    threadId,
    botId,
    responseOtid,
    responseTimestampMs,
    simonSessionFbid,
    tessaSessionFbid,
    testArmName
} = {}) => typed('GenAISideBySideSurveyItem', {
    survey_id: surveyId === undefined ? undefined : String(surveyId),
    thread_id: threadId === undefined ? undefined : String(threadId),
    bot_id: botId === undefined ? undefined : String(botId),
    response_otid: responseOtid,
    response_timestamp_ms: responseTimestampMs,
    simon_session_fbid: simonSessionFbid,
    tessa_session_fbid: tessaSessionFbid,
    test_arm_name: testArmName
});

const multipleResponseSection = (responses = [], { layoutType = MultipleResponseLayoutType.IN_THREAD, survey } = {}) =>
    layoutSection('MultipleResponse', responses, { layout_type: layoutType, survey_metadata: survey });

const bloomCardSection = (primitives = []) => AIRich.newLayout('IGSuggestedBloomCard', primitives);

const ADDON_ACTION_UNSUPPORTED_PRIMITIVES = Object.freeze(['GenAIFooterActionPrimitive']);

const addonActionSection = (primitives = [], { actionType, alignment = AddonActionAlignment.END } = {}) => {
    if (!Object.values(AddonActionType).includes(actionType)) {
        throw new TypeError('addonActionSection actionType must be one of ' + Object.values(AddonActionType).join(', '))
    }
    if (!Array.isArray(primitives) || primitives.length === 0) {
        throw new TypeError('addonActionSection needs at least one overlay button primitive; an empty AddonAction overlay force-closes the recipient')
    }
    for (const primitive of primitives) {
        if (primitive && ADDON_ACTION_UNSUPPORTED_PRIMITIVES.includes(primitive.__typename)) {
            throw new TypeError('addonActionSection cannot render ' + primitive.__typename + '; AddonAction is an overlay whose buttons need a label or icon, and this primitive leaves the button empty so the recipient force-closes. Forward a real Meta AI AddonAction with forwardRichResponse instead of synthesizing one')
        }
    }
    return layoutSection('AddonAction', primitives, { addon_action_type: actionType, addon_action_alignment: alignment })
};

const QuotaUpsellMeterUsageType = Object.freeze({ META_AI_THINK_HARD: 'META_AI_THINK_HARD' });

const quotaUpsellButton = ({ label, action, deeplink } = {}) =>
    typed('GenAIMetaSubsQuotaUpsellButton', { label, action, deeplink });

const quotaUpsellSection = ({ title, body, bodyLine1, bodyLine2, meterUsageType, benefitType, buttons = [] } = {}) =>
    AIRich.newLayout('Single', typed('GenAIMetaSubsQuotaUpsellPrimitive', {
        title,
        body,
        body_line1: bodyLine1,
        body_line2: bodyLine2,
        meter_usage_type: meterUsageType,
        benefit_type: benefitType,
        buttons: buttons.length ? buttons : undefined
    }));

const quizQuestion = ({ question, options = [], correctIndices = [], explanation, hints = [] } = {}) =>
    typed('GenAIQuizQuestion', {
        question,
        options: options.length ? options : undefined,
        correct_indices: correctIndices.length ? correctIndices : undefined,
        explanation,
        hints: hints.length ? hints : undefined
    });

const quizSection = ({ title, subject, questions = [] } = {}) =>
    AIRich.newLayout('Single', typed('GenAIQuizPrimitive', {
        title,
        subject,
        questions: questions.map(question => (question && question.__typename ? question : quizQuestion(question)))
    }));

const actionGroupButton = ({ actionId, clientActionId, label, deeplink, deeplinkUrl, androidDeeplinkUrl } = {}) =>
    typed('GenAIActionButton', {
        action_id: actionId,
        client_action_id: clientActionId,
        label,
        deeplink,
        deeplink_url: deeplinkUrl,
        android_deeplink_url: androidDeeplinkUrl
    });

const actionGroupSection = ({ groupId, recommendedActionId, buttons = [] } = {}) =>
    AIRich.newLayout('Single', typed('GenAIActionGroupPrimitive', {
        group_id: groupId,
        recommended_action_id: recommendedActionId,
        buttons: buttons.map(button => (button && button.__typename ? button : actionGroupButton(button)))
    }));

const fusedComparisonCta = ({ label, uri } = {}) =>
    typed('GenAIFusedComparisonCTA', { label, uri });

const fusedComparisonColumn = ({ productId, title, productUrl, merchant, image, price, originalPrice, cta } = {}) =>
    typed('GenAIFusedComparisonColumn', {
        product_id: productId === undefined ? undefined : String(productId),
        title,
        product_url: productUrl,
        merchant,
        image,
        price,
        original_price: originalPrice,
        cta: cta && cta.__typename ? cta : cta ? fusedComparisonCta(cta) : undefined
    });

const fusedComparisonRow = ({ label, cells = [] } = {}) =>
    typed('GenAIFusedComparisonRow', {
        label,
        cells: cells.length ? cells : undefined
    });

const fusedComparisonSection = ({ columns = [], rows = [], labelColumnIndex, pinLabelColumn } = {}) =>
    AIRich.newLayout('Single', typed('GenAIFusedComparisonTablePrimitive', {
        columns: columns.map(column => (column && column.__typename ? column : fusedComparisonColumn(column))),
        rows: rows.map(row => (row && row.__typename ? row : fusedComparisonRow(row))),
        label_column_index: labelColumnIndex,
        pin_label_column: pinLabelColumn
    }));

const toBytes = (value) => {
    if (value === undefined || value === null) {
        return undefined
    }
    if (Buffer.isBuffer(value)) {
        return Buffer.from(value)
    }
    if (value instanceof Uint8Array) {
        return Buffer.from(value)
    }
    return Buffer.from(String(value), 'base64')
};

const richResponseOf = (msg) => {
    const message = msg?.message ?? msg;
    if (!message) {
        return { message: undefined, richResponseMessage: undefined }
    }
    const inner = message.botForwardedMessage?.message ?? message.botForwardedMessage ?? message;
    return { message, richResponseMessage: inner?.richResponseMessage }
};

const readSignedRichResponse = (msg) => {
    const { message, richResponseMessage } = richResponseOf(msg);
    if (!richResponseMessage) {
        return null
    }
    const botMetadata = message.messageContextInfo?.botMetadata;
    const proofs = botMetadata?.verificationMetadata?.proofs ?? [];
    const proof = proofs.find(item => Number(item?.useCase) === BOT_SIGNATURE_USE_CASE_WA_BOT_MSG);
    const data = toBytes(richResponseMessage.unifiedResponse?.data);
    return {
        richResponseMessage,
        botMetadata,
        botJid: richResponseMessage.contextInfo?.forwardedAiBotMessageInfo?.botJid,
        unifiedResponseBytes: data,
        proof,
        hasProof: !!(proof?.signature?.length && proof?.certificateChain?.length && data?.length)
    }
};

const verifyRichResponseSignature = (msg, { at } = {}) => {
    const signed = readSignedRichResponse(msg);
    if (!signed) {
        return { status: 'failed', reason: 'not a rich response' }
    }
    return verifyBotSignature({
        botJid: signed.botJid,
        unifiedResponseBytes: signed.unifiedResponseBytes,
        proof: signed.proof,
        at
    })
};

const forwardRichResponse = async (sock, jid, msg, { quoted, contextInfo, messageId, additionalNodes = [], forwardWrapper = true, ...options } = {}) => {
    const signed = readSignedRichResponse(msg);
    if (!signed) {
        throw new TypeError('forwardRichResponse needs a message carrying a richResponseMessage')
    }
    const { richResponseMessage, botMetadata } = signed;
    const relayed = {
        ...structuredClone(richResponseMessage),
        unifiedResponse: signed.unifiedResponseBytes === undefined
            ? richResponseMessage.unifiedResponse
            : { data: signed.unifiedResponseBytes },
        contextInfo: {
            ...structuredClone(richResponseMessage.contextInfo ?? {}),
            ...(contextInfo ?? {}),
            ...(quoted
                ? {
                    stanzaId: quoted.key?.id ?? quoted.id,
                    participant: quoted.key?.participant ?? quoted.participant ?? quoted.key?.remoteJid,
                    quotedMessage: quoted.message ?? quoted
                }
                : {})
        }
    };
    const content = {
        ...(botMetadata ? { messageContextInfo: structuredClone(msg?.message?.messageContextInfo ?? msg?.messageContextInfo ?? {}) } : {}),
        ...AIRich.wrapRichResponse(relayed, forwardWrapper)
    };
    const built = generateWAMessageFromContent$1(jid, content, { messageId, ...options });
    await sock.relayMessage(jid, built.message, { messageId: built.key.id, additionalNodes });
    return built
};

var MetaAI = Object.freeze({
    __proto__: null,
    AccountLinkingIntegration: AccountLinkingIntegration,
    AccountLinkingStatus: AccountLinkingStatus,
    ActionListRowType: ActionListRowType,
    AddonActionAlignment: AddonActionAlignment,
    CalendarEventOperation: CalendarEventOperation,
    CalendarEventState: CalendarEventState,
    ClippyArtifactType: ClippyArtifactType,
    CodeBlockType: CodeBlockType,
    CompactEntityActionType: CompactEntityActionType,
    CompactEntityType: CompactEntityType,
    FollowUpSuggestionCategory: FollowUpSuggestionCategory,
    ImageAssetQueryStatus: ImageAssetQueryStatus,
    InformTreatmentRenderingType: InformTreatmentRenderingType,
    MapItemMarkerType: MapItemMarkerType,
    MapQueryStatus: MapQueryStatus,
    MediaHorizontalAlignment: MediaHorizontalAlignment,
    MediaShape: MediaShape,
    MediaVerticalAlignment: MediaVerticalAlignment,
    MultipleResponseLayoutType: MultipleResponseLayoutType,
    OrchestratorSearchEngine: OrchestratorSearchEngine,
    PlaceDetailsItemType: PlaceDetailsItemType,
    PlaceOpeningStatus: PlaceOpeningStatus,
    PlacePriceLevel: PlacePriceLevel,
    PostOrientation: PostOrientation,
    PostType: PostType,
    ProductSourceType: ProductSourceType,
    ProfessionalConsentStatus: ProfessionalConsentStatus,
    QuotaUpsellMeterUsageType: QuotaUpsellMeterUsageType,
    SearchPlannerStepStatus: SearchPlannerStepStatus,
    SocialEntityItemType: SocialEntityItemType,
    SourceApp: SourceApp,
    SportsGameStatus: SportsGameStatus,
    SportsLeague: SportsLeague,
    SportsSeasonType: SportsSeasonType,
    ThreadSurfingActionType: ThreadSurfingActionType,
    ThreadSurfingEntityType: ThreadSurfingEntityType,
    UnifiedResponseMessageGroupKind: UnifiedResponseMessageGroupKind,
    UnifiedResponseSectionType: UnifiedResponseSectionType,
    WidgetCtaKind: WidgetCtaKind,
    WidgetCtaState: WidgetCtaState,
    accountLinkingApp: accountLinkingApp,
    accountLinkingSection: accountLinkingSection,
    actionGroupButton: actionGroupButton,
    actionGroupSection: actionGroupSection,
    actionListRow: actionListRow,
    actionListSection: actionListSection,
    addonActionSection: addonActionSection,
    bloomCardSection: bloomCardSection,
    calendarEvent: calendarEvent,
    calendarWidgetSection: calendarWidgetSection,
    chainOfThoughtSection: chainOfThoughtSection,
    chainingSuggestionSection: chainingSuggestionSection,
    commentSection: commentSection,
    compactEntitySection: compactEntitySection,
    contextualSourcesSection: contextualSourcesSection,
    customSection: customSection,
    forwardRichResponse: forwardRichResponse,
    fusedComparisonColumn: fusedComparisonColumn,
    fusedComparisonCta: fusedComparisonCta,
    fusedComparisonRow: fusedComparisonRow,
    fusedComparisonSection: fusedComparisonSection,
    locationPermissionSection: locationPermissionSection,
    mapSection: mapSection,
    mediaGridSection: mediaGridSection,
    mediaItem: mediaItem,
    multipleResponseSection: multipleResponseSection,
    placeEntityItem: placeEntityItem,
    placeItem: placeItem,
    plannerSnippetSection: plannerSnippetSection,
    plannerStep: plannerStep,
    productEntityItem: productEntityItem,
    professionalConsentSection: professionalConsentSection,
    quizQuestion: quizQuestion,
    quizSection: quizSection,
    quotaUpsellButton: quotaUpsellButton,
    quotaUpsellSection: quotaUpsellSection,
    readSignedRichResponse: readSignedRichResponse,
    reminderSection: reminderSection,
    searchAdSection: searchAdSection,
    searchPlannerSection: searchPlannerSection,
    searchResultV2Section: searchResultV2Section,
    sideBySideSurveyItem: sideBySideSurveyItem,
    socialEntityItem: socialEntityItem,
    sportsSection: sportsSection,
    threadSurfingItem: threadSurfingItem,
    timestampPlaceholderSection: timestampPlaceholderSection,
    transparencySection: transparencySection,
    transparencySignal: transparencySignal,
    verifyRichResponseSignature: verifyRichResponseSignature,
    videoSection: videoSection
});

const VERSION = '5.0.0';
const { generateWAMessageFromContent, prepareWAMessageMedia, generateMessageIDV2 } = baileys;
const requireModule = node_module.createRequire((typeof document === 'undefined' ? require('u' + 'rl').pathToFileURL(__filename).href : (_documentCurrentScript && _documentCurrentScript.tagName.toUpperCase() === 'SCRIPT' && _documentCurrentScript.src || new URL('index.cjs', document.baseURI).href)));

function buildDefaultBizNodes(name = 'mixed') {
	return [
		{
			tag: 'biz',
			attrs: {
				actual_actors: '2',
				host_storage: '2',
				privacy_mode_ts: `${(Date.now() / 1_000) | 0}`,
			},
			content: [
				{
					tag: 'interactive',
					attrs: { type: 'native_flow', v: '1' },
					content: [
						{
							tag: 'native_flow',
							attrs: { v: '9', name: name || 'mixed' },
						},
					],
				},
				{
					tag: 'quality_control',
					attrs: {
						decision_id: crypto.randomBytes(20).toString('hex'),
						source_type: 'third_party',
					},
					content: [
						{
							tag: 'decision_source',
							attrs: { value: 'df' },
						},
					],
				},
			],
		},
	];
}

function extractIE(text, { extract = true, hyperlink = true, citation = true, latex = true, deeplink = true } = {}) {
	if (!extract) {
		return {
			text,
			ie: [],
			inline_entities: [],
		};
	}

	const createIE = (type, ie) => {
		if (type == 'hyperlink') {
			return {
				key: ie.key,
				metadata: {
					display_name: ie.text,
					is_trusted: ie.is_trusted,
					url: ie.url,
					__typename: 'GenAIInlineLinkItem',
				},
			};
		}

		if (type == 'deeplink') {
			return {
				key: ie.key,
				metadata: {
					deeplink_url: ie.url,
					text: ie.text,
					__typename: 'GenAIDeeplinkItem',
				},
			};
		}

		if (type == 'citation') {
			return {
				key: ie.key,
				metadata: {
					reference_id: ie.reference_id,
					reference_url: ie.url,
					reference_title: ie.url,
					reference_display_name: ie.url,
					sources: [],
					__typename: 'GenAISearchCitationItem',
				},
			};
		}

		if (type == 'latex') {
			return {
				key: ie.key,
				metadata: {
					latex_expression: ie.text,
					latex_image: {
						url: ie.url,
						width: Number(ie.width) || 100,
						height: Number(ie.height) || 100,
					},
					font_height: Number(ie.font_height) || 83.333333333333,
					padding: Number(ie.padding) || 15,
					__typename: 'GenAILatexItem',
				},
			};
		}
	};

	let ie = [];
	let inline_entities = [];
	let result = '';
	let last = 0;
	let citation_index = 1;
	let hyperlink_index = 0;
	let latex_index = 0;
	let deeplink_index = 0;
	let stack = [];

	for (let i = 0; i < text.length; i++) {
		if (text[i] == '[' && text[i - 1] != '\\') {
			stack.push(i);
		} else if (text[i] == ']' && (text[i + 1] == '(' || text[i + 1] == '<')) {
			let start = stack.pop();

			if (start == null) continue;

			let open = text[i + 1];
			let close = open == '(' ? ')' : '>';
			let type = open == '(' ? 'link' : 'latex';
			let end = i + 2;
			let depth = 1;

			while (end < text.length && depth) {
				if (text[end] == open && text[end - 1] != '\\') depth++;
				else if (text[end] == close && text[end - 1] != '\\') depth--;
				end++;
			}

			if (depth) continue;

			let raw = text.slice(start + 1, i).trim();
			let url = text.slice(i + 2, end - 1).trim();

			let key;
			let tag;
			let data;

			if (type == 'latex') {
				if (!latex) continue;

				let [txt = '', width = null, height = null, font_height = null, padding = null] = raw.split('|');

				key = `\u004E\u0049\u0058\u0045\u004C_LATEX_${latex_index++}`;
				tag = `{{${key}}}${txt || 'image'}{{/${key}}}`;

				data = {
					type: 'latex',
					ie: {
						key,
						text: txt,
						url,
						width,
						height,
						font_height,
						padding,
					},
				};
			} else if (raw) {
				const isDeeplink = url.startsWith('>');

				if (isDeeplink) {
					url = url.slice(1);
				}

				if (isDeeplink ? !deeplink : !hyperlink) continue;

				if (isDeeplink) {
					key = `\u004E\u0049\u0058\u0045\u004C_DEEPLINK_${deeplink_index++}`;
					tag = `{{${key}}}${url}{{/${key}}}`;

					data = {
						type: 'deeplink',
						ie: {
							key,
							text: raw,
							url,
						},
					};
				} else {
					const trusted = !url.startsWith('!');

					if (!trusted) {
						url = url.slice(1);
					}

					key = `\u004E\u0049\u0058\u0045\u004C_HYPERLINK_${hyperlink_index++}`;
					tag = `{{${key}}}${url}{{/${key}}}`;

					data = {
						type: 'hyperlink',
						ie: {
							key,
							text: raw,
							url,
							is_trusted: trusted,
						},
					};
				}
			} else {
				if (!citation) continue;

				key = `\u004E\u0049\u0058\u0045\u004C_CITATION_${citation_index - 1}`;
				tag = `{{${key}}}${url}{{/${key}}}`;

				data = {
					type: 'citation',
					ie: {
						reference_id: citation_index++,
						key,
						text: '',
						url,
					},
				};
			}

			result += text.slice(last, start) + tag;
			last = end;

			ie.push(data);

			const entity = createIE(data.type, data.ie);

			if (entity) {
				inline_entities.push(entity);
			}

			i = end - 1;
		}
	}

	result += text.slice(last);

	return {
		text: result,
		ie,
		inline_entities,
	};
}

async function waitAllPromises(input) {
	const isPromise = (v) => v && typeof v.then === 'function';
	const isObject = (v) => v && typeof v === 'object';

	const deep = async (v) => {
		if (isPromise(v)) return deep(await v);
		if (Array.isArray(v)) return Promise.all(v.map(deep));
		if (isObject(v)) {
			const entries = await Promise.all(Object.entries(v).map(async ([k, val]) => [k, await deep(val)]));
			return Object.fromEntries(entries);
		}
		return v;
	};

	return deep(await input);
}

class AIRichError extends Error {
	constructor(message, code, meta = {}) {
		super(message);
		this.name = 'AIRichError';
		this.code = code;
		Object.assign(this, meta);
	}
}

class ItemNotFoundError extends AIRichError {
	constructor(id, availableIds = []) {
		super(`Item id "${id}" not found${availableIds.length ? ` (available: ${availableIds.join(', ')})` : ' (no items have an id yet)'}`, 'ITEM_NOT_FOUND', { id, availableIds });
		this.name = 'ItemNotFoundError';
	}
}

class DuplicateIdError extends AIRichError {
	constructor(id) {
		super(`Item id "${id}" already exists`, 'DUPLICATE_ID', { id });
		this.name = 'DuplicateIdError';
	}
}

class InvalidTargetError extends AIRichError {
	constructor(message, meta = {}) {
		super(message, 'INVALID_TARGET', meta);
		this.name = 'InvalidTargetError';
	}
}

class ContentValidationError extends AIRichError {
	constructor(message, meta = {}) {
		super(message, 'CONTENT_VALIDATION', meta);
		this.name = 'ContentValidationError';
	}
}

class Toolkit {
	constructor() {}

	static extractIE(text, { extract = true, hyperlink = true, citation = true, latex = true, deeplink = true } = {}) {
		return extractIE(text, { extract, hyperlink, citation, latex, deeplink });
	}

	static async resize(buffer, x, y, fit = 'cover', format = 'jpeg') {
		if (!Buffer.isBuffer(buffer) || !buffer.length) {
			throw new Error('resize needs image bytes, got ' + (Buffer.isBuffer(buffer) ? 'an empty buffer' : typeof buffer)
				+ ': the source could not be read, check the url or file path');
		}
		try {
			const sharp = await loadSharp();
			const instance = sharp(buffer)
				.resize(x, y, {
					fit,
					position: 'center',
					background: { r: 0, g: 0, b: 0, alpha: 0 },
				});
			if (format === 'png') {
				return await instance.png().toBuffer();
			} else {
				return await instance.jpeg({ quality: 90 }).toBuffer();
			}
		} catch (e) {
			try {
				const jimp = requireModule('jimp');
				const img = await jimp.read(buffer);
				img.cover(x, y);
				return await img.getBufferAsync(format === 'png' ? jimp.MIME_PNG : jimp.MIME_JPEG);
			} catch (_) {
				return buffer;
			}
		}
	}

	static async waitAllPromises(input) {
		return await waitAllPromises(input);
	}

	static async fetchBuffer(url, options = {}, { silent = true } = {}) {
		try {
			if (Buffer.isBuffer(url)) return url;
			if (typeof url === 'string' && !/^(https?|data):/.test(url)) {
				return await promises.readFile(url);
			}
			const defaultHeaders = {
				'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
				'Accept': '*/*',
			};
			const mergedOptions = {
				headers: { ...defaultHeaders, ...(options?.headers || {}) },
				...options,
			};
			let response = await fetch(url, mergedOptions);
			if (!response.ok) {
				try {
					const axios = requireModule('axios');
					const res = await axios.get(url, { responseType: 'arraybuffer', timeout: 15000, headers: defaultHeaders });
					return Buffer.from(res.data);
				} catch (_) {
					throw Error(`HTTP ${response.status}`);
				}
			}
			return Buffer.from(await response.arrayBuffer());
		} catch (error) {
			try {
				if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
					const axios = requireModule('axios');
					const res = await axios.get(url, { responseType: 'arraybuffer', timeout: 15000 });
					return Buffer.from(res.data);
				}
			} catch (_) {}
			if (silent) return Buffer.alloc(0);
			throw error;
		}
	}

	static async toUrl(_client, path, mediaType = 'document') {
		if (!path) throw new Error('Url or buffer needed');

		if (typeof _client?.getMmgUrl === 'function') {
			return _client.getMmgUrl(path, { mediaType });
		}

		const uploadFn = _client?.waUploadToServer;
		if (!uploadFn) {
			if (typeof path === 'string' && /^https?:\/\//i.test(path)) return path;
			return null;
		}

		try {
			const media = await prepareWAMessageMedia(
				{
					[mediaType]: Buffer.isBuffer(path) ? path : { url: path },
				},
				{
					upload: uploadFn,
					jid: '\u0040\u006e\u0065\u0077\u0073\u006c\u0065\u0074\u0074\u0065\u0072',
				}
			);

			const mObj = Object.values(media || {})[0];
			const directPath = mObj?.directPath;
			return mObj?.url || (directPath ? (directPath.startsWith('http') ? directPath : 'https://mmg.whatsapp.net' + directPath) : null);
		} catch (e) {
			if (typeof path === 'string' && /^https?:\/\//i.test(path)) return path;
			return null;
		}
	}

	static async resolveMedia(_client, media, mediaType = 'image', { resolveUrl = false, resolveWAUrl = false, result = 'url', resize = false, width = 300, height = 300 } = {}) {
		const isUrl = (str) => /^https?:\/\/.+/i.test(str);

		const isWAUrl = (str) => /^https?:\/\/[^/]*\.whatsapp\.net\//i.test(str);

		if (Array.isArray(media)) {
			return Promise.all(
				media.map((item) =>
					Toolkit.resolveMedia(_client, item, mediaType, {
						resolveUrl,
						resolveWAUrl,
						result,
						resize,
						width,
						height,
					})
				)
			);
		}

		const originalIsBuffer = Buffer.isBuffer(media);

		if (typeof media === 'string' && isUrl(media)) {
			if (isWAUrl(media)) {
				if (resolveWAUrl) {
					media = await Toolkit.fetchBuffer(media, {}, { silent: true });
				} else if (!resolveUrl) {
					if (result === 'url') return media;

					media = await Toolkit.fetchBuffer(media, {}, { silent: true });
				}
			} else {
				if (!resolveUrl) {
					if (result === 'url') return media;

					media = await Toolkit.fetchBuffer(media, {}, { silent: true });
				} else {
					media = await Toolkit.fetchBuffer(media, {}, { silent: true });
				}
			}
		}

		if (typeof media === 'string' && !isUrl(media)) {
			try {
				const fsSync = requireModule('fs');
				if (fsSync && fsSync.existsSync(media)) {
					media = fsSync.readFileSync(media);
				} else {
					media = Buffer.from(media, 'base64');
				}
			} catch (_) {
				media = Buffer.from(media, 'base64');
			}
		}

		if (!Buffer.isBuffer(media) || !media.length) {
			return;
		}

		if (resize && Buffer.isBuffer(media)) {
			media = await Toolkit.resize(media, width, height);
		}

		if (result === 'buffer') {
			return media;
		}

		if (result === 'base64') {
			return media.toString('base64');
		}

		if (originalIsBuffer) {
			return Toolkit.toUrl(_client, media, mediaType);
		}

		return Toolkit.toUrl(_client, media, mediaType);
	}

	static getMp4Duration(buffer, { silent = true } = {}) {
		try {
			if (!Buffer.isBuffer(buffer) || buffer.length < 8) {
				if (silent) return 0;
				throw new Error('Invalid buffer');
			}

			let offset = 0;

			while (offset < buffer.length - 8) {
				const size = buffer.readUInt32BE(offset);

				if (size < 8 || offset + size > buffer.length) {
					if (silent) return 0;
					throw new Error('Invalid atom size');
				}

				const type = buffer.toString('ascii', offset + 4, offset + 8);

				if (type === 'moov') {
					let moovOffset = offset + 8;
					const moovEnd = offset + size;

					while (moovOffset < moovEnd - 8) {
						const childSize = buffer.readUInt32BE(moovOffset);

						if (childSize < 8 || moovOffset + childSize > moovEnd) {
							if (silent) return 0;
							throw new Error('Invalid child atom size');
						}

						const childType = buffer.toString('ascii', moovOffset + 4, moovOffset + 8);

						if (childType === 'mvhd') {
							const version = buffer.readUInt8(moovOffset + 8);

							if (version === 0) {
								const timescale = buffer.readUInt32BE(moovOffset + 20);
								const duration = buffer.readUInt32BE(moovOffset + 24);

								if (!timescale) {
									if (silent) return 0;
									throw new Error('Invalid timescale');
								}

								return duration / timescale;
							}

							if (version === 1) {
								const timescale = buffer.readUInt32BE(moovOffset + 32);
								const duration = Number(buffer.readBigUInt64BE(moovOffset + 36));

								if (!timescale) {
									if (silent) return 0;
									throw new Error('Invalid timescale');
								}

								return duration / timescale;
							}
						}

						moovOffset += childSize;
					}
				}

				offset += size;
			}

			if (silent) return 0;

			throw new Error('No mvhd found!');
		} catch (err) {
			if (silent) return 0;
			throw err;
		}
	}

	static getMp4Preview(videoBuffer, { time, result = 'buffer', resize = true, width = 300, height = 300, silent = true } = {}) {
		return new Promise((resolve, reject) => {
			const fail = (err) => {
				if (silent) {
					return resolve(result === 'base64' ? '' : Buffer.alloc(0));
				}
				return reject(err);
			};

			try {
				if (!Buffer.isBuffer(videoBuffer) || !videoBuffer.length) {
					return fail(new Error('videoBuffer tidak valid atau kosong'));
				}

				const inputStream = new node_stream.Readable({ read() {} });
				inputStream.push(videoBuffer);
				inputStream.push(null);

				const outputStream = new node_stream.PassThrough();
				const chunks = [];

				outputStream.on('data', (chunk) => chunks.push(chunk));

				outputStream.on('end', async () => {
					try {
						let output = Buffer.concat(chunks);

						if (!output.length) {
							return fail(new Error('Output kosong — cek format atau timestamp video'));
						}

						if (resize) {
							output = await Toolkit.resize(output, width, height);
						}

						return resolve(result === 'base64' ? output.toString('base64') : output);
					} catch (err) {
						return fail(err);
					}
				});

				outputStream.on('error', fail);

				time = time ?? Math.min(Toolkit.getMp4Duration(videoBuffer) * 0.2, 10);

				loadFfmpeg().then((ffmpeg) => {
					ffmpeg(inputStream)
						.outputOptions([`-ss ${time}`, '-vframes 1', '-vcodec png', '-f image2pipe'])
						.on('error', (err) => fail(new Error(`ffmpeg error: ${err.message}`)))
						.pipe(outputStream, { end: true });
				}).catch(fail);
			} catch (err) {
				return fail(err);
			}
		});
	}

	static stringifyEscaped(obj) {
		return JSON.stringify(obj).replace(/[\u007f-\uffff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
	}

	static formatNativeFlowButtons(buttons) {
		return formatNativeFlowButtons(buttons);
	}

	static wrapViewOnce(interactiveMessage, contextInfo = {}, extraPayload = {}) {
		return wrapViewOnce(interactiveMessage, contextInfo, extraPayload);
	}
}

class BaseBuilder {
	constructor() {
		this._title = '';
		this._subtitle = '';
		this._body = '';
		this._footer = '';
		this._contextInfo = {};
		this._extraPayload = {};
	}

	setTitle(title) {
		if (typeof title !== 'string') {
			throw new TypeError('Title must be a string');
		}
		this._title = title;
		return this;
	}

	setSubtitle(subtitle) {
		if (typeof subtitle !== 'string') {
			throw new TypeError('Subtitle must be a string');
		}
		this._subtitle = subtitle;
		return this;
	}

	setBody(body) {
		if (typeof body !== 'string') {
			throw new TypeError('Body must be a string');
		}
		this._body = body;
		return this;
	}

	setFooter(footer) {
		if (typeof footer !== 'string') {
			throw new TypeError('Footer must be a string');
		}
		this._footer = footer;
		return this;
	}

	setContextInfo(obj) {
		if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) {
			throw new TypeError('ContextInfo must be a plain object');
		}

		this._contextInfo = obj;
		return this;
	}

	addPayload(obj) {
		if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) {
			throw new TypeError('Payload must be a plain object');
		}

		Object.assign(this._extraPayload, obj);

		return this;
	}

	text(t) {
		return this.setBody(t);
	}

	title(t) {
		return this.setTitle(t);
	}

	footer(f) {
		return this.setFooter(f);
	}

	subtitle(s) {
		return this.setSubtitle(s);
	}

	image(url, opts = {}) {
		if (this.setImage) return this.setImage(url, opts);
		if (this.setThumbnail) return this.setThumbnail(url);
		if (this.addImage) return this.addImage(url, opts);
		return this;
	}
}

class RowBuilder {
	constructor() {
		this.buttons = [];
	}
	button(displayText, buttonId) {
		this.buttons.push({ buttonId, buttonText: { displayText }, type: 1 });
		return this;
	}
}

class CardBuilder {
	constructor(client) {
		this._card = new Button(client);
		return new Proxy(this, {
			get(target, prop, receiver) {
				if (prop in target) {
					return Reflect.get(target, prop, receiver);
				}
				if (typeof target._card[prop] === 'function') {
					return (...args) => {
						const res = target._card[prop](...args);
						return res === target._card ? target : res;
					};
				}
				return target._card[prop];
			}
		});
	}
	image(url) {
		this._card.setImage(url);
		return this;
	}
	title(t) {
		this._card.setTitle(t);
		return this;
	}
	text(t) {
		this._card.setBody(t);
		return this;
	}
	button(displayText, id) {
		this._card.addReply(displayText, id);
		return this;
	}
	setBody(t) {
		this._card.setBody(t);
		return this;
	}
	setTitle(t) {
		this._card.setTitle(t);
		return this;
	}
	setImage(img) {
		this._card.setImage(img);
		return this;
	}
	setFooter(f) {
		this._card.setFooter(f);
		return this;
	}
	addReply(displayText, id) {
		this._card.addReply(displayText, id);
		return this;
	}
	addButton(displayText, id) {
		this._card.addReply(displayText, id);
		return this;
	}
	addUrl(text, url) {
		this._card.addUrl(text, url);
		return this;
	}
	addCopy(text, code) {
		this._card.addCopy(text, code);
		return this;
	}
	addCall(text, phone) {
		this._card.addCall(text, phone);
		return this;
	}
	toCard() {
		return this._card.toCard();
	}
}

class Button extends BaseBuilder {
	#client;

	constructor(client) {
		super();
		if (!client) {
			throw new Error('Socket is required');
		}
		this.#client = client;

		this._buttons = [];
		this._data;
		this._currentSelectionIndex = -1;
		this._currentSectionIndex = -1;
		this._params = {};
	}

	loadFrom(msg) {
		if (!msg) throw new Error('interactiveMessage needed');
		if (!msg.interactiveMessage) throw new Error('interactiveMessage not found');

		const { interactiveMessage, ...extraPayload } = msg;
		const iM = interactiveMessage;
		const header = iM.header || {};
		const nativeFlow = iM.nativeFlowMessage || {};

		this._title = header.title || '';
		this._subtitle = header.subtitle || '';
		this._body = iM.body?.text || '';
		this._footer = iM.footer?.text || '';
		this._contextInfo = iM.contextInfo || {};
		this._extraPayload = extraPayload;

		this._buttons = Array.isArray(nativeFlow.buttons)
			? nativeFlow.buttons.map((button) => ({
					...button,
					buttonParamsJson: typeof button.buttonParamsJson === 'string' ? button.buttonParamsJson : JSON.stringify(button.buttonParamsJson || {}),
				}))
			: [];

		this._data = header.imageMessage
			? { imageMessage: header.imageMessage }
			: header.videoMessage
				? { videoMessage: header.videoMessage }
				: header.documentMessage
					? { documentMessage: header.documentMessage }
					: header.productMessage
						? { productMessage: header.productMessage }
						: undefined;

		this._params = {};

		if (typeof nativeFlow.messageParamsJson === 'string') {
			try {
				this._params = JSON.parse(nativeFlow.messageParamsJson || '{}');
			} catch {
				this._params = {};
			}
		} else if (nativeFlow.messageParamsJson && typeof nativeFlow.messageParamsJson === 'object') {
			this._params = { ...nativeFlow.messageParamsJson };
		}

		this._currentSelectionIndex = this._buttons.findLastIndex((button) => button.name === 'single_select');

		this._currentSectionIndex = -1;

		if (this._currentSelectionIndex !== -1) {
			try {
				const button = this._buttons[this._currentSelectionIndex];
				const params = JSON.parse(button.buttonParamsJson || '{}');

				if (Array.isArray(params.sections) && params.sections.length) {
					this._currentSectionIndex = params.sections.length - 1;
				}
			} catch {
				this._currentSelectionIndex = -1;
				this._currentSectionIndex = -1;
			}
		}

		return this;
	}

	setImage(path, options = {}) {
		if (!path) throw new Error('Url or buffer needed');
		Buffer.isBuffer(path) ? (this._data = { image: path, ...options }) : (this._data = { image: { url: path }, ...options });
		return this;
	}

	setVideo(path, options = {}) {
		if (!path) throw new Error('Url or buffer needed');
		Buffer.isBuffer(path) ? (this._data = { video: path, ...options }) : (this._data = { video: { url: path }, ...options });
		return this;
	}

	setDocument(path, options = {}) {
		if (!path) throw new Error('Url or buffer needed');
		Buffer.isBuffer(path) ? (this._data = { document: path, ...options }) : (this._data = { document: { url: path }, ...options });
		return this;
	}

	setMedia(obj) {
		if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) {
			throw new TypeError('Media must be a plain object');
		}

		this._data = obj;
		return this;
	}

	clearButtons() {
		this._buttons = [];
		return this;
	}

	setParams(obj) {
		this._params = obj;
		return this;
	}

	addButton(name, params) {
		this._buttons.push({
			name,
			buttonParamsJson: typeof params === 'string' ? params : JSON.stringify(params),
		});

		return this;
	}

	makeRow(header = '', title = '', description = '', id = '') {
		if (this._currentSelectionIndex === -1 || this._currentSectionIndex === -1) {
			throw new Error('You need to create a selection and a section first');
		}
		const buttonParams = JSON.parse(this._buttons[this._currentSelectionIndex].buttonParamsJson);
		buttonParams.sections[this._currentSectionIndex].rows.push({ header, title, description, id });
		this._buttons[this._currentSelectionIndex].buttonParamsJson = JSON.stringify(buttonParams);
		return this;
	}

	makeSection(title = '', highlight_label = '') {
		if (this._currentSelectionIndex === -1) {
			throw new Error('You need to create a selection first');
		}
		const buttonParams = JSON.parse(this._buttons[this._currentSelectionIndex].buttonParamsJson);
		buttonParams.sections.push({ title, highlight_label, rows: [] });
		this._currentSectionIndex = buttonParams.sections.length - 1;
		this._buttons[this._currentSelectionIndex].buttonParamsJson = JSON.stringify(buttonParams);
		return this;
	}

	addSelection(title, options = {}) {
		this._buttons.push({ name: 'single_select', buttonParamsJson: JSON.stringify({ title, sections: [], ...options }) });
		this._currentSelectionIndex = this._buttons.length - 1;
		this._currentSectionIndex = -1;
		return this;
	}

	addReply(display_text = '', id = '', options = {}) {
		this._buttons.push({
			name: 'quick_reply',
			buttonParamsJson: JSON.stringify({
				display_text,
				id,
				...options,
			}),
		});
		return this;
	}

	addCall(display_text = '', id = '', options = {}) {
		this._buttons.push({
			name: 'cta_call',
			buttonParamsJson: JSON.stringify({
				display_text,
				id,
				...options,
			}),
		});
		return this;
	}

	addReminder(display_text = '', id = '', options = {}) {
		this._buttons.push({
			name: 'cta_reminder',
			buttonParamsJson: JSON.stringify({
				display_text,
				id,
				...options,
			}),
		});
		return this;
	}

	addCancelReminder(display_text = '', id = '', options = {}) {
		this._buttons.push({
			name: 'cta_cancel_reminder',
			buttonParamsJson: JSON.stringify({
				display_text,
				id,
				...options,
			}),
		});
		return this;
	}

	addAddress(display_text = '', id = '', options = {}) {
		this._buttons.push({
			name: 'address_message',
			buttonParamsJson: JSON.stringify({
				display_text,
				id,
				...options,
			}),
		});
		return this;
	}

	addLocation(options = {}) {
		this._buttons.push({
			name: 'send_location',
			buttonParamsJson: JSON.stringify(options),
		});
		return this;
	}

	addUrl(display_text = '', url = '', webview_interaction = false, options = {}) {
		this._buttons.push({
			...options,
			name: 'cta_url',
			buttonParamsJson: JSON.stringify({
				display_text,
				url,
				merchant_url: options.merchant_url || url,
				...(webview_interaction ? { webview_interaction } : {}),
				...options,
			}),
		});
		return this;
	}

	addCopy(display_text = '', copy_code = '', options = {}) {
		this._buttons.push({
			name: 'cta_copy',
			buttonParamsJson: JSON.stringify({
				display_text,
				copy_code,
				...options,
			}),
		});
		return this;
	}

	static paramsList = {
		limited_time_offer: {
			text: 'string',
			url: 'string',
			copy_code: 'string',
			expiration_time: 'number',
		},
		bottom_sheet: {
			in_thread_buttons_limit: 'number',
			divider_indices: ['number'],
			list_title: 'string',
			button_title: 'string',
		},
		tap_target_configuration: {
			title: 'string',
			description: 'string',
			canonical_url: 'string',
			domain: 'string',
			buttonIndex: 'number',
		},
	};

	async toCard() {
		let headerMedia = {};
		if (this._data) {
			try {
				headerMedia = await prepareWAMessageMedia(this._data, { upload: this.#client.waUploadToServer }).catch((e) => {
					if (String(e).includes('Invalid media type')) return this._data;
					return {};
				});
			} catch (_) {}
		}

		const hasBody = this._body && String(this._body).trim().length > 0;
		const bodyText = hasBody ? this._body : (this._title || this._subtitle || ' ');
		const headerTitle = hasBody ? (this._title || '') : '';
		return {
			body: {
				text: bodyText,
			},
			...(this._footer ? { footer: { text: this._footer } } : {}),
			header: {
				...(headerTitle ? { title: headerTitle } : {}),
				...(this._subtitle ? { subtitle: this._subtitle } : {}),
				hasMediaAttachment: !!this._data && Object.keys(headerMedia || {}).length > 0,
				...(headerMedia || {}),
			},
			nativeFlowMessage: {
				messageParamsJson: JSON.stringify(this._params || {}),
				buttons: Toolkit.formatNativeFlowButtons(this._buttons),
				messageVersion: 1,
			},
		};
	}

	async build(jid, { messageId, ...options } = {}) {
		const message = await this.toCard();

		return generateWAMessageFromContent(
			jid,
			{
				...(this._extraPayload || {}),
				messageContextInfo: {
					deviceListMetadata: {},
					deviceListMetadataVersion: 2,
					messageSecret: crypto.randomBytes(32),
					...(this._extraPayload?.messageContextInfo || {}),
				},
				interactiveMessage: {
					...message,
					contextInfo: this._contextInfo || {},
				},
			},
			{ messageId: messageId || generateMessageIDV2(), ...options }
		);
	}

	async send(jid, { messageId, additionalNodes = [], ...options } = {}) {
		const msg = await this.build(jid, { messageId, ...options });

		const finalAdditionalNodes = additionalNodes && additionalNodes.length > 0
			? additionalNodes
			: buildDefaultBizNodes();

		await this.#client.relayMessage(msg.key?.remoteJid || jid, msg.message, {
			messageId: msg.key?.id,
			additionalNodes: finalAdditionalNodes,
			...options,
		});
		return msg;
	}

	button(displayText, id) {
		return this.addReply(displayText, id);
	}
}

class ButtonV2 extends BaseBuilder {
	#client;

	constructor(client) {
		super();
		if (!client) {
			throw new Error('Socket is required');
		}

		this.#client = client;
		this._image;
		this._data;
		this._buttons = [];
	}

	loadFrom(msg) {
		if (!msg) throw new Error('buttonsMessage needed');
		if (!msg.buttonsMessage) throw new Error('buttonsMessage not found');

		const { buttonsMessage, ...extraPayload } = msg;
		const bM = buttonsMessage;
		const location = bM.locationMessage || {};

		this._title = location.name || '';
		this._subtitle = location.address || '';
		this._body = bM.contentText || '';
		this._footer = bM.footerText || '';
		this._contextInfo = bM.contextInfo || {};
		this._extraPayload = extraPayload;

		this._buttons = Array.isArray(bM.buttons)
			? bM.buttons.map((button) => ({
					...button,
					...(button.nativeFlowInfo
						? {
								nativeFlowInfo: {
									...button.nativeFlowInfo,
									paramsJson: typeof button.nativeFlowInfo.paramsJson === 'string' ? button.nativeFlowInfo.paramsJson : JSON.stringify(button.nativeFlowInfo.paramsJson || {}),
								},
							}
						: {}),
				}))
			: [];

		this._image = location.jpegThumbnail || undefined;

		if (!this._image && bM.locationMessage) {
			this._image = undefined;
		}

		if (!bM.locationMessage && bM.headerType === 6) {
			this._image = undefined;
		}

		this._data = Object.keys(bM).reduce((data, key) => {
			if (!['contentText', 'footerText', 'contextInfo', 'buttons', 'headerType', 'locationMessage', 'viewOnce'].includes(key)) {
				data[key] = bM[key];
			}
			return data;
		}, {});

		if (!Object.keys(this._data).length) {
			this._data = undefined;
		}

		return this;
	}

	addButton(displayText = '', buttonId = crypto__namespace.randomUUID()) {
		this._buttons.push({
			buttonId,
			buttonText: { displayText },
			type: 1,
		});
		return this;
	}

	addRawButton(obj) {
		if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) {
			throw new TypeError('Buttons must be a plain object');
		}

		this._buttons.push(obj);
		return this;
	}

	setRawThumbnail(thumbnail) {
		if (!thumbnail) throw new Error('Thumbnail needed');
		this._image = { base64: thumbnail, is_raw: true };
		return this;
	}

	setThumbnail(path) {
		if (!path) {
			this._image = undefined;
			return this;
		}
		this._image = path;
		return this;
	}

	setMedia(obj) {
		if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) {
			throw new TypeError('Media must be a plain object');
		}

		this._data = obj;
		return this;
	}

	async build(jid, { messageId, ...options } = {}) {
		const _thumbnail = this._image?.is_raw
			? this._image.base64
			: this._image
				? await Toolkit.resize(Buffer.isBuffer(this._image) ? this._image : await Toolkit.fetchBuffer(this._image, {}, { silent: true }), 300, 300)
				: null;
		const msg = generateWAMessageFromContent(
			jid,
			{
				...this._extraPayload,
				buttonsMessage: {
					contentText: this._body,
					footerText: this._footer,
					...(this._data
						? this._data
						: {
								headerType: 6,
								locationMessage: {
									degreesLatitude: 0,
									degreesLongitude: 0,
									name: this._title,
									address: this._subtitle,
									jpegThumbnail: _thumbnail,
								},
							}),
					viewOnce: true,
					contextInfo: this._contextInfo,
					buttons: [...this._buttons],
				},
			},
			{ messageId: messageId || generateMessageIDV2(), ...options }
		);
		return msg;
	}

	async send(jid, { messageId, additionalNodes = [], ...options } = {}) {
		if (this._buttons.length < 1) throw new Error('ButtonV2 requires at least one button');
		const msg = await this.build(jid, { messageId, ...options });

		await this.#client.relayMessage(msg.key.remoteJid, msg.message, {
			messageId: msg.key.id,
			additionalNodes: [
				{
					tag: 'biz',
					attrs: {},
					content: [
						{
							tag: 'interactive',
							attrs: { type: 'native_flow', v: '1' },
							content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }],
						},
					],
				},
				...additionalNodes,
			],
			...options,
		});
		return msg;
	}

	button(displayText, id) {
		return this.addButton(displayText, id);
	}

	row(cb) {
		const r = new RowBuilder();
		cb(r);
		r.buttons.forEach((b) => this._buttons.push(b));
		return this;
	}
}

class Carousel extends BaseBuilder {
	#client;

	constructor(client) {
		super();
		if (!client) {
			throw new Error('Socket is required');
		}

		this.#client = client;
		this._cards = [];
		this._carouselCardType = 1;
	}

	get cards() {
		return this._cards;
	}

	setCardType(type = 1) {
		this._carouselCardType = (type && type !== 0) ? type : 1;
		return this;
	}

	loadFrom(msg) {
		if (!msg) throw new Error('interactiveMessage needed');
		const unwrapped = msg.viewOnceMessage?.message || msg.viewOnceMessageV2?.message || msg.viewOnceMessageV2Extension?.message || msg;
		if (!unwrapped.interactiveMessage) throw new Error('interactiveMessage not found');

		const { interactiveMessage, ...extraPayload } = unwrapped;
		const iM = interactiveMessage;
		const carousel = iM.carouselMessage || {};

		this._body = iM.body?.text || '';
		this._footer = iM.footer?.text || '';
		this._contextInfo = iM.contextInfo || {};
		this._extraPayload = extraPayload;
		this._carouselCardType = (carousel.carouselCardType && carousel.carouselCardType !== 0) ? carousel.carouselCardType : 1;

		this._cards = Array.isArray(carousel.cards)
			? carousel.cards.map((card) => ({
					...card,
					header: {
						...(card.header || {}),
						hasMediaAttachment: !!card.header?.hasMediaAttachment,
						...(card.header?.imageMessage ? { imageMessage: card.header.imageMessage } : {}),
						...(card.header?.videoMessage ? { videoMessage: card.header.videoMessage } : {}),
					},
					body: {
						text: card.body?.text || '',
					},
					footer: {
						text: card.footer?.text || '',
					},
					nativeFlowMessage: {
						...(card.nativeFlowMessage || {}),
						buttons: Array.isArray(card.nativeFlowMessage?.buttons)
							? card.nativeFlowMessage.buttons.map((button) => ({
									...button,
									buttonParamsJson: typeof button.buttonParamsJson === 'string' ? button.buttonParamsJson : JSON.stringify(button.buttonParamsJson || {}),
								}))
							: [],
						messageParamsJson:
							typeof card.nativeFlowMessage?.messageParamsJson === 'string' ? card.nativeFlowMessage.messageParamsJson : JSON.stringify(card.nativeFlowMessage?.messageParamsJson || {}),
						messageVersion: card.nativeFlowMessage?.messageVersion ?? 1,
					},
				}))
			: [];

		return this;
	}

	addCard(card) {
		const cards = Array.isArray(card) ? card : [card];
		for (const c of cards) {
			if (c && !c.header) {
				c.header = { hasMediaAttachment: false };
			}
		}
		this._cards.push(...cards);
		return this;
	}

	async build(jid, { messageId, ...options } = {}) {
		if (this._cardBuilders && this._cardBuilders.length > 0) {
			const resolvedCards = await Promise.all(this._cardBuilders.map(cb => cb.toCard ? cb.toCard() : cb._card.toCard()));
			this._cards.push(...resolvedCards);
			this._cardBuilders = [];
		}

		const normalizedCards = await Promise.all(this._cards.map(async (c) => {
			const header = { ...(c.header || {}) };
			if (header.imageMessage?.url && !header.imageMessage.mediaKey && !header.imageMessage.directPath && this.#client?.waUploadToServer) {
				try {
					const prep = await prepareWAMessageMedia({ image: { url: header.imageMessage.url } }, { upload: this.#client.waUploadToServer });
					if (prep?.imageMessage) header.imageMessage = { ...header.imageMessage, ...prep.imageMessage };
				} catch (_) {}
			}
			if (header.videoMessage?.url && !header.videoMessage.mediaKey && !header.videoMessage.directPath && this.#client?.waUploadToServer) {
				try {
					const prep = await prepareWAMessageMedia({ video: { url: header.videoMessage.url } }, { upload: this.#client.waUploadToServer });
					if (prep?.videoMessage) header.videoMessage = { ...header.videoMessage, ...prep.videoMessage };
				} catch (_) {}
			}
			const hasMedia = !!(header.imageMessage || header.videoMessage || header.documentMessage || header.productMessage || header.locationMessage || header.hasMediaAttachment);
			const cleanHeader = {
				...header,
				hasMediaAttachment: hasMedia,
			};
			if (!cleanHeader.title) delete cleanHeader.title;
			if (!cleanHeader.subtitle) delete cleanHeader.subtitle;
			const footerText = typeof c.footer === 'string' ? c.footer : (c.footer?.text || '');
			return {
				header: cleanHeader,
				body: {
					text: (c.body?.text && String(c.body.text).trim().length > 0) ? c.body.text : (c.header?.title || c.header?.subtitle || ' '),
				},
				...(footerText ? { footer: { text: footerText } } : {}),
				nativeFlowMessage: {
					...(c.nativeFlowMessage || {}),
					buttons: Toolkit.formatNativeFlowButtons(c.nativeFlowMessage?.buttons || c.buttons || []),
					messageParamsJson: typeof c.nativeFlowMessage?.messageParamsJson === 'string'
						? c.nativeFlowMessage.messageParamsJson
						: JSON.stringify(c.nativeFlowMessage?.messageParamsJson || {}),
					messageVersion: 1,
				},
			};
		}));

		const interactiveMessage = {
			header: {
				...(this._title ? { title: this._title } : {}),
				...(this._subtitle ? { subtitle: this._subtitle } : {}),
				hasMediaAttachment: false,
			},
			body: { text: (this._body && String(this._body).trim().length > 0) ? this._body : ' ' },
			...(this._footer ? { footer: { text: this._footer } } : {}),
			...(this._contextInfo && Object.keys(this._contextInfo).length > 0 ? { contextInfo: this._contextInfo } : {}),
			carouselMessage: {
				cards: normalizedCards,
				carouselCardType: (this._carouselCardType && this._carouselCardType !== 0) ? this._carouselCardType : 1,
				messageVersion: 1,
			},
		};

		return generateWAMessageFromContent(
			jid,
			{
				...(this._extraPayload || {}),
				messageContextInfo: {
					deviceListMetadata: {},
					deviceListMetadataVersion: 2,
					messageSecret: crypto.randomBytes(32),
					...(this._extraPayload?.messageContextInfo || {}),
				},
				interactiveMessage,
			},
			{
				userJid: this.#client?.user?.id || this.#client?.authState?.creds?.me?.id,
				messageId: messageId || generateMessageIDV2(),
				...options,
			}
		);
	}

	async send(jid, { messageId, additionalNodes = [], ...options } = {}) {
		const msg = await this.build(jid, { messageId, ...options });

		const finalAdditionalNodes = additionalNodes && additionalNodes.length > 0
			? additionalNodes
			: buildDefaultBizNodes();

		await this.#client.relayMessage(msg.key?.remoteJid || jid, msg.message, {
			messageId: msg.key?.id,
			additionalNodes: finalAdditionalNodes,
			...options,
		});
		return msg;
	}

	card(cb) {
		if (!this._cardBuilders) this._cardBuilders = [];
		const cbObj = new CardBuilder(this.#client);
		cb(cbObj);
		this._cardBuilders.push(cbObj);
		return this;
	}
}

class AIRich extends BaseBuilder {
	#client;

	constructor(client, { dynamic = true, unsupportedTypeAlert = true } = {}) {
		if (!client) {
			throw new Error('Socket is required');
		}

		super();
		this.#client = client;
		this._contextInfo = {};
		this._nodes = [];
		this._idIndex = new Map();
		this._unsupportedTypeAlert = !!unsupportedTypeAlert;
		this._dynamic = !!dynamic;
		this._responseId = crypto__namespace.randomUUID();
		this._botResponseId = crypto__namespace.randomUUID();
		this._lastMessageKey = null;
		this._footerSections = [];
		this._botMetadataExtra = {};
		this._responseMeta = {};
		this._embeddedScreens = [];
		this._signedUnifiedResponse = null;
		this._signedVerificationMetadata = null;
	}

	_dropSignature() {
		this._signedUnifiedResponse = null;
		this._signedVerificationMetadata = null;
		return this;
	}

	get isSignaturePreserved() {
		return !!this._signedUnifiedResponse;
	}

	addEmbeddedScreen(screen) {
		if (!screen || typeof screen !== 'object' || Array.isArray(screen)) {
			throw new ContentValidationError('Embedded screens must be plain objects');
		}
		this._embeddedScreens.push(screen);
		return this._dropSignature();
	}

	setBotMetadata(extra) {
		if (!extra || typeof extra !== 'object' || Array.isArray(extra)) {
			throw new ContentValidationError('Bot metadata must be a plain object');
		}
		this._botMetadataExtra = { ...this._botMetadataExtra, ...extra };
		return this;
	}

	addFooterSection(section) {
		if (!section || typeof section !== 'object' || Array.isArray(section)) {
			throw new ContentValidationError('Footer sections must be plain objects');
		}
		this._footerSections.push(AIRich.normalizeSection(section));
		return this._dropSignature();
	}

	clearFooterSections() {
		this._footerSections = [];
		return this._dropSignature();
	}

	loadFrom(msg) {
		if (!msg) throw new Error('AI Rich message needed');

		const message = msg.message ?? msg;

		let richResponseMessage = message?.botForwardedMessage?.message?.richResponseMessage;

		if (!richResponseMessage) {
			richResponseMessage = message?.botForwardedMessage?.richResponseMessage;
		}

		if (!richResponseMessage) {
			richResponseMessage = message?.richResponseMessage;
		}

		if (!richResponseMessage) {
			throw new Error('richResponseMessage not found');
		}

		const messageContextInfo = message?.messageContextInfo ?? {};
		const botMetadata = messageContextInfo?.botMetadata ?? {};

		this._title = botMetadata?.messageDisclaimerText ?? '';

		this._signedUnifiedResponse = null;
		this._signedVerificationMetadata = null;

		this._contextInfo = structuredClone(richResponseMessage?.contextInfo ?? {});

		const loadedSubmessages = Array.isArray(richResponseMessage?.submessages) ? structuredClone(richResponseMessage.submessages) : [];

		let loadedSections = [];

		const unifiedData = richResponseMessage?.unifiedResponse?.data;

		if (unifiedData) {
			const rawUnified = Buffer.isBuffer(unifiedData) || unifiedData instanceof Uint8Array
				? Buffer.from(unifiedData)
				: Buffer.from(String(unifiedData), 'base64');

			const incomingProofs = botMetadata?.verificationMetadata?.proofs ?? [];
			const carriesRealChain = incomingProofs.some((proof) => isParsableCertificateChain(proof?.certificateChain));

			if (rawUnified.length && carriesRealChain) {
				this._signedUnifiedResponse = rawUnified;
				this._signedVerificationMetadata = structuredClone(botMetadata.verificationMetadata);
			}

			try {
				const unifiedResponse = JSON.parse(rawUnified.toString('utf8'));

				if (Array.isArray(unifiedResponse?.sections)) {
					loadedSections = structuredClone(unifiedResponse.sections);
				}
			} catch {}
		}

		this._nodes = [];
		this._idIndex = new Map();

		const maxLength = Math.max(loadedSections.length, loadedSubmessages.length);

		for (let i = 0; i < maxLength; i++) {
			this._nodes.push({
				id: null,
				section: loadedSections[i] ?? null,
				submessage: loadedSubmessages[i] ?? null,
			});
		}

		this._extraPayload = {};

		for (const [key, value] of Object.entries(message)) {
			if (key !== 'messageContextInfo' && key !== 'botForwardedMessage' && key !== 'richResponseMessage') {
				this._extraPayload[key] = structuredClone(value);
			}
		}

		return this;
	}

	setResponseMeta(meta) {
		if (!meta || typeof meta !== 'object' || Array.isArray(meta)) {
			throw new ContentValidationError('Response metadata must be a plain object');
		}
		this._dropSignature();
		this._responseMeta = { ...this._responseMeta, ...meta };

		return this;
	}

	setResponseId(id) {
		if (typeof id !== 'string') {
			throw new TypeError('ID must be a string');
		}
		this._responseId = id;

		return this._dropSignature();
	}

	refreshResponseId() {
		this._responseId = crypto__namespace.randomUUID();

		return this._dropSignature();
	}

	setBotResponseId(id) {
		if (typeof id !== 'string') {
			throw new TypeError('ID must be a string');
		}
		this._botResponseId = id;

		return this;
	}

	refreshBotResponseId() {
		this._botResponseId = crypto__namespace.randomUUID();

		return this;
	}

	createAlert(type) {
		if (this._unsupportedTypeAlert) {
			return {
				messageType: 2,
				messageText: `[ UNSUPPORTED_TYPE - ${type}]`,
			};
		}

		return undefined;
	}

	addText(text, { hyperlink = true, citation = true, latex = true, deeplink = true, id, replace, insertAt } = {}) {
		if (typeof text !== 'string') {
			throw new TypeError('Text must be a string');
		}

		const { text: extractedText, inline_entities } = extractIE(text, {
			hyperlink,
			citation,
			latex,
			deeplink,
		});

		const section = AIRich.newLayout('Single', {
			text: extractedText,
			...(inline_entities.length && { inline_entities }),
			__typename: 'GenAIMarkdownTextUXPrimitive',
		});

		const submessages = [
			{
				messageType: 2,
				messageText: text,
			},
		].filter(Boolean);

		return this._addContent(section, submessages, {
			id,
			replace,
			insertAt,
		});
	}

	addFOAText(text, { id, replace, insertAt } = {}) {
		if (typeof text !== 'string') {
			throw new TypeError('Text must be a string');
		}

		const section = AIRich.newLayout('Single', {
			text,
			__typename: 'FOATextPrimitive',
		});

		const submessages = [
			{
				messageType: 2,
				messageText: text,
			},
		];

		return this._addContent(section, submessages, {
			id,
			replace,
			insertAt,
		});
	}

	addCode(language, code, { id, replace, insertAt } = {}) {
		if (typeof language !== 'string' || typeof code !== 'string') {
			throw new TypeError('Language and code must be a string');
		}

		const meta = AIRich.tokenizer(code, language);

		const section = AIRich.newLayout('Single', {
			language,
			code_blocks: meta.unified_codeBlock,
			__typename: 'GenAICodeUXPrimitive',
		});

		const submessages = [
			{
				messageType: 5,
				codeMetadata: {
					codeLanguage: language,
					codeBlocks: meta.codeBlock,
				},
			},
		];

		return this._addContent(section, submessages, {
			id,
			replace,
			insertAt,
		});
	}

	addTable(table, { hyperlink = true, citation = true, latex = true, deeplink = true, id, replace, insertAt } = {}) {
		if (!Array.isArray(table)) {
			throw new TypeError('Table must be an array');
		}

		const meta = AIRich.toTableMetadata(table, {
			hyperlink,
			citation,
			latex,
			deeplink,
		});

		const section = AIRich.newLayout('Single', {
			rows: meta.unified_rows,
			__typename: 'GenATableUXPrimitive',
		});

		const submessages = [
			{
				messageType: 4,
				tableMetadata: {
					title: meta.title,
					rows: meta.rows,
				},
			},
		];

		return this._addContent(section, submessages, {
			id,
			replace,
			insertAt,
		});
	}

	static MAP_DELTA = 0.05;

	addMap(
		places = [],
		{
			center,
			latitudeDelta = AIRich.MAP_DELTA,
			longitudeDelta = AIRich.MAP_DELTA,
			showInfoList = true,
			motivation,
			staticMapUrl,
			staticMapDarkUrl,
			id,
			replace,
			insertAt,
		} = {},
	) {
		if (!Array.isArray(places) || !places.length) {
			throw new TypeError('addMap needs at least one place with a latitude and a longitude');
		}

		const points = places.map((place, index) => {
			const latitude = Number(place.latitude);
			const longitude = Number(place.longitude);
			if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
				throw new TypeError(`place ${index} needs a numeric latitude and longitude`);
			}
			return { ...place, latitude, longitude, annotationNumber: index + 1 };
		});

		const middle = (key) => points.reduce((sum, point) => sum + point[key], 0) / points.length;

		const submessages = [
			{
				messageType: 7,
				mapMetadata: {
					centerLatitude: Number(center?.latitude ?? middle('latitude')),
					centerLongitude: Number(center?.longitude ?? middle('longitude')),
					latitudeDelta: Number(latitudeDelta),
					longitudeDelta: Number(longitudeDelta),
					showInfoList,
					annotations: points.map((point) => ({
						annotationNumber: point.annotationNumber,
						latitude: point.latitude,
						longitude: point.longitude,
						title: point.title ?? point.name ?? '',
						body: point.body ?? point.description ?? point.address ?? '',
					})),
				},
			},
		];

		const section = AIRich.newLayout('Single', {
			map_query_status: 'FETCHED',
			...(staticMapUrl
				? {
						static_map: {
							default_url: staticMapUrl,
							dark_theme_url: staticMapDarkUrl ?? staticMapUrl,
							__typename: 'GenAIMapItemStaticMap',
						},
					}
				: {}),
			...(motivation ? { motivation } : {}),
			items: points.map((point) => ({
				id: String(point.id ?? point.annotationNumber),
				name: point.title ?? point.name ?? '',
				description: point.body ?? point.description ?? '',
				image_url: point.imageUrl ?? '',
				item_type: point.itemType ?? 'PLACE',
				address: {
					latitude: point.latitude,
					longitude: point.longitude,
					...(point.address ? { street_address: point.address } : {}),
				},
				__typename: 'GenAIPlaceDetailsItem',
			})),
			__typename: 'GenAIMapPrimitive',
		});

		return this._addContent(section, submessages, {
			id,
			replace,
			insertAt,
		});
	}

	addSource(sources = [], { id, replace, insertAt } = {}) {
		if (!Array.isArray(sources)) {
			throw new TypeError('Sources must be an array of strings, arrays, or objects');
		}

		const isStringArray = sources.every((item) => typeof item === 'string');

		const isArrayFormat = sources.every((item) => Array.isArray(item) && item.every((value) => typeof value === 'string'));

		const isObjectFormat = sources.every((item) => item && typeof item === 'object' && !Array.isArray(item));

		if (!isStringArray && !isArrayFormat && !isObjectFormat) {
			throw new TypeError('Sources must be a string array, array of string arrays, or array of objects');
		}

		if (isStringArray) {
			sources = [sources];
		}

		const normalizedSources = sources.map((source) => {
			if (Array.isArray(source)) {
				const [icon, url, title, subtitle] = source;

				return {
					icon,
					url,
					title,
					subtitle,
				};
			}

			return {
				icon: source.favicon ?? source.icon ?? '',
				url: source.url ?? '',
				title: source.title ?? '',
				subtitle: source.subtitle ?? '',
			};
		});

		const source = normalizedSources.map(({ icon, url, title, subtitle }) => ({
			source_type: 'THIRD_PARTY',
			source_display_name: title,
			source_subtitle: subtitle,
			source_url: url,
			favicon: {
				url: Toolkit.resolveMedia(this.#client, icon, 'image'),
				mime_type: 'image/jpeg',
				width: 16,
				height: 16,
			},
		}));

		const submessage = this.createAlert('GenAISearchResultPrimitive');

		const section = AIRich.newLayout('Single', {
			sources: source,
			__typename: 'GenAISearchResultPrimitive',
		});

		return this._addContent(section, submessage, {
			id,
			replace,
			insertAt,
		});
	}

	addReels(reelsItems = [], { id, replace, insertAt } = {}) {
		if (
			!(
				(reelsItems && typeof reelsItems === 'object' && !Array.isArray(reelsItems)) ||
				(Array.isArray(reelsItems) && reelsItems.every((item) => item && typeof item === 'object' && !Array.isArray(item)))
			)
		) {
			throw new TypeError('Reels items must be an object or an array of objects');
		}

		const items = Array.isArray(reelsItems) ? reelsItems : [reelsItems];

		const reels = items.map((item) => ({
			...item,
			_avatar: Toolkit.resolveMedia(this.#client, item.profileIconUrl ?? item.profile_url ?? item.profile ?? '', 'image'),
			_thumbnail: Toolkit.resolveMedia(this.#client, item.thumbnailUrl ?? item.thumbnail ?? '', 'image'),
		}));

		const section = AIRich.newLayout(
			'HScroll',
			reels.map((item) => ({
				reels_url: item.videoUrl ?? item.url ?? '',
				thumbnail_url: item._thumbnail,
				creator: item.username ?? item.title ?? '',
				avatar_url: item._avatar,
				reels_title: item.reels_title ?? item.title ?? '',
				likes_count: item.likes_count ?? item.like ?? 0,
				shares_count: item.shares_count ?? item.share ?? 0,
				view_count: item.view_count ?? item.view ?? 0,
				reel_source: item.reel_source ?? item.source ?? 'IG',
				is_verified: !!(item.is_verified || item.verified),
				__typename: 'GenAIReelPrimitive',
			}))
		);

		const submessages = [
			{
				messageType: 9,
				contentItemsMetadata: {
					contentType: 1,
					itemsMetadata: reels.map((item) => ({
						reelItem: {
							title: item.username ?? '',
							profileIconUrl: item._avatar,
							thumbnailUrl: item._thumbnail,
							videoUrl: item.videoUrl ?? item.url ?? '',
						},
					})),
				},
			},
		];

		return this._addContent(section, submessages, {
			id,
			replace,
			insertAt,
		});
	}

	addImage(imageUrl, { width, height, status = 'READY', update_text, resolveUrl = false, imagine_type = 'IMAGE', id, replace, insertAt } = {}) {
		if (!(typeof imageUrl === 'string' || Buffer.isBuffer(imageUrl) || (Array.isArray(imageUrl) && imageUrl.every((v) => typeof v === 'string' || Buffer.isBuffer(v))))) {
			throw new TypeError('imageUrl must be string | buffer | array of string/buffer');
		}

		const getMime = (url) => {
			if (typeof url === 'string') {
				const clean = url.split('?')[0].toLowerCase();
				if (clean.endsWith('.png')) return 'image/png';
				if (clean.endsWith('.webp')) return 'image/webp';
				if (clean.endsWith('.gif')) return 'image/gif';
			}
			return 'image/jpeg';
		};

		const list = Array.isArray(imageUrl)
			? imageUrl.map((v) => {
					const url = typeof v === 'string' && /^https?:\/\//i.test(v) && !/^https?:\/\/[^/]*\.whatsapp\.net\//i.test(v)
						? v
						: Toolkit.resolveMedia(this.#client, v, 'image', { resolveUrl });

					return {
						imagePreviewUrl: url,
						imageHighResUrl: url,
						sourceUrl: url,
					};
				})
			: (() => {
					const url = typeof imageUrl === 'string' && /^https?:\/\//i.test(imageUrl) && !/^https?:\/\/[^/]*\.whatsapp\.net\//i.test(imageUrl)
						? imageUrl
						: Toolkit.resolveMedia(this.#client, imageUrl, 'image', { resolveUrl });

					return [
						{
							imagePreviewUrl: url,
							imageHighResUrl: url,
							sourceUrl: url,
						},
					];
				})();

		const sections = list.map(({ imagePreviewUrl }, idx) => {
			const rawTarget = Array.isArray(imageUrl) ? imageUrl[idx] : imageUrl;
			return AIRich.newLayout('Single', {
				media: {
					url: imagePreviewUrl,
					mime_type: getMime(rawTarget),
					width: width || 1280,
					height: height || 720,
				},
				imagine_type: imagine_type || 'IMAGE',
				status: {
					status: status || 'READY',
					...(update_text ? { update_text } : {}),
				},
				__typename: 'GenAIImaginePrimitive',
			});
		});

		const submessage = {
			messageType: 1,
			gridImageMetadata: {
				gridImageUrl: {
					imagePreviewUrl: list[0]?.imagePreviewUrl,
					imageHighResUrl: list[0]?.imageHighResUrl || list[0]?.imagePreviewUrl,
					sourceUrl: list[0]?.sourceUrl || list[0]?.imagePreviewUrl
				},
				imageUrls: list,
			},
		};

		if (id && sections.length !== 1) {
			throw new Error('Cannot assign one id to multiple image sections');
		}

		return this._addContent(sections, submessage, {
			id,
			replace,
			insertAt,
		});
	}

	addInlineImage(imageUrl, { text = '', alignment = 0, tapLinkUrl = '', id, replace, insertAt } = {}) {
		const url = typeof imageUrl === 'string' && /^https?:\/\//i.test(imageUrl) && !/^https?:\/\/[^/]*\.whatsapp\.net\//i.test(imageUrl)
			? imageUrl
			: Toolkit.resolveMedia(this.#client, imageUrl, 'image', { resolveUrl: false });

		const submessage = {
			messageType: 3,
			imageMetadata: {
				imageUrl: {
					imagePreviewUrl: url,
					imageHighResUrl: url,
					sourceUrl: url,
				},
				imageText: text,
				alignment,
				tapLinkUrl
			}
		};

		return this._addContent([], submessage, { id, replace, insertAt });
	}

	addVideo(videoUrl, { autoFill = true, status = 'READY', estimatedTime, id, replace, insertAt } = {}) {
		const isObjectVideo = (v) => v && typeof v === 'object' && !Array.isArray(v) && v.url;

		const isValidPrimitive =
			typeof videoUrl === 'string' ||
			Buffer.isBuffer(videoUrl) ||
			isObjectVideo(videoUrl) ||
			(Array.isArray(videoUrl) && videoUrl.every((v) => typeof v === 'string' || Buffer.isBuffer(v) || isObjectVideo(v)));

		if (!isValidPrimitive) {
			throw new TypeError('videoUrl must be string | buffer | object | array');
		}

		const items = Array.isArray(videoUrl) ? videoUrl : [videoUrl];

		const alert = this.createAlert('GenAIImaginePrimitive (ANIMATE)');

		const sections = [];
		const submessages = [];

		for (const item of items) {
			const isObject = isObjectVideo(item);

			const url = isObject ? Toolkit.resolveMedia(this.#client, item.url ?? '', 'video') : Toolkit.resolveMedia(this.#client, item, 'video');

			const bufferPromise = autoFill ? Promise.resolve(url).then((u) => Toolkit.fetchBuffer(u)) : null;

			const file_length = isObject && item.file_length != null ? item.file_length : autoFill ? bufferPromise.then((b) => b?.length ?? 0) : 0;

			const duration =
				isObject && item.duration != null
					? item.duration
					: autoFill
						? bufferPromise.then((b) =>
								Toolkit.getMp4Duration(b, {
									silent: true,
								})
							)
						: 0;

			const thumbnail =
				isObject && item.thumbnail
					? Toolkit.resolveMedia(this.#client, item.thumbnail, 'image', {
							result: 'base64',
							resize: true,
							width: 300,
							height: 300,
						})
					: autoFill
						? bufferPromise?.then((b) => {
								const videoDuration = Toolkit.getMp4Duration(b, { silent: true }) || 0;
								const cap = 10;
								const span = videoDuration > 0 ? Math.min(videoDuration, cap) : cap;
								const minRatio = 0.1;
								const maxRatio = 0.9;
								const randomTime = Math.max(0.5, span * (minRatio + Math.random() * (maxRatio - minRatio)));

								return Toolkit.getMp4Preview(b, {
									time: randomTime,
									result: 'base64',
								});
							})
						: null;

			sections.push(
				AIRich.newLayout('Single', {
					media: {
						url,
						mime_type: isObject ? (item.mime_type ?? 'video/mp4') : 'video/mp4',
						file_length,
						duration,
					},
					imagine_type: 'ANIMATE',
					status: {
						status,
						estimated_completion_time: estimatedTime != null ? Math.floor((Date.now() + estimatedTime) / 1000) : undefined,
					},
					thumbnail: {
						raw_media: thumbnail,
					},
					__typename: 'GenAIImaginePrimitive',
				})
			);
		}

		if (alert !== undefined) {
			submessages.push(alert);
		}

		if (submessages.length > 1) {
			throw new Error('Video content can only have one submessage');
		}

		return this._addContent(sections, submessages[0], {
			id,
			replace,
			insertAt,
		});
	}

	addProduct(data = {}, { id, replace, insertAt } = {}) {
		if (!((data && typeof data === 'object' && !Array.isArray(data)) || (Array.isArray(data) && data.every((item) => item && typeof item === 'object' && !Array.isArray(item))))) {
			throw new TypeError('Product items must be an object or an array of objects');
		}

		const items = Array.isArray(data) ? data : [data];

		const product = items.map((item) => ({
			title: item.title,
			brand: item.brand,
			price: item.price,
			sale_price: item.sale_price,
			product_url: item.product_url ?? item.url,
			image: {
				url: Toolkit.resolveMedia(this.#client, item.image_url ?? item.image, 'image'),
			},
			additional_images: [
				{
					url: Toolkit.resolveMedia(this.#client, item.icon_url ?? item.icon, 'image'),
				},
			],
			__typename: 'GenAIProductItemCardPrimitive',
		}));

		const section = AIRich.newLayout(Array.isArray(data) ? 'HScroll' : 'Single', Array.isArray(data) ? product : product[0]);

		const submessage = this.createAlert('GenAIProductItemCardPrimitive');

		return this._addContent(section, submessage, {
			id,
			replace,
			insertAt,
		});
	}

	addPost(data = {}, { id, replace, insertAt } = {}) {
		if (!((data && typeof data === 'object' && !Array.isArray(data)) || (Array.isArray(data) && data.every((item) => item && typeof item === 'object' && !Array.isArray(item))))) {
			throw new TypeError('Post items must be an object or an array of objects');
		}

		const posts = Array.isArray(data) ? data : [data];

		const primitives = posts.map((p) => ({
			title: p.title ?? '',
			subtitle: p.subtitle ?? '',
			username: p.username ?? '',
			profile_picture_url: Toolkit.resolveMedia(this.#client, p.profile_picture_url ?? p.profile_url ?? p.profile ?? '', 'image'),
			is_verified: !!(p.is_verified || p.verified),
			thumbnail_url: Toolkit.resolveMedia(this.#client, p.thumbnail_url ?? p.thumbnail ?? '', 'image'),
			post_caption: p.post_caption ?? p.caption ?? '',
			likes_count: p.likes_count ?? p.like ?? 0,
			comments_count: p.comments_count ?? p.comment ?? 0,
			shares_count: p.shares_count ?? p.share ?? 0,
			post_url: p.post_url ?? p.url ?? '',
			post_deeplink: p.post_deeplink ?? p.deeplink ?? '',
			source_app: p.source_app || p.source || 'INSTAGRAM',
			footer_label: p.footer_label ?? p.footer ?? '',
			footer_icon: Toolkit.resolveMedia(this.#client, p.footer_icon ?? p.icon ?? '', 'image'),
			is_carousel: posts.length > 1,
			orientation: p.orientation ?? 'LANDSCAPE',
			post_type: p.post_type ?? 'VIDEO',
			__typename: 'GenAIPostPrimitive',
		}));

		const section = AIRich.newLayout('HScroll', primitives);

		const submessage = this.createAlert('GenAIPostPrimitive');

		return this._addContent(section, submessage, {
			id,
			replace,
			insertAt,
		});
	}

	addMetadata(text, { id, replace, insertAt } = {}) {
		if (typeof text !== 'string') {
			throw new TypeError('Text must be a string');
		}

		const section = AIRich.newLayout('Single', {
			text,
			__typename: 'GenAIMetadataTextPrimitive',
		});

		const submessage = {
			messageType: 2,
			messageText: text,
		};

		return this._addContent(section, submessage, {
			id,
			replace,
			insertAt,
		});
	}

	addTip(text, { id, replace, insertAt } = {}) {
		if (typeof text !== 'string') {
			throw new TypeError('Text must be a string');
		}

		const section = AIRich.newLayout('Single', {
			text: 'ⓘ ' + text,
			__typename: 'GenAIMetadataTextPrimitive',
		});

		const submessage = {
			messageType: 2,
			messageText: text,
		};

		return this._addContent(section, submessage, {
			id,
			replace,
			insertAt,
		});
	}

	addWidget(data, { layout, id, replace, insertAt, ...options } = {}) {
		if (!((data && typeof data === 'object' && !Array.isArray(data)) || (Array.isArray(data) && data.every((item) => item && typeof item === 'object' && !Array.isArray(item))))) {
			throw new TypeError('Widget must be an object or an array of objects');
		}

		const isArray = Array.isArray(data);

		const items = isArray ? data : [data];

		const widgets = items.map((item) => {
			if (item.__typename) return item;
			if (item.data && (item.type === 'im_a2ui' || item.uuid)) {
				return {
					__typename: 'GenAI3PExtWidgetPrimitive',
					header: {
						__typename: 'GenAI3PExtWidgetStandardHeader',
						title: item.title ?? '',
						...(item.header ?? {}),
					},
					body: {
						__typename: 'GenAIA2UIWidget',
						widget_type: item.type ?? 'im_a2ui',
						widget_id: item.uuid ?? '',
						payload: item.data,
					}
				};
			}
			return {
				__typename: 'GenAI3PExtWidgetPrimitive',

				header: {
					__typename: 'GenAI3PExtWidgetStandardHeader',
					title: item.title ?? '',
					...(item.header ?? {}),
				},

				body: {
					__typename: 'GenAI3PExtCalendarEventList',
					sections: item.sections ?? [],

					ctas: (item.actions ?? []).map((action) => ({
						__typename: 'GenAI3PExtWidgetCTA',
						label: action.label ?? '',
						state: action.state ?? 'PENDING',
						kind: action.kind ?? 'OTHER',
						tool_call_id: action.tool_call_id ?? action.id ?? '',

						...(action.toast && {
							toast: {
								__typename: 'GenAI3PExtWidgetToast',
								label: action.toast.label ?? action.label ?? '',
							},
						}),
					})),

					...(item.body ?? {}),
				},
			};
		});

		const section = AIRich.newLayout(layout ?? (isArray ? 'HScroll' : 'Single'), isArray ? widgets : widgets[0], options);

		const submessage = this.createAlert('GenAI3PExtWidgetStandardHeader');

		return this._addContent(section, submessage, {
			id,
			replace,
			insertAt,
		});
	}

	addFooterAction(data, { layout, id, replace, insertAt, ...options } = {}) {
		if (!((data && typeof data === 'object' && !Array.isArray(data)) || (Array.isArray(data) && data.every((item) => item && typeof item === 'object' && !Array.isArray(item))))) {
			throw new TypeError('Footer action must be an object or an array of objects');
		}

		const isArray = Array.isArray(data);

		const items = isArray ? data : [data];

		const actions = items.map((item) => ({
			__typename: 'GenAIFooterActionPrimitive',

			cta_text: item.text ?? item.cta_text ?? '',

			cta_type: item.type ?? item.cta_type ?? 'OPEN_FULL_VIEW',

			cta_url: item.url ?? item.cta_url ?? '',
		}));

		const section = AIRich.newLayout(layout ?? (isArray ? 'HScroll' : 'Single'), isArray ? actions : actions[0], options);

		const submessage = this.createAlert('GenAIFooterActionPrimitive');

		return this._addContent(section, submessage, {
			id,
			replace,
			insertAt,
		});
	}

	addSuggest(suggestion, { scroll = true, layout, id, replace, insertAt } = {}) {
		if (!(typeof suggestion === 'string' || (Array.isArray(suggestion) && suggestion.every((v) => typeof v === 'string')))) {
			throw new TypeError('Suggestion must be a string or array of strings');
		}

		const suggest = Array.isArray(suggestion)
			? suggestion.map((text) => ({
					prompt_text: text,
					prompt_type: 'SUGGESTED_PROMPT',
					__typename: 'GenAIFollowUpSuggestionPillPrimitive',
				}))
			: [
					{
						prompt_text: suggestion,
						prompt_type: 'SUGGESTED_PROMPT',
						__typename: 'GenAIFollowUpSuggestionPillPrimitive',
					},
				];

		const type = layout ?? (suggest.length === 1 ? 'Single' : scroll ? 'HScroll' : 'ActionRow');

		const section = AIRich.newLayout(type, type === 'Single' ? suggest[0] : suggest);

		const submessage = this.createAlert('GenAIFollowUpSuggestionPillPrimitive');

		return this._addContent(section, submessage, {
			id,
			replace,
			insertAt,
		});
	}

	addHtml(html, { title = '', trusted_sources = [], id, replace, insertAt } = {}) {
		if (typeof html !== 'string') {
			throw new TypeError('html must be a string');
		}
		const section = {
			view_model: {
				primitive: {
					__typename: 'GenAIaeacdsnwHtmlPrimitive',
					payload: html,
					trusted_sources: Array.isArray(trusted_sources) ? trusted_sources : []
				},
				__typename: 'GenAISingleLayoutViewModel'
			}
		};
		const submessage = {
			messageType: 2,
			messageText: title || 'Rich HTML Content'
		};
		return this._addContent(section, submessage, { id, replace, insertAt });
	}

	addA2UI(a2uiInstance, { id, replace, insertAt, type = 'im_a2ui' } = {}) {
		if (!a2uiInstance || typeof a2uiInstance.build !== 'function') {
			throw new TypeError('a2uiInstance must be an A2UI instance or provide a build() method');
		}
		const widget = a2uiInstance.build({ type, wrapped: true });
		return this.addWidget(widget, { id, replace, insertAt });
	}

	async build(
		jid,
		{ bypassDownload = true, forwarded = true, forwardWrapper = true, notification = false, includesUnifiedResponse = true, includesSubmessages = true, botJid = AIRich.DEFAULT_BOT_JID, disclaimerText = '', verification = 'auto', quoted, quotedParticipant, messageId, ...options } = {}
	) {
		const forward = forwarded
			? {
					forwardingScore: 1,
					isForwarded: true,
					forwardedAiBotMessageInfo: { botJid },
					forwardOrigin: 4,
				}
			: {};

		const notif = notification
			? {
					sessionTransparencyMetadata: {
						...(disclaimerText ? { disclaimerText } : {}),
						hcaId: `hca_${Date.now()}`,
						sessionTransparencyType: 1,
					},
				}
			: {};

		const qObj = quoted
			? {
					stanzaId: quoted?.key?.id || quoted?.id,
					participant: quotedParticipant || quoted?.key?.participant || quoted?.participant || quoted?.key?.remoteJid,
					quotedType: 0,
					quotedMessage: typeof quoted === 'object' && quoted !== null ? (quoted.message ?? quoted) : undefined,
				}
			: {};

		const resolvedSections = (await waitAllPromises(this._sections)).map((section) => AIRich.normalizeSection(section));

		const sections = this._footer
			? [
					...resolvedSections,
					AIRich.newLayout('Single', {
						text: this._footer,
						__typename: 'GenAIMetadataTextPrimitive',
					}),
				]
			: resolvedSections;

		const footerSections = (await waitAllPromises(this._footerSections)).map((section) => AIRich.normalizeSection(section));
		const embeddedScreens = await waitAllPromises(this._embeddedScreens);

		if (this._dynamic && !this._signedUnifiedResponse) {
			this.refreshResponseId();
			this.refreshBotResponseId();
		}

		const carriesMetaSignature = !!this._signedVerificationMetadata;

		let verificationField;
		let verificationState;
		if (carriesMetaSignature) {
			verificationField = this._signedVerificationMetadata;
			verificationState = 'preserved';
		} else if (verification === 'placeholder') {
			verificationField = AIRich.generateVerificationMetadata();
			verificationState = 'placeholder';
		} else {
			verificationField = undefined;
			verificationState = 'omitted';
		}

		let submsgs = includesSubmessages ? await waitAllPromises(this._submessages) : [];
		if (submsgs.length === 0 && sections.length > 0) {
			let fallbackText = '';
			for (const sec of sections) {
				const vm = sec?.view_model;
				if (vm?.text) fallbackText += vm.text + '\n';
				else if (vm?.primitive?.text) fallbackText += vm.primitive.text + '\n';
				else if (Array.isArray(vm?.primitives)) {
					for (const p of vm.primitives) {
						if (p?.text) fallbackText += p.text + '\n';
					}
				}
			}
			if (fallbackText.trim()) {
				submsgs = [{
					messageType: 2,
					messageText: fallbackText.trim()
				}];
			}
		}

		const built = generateWAMessageFromContent(
			jid,
			{
				messageContextInfo: {
					deviceListMetadata: {},
					deviceListMetadataVersion: 2,
					botMetadata: {
						...(this._title ? { messageDisclaimerText: this._title } : {}),
						...notif,
						...(verificationField ? { verificationMetadata: verificationField } : {}),
						botResponseId: this._botResponseId,
						...this._botMetadataExtra,
					},
				},
				...this._extraPayload,
				...AIRich.wrapRichResponse(
					{
						messageType: 1,
						submessages: submsgs,
						unifiedResponse: {
							data: includesUnifiedResponse && this._signedUnifiedResponse
								? this._signedUnifiedResponse
								: includesUnifiedResponse
								? Buffer.from(
										Toolkit.stringifyEscaped({
											response_id: this._responseId,
											...this._responseMeta,
											sections,
											...(footerSections.length ? { footer_sections: footerSections } : {}),
											...(embeddedScreens.length ? { embedded_screens: embeddedScreens } : {}),
										})
									).toString('base64')
								: '',
						},
						contextInfo: {
							...forward,
							...qObj,
							...this._contextInfo,
						},
					},
					forwardWrapper
				),
			},
			{ messageId: messageId || generateMessageIDV2(), ...options }
		);

		built.aiVerification = verificationState;

		return built;
	}

	async buildEdit(targetJid, targetId, { msg, messageId, forwardWrapper = true, ...options } = {}) {
		if (!msg) {
			msg = (await this.build(targetJid, { forwardWrapper, ...options })).message;
		}

		const editedMessage = msg;

		if (!editedMessage) {
			throw new Error('buildEdit: msg does not contain a rich response');
		}

		const protocolMessage = {
			key: {
				remoteJid: targetJid,
				fromMe: true,
				id: targetId,
			},
			type: 14,
			editedMessage,
		};

		return generateWAMessageFromContent(
			targetJid,
			forwardWrapper ? { botForwardedMessage: { message: { protocolMessage } } } : { protocolMessage },
			{ messageId: messageId || generateMessageIDV2(), ...options }
		);
	}

	async sendEdit(jid, id, { msg, messageId, additionalNodes = [], ...options } = {}) {
		jid = jid ?? this._lastMessageKey?.remoteJid;
		id = id ?? this._lastMessageKey?.id;

		if (!jid) {
			throw new Error('JID is required');
		}

		if (!id) {
			throw new Error('Message id is required');
		}

		const msgEdit = await this.buildEdit(jid, id, {
			msg,
			messageId: messageId || generateMessageIDV2(),
			...options,
		});

		const finalAdditionalNodes = additionalNodes && additionalNodes.length > 0
			? additionalNodes
			: buildDefaultBizNodes();

		await this.#client.relayMessage(jid, msgEdit.message, {
			messageId: msgEdit.key.id,
			additionalNodes: finalAdditionalNodes,
			bypassDownload: false,
			...options,
		});

		return msgEdit;
	}

	async send(jid, { bypassDownload = true, forwarded = true, notification = false, includesUnifiedResponse = true, includesSubmessages = true, messageId, additionalNodes = [], ...options } = {}) {
		const msg = await this.build(jid, {
			forwarded,
			notification,
			includesUnifiedResponse,
			includesSubmessages,
			messageId,
			...options,
		});

		if (msg.aiVerification === 'placeholder') {
			AIRich._warnPlaceholderSignature(this.#client);
		}

		const finalAdditionalNodes = additionalNodes && additionalNodes.length > 0
			? additionalNodes
			: buildDefaultBizNodes();

		const relayedMsg = await this.#client.relayMessage(msg.key.remoteJid, msg.message, {
			messageId: msg.key.id,
			additionalNodes: finalAdditionalNodes,
			bypassDownload,
			...options,
		});

		if (includesUnifiedResponse && bypassDownload && !relayedMsg?._bypassedDownload) {
			try {
				await this.sendEdit(jid, msg.key.id, {
					msg: msg.message,
					additionalNodes: finalAdditionalNodes,
				});
			} catch (error) {
				console.warn('[AIRich sendEdit warning]', error?.message || error);
			}
		}

		this._lastMessageKey = msg.key;

		return msg;
	}

	static tokenizer(code, lang = 'javascript') {
		const keywordsMap = {
			javascript: new Set([
				'break',
				'case',
				'catch',
				'continue',
				'debugger',
				'delete',
				'do',
				'else',
				'finally',
				'for',
				'function',
				'if',
				'in',
				'instanceof',
				'new',
				'return',
				'switch',
				'this',
				'throw',
				'try',
				'typeof',
				'var',
				'void',
				'while',
				'with',
				'true',
				'false',
				'null',
				'undefined',
				'class',
				'const',
				'let',
				'super',
				'extends',
				'export',
				'import',
				'yield',
				'static',
				'constructor',
				'async',
				'await',
				'get',
				'set',
			]),

			typescript: new Set([
				'abstract',
				'any',
				'as',
				'asserts',
				'bigint',
				'boolean',
				'declare',
				'enum',
				'implements',
				'infer',
				'interface',
				'is',
				'keyof',
				'module',
				'namespace',
				'never',
				'readonly',
				'require',
				'number',
				'object',
				'override',
				'private',
				'protected',
				'public',
				'satisfies',
				'string',
				'symbol',
				'type',
				'unknown',
				'using',
				'from',
				'break',
				'case',
				'catch',
				'continue',
				'do',
				'else',
				'finally',
				'for',
				'function',
				'if',
				'new',
				'return',
				'switch',
				'this',
				'throw',
				'try',
				'var',
				'void',
				'while',
				'class',
				'const',
				'let',
				'extends',
				'import',
				'export',
				'async',
				'await',
			]),

			python: new Set([
				'False',
				'None',
				'True',
				'and',
				'as',
				'assert',
				'async',
				'await',
				'break',
				'class',
				'continue',
				'def',
				'del',
				'elif',
				'else',
				'except',
				'finally',
				'for',
				'from',
				'global',
				'if',
				'import',
				'in',
				'is',
				'lambda',
				'nonlocal',
				'not',
				'or',
				'pass',
				'raise',
				'return',
				'try',
				'while',
				'with',
				'yield',
			]),

			java: new Set([
				'abstract',
				'assert',
				'boolean',
				'break',
				'byte',
				'case',
				'catch',
				'char',
				'class',
				'const',
				'continue',
				'default',
				'do',
				'double',
				'else',
				'enum',
				'extends',
				'final',
				'finally',
				'float',
				'for',
				'goto',
				'if',
				'implements',
				'import',
				'instanceof',
				'int',
				'interface',
				'long',
				'native',
				'new',
				'package',
				'private',
				'protected',
				'public',
				'return',
				'short',
				'static',
				'strictfp',
				'super',
				'switch',
				'synchronized',
				'this',
				'throw',
				'throws',
				'transient',
				'try',
				'void',
				'volatile',
				'while',
			]),

			golang: new Set([
				'break',
				'case',
				'chan',
				'const',
				'continue',
				'default',
				'defer',
				'else',
				'fallthrough',
				'for',
				'func',
				'go',
				'goto',
				'if',
				'import',
				'interface',
				'map',
				'package',
				'range',
				'return',
				'select',
				'struct',
				'switch',
				'type',
				'var',
			]),

			c: new Set([
				'auto',
				'break',
				'case',
				'char',
				'const',
				'continue',
				'default',
				'do',
				'double',
				'else',
				'enum',
				'extern',
				'float',
				'for',
				'goto',
				'if',
				'int',
				'long',
				'register',
				'return',
				'short',
				'signed',
				'sizeof',
				'static',
				'struct',
				'switch',
				'typedef',
				'union',
				'unsigned',
				'void',
				'volatile',
				'while',
			]),

			cpp: new Set([
				'alignas',
				'alignof',
				'and',
				'auto',
				'bool',
				'break',
				'case',
				'catch',
				'class',
				'const',
				'constexpr',
				'continue',
				'delete',
				'do',
				'double',
				'else',
				'enum',
				'explicit',
				'export',
				'extern',
				'false',
				'float',
				'for',
				'friend',
				'if',
				'inline',
				'int',
				'long',
				'mutable',
				'namespace',
				'new',
				'noexcept',
				'nullptr',
				'operator',
				'private',
				'protected',
				'public',
				'return',
				'short',
				'signed',
				'sizeof',
				'static',
				'struct',
				'switch',
				'template',
				'this',
				'throw',
				'true',
				'try',
				'typedef',
				'typename',
				'union',
				'unsigned',
				'using',
				'virtual',
				'void',
				'while',
			]),

			php: new Set([
				'abstract',
				'and',
				'array',
				'as',
				'break',
				'callable',
				'case',
				'catch',
				'class',
				'clone',
				'const',
				'continue',
				'declare',
				'default',
				'do',
				'echo',
				'else',
				'elseif',
				'empty',
				'enddeclare',
				'endfor',
				'endforeach',
				'endif',
				'endswitch',
				'endwhile',
				'extends',
				'final',
				'finally',
				'fn',
				'for',
				'foreach',
				'function',
				'global',
				'goto',
				'if',
				'implements',
				'include',
				'include_once',
				'instanceof',
				'interface',
				'match',
				'namespace',
				'new',
				'null',
				'or',
				'private',
				'protected',
				'public',
				'require',
				'require_once',
				'return',
				'static',
				'switch',
				'throw',
				'trait',
				'try',
				'use',
				'var',
				'while',
				'yield',
			]),

			rust: new Set([
				'as',
				'break',
				'const',
				'continue',
				'crate',
				'else',
				'enum',
				'extern',
				'false',
				'fn',
				'for',
				'if',
				'impl',
				'in',
				'let',
				'loop',
				'match',
				'mod',
				'move',
				'mut',
				'pub',
				'ref',
				'return',
				'self',
				'Self',
				'static',
				'struct',
				'super',
				'trait',
				'true',
				'type',
				'unsafe',
				'use',
				'where',
				'while',
			]),

			html: new Set([
				'html',
				'head',
				'body',
				'div',
				'span',
				'p',
				'a',
				'img',
				'video',
				'audio',
				'script',
				'style',
				'link',
				'meta',
				'form',
				'input',
				'button',
				'table',
				'tr',
				'td',
				'th',
				'ul',
				'ol',
				'li',
				'section',
				'article',
				'header',
				'footer',
				'nav',
				'main',
			]),

			bash: new Set([
				'if',
				'then',
				'else',
				'elif',
				'fi',
				'for',
				'while',
				'do',
				'done',
				'case',
				'esac',
				'function',
				'in',
				'select',
				'until',
				'break',
				'continue',
				'return',
				'export',
				'readonly',
				'local',
				'declare',
			]),

			markdown: new Set(['#', '##', '###', '####', '#####', '######']),
		};

		if (!lang || lang === 'txt' || lang === 'text' || lang === 'plaintext') {
			return {
				codeBlock: [
					{
						codeContent: code,
						highlightType: 0,
					},
				],
				unified_codeBlock: [
					{
						content: code,
						type: 'DEFAULT',
					},
				],
			};
		}

		const TYPE_MAP = {
			0: 'DEFAULT',
			1: 'KEYWORD',
			2: 'METHOD',
			3: 'STR',
			4: 'NUMBER',
			5: 'COMMENT',
		};

		const keywords = keywordsMap[lang.toLowerCase()] || new Set();
		const tokens = [];

		let i = 0;

		const push = (content, type) => {
			if (!content) return;

			const last = tokens[tokens.length - 1];

			if (last && last.highlightType === type) {
				last.codeContent += content;
			} else {
				tokens.push({
					codeContent: content,
					highlightType: type,
				});
			}
		};

		const isIdentifier = (char) => {
			switch (lang.toLowerCase()) {
				case 'css':
					return /[a-zA-Z0-9_$-]/.test(char);

				case 'html':
					return /[a-zA-Z0-9_$:-]/.test(char);

				default:
					return /[a-zA-Z0-9_$]/.test(char);
			}
		};

		while (i < code.length) {
			const c = code[i];

			if (/\s/.test(c)) {
				let s = i;

				while (i < code.length && /\s/.test(code[i])) {
					i++;
				}

				push(code.slice(s, i), 0);
				continue;
			}

			if ((c === '/' && code[i + 1] === '/') || (c === '#' && ['python', 'bash'].includes(lang))) {
				let s = i;

				while (i < code.length && code[i] !== '\n') {
					i++;
				}

				push(code.slice(s, i), 5);
				continue;
			}

			if (c === '"' || c === "'" || c === '`') {
				let s = i;
				const q = c;

				i++;

				while (i < code.length) {
					if (code[i] === '\\' && i + 1 < code.length) {
						i += 2;
					} else if (code[i] === q) {
						i++;
						break;
					} else {
						i++;
					}
				}

				push(code.slice(s, i), 3);
				continue;
			}

			if (/[0-9]/.test(c)) {
				let s = i;

				while (i < code.length && /[0-9._]/.test(code[i])) {
					i++;
				}

				push(code.slice(s, i), 4);
				continue;
			}

			if (/[a-zA-Z_$]/.test(c)) {
				let s = i;

				while (i < code.length && isIdentifier(code[i])) {
					i++;
				}

				const word = code.slice(s, i);

				let type = 0;

				if (keywords.has(word)) {
					type = 1;
				} else if (lang === 'css') {
					let j = i;

					while (j < code.length && /\s/.test(code[j])) {
						j++;
					}

					if (code[j] === ':') {
						type = 1;
					}
				} else if (lang === 'html') {
					let p = s - 1;

					while (p >= 0 && /\s/.test(code[p])) {
						p--;
					}

					if (code[p] === '<' || (code[p] === '/' && code[p - 1] === '<')) {
						type = 1;
					}
				}

				if (type === 0) {
					let j = i;

					while (j < code.length && /\s/.test(code[j])) {
						j++;
					}

					if (code[j] === '(') {
						type = 2;
					}
				}

				push(word, type);
				continue;
			}

			push(c, 0);
			i++;
		}

		return {
			codeBlock: tokens,
			unified_codeBlock: tokens.map((t) => ({
				content: t.codeContent,
				type: TYPE_MAP[t.highlightType],
			})),
		};
	}

	static toTableMetadata(arr, { hyperlink = true, citation = true, latex = true, deeplink = true } = {}) {
		if (!Array.isArray(arr) || !arr.every((row) => Array.isArray(row) && row.every((cell) => typeof cell === 'string'))) {
			throw new TypeError('Table must be a nested array of strings');
		}

		const [header, ...rows] = arr;

		const maxLen = Math.max(header.length, ...rows.map((r) => r.length));

		const normalize = (r) => [...r, ...Array(maxLen - r.length).fill('')];

		const unified_rows = [
			{
				is_header: true,
				cells: normalize(header),
			},
			...rows.map((r) => ({
				is_header: false,
				cells: normalize(r),
			})),
		].map((row) => {
			const markdown_cells = row.cells.map((cell) => {
				const extracted = extractIE(cell, { hyperlink, citation, latex, deeplink });

				return {
					text: extracted.text,
					...(extracted.inline_entities.length ? { inline_entities: extracted.inline_entities } : {}),
				};
			});

			return {
				...row,
				...(markdown_cells.some((c) => c.inline_entities?.length) ? { markdown_cells } : {}),
			};
		});

		const rowsMeta = unified_rows.map((r) => ({
			items: r.cells,
			...(r.is_header ? { isHeading: true } : {}),
		}));

		return {
			title: '',
			rows: rowsMeta,
			unified_rows,
		};
	}

	static isMetaSignature(verificationMetadata) {
		const chain = verificationMetadata?.proofs?.[0]?.certificateChain?.[0];
		if (!chain) {
			return false;
		}
		const bytes = Buffer.isBuffer(chain) ? chain : Buffer.from(String(chain), 'base64');
		return !bytes.subarray(0, AIRich.PLACEHOLDER_MARKER.length).equals(AIRich.PLACEHOLDER_MARKER);
	}

	static _warnPlaceholderSignature(client) {
		if (AIRich._placeholderWarned) {
			return;
		}
		AIRich._placeholderWarned = true;
		const message = 'AIRich: verification: "placeholder" memasang proof palsu, jadi status verifikasinya FAILED dan '
			+ 'kartu ini termasker di klien yang mengaktifkan ai_rich_response_unknown_sender_verification_masking_enabled. '
			+ 'Bawaannya "auto" (proof dihilangkan, status UNKNOWN) tidak kena cabang masking itu. '
			+ 'Untuk kartu yang pasti tampil pakai Button/ButtonV2/Carousel, atau teruskan jawaban Meta AI asli lewat forwardRichResponse.';
		const logger = client?.logger ?? client?.ev?.logger;
		if (logger?.warn) {
			logger.warn({ gate: 'ai_rich_response_unknown_sender_verification_masking_enabled' }, message);
		} else {
			console.warn(message);
		}
	}

	static PLACEHOLDER_MARKER = Buffer.from(`NIXEL.MessageBuilderV${VERSION}`);

	static generateVerificationMetadata() {
		const signatureMaterial = Buffer.from(
			`\u004E\u0049\u0058\u0045\u004C\u002E\u004D\u0065\u0073\u0073\u0061\u0067\u0065\u0042\u0075\u0069\u006C\u0064\u0065\u0072\u0056${VERSION}\u002D\u0056\u0065\u0072\u0069\u0066\u0069\u0063\u0061\u0074\u0069\u006F\u006E\u0053\u0069\u0067\u006E\u0061\u0074\u0075\u0072\u0065\u002E\u004D\u0065\u0074\u0061\u0064\u0061\u0074\u0061`
		);

		const certificateMaterial = Buffer.from(
			`\u004E\u0049\u0058\u0045\u004C\u002E\u004D\u0065\u0073\u0073\u0061\u0067\u0065\u0042\u0075\u0069\u006C\u0064\u0065\u0072\u0056${VERSION}\u002D\u0043\u0065\u0072\u0074\u0069\u0066\u0069\u0063\u0061\u0074\u0065\u0043\u0068\u0061\u0069\u006E\u002E\u004D\u0065\u0074\u0061\u0064\u0061\u0074\u0061`
		);

		const signature = Buffer.concat([signatureMaterial, crypto__namespace.randomBytes(64 - signatureMaterial.length)]).toString('base64');

		const certificateChain = [
			Buffer.concat([certificateMaterial, crypto__namespace.randomBytes(684 - certificateMaterial.length)]).toString('base64'),

			Buffer.concat([certificateMaterial, crypto__namespace.randomBytes(892 - certificateMaterial.length)]).toString('base64'),
		];

		return {
			proofs: [
				{
					version: 1,
					useCase: 1,
					signature,
					certificateChain,
				},
			],
		};
	}

	static DEFAULT_BOT_JID = '867051314767696@bot';

	static wrapRichResponse(richResponseMessage, forwardWrapper = true) {
		return forwardWrapper ? { botForwardedMessage: { message: { richResponseMessage } } } : { richResponseMessage };
	}

	static LAYOUT_FIELDS = Object.freeze({
		Single: 'primitive',
		Grid: 'primitives',
		HScroll: 'primitives',
		VStack: 'primitives',
		ActionRow: 'primitives',
		AddonAction: 'primitives',
		FlexibleCountGrid: 'primitives',
		RichListItem: 'text_content',
		MultipleResponse: 'responses',
		IGSuggestedBloomCard: 'primitives',
	});

	static SECTION_TYPENAME = 'GenAIUnifiedResponseSection';

	static UNIFIED_RESPONSE_TYPENAME = 'XMSGGenAIUnifiedResponse';

	static normalizeSection(section) {
		if (!section || typeof section !== 'object' || Array.isArray(section) || typeof section.then === 'function') {
			return section;
		}
		return section.__typename ? section : { __typename: AIRich.SECTION_TYPENAME, ...section };
	}

	static newLayout(name, data, extra = {}) {
		const field = AIRich.LAYOUT_FIELDS[name] ?? (Array.isArray(data) ? 'primitives' : 'primitive');
		return {
			__typename: AIRich.SECTION_TYPENAME,
			...extra,
			view_model: {
				[field]: data,
				__typename: `GenAI${name}LayoutViewModel`,
			},
		};
	}

	_makeNode(id, section, submessage) {
		return { id: id ?? null, section: section ?? null, submessage: submessage ?? null };
	}

	_registerId(node, id) {
		if (id === undefined || id === null || id === '') return;

		if (typeof id !== 'string') {
			throw new ContentValidationError('Item id must be a string', { id });
		}

		if (this._idIndex.has(id)) {
			throw new DuplicateIdError(id);
		}

		node.id = id;
		this._idIndex.set(id, node);
	}

	_unregisterId(node) {
		if (node.id && this._idIndex.get(node.id) === node) {
			this._idIndex.delete(node.id);
		}
	}

	hasId(id) {
		return typeof id === 'string' && this._idIndex.has(id);
	}

	getIds() {
		return [...this._idIndex.keys()];
	}

	peek(id) {
		const node = this._idIndex.get(id);

		if (!node) return null;

		return {
			id: node.id,
			section: node.section,
			submessage: node.submessage,
		};
	}

	assignId(index, id) {
		if (!Number.isInteger(index) || index < 0 || index >= this._nodes.length) {
			throw new InvalidTargetError(`Node index ${index} is out of range (0-${this._nodes.length - 1})`, { index });
		}

		const node = this._nodes[index];

		if (node.id) {
			throw new AIRichError(`Node at index ${index} already has id "${node.id}"`, 'ALREADY_HAS_ID', { index, id: node.id });
		}

		this._registerId(node, id);

		return this;
	}

	_getNode(id) {
		if (typeof id !== 'string' || !id) {
			throw new ContentValidationError('Item id must be a non-empty string', { id });
		}

		const node = this._idIndex.get(id);

		if (!node) {
			throw new ItemNotFoundError(id, this.getIds());
		}

		return node;
	}

	_resolveTarget(target) {
		if (Array.isArray(target)) {
			if (target.length < 1 || target.length > 2) {
				throw new ContentValidationError('Target must be id or [id, offset]', { target });
			}

			const [id, offset = 0] = target;

			if (typeof id !== 'string' || !id) {
				throw new ContentValidationError('Target id must be a non-empty string', { target });
			}

			if (!Number.isInteger(offset)) {
				throw new ContentValidationError('Offset must be an integer', { target });
			}

			return { id, offset };
		}

		if (typeof target !== 'string' || !target) {
			throw new ContentValidationError('Target must be a non-empty id or [id, offset]', { target });
		}

		return { id: target, offset: 0 };
	}

	_resolveNodeIndex(target) {
		const { id, offset } = this._resolveTarget(target);
		const node = this._getNode(id);
		const baseIndex = this._nodes.indexOf(node);

		if (baseIndex === -1) {
			throw new InvalidTargetError(`Item id "${id}" is registered but not present in the node list (internal desync)`, { id });
		}

		const index = baseIndex + offset;

		if (index < 0 || index >= this._nodes.length) {
			throw new InvalidTargetError(`Target "${id}" with offset ${offset} resolves to index ${index}, which is out of range (0-${this._nodes.length - 1})`, { id, offset, index });
		}

		return { id, offset, baseIndex, index };
	}

	_validateSections(section) {
		if (section === undefined || section === null) {
			return [];
		}

		const items = Array.isArray(section) ? section : [section];

		if (!items.length) {
			return [];
		}

		for (const item of items) {
			if (!item || typeof item !== 'object' || Array.isArray(item)) {
				throw new ContentValidationError('Sections must be plain objects');
			}
		}

		return items.map((item) => AIRich.normalizeSection(item));
	}

	_validateSubmessages(submessage) {
		if (submessage === undefined || submessage === null) {
			return [];
		}

		const items = Array.isArray(submessage) ? submessage : [submessage];

		for (const item of items) {
			if (!item || typeof item !== 'object' || Array.isArray(item)) {
				throw new ContentValidationError('Submessages must be plain objects');
			}
		}

		return items;
	}

	_pairSubmessages(sections, submessages) {
		const n = sections.length;
		const m = submessages.length;

		if (m === 0) return sections.map(() => null);
		if (m === 1) return sections.map((_, i) => (i === 0 ? submessages[0] : null));
		if (m === n) return submessages;

		throw new ContentValidationError(`Cannot pair ${m} submessage(s) with ${n} section(s): expected 0, 1, or ${n}`, { sectionCount: n, submessageCount: m });
	}

	_addContent(section, submessage, { id, replace, insertAt } = {}) {
		this._dropSignature();

		const hasReplace = replace !== undefined && replace !== null && replace !== '';

		const hasInsertAt = insertAt !== undefined && insertAt !== null && insertAt !== '';

		if (hasReplace && hasInsertAt) {
			throw new ContentValidationError('replace and insertAt cannot be used together');
		}

		const sections = this._validateSections(section);
		const submessages = this._validateSubmessages(submessage);

		if (!sections.length && !submessages.length) {
			throw new ContentValidationError('At least one section or submessage is required');
		}

		if (id !== undefined && id !== null && id !== '' && (sections.length > 1 || (!sections.length && submessages.length > 1))) {
			throw new ContentValidationError('One id can only be assigned to one node', {
				id,
				sectionCount: sections.length,
				submessageCount: submessages.length,
			});
		}

		if (sections.length && submessages.length && submessages.length !== sections.length && submessages.length !== 1) {
			throw new ContentValidationError('Section and submessage count must match');
		}

		let newNodes;
		if (sections.length) {
			const pairedSubmessages = sections.map((_, index) => {
				if (!submessages.length) return undefined;

				return submessages.length === 1 ? submessages[0] : submessages[index];
			});

			newNodes = sections.map((currentSection, index) => {
				return this._makeNode(index === 0 ? id : null, currentSection, pairedSubmessages[index]);
			});
		} else {
			newNodes = submessages.map((currentSubmessage, index) => {
				return this._makeNode(index === 0 ? id : null, null, currentSubmessage);
			});
		}

		if (hasReplace) {
			if (newNodes.length !== 1) {
				throw new ContentValidationError('replace only supports adding exactly one node');
			}

			const target = this._resolveNodeIndex(replace);

			if (!target) {
				throw new ContentValidationError('Target node could not be resolved');
			}

			const oldNode = this._nodes[target.index];
			const newNode = newNodes[0];

			if (!newNode.id && oldNode?.id) {
				newNode.id = oldNode.id;
			}

			this._unregisterId(oldNode);

			this._nodes.splice(target.index, 1, newNode);

			if (newNode.id) {
				this._idIndex.set(newNode.id, newNode);
			}

			return this;
		}

		if (hasInsertAt) {
			const target = this._resolveNodeIndex(insertAt);

			if (!target) {
				throw new ContentValidationError('Target node could not be resolved');
			}

			const insertIndex = target.offset < 0 ? target.index : target.index + 1;

			this._nodes.splice(insertIndex, 0, ...newNodes);

			for (const node of newNodes) {
				if (node.id) {
					this._idIndex.set(node.id, node);
				}
			}

			return this;
		}

		this._nodes.push(...newNodes);

		for (const node of newNodes) {
			if (node.id) {
				this._idIndex.set(node.id, node);
			}
		}

		return this;
	}

	addSection(section, { submessage, text, ...options } = {}) {
		const paired = submessage !== undefined
			? submessage
			: text !== undefined
				? { messageType: 2, messageText: String(text) }
				: undefined;
		return this._addContent(section, paired, options);
	}

	addSubmessage(submessage, options = {}) {
		const items = this._validateSubmessages(submessage);

		if (!items.length) {
			throw new ContentValidationError('At least one submessage is required');
		}

		return this._addContent(undefined, items, options);
	}

	delete(target) {
		this._dropSignature();

		const { index } = this._resolveNodeIndex(target);
		const [oldNode] = this._nodes.splice(index, 1);

		this._unregisterId(oldNode);

		return this;
	}

	get _sections() {
		return this._nodes.filter((n) => n.section !== null).map((n) => n.section);
	}

	get _submessages() {
		return this._nodes.filter((n) => n.submessage !== null).map((n) => n.submessage);
	}

	get sections() {
		return this._sections;
	}

	get items() {
		return this._sections.flatMap((section) => {
			const vm = section?.view_model;

			if (Array.isArray(vm?.primitives)) {
				return vm.primitives;
			}

			if (vm?.primitive) {
				return [vm.primitive];
			}

			return [];
		});
	}

	text(t) {
		return this.addText(t);
	}
}

class ORich extends AIRich {}

const MessageBuilder = {
	VERSION,
	MESSAGE_BUILDER_VERSION: VERSION,
	Button,
	ButtonV2,
	Carousel,
	AIRich,
	ORich,
	Toolkit,
	A2UI,
	sendA2UIWidget,
	sendA2UI,
	sendBloksWidget,
	bloksWidget,
	bloksSection,
	a2uiText,
	a2uiImage,
	a2uiColumn,
	a2uiRow,
	a2uiCard,
	a2uiHeading,
	a2uiButton,
	a2uiDivider,
	a2uiSpacer,
	a2uiIcon,
	a2uiCheckBox,
	a2uiTextField,
	a2uiChip,
	a2uiList,
	a2uiMultipleChoice,
	a2uiTabs,
	a2uiModal,
	a2uiAction,
	a2uiSurface,
	a2uiWidget,
	A2UI_VERSION,
	A2UI_BASIC_CATALOG,
	A2UI_ROOT_ID,
	BLOKS_A2UI_TYPE,
	BLOKS_A2UI_REPLY_ACTION,
	BLOKS_A2UI_SUPPORTED_ELEMENTS,
	AIRichError,
	ItemNotFoundError,
	DuplicateIdError,
	InvalidTargetError,
	ContentValidationError,
	...MetaAI,
	...BotSignature,
	...HtmlApp,
};

for (const key of Object.keys(Extras)) {
	try {
		Object.defineProperty(MessageBuilder, key, {
			get: () => Extras[key],
			enumerable: true,
			configurable: true
		});
	} catch {}
}

const MB = MessageBuilder;

exports.A2UI = A2UI;
exports.A2UI_BASIC_CATALOG = A2UI_BASIC_CATALOG;
exports.A2UI_ROOT_ID = A2UI_ROOT_ID;
exports.A2UI_VERSION = A2UI_VERSION;
exports.AIRich = AIRich;
exports.AIRichError = AIRichError;
exports.AIRichMessage = AIRichMessage;
exports.AI_RICH_HTML_PRIMITIVE = AI_RICH_HTML_PRIMITIVE;
exports.AI_RICH_HTML_PRIMITIVE_CLASS = AI_RICH_HTML_PRIMITIVE_CLASS;
exports.AI_RICH_INLINE_ENTITIES = AI_RICH_INLINE_ENTITIES;
exports.AI_RICH_ITEMS = AI_RICH_ITEMS;
exports.AI_RICH_LAYOUTS = AI_RICH_LAYOUTS;
exports.AI_RICH_NESTED_UNIFIED_RESPONSE_TYPENAME = AI_RICH_NESTED_UNIFIED_RESPONSE_TYPENAME;
exports.AI_RICH_NODES = AI_RICH_NODES;
exports.AI_RICH_PRIMITIVES = AI_RICH_PRIMITIVES;
exports.AI_RICH_PRIMITIVES_WEB_RENDERED = AI_RICH_PRIMITIVES_WEB_RENDERED;
exports.AI_RICH_PRIMITIVES_WITHOUT_SCHEMA = AI_RICH_PRIMITIVES_WITHOUT_SCHEMA;
exports.AI_RICH_PRIMITIVE_INTERFACE = AI_RICH_PRIMITIVE_INTERFACE;
exports.AI_RICH_RESPONSE_KEYS = AI_RICH_RESPONSE_KEYS;
exports.AI_RICH_SECTION_TYPENAME = AI_RICH_SECTION_TYPENAME;
exports.AI_RICH_SUBMESSAGE_CONTENT_ITEMS = AI_RICH_SUBMESSAGE_CONTENT_ITEMS;
exports.AI_RICH_SUBMESSAGE_FACTORIES = AI_RICH_SUBMESSAGE_FACTORIES;
exports.AI_RICH_SUBMESSAGE_INLINE_IMAGE = AI_RICH_SUBMESSAGE_INLINE_IMAGE;
exports.AI_RICH_SUBMESSAGE_KINDS = AI_RICH_SUBMESSAGE_KINDS;
exports.AI_RICH_SUBMESSAGE_TABLE = AI_RICH_SUBMESSAGE_TABLE;
exports.AI_RICH_SUBMESSAGE_TEXT = AI_RICH_SUBMESSAGE_TEXT;
exports.AI_RICH_UNIFIED_RESPONSE_TYPENAME = AI_RICH_UNIFIED_RESPONSE_TYPENAME;
exports.AI_RICH_UNIFIED_RESPONSE_TYPENAME_APP = AI_RICH_UNIFIED_RESPONSE_TYPENAME_APP;
exports.AccountLinkingIntegration = AccountLinkingIntegration;
exports.AccountLinkingStatus = AccountLinkingStatus;
exports.ActionListRowType = ActionListRowType;
exports.AddonActionAlignment = AddonActionAlignment;
exports.AddonActionType = AddonActionType;
exports.BLOKS_A2UI_REPLY_ACTION = BLOKS_A2UI_REPLY_ACTION;
exports.BLOKS_A2UI_SUPPORTED_ELEMENTS = BLOKS_A2UI_SUPPORTED_ELEMENTS;
exports.BLOKS_A2UI_TYPE = BLOKS_A2UI_TYPE;
exports.BOT_SIGNATURE_ROOT_CERTIFICATE = BOT_SIGNATURE_ROOT_CERTIFICATE;
exports.BOT_SIGNATURE_ROOT_VERSION = BOT_SIGNATURE_ROOT_VERSION;
exports.BOT_SIGNATURE_USE_CASE_WA_BOT_MSG = BOT_SIGNATURE_USE_CASE_WA_BOT_MSG;
exports.BOT_SIGNATURE_VERSION = BOT_SIGNATURE_VERSION;
exports.Button = Button;
exports.ButtonV2 = ButtonV2;
exports.CalendarEventOperation = CalendarEventOperation;
exports.CalendarEventState = CalendarEventState;
exports.Carousel = Carousel;
exports.ClippyArtifactType = ClippyArtifactType;
exports.CodeBlockType = CodeBlockType;
exports.CompactEntityActionType = CompactEntityActionType;
exports.CompactEntityType = CompactEntityType;
exports.ContentValidationError = ContentValidationError;
exports.DividerType = DividerType;
exports.DuplicateIdError = DuplicateIdError;
exports.EMBEDDED_SCREEN_CONTEXTUAL_TYPENAME = EMBEDDED_SCREEN_CONTEXTUAL_TYPENAME;
exports.EMBEDDED_SCREEN_PRESENTATION = EMBEDDED_SCREEN_PRESENTATION;
exports.EMBEDDED_SCREEN_SINGLE_TYPENAME = EMBEDDED_SCREEN_SINGLE_TYPENAME;
exports.EMBEDDED_SCREEN_TABBED_TYPENAME = EMBEDDED_SCREEN_TABBED_TYPENAME;
exports.EMBEDDED_SCREEN_TAB_TYPENAME = EMBEDDED_SCREEN_TAB_TYPENAME;
exports.EMBEDDED_SCREEN_TYPENAME = EMBEDDED_SCREEN_TYPENAME;
exports.FollowUpSuggestionCategory = FollowUpSuggestionCategory;
exports.FooterActionType = FooterActionType;
exports.HTML_APP_BRIDGE = HTML_APP_BRIDGE;
exports.HTML_APP_BYTE_BUDGET = HTML_APP_BYTE_BUDGET;
exports.HTML_APP_BYTE_LIMIT = HTML_APP_BYTE_LIMIT;
exports.HTML_APP_MESSAGE_CEILING = HTML_APP_MESSAGE_CEILING;
exports.HTML_MIME_TYPE = HTML_MIME_TYPE;
exports.ImageAssetQueryStatus = ImageAssetQueryStatus;
exports.ImagineStatus = ImagineStatus;
exports.ImagineType = ImagineType;
exports.InformTreatmentRenderingType = InformTreatmentRenderingType;
exports.InvalidTargetError = InvalidTargetError;
exports.ItemNotFoundError = ItemNotFoundError;
exports.MB = MB;
exports.MESSAGE_BUILDER_VERSION = VERSION;
exports.MapItemMarkerType = MapItemMarkerType;
exports.MapQueryStatus = MapQueryStatus;
exports.MediaHorizontalAlignment = MediaHorizontalAlignment;
exports.MediaShape = MediaShape;
exports.MediaVerticalAlignment = MediaVerticalAlignment;
exports.MessageBuilder = MessageBuilder;
exports.MultipleResponseLayoutType = MultipleResponseLayoutType;
exports.ORich = ORich;
exports.OrchestratorSearchEngine = OrchestratorSearchEngine;
exports.PlaceDetailsItemType = PlaceDetailsItemType;
exports.PlaceOpeningStatus = PlaceOpeningStatus;
exports.PlacePriceLevel = PlacePriceLevel;
exports.PostOrientation = PostOrientation;
exports.PostType = PostType;
exports.ProductSourceType = ProductSourceType;
exports.ProfessionalConsentStatus = ProfessionalConsentStatus;
exports.QuotaUpsellMeterUsageType = QuotaUpsellMeterUsageType;
exports.SearchPlannerStepStatus = SearchPlannerStepStatus;
exports.SocialEntityItemType = SocialEntityItemType;
exports.SourceApp = SourceApp;
exports.SourceProvider = SourceProvider;
exports.SportsGameStatus = SportsGameStatus;
exports.SportsLeague = SportsLeague;
exports.SportsSeasonType = SportsSeasonType;
exports.TaskStatus = TaskStatus;
exports.ThinkingIcon = ThinkingIcon;
exports.ThreadSurfingActionType = ThreadSurfingActionType;
exports.ThreadSurfingEntityType = ThreadSurfingEntityType;
exports.Toolkit = Toolkit;
exports.UnifiedResponseMessageGroupKind = UnifiedResponseMessageGroupKind;
exports.UnifiedResponseSectionType = UnifiedResponseSectionType;
exports.VERSION = VERSION;
exports.WidgetCtaKind = WidgetCtaKind;
exports.WidgetCtaState = WidgetCtaState;
exports.a2uiAction = a2uiAction;
exports.a2uiButton = a2uiButton;
exports.a2uiCard = a2uiCard;
exports.a2uiCheckBox = a2uiCheckBox;
exports.a2uiChip = a2uiChip;
exports.a2uiColumn = a2uiColumn;
exports.a2uiDivider = a2uiDivider;
exports.a2uiHeading = a2uiHeading;
exports.a2uiIcon = a2uiIcon;
exports.a2uiImage = a2uiImage;
exports.a2uiList = a2uiList;
exports.a2uiModal = a2uiModal;
exports.a2uiMultipleChoice = a2uiMultipleChoice;
exports.a2uiRow = a2uiRow;
exports.a2uiSpacer = a2uiSpacer;
exports.a2uiSurface = a2uiSurface;
exports.a2uiTabs = a2uiTabs;
exports.a2uiText = a2uiText;
exports.a2uiTextField = a2uiTextField;
exports.a2uiWidget = a2uiWidget;
exports.accountLinkingApp = accountLinkingApp;
exports.accountLinkingSection = accountLinkingSection;
exports.actionGroupButton = actionGroupButton;
exports.actionGroupSection = actionGroupSection;
exports.actionListRow = actionListRow;
exports.actionListSection = actionListSection;
exports.addonActionSection = addonActionSection;
exports.aiRichContentItems = aiRichContentItems;
exports.aiRichInlineImage = aiRichInlineImage;
exports.aiRichSubmessage = aiRichSubmessage;
exports.aiRichTable = aiRichTable;
exports.aiRichText = aiRichText;
exports.autoHeight = autoHeight;
exports.bloksSection = bloksSection;
exports.bloksWidget = bloksWidget;
exports.bloomCardSection = bloomCardSection;
exports.botMediaMetadata = botMediaMetadata;
exports.botSourcesMetadata = botSourcesMetadata;
exports.buildDefaultBizNodes = buildDefaultBizNodes;
exports.calendarEvent = calendarEvent;
exports.calendarWidgetSection = calendarWidgetSection;
exports.chainOfThoughtSection = chainOfThoughtSection;
exports.chainingSuggestionSection = chainingSuggestionSection;
exports.checkHtmlApp = checkHtmlApp;
exports.collectTypenames = collectTypenames;
exports.commentSection = commentSection;
exports.compactEntitySection = compactEntitySection;
exports.constructSignaturePayload = constructSignaturePayload;
exports.contextualSourcesSection = contextualSourcesSection;
exports.customSection = customSection;
exports.dataUri = dataUri;
exports.decodeAIRich = decodeAIRich;
exports.decodeBloksWidget = decodeBloksWidget;
exports.default = MessageBuilder;
exports.dividerSection = dividerSection;
exports.embeddedScreen = embeddedScreen;
exports.embeddedTab = embeddedTab;
exports.embeddedTabbedContent = embeddedTabbedContent;
exports.fileLinkSection = fileLinkSection;
exports.fileSection = fileSection;
exports.footerActionSection = footerActionSection;
exports.formatNativeFlowButtons = formatNativeFlowButtons;
exports.forwardRichResponse = forwardRichResponse;
exports.fusedComparisonColumn = fusedComparisonColumn;
exports.fusedComparisonCta = fusedComparisonCta;
exports.fusedComparisonRow = fusedComparisonRow;
exports.fusedComparisonSection = fusedComparisonSection;
exports.getAIRichClass = getAIRichClass;
exports.htmlMedia = htmlMedia;
exports.htmlSection = htmlSection;
exports.imageSection = imageSection;
exports.isParsableCertificateChain = isParsableCertificateChain;
exports.latexSection = latexSection;
exports.loadBotSignatureRoot = loadBotSignatureRoot;
exports.locationPermissionSection = locationPermissionSection;
exports.lockHeight = lockHeight;
exports.mapSection = mapSection;
exports.mediaGridSection = mediaGridSection;
exports.mediaItem = mediaItem;
exports.multipleResponseSection = multipleResponseSection;
exports.placeEntityItem = placeEntityItem;
exports.placeItem = placeItem;
exports.plannerSnippetSection = plannerSnippetSection;
exports.plannerStep = plannerStep;
exports.prepareFileArtifact = prepareFileArtifact;
exports.productEntityItem = productEntityItem;
exports.professionalConsentSection = professionalConsentSection;
exports.progressSection = progressSection;
exports.quizQuestion = quizQuestion;
exports.quizSection = quizSection;
exports.quotaUpsellButton = quotaUpsellButton;
exports.quotaUpsellSection = quotaUpsellSection;
exports.readEmbeddedSections = readEmbeddedSections;
exports.readEmbeddedTabs = readEmbeddedTabs;
exports.readRichMessage = readRichMessage;
exports.readSignedRichResponse = readSignedRichResponse;
exports.reminderSection = reminderSection;
exports.scrollControls = scrollControls;
exports.searchAdSection = searchAdSection;
exports.searchPlannerSection = searchPlannerSection;
exports.searchResultV2Section = searchResultV2Section;
exports.sendA2UI = sendA2UI;
exports.sendA2UIWidget = sendA2UIWidget;
exports.sendAIRichMessage = sendAIRichMessage;
exports.sendBloksWidget = sendBloksWidget;
exports.sendHtmlApp = sendHtmlApp;
exports.sendHtmlArtifact = sendHtmlArtifact;
exports.sendHtmlDocument = sendHtmlDocument;
exports.setAIRichClass = setAIRichClass;
exports.sideBySideSurveyItem = sideBySideSurveyItem;
exports.socialEntityItem = socialEntityItem;
exports.spacerSection = spacerSection;
exports.sportsSection = sportsSection;
exports.taskSection = taskSection;
exports.thinkingSection = thinkingSection;
exports.threadSurfingItem = threadSurfingItem;
exports.timestampPlaceholderSection = timestampPlaceholderSection;
exports.transparencySection = transparencySection;
exports.transparencySignal = transparencySignal;
exports.verifyBotSignature = verifyBotSignature;
exports.verifyRichResponseSignature = verifyRichResponseSignature;
exports.videoSection = videoSection;
exports.wireBytes = wireBytes;
exports.wrapViewOnce = wrapViewOnce;
