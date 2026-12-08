/**
 * Plugin widget data access (spec 06.06 DSG-505).
 *
 * A plugin widget never touches the database: it declares a `dataHref` and the host fetches it under
 * caps. Responses are capped in size and item count, a request times out at five seconds and is not
 * retried more than twice, no credentials leave the app origin, and every field is rendered as text
 * so markup in a plugin's payload shows up as characters instead of running.
 */
export const PLUGIN_LIMITS = {
  /** Bytes of a response body the host will read (rule 2). */
  maxBytes: 32 * 1024,
  /** Items the host will pass on (rule 2). */
  maxItems: 20,
  /** One request's time budget (rule 3). */
  timeoutMs: 5_000,
  /** Retries after the first attempt (rule 3). */
  maxRetries: 2,
} as const

export type PluginFailureCode =
  'too_large' | 'bad_json' | 'bad_shape' | 'timeout' | 'network' | 'refused'

export interface PluginItem {
  title: string
  detail?: string
  href?: string
}

export type PluginRead =
  | { ok: true; items: PluginItem[]; truncated: boolean }
  | { ok: false; code: PluginFailureCode; message: string }

const utf8Bytes = (text: string): number => {
  let bytes = 0
  for (const character of text) {
    const code = character.codePointAt(0) ?? 0
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4
  }
  return bytes
}

/**
 * Read a plugin's response body under the caps (rule 2). A body over the byte cap is refused before
 * parsing; more than 20 items is truncated with a note rather than refused.
 */
export function readPluginResponse(raw: string): PluginRead {
  if (utf8Bytes(raw) > PLUGIN_LIMITS.maxBytes) {
    return { ok: false, code: 'too_large', message: 'This widget sent more data than it may.' }
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, code: 'bad_json', message: 'This widget sent data that is not JSON.' }
  }
  const items = (parsed as { items?: unknown })?.items
  if (!Array.isArray(items)) {
    return { ok: false, code: 'bad_shape', message: 'This widget sent data without a list.' }
  }
  const kept = items.slice(0, PLUGIN_LIMITS.maxItems)
  const clean: PluginItem[] = []
  for (const item of kept) {
    if (!item || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    const title = typeof record.title === 'string' ? record.title : null
    if (title === null) continue
    clean.push({
      title,
      ...(typeof record.detail === 'string' ? { detail: record.detail } : {}),
      ...(typeof record.href === 'string' ? { href: record.href } : {}),
    })
  }
  return { ok: true, items: clean, truncated: items.length > kept.length }
}

/** Rule 5: markup is escaped so a field always renders as characters, never as an element. */
export function escapeText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** True when a field carried markup, so the card can show the characters and log the attempt. */
export function carriesMarkup(value: string): boolean {
  return /[<>]/.test(value)
}

/**
 * Rule 4: a plugin data URL outside the app origin is fetched without cookies or credentials, so a
 * plugin cannot borrow the learner's session from somewhere else.
 */
export function sendsCredentials(url: string, appOrigin: string): boolean {
  try {
    return new URL(url).origin === new URL(appOrigin).origin
  } catch {
    return false
  }
}

/**
 * Rule 4 where the fetch actually happens. A plugin's `dataHref` is an app-relative API path - the
 * dashboard fetches it through the app's own transport - so a plugin must not be able to point that
 * transport at an address on another origin. Anything that is not a single-slash path is refused
 * before a request is made: absolute URLs, protocol-relative `//host` paths, and anything carrying
 * whitespace or a backslash, which some parsers read as a different address than this one does.
 */
export function isAppRelativePath(href: string): boolean {
  if (!href.startsWith('/') || href.startsWith('//')) return false
  return !/[\s\\]/.test(href)
}

/** Rule 3: the host retries at most twice, and never a refusal or an oversized body. */
export function shouldRetry(code: PluginFailureCode, attemptsSoFar: number): boolean {
  if (attemptsSoFar > PLUGIN_LIMITS.maxRetries) return false
  return code === 'timeout' || code === 'network'
}

export interface PluginDescriptor {
  id: string
  name: string
  version: string
  dataHref?: string
}

export interface PluginLoad {
  descriptor: PluginDescriptor
  /** A descriptor that fails validation is listed as disabled with this reason (rule 6). */
  disabledReason: string | null
}

/** Rule 6: validate a descriptor at load; a broken one is disabled with a reason, not dropped. */
export function loadPlugin(descriptor: PluginDescriptor): PluginLoad {
  const missing: string[] = []
  if (!descriptor.id?.trim()) missing.push('id')
  if (!descriptor.name?.trim()) missing.push('name')
  if (!descriptor.version?.trim()) missing.push('version')
  if (descriptor.dataHref && !/^https?:\/\//.test(descriptor.dataHref)) {
    return {
      descriptor,
      disabledReason: `The data address of "${descriptor.name}" is not a web address.`,
    }
  }
  if (missing.length) {
    return {
      descriptor,
      disabledReason: `The plugin "${descriptor.id || 'unnamed'}" is missing its ${missing.join(', ')}.`,
    }
  }
  return { descriptor, disabledReason: null }
}

/** Rule 7: a plugin widget never writes; writing needs a separate permission surface. */
export function pluginCanWrite(): false {
  return false
}
