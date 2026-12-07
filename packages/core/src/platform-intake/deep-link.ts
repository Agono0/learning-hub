/**
 * @file deep-link.ts
 * @description Custom-scheme deep link parsing for every platform (spec 25, PLAT-201, PLAT-538, PLAT-543).
 *
 * Pure, no I/O. A link is untrusted input: it is length-capped before parsing, validated against a fixed
 * action registry, and resolves only to an in-app route. Links navigate and prefill, they never mutate:
 * no action here writes data, and `confirmRequired` marks the ones that land on a screen that asks first.
 * Anything malformed, unknown, or carrying a secret is rejected, and the caller falls back to home.
 */

export const DEEP_LINK_SCHEME = 'learninghub'

/** Links longer than this many bytes are rejected before any parsing (PLAT-538 rule 4, proposal). */
export const MAX_DEEP_LINK_BYTES = 8 * 1024

/** Parameter names that look like secrets. A link carrying one is rejected whole (PLAT-543 rule 2). */
const SECRET_PARAM =
  /^(token|secret|password|passwd|pwd|key|apikey|api_key|auth|authorization|code|session|sid|bearer|jwt|signature|sig|invite)$/i
const SECRET_LIKE_SUBSTRING = /(token|secret|passw|apikey|api-key|credential)/i

export type DeepLinkRejection =
  | 'too_long'
  | 'not_a_string'
  | 'empty'
  | 'control_characters'
  | 'unparseable'
  | 'wrong_scheme'
  | 'credentials_in_url'
  | 'secret_parameter'
  | 'fragment_not_allowed'
  | 'unknown_action'
  | 'invalid_parameter'
  | 'duplicate_parameter'

interface ParamRule {
  /** True when the parameter must be present. */
  required?: boolean
  /** Allowed shape of the decoded value. */
  pattern: RegExp
  maxLength: number
}

interface ActionDef {
  /** The in-app path the action opens. */
  path: string
  /** Parameter name to the query-string key it becomes on the route (or null to use the same name). */
  params: Record<string, ParamRule & { as?: string }>
  /** True when the destination screen asks the user to confirm before anything changes (PLAT-543 rule 1). */
  confirmRequired: boolean
  /** True when the destination needs a signed-in account (PLAT-541 rule 2). */
  needsAccount: boolean
}

const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/
const FREE_TEXT = /^[^\u0000-\u001f\u007f<>]{1,200}$/u

/** The action registry. A link action is added here, after a security review, and nowhere else. */
export const DEEP_LINK_ACTIONS = {
  today: { path: '/', params: {}, confirmRequired: false, needsAccount: false },
  planner: { path: '/planner', params: {}, confirmRequired: false, needsAccount: false },
  review: { path: '/review', params: {}, confirmRequired: false, needsAccount: false },
  inbox: { path: '/inbox', params: {}, confirmRequired: false, needsAccount: false },
  focus: { path: '/focus', params: {}, confirmRequired: false, needsAccount: false },
  notes: {
    path: '/notes',
    params: { id: { pattern: ID, maxLength: 64, as: 'note' } },
    confirmRequired: false,
    needsAccount: false,
  },
  search: {
    path: '/search',
    params: { q: { pattern: FREE_TEXT, maxLength: 200, required: true } },
    confirmRequired: false,
    needsAccount: false,
  },
  devices: { path: '/settings/devices', params: {}, confirmRequired: true, needsAccount: true },
  import: { path: '/exports', params: {}, confirmRequired: true, needsAccount: true },
} as const satisfies Record<string, ActionDef>

export type DeepLinkActionId = keyof typeof DEEP_LINK_ACTIONS

export type ParsedDeepLink =
  | {
      ok: true
      action: DeepLinkActionId
      /** The in-app route, query included, built only from registry paths and validated values. */
      route: string
      params: Record<string, string>
      confirmRequired: boolean
      needsAccount: boolean
    }
  | { ok: false; reason: DeepLinkRejection }

