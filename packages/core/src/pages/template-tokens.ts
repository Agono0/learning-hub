/**
 * Placeholder tokens for page templates (spec 04 PGS-260). Pure: `expandTemplate` turns the closed
 * set of built in tokens into text and reports what it could not expand. Named user variables
 * (`templates/variables.ts`) are a separate layer; pass their names as `knownVariables` so they are
 * left for that layer without a warning.
 *
 * Rules applied here:
 * - A token is `{{name}}` or `{{name:format}}`; name is one of TEMPLATE_TOKENS (rule 1).
 * - `date` takes a named format only: iso, short, long, weekday. Never a free pattern (rule 2).
 * - `cursor` marks where the caret lands. Only the first counts; later ones are removed (rule 3).
 * - An unknown token, or a known token with a bad format, stays literal and is reported (rule 4).
 * - A backslash before the first brace writes a literal `{{` (rule 5).
 * - Nothing expands inside fenced code blocks or inline code (rule 6).
 * - Date and time use the zone and locale on the request, not the server zone (rule 7).
 * - Expansion runs on the inserted text only, so text already on the page is never touched (rule 8).
 */
export const TEMPLATE_TOKENS = [
  'date',
  'time',
  'title',
  'user',
  'workspace',
  'uuid',
  'cursor',
] as const
export type TemplateToken = (typeof TEMPLATE_TOKENS)[number]
export const DATE_FORMATS = ['iso', 'short', 'long', 'weekday'] as const
export type DateFormat = (typeof DATE_FORMATS)[number]

export interface TemplateContext {
  /** Epoch milliseconds of the apply request. */
  now: number
  /** IANA zone from the apply request. Falls back to UTC, never to the server zone. */
  timeZone?: string
  /** BCP 47 locale for month and weekday names. */
  locale?: string
  title?: string
  user?: string
  workspace?: string
  /** Injected so a test is deterministic. */
  uuid?: () => string
  /** Names owned by the variable layer; left as text without a warning. */
  knownVariables?: ReadonlySet<string>
}

export type TokenWarningReason = 'unknown_token' | 'bad_format'
export interface TokenWarning {
  token: string
  reason: TokenWarningReason
  /** Offset of the token in the input text. */
  at: number
}

export interface TemplateExpansion {
  text: string
  /** Offset in `text` where the caret lands, or null when there was no cursor token. */
  cursor: number | null
  warnings: TokenWarning[]
}

const TOKEN = /\\(\{\{)|\{\{\s*([A-Za-z0-9_]+)(?::([A-Za-z0-9_]+))?\s*\}\}/g
const INLINE_CODE = /(`+)(?:(?!\1)[^])*?\1/g
const FENCE = /^ {0,3}(`{3,}|~{3,})/

function parts(now: number, timeZone: string) {
  const out: Record<string, string> = {}
  for (const p of new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(now)))
    out[p.type] = p.value
  return out
}

function safeZone(zone?: string): string {
  if (!zone) return 'UTC'
  try {
    new Intl.DateTimeFormat('en', { timeZone: zone })
    return zone
  } catch {
    return 'UTC'
  }
}

export function formatTemplateDate(
  now: number,
  format: DateFormat,
  timeZone?: string,
  locale = 'en',
): string {
  const zone = safeZone(timeZone)
  if (format === 'iso') {
    const p = parts(now, zone)
    return `${p.year}-${p.month}-${p.day}`
  }
  const options: Intl.DateTimeFormatOptions =
    format === 'weekday'
      ? { weekday: 'long' }
      : { dateStyle: format === 'short' ? 'short' : 'long' }
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: zone }).format(new Date(now))
}

export function formatTemplateTime(now: number, timeZone?: string): string {
  const p = parts(now, safeZone(timeZone))
  return `${p.hour}:${p.minute}`
}

