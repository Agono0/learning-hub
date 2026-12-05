/**
 * The message channel between an embed and its parent page (EMB-003, spec
 * 14.10).
 *
 * The embed talks to the page that frames it through a restricted channel,
 * restricted both ways:
 *
 * - The embed sends only two message kinds: its height, and a "submitted"
 *   notice with no content. No answer, no field value, no respondent id and
 *   no token ever crosses to the parent (rule 4).
 * - The parent must opt in by sending the hello message first; without it the
 *   embed sends nothing (rule 3). The embed checks `event.origin` against the
 *   owner's allow-list before acting on any parent message and ignores
 *   anything else silently (rule 2), and an unknown kind is ignored, not
 *   logged with its payload (rule 5).
 * - `targetOrigin` is always the explicit origin that opted in, never `*`
 *   (rule 6), and height messages are throttled so a resize storm cannot
 *   flood the parent (rule 9).
 *
 * The pure decisions live here so tests can pin them; the client script is a
 * static string this module returns, so a test can grep exactly what ships.
 */

/** The only message kinds the channel defines. */
export const EMBED_MESSAGES = {
  /** Parent → embed: the opt-in. Without it the embed sends nothing. */
  hello: 'learning-hub:embed:hello',
  /** Embed → parent: the current document height, a number and nothing else. */
  height: 'learning-hub:embed:height',
  /** Embed → parent: the form was submitted. Carries no content (rule 1). */
  submitted: 'learning-hub:embed:submitted',
} as const

/** The minimum gap between two height messages (rule 9). */
export const EMBED_HEIGHT_MIN_INTERVAL_MS = 200

/**
 * Whether a parent origin may talk to this embed. "Anyone" still means anyone
 * over HTTPS (localhost over HTTP for development), matching the
 * frame-ancestors stance: never a wildcard.
 */
export function isFrameOriginAllowed(
  origin: string,
  settings: { mode: 'restricted' | 'anyone'; origins: readonly string[] },
): boolean {
  if (settings.mode === 'anyone')
    return /^https:\/\//.test(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
  return settings.origins.includes(origin)
}

/** The height throttle: at most one message per interval (rule 9). */
export function shouldSendHeight(
  now: number,
  lastSentAt: number,
  minIntervalMs: number = EMBED_HEIGHT_MIN_INTERVAL_MS,
): boolean {
  return now - lastSentAt >= minIntervalMs
}

/**
 * The client script the embed page loads from our origin (EMB-002 rule 3). It
 * reads its config from a non-executable JSON script tag, so the page's CSP
 * needs no inline-script exception. Static on purpose: a test greps exactly
 * what ships.
 */
export function embedClientJs(): string {
  return `(function () {
  'use strict'
  var configEl = document.getElementById('lh-embed-config')
  if (!configEl) return
  var config
  try {
    config = JSON.parse(configEl.textContent || '{}')
  } catch (e) {
    return
  }
  var allowed = function (origin) {
    if (config.mode === 'anyone')
      return /^https:\\/\\//.test(origin) || /^http:\\/\\/(localhost|127\\.0\\.0\\.1)(:\\d+)?$/.test(origin)
    return (config.origins || []).indexOf(origin) !== -1
  }
  // Nothing is sent until a parent we trust opts in (rule 3).
  var parent = null
  var lastHeight = 0
  var sentSubmitted = false
  function post(kind, data) {
    // targetOrigin is always the explicit origin that opted in, never '*'.
    if (parent) window.parent.postMessage(Object.assign({ kind: kind }, data), parent)
  }
  function sendHeight() {
    var now = Date.now()
    if (now - lastHeight < ${EMBED_HEIGHT_MIN_INTERVAL_MS}) return
    lastHeight = now
    post('${EMBED_MESSAGES.height}', { height: document.body ? document.body.scrollHeight : 0 })
  }
  window.addEventListener('message', function (event) {
    // Only the hello kind is acted on; anything else is ignored, not logged
    // with its payload (rule 5), and the origin is checked first (rule 2).
    if (!event.data || event.data.kind !== '${EMBED_MESSAGES.hello}') return
    if (!allowed(event.origin)) return
    parent = event.origin
    sendHeight()
    // The submitted notice carries no content (rule 1).
    if (config.submitted && !sentSubmitted) {
      sentSubmitted = true
      post('${EMBED_MESSAGES.submitted}', {})
    }
  })
  if (typeof ResizeObserver !== 'undefined' && document.body)
    new ResizeObserver(sendHeight).observe(document.body)
})()
`
}