const reject = (reason: DeepLinkRejection): ParsedDeepLink => ({ ok: false, reason })

/** UTF-8 byte length without Buffer, so this runs in a webview and in the worker. */
export function utf8ByteLength(text: string): number {
  let bytes = 0
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0
    bytes += cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4
  }
  return bytes
}

/** Parse and validate a custom-scheme link. Never throws. */
export function parseDeepLink(raw: unknown): ParsedDeepLink {
  if (typeof raw !== 'string') return reject('not_a_string')
  // Cheap guard first: a string over the cap in UTF-16 units is already over it in most cases, and the exact
  // byte count runs only on strings that could still fit.
  if (raw.length > MAX_DEEP_LINK_BYTES || utf8ByteLength(raw) > MAX_DEEP_LINK_BYTES) {
    return reject('too_long')
  }
  const text = raw.trim()
  if (text === '') return reject('empty')
  if (/[\u0000-\u001f\u007f]/.test(text)) return reject('control_characters')

  let url: URL
  try {
    url = new URL(text)
  } catch {
    return reject('unparseable')
  }
  if (url.protocol !== `${DEEP_LINK_SCHEME}:`) return reject('wrong_scheme')
  if (url.username !== '' || url.password !== '') return reject('credentials_in_url')
  // A fragment is where share tokens travel on web links. A scheme link never carries one.
  if (url.hash !== '') return reject('fragment_not_allowed')

  // learninghub://notes?id=x puts the action in the host, learninghub:///notes and learninghub:notes put it in the path.
  const actionName = (
    url.hostname ||
    url.pathname.replace(/^\/+/, '').split('/')[0] ||
    ''
  ).toLowerCase()
  const extraPath = url.hostname ? url.pathname.replace(/^\/+|\/+$/g, '') : ''
  if (extraPath !== '') return reject('unknown_action')
  if (!Object.prototype.hasOwnProperty.call(DEEP_LINK_ACTIONS, actionName)) {
    return reject('unknown_action')
  }
  const def = DEEP_LINK_ACTIONS[actionName as DeepLinkActionId] as ActionDef

  const seen = new Set<string>()
  const params: Record<string, string> = {}
  for (const [name, value] of url.searchParams) {
    if (SECRET_PARAM.test(name) || SECRET_LIKE_SUBSTRING.test(name))
      return reject('secret_parameter')
    if (seen.has(name)) return reject('duplicate_parameter')
    seen.add(name)
    // `name` is whatever the link asked for, and `def.params` is a plain object, so a prototype
    // member (`constructor`, `toString`) reads as a rule and the checks below run against a function.
    if (!Object.hasOwn(def.params, name)) return reject('invalid_parameter')
    const rule = def.params[name]
    if (value.length > rule.maxLength || !rule.pattern.test(value))
      return reject('invalid_parameter')
    params[name] = value
  }
  for (const [name, rule] of Object.entries(def.params)) {
    if (rule.required && !(name in params)) return reject('invalid_parameter')
  }

  const query = new URLSearchParams()
  for (const [name, value] of Object.entries(params)) {
    query.set(def.params[name]?.as ?? name, value)
  }
  const qs = query.toString()
  return {
    ok: true,
    action: actionName as DeepLinkActionId,
    route: qs ? `${def.path}?${qs}` : def.path,
    params,
    confirmRequired: def.confirmRequired,
    needsAccount: def.needsAccount,
  }
}

/** Build a link for an action. Throws on an unknown action or an invalid value, so a typo cannot ship. */
export function buildDeepLink(
  action: DeepLinkActionId,
  params: Record<string, string> = {},
): string {
  const link = `${DEEP_LINK_SCHEME}://${action}${
    Object.keys(params).length ? `?${new URLSearchParams(params).toString()}` : ''
  }`
  const parsed = parseDeepLink(link)
  if (!parsed.ok) throw new Error(`invalid deep link: ${parsed.reason}`)
  return link
}