/** Splits text into spans that may expand and spans that may not (fenced code blocks). */
function segments(text: string): { text: string; code: boolean }[] {
  const out: { text: string; code: boolean }[] = []
  const lines = text.split('\n')
  let fence: string | null = null
  const add = (chunk: string, code: boolean) => {
    const last = out[out.length - 1]
    if (last && last.code === code) last.text += chunk
    else out.push({ text: chunk, code })
  }
  lines.forEach((line, i) => {
    const chunk = line + (i < lines.length - 1 ? '\n' : '')
    const match = FENCE.exec(line)
    if (fence === null) {
      if (match) {
        fence = match[1]
        add(chunk, true)
      } else add(chunk, false)
      return
    }
    add(chunk, true)
    // A closing fence uses the same character, is at least as long and has nothing after it.
    if (
      match &&
      match[1][0] === fence[0] &&
      match[1].length >= fence.length &&
      line.trim() === match[1]
    )
      fence = null
  })
  return out
}

export function expandTemplate(input: string, ctx: TemplateContext): TemplateExpansion {
  const warnings: TokenWarning[] = []
  let out = ''
  let cursor: number | null = null
  let offset = 0
  const known = ctx.knownVariables
  const expandText = (text: string, base: number) => {
    let last = 0
    for (const m of text.matchAll(TOKEN)) {
      const at = m.index ?? 0
      out += text.slice(last, at)
      last = at + m[0].length
      if (m[1]) {
        out += m[1]
        continue
      }
      const name = m[2],
        format = m[3]
      const literal = () => {
        out += m[0]
      }
      if (!(TEMPLATE_TOKENS as readonly string[]).includes(name)) {
        if (!known?.has(name))
          warnings.push({ token: m[0], reason: 'unknown_token', at: base + at })
        literal()
        continue
      }
      switch (name as TemplateToken) {
        case 'date': {
          const f = format ?? 'iso'
          if (!(DATE_FORMATS as readonly string[]).includes(f)) {
            warnings.push({ token: m[0], reason: 'bad_format', at: base + at })
            literal()
          } else out += formatTemplateDate(ctx.now, f as DateFormat, ctx.timeZone, ctx.locale)
          break
        }
        case 'time':
          if (format) {
            warnings.push({ token: m[0], reason: 'bad_format', at: base + at })
            literal()
          } else out += formatTemplateTime(ctx.now, ctx.timeZone)
          break
        case 'cursor':
          if (format) {
            warnings.push({ token: m[0], reason: 'bad_format', at: base + at })
            literal()
          } else if (cursor === null) cursor = out.length
          break
        default: {
          if (format) {
            warnings.push({ token: m[0], reason: 'bad_format', at: base + at })
            literal()
            break
          }
          if (name === 'title') out += ctx.title ?? ''
          else if (name === 'user') out += ctx.user ?? ''
          else if (name === 'workspace') out += ctx.workspace ?? ''
          else out += (ctx.uuid ?? (() => globalThis.crypto.randomUUID()))()
        }
      }
    }
    out += text.slice(last)
  }
  for (const seg of segments(input)) {
    if (seg.code) {
      out += seg.text
      offset += seg.text.length
      continue
    }
    // Inline code inside prose is copied through; the prose around it expands.
    let last = 0
    for (const m of seg.text.matchAll(INLINE_CODE)) {
      const at = m.index ?? 0
      expandText(seg.text.slice(last, at), offset + last)
      out += m[0]
      last = at + m[0].length
    }
    expandText(seg.text.slice(last), offset + last)
    offset += seg.text.length
  }
  return { text: out, cursor, warnings }
}

/** Names of built in tokens the text uses, for the editor's insert menu and preview. */
export function usedTemplateTokens(text: string): TemplateToken[] {
  const seen: TemplateToken[] = []
  for (const m of text.matchAll(TOKEN)) {
    if (m[1]) continue
    const name = m[2] as TemplateToken
    if ((TEMPLATE_TOKENS as readonly string[]).includes(name) && !seen.includes(name))
      seen.push(name)
  }
  return seen
}
