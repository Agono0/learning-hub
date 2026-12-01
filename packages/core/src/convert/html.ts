/**
 * The small HTML scanning helpers the conversion modules share (spec 17.09). Nothing here parses a
 * whole document: the converter walks tags, and every helper is total, so bad markup never throws.
 */
const VOID_TAGS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
])

const TAG_SOURCE = '<(/?)([a-zA-Z][a-zA-Z0-9:-]*)((?:"[^"]*"|\'[^\']*\'|[^>"\'])*?)(/?)>'

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  mdash: '—',
  ndash: '–',
  hellip: '…',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  laquo: '«',
  raquo: '»',
  copy: '©',
  reg: '®',
  trade: '™',
  middot: '·',
  bull: '•',
  times: '×',
  divide: '÷',
  deg: '°',
  euro: '€',
  pound: '£',
  yen: '¥',
  sect: '§',
  para: '¶',
  dagger: '†',
  prime: '′',
  larr: '←',
  rarr: '→',
  harr: '↔',
  le: '≤',
  ge: '≥',
  ne: '≠',
  minus: '−',
  shy: '',
  zwnj: '',
  zwj: '',
}

export function decodeEntities(text: string): string {
  return text.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);/g, (whole, body: string) => {
    if (body.startsWith('#x') || body.startsWith('#X')) {
      const code = Number.parseInt(body.slice(2), 16)
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : whole
    }
    if (body.startsWith('#')) {
      const code = Number.parseInt(body.slice(1), 10)
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : whole
    }
    const named = NAMED_ENTITIES[body.toLowerCase()]
    return named === undefined ? whole : named
  })
}

export function parseAttrs(raw: string): Record<string, string> {
  const attrs: Record<string, string> = {}
  const re = /([a-zA-Z_:][a-zA-Z0-9_:.-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g
  let match: RegExpExecArray | null = re.exec(raw)
  while (match !== null) {
    const name = match[1].toLowerCase()
    const value = match[2] ?? match[3] ?? match[4] ?? ''
    if (attrs[name] === undefined) attrs[name] = decodeEntities(value)
    match = re.exec(raw)
  }
  return attrs
}

export interface Tag {
  name: string
  attrs: Record<string, string>
  closing: boolean
  selfClosing: boolean
  start: number
  end: number
  raw: string
}

export function nextTag(html: string, from: number): Tag | null {
  const re = new RegExp(TAG_SOURCE, 'g')
  re.lastIndex = from
  const match = re.exec(html)
  if (match === null) return null
  const name = (match[2] ?? '').toLowerCase()
  return {
    name,
    attrs: parseAttrs(match[3] ?? ''),
    closing: match[1] === '/',
    selfClosing: match[4] === '/' || VOID_TAGS.has(name),
    start: match.index,
    end: match.index + match[0].length,
    raw: match[0],
  }
}

export function isVoidTag(name: string): boolean {
  return VOID_TAGS.has(name.toLowerCase())
}

/** The inner HTML of the first `name` region starting at `from`, with same-name nesting honoured. */
export function findRegion(
  html: string,
  name: string,
  from: number,
): { inner: string; end: number } | null {
  let depth = 1
  let cursor = from
  for (;;) {
    const tag = nextTag(html, cursor)
    if (tag === null) return null
    cursor = tag.end
    if (tag.name !== name || tag.selfClosing) continue
    depth += tag.closing ? -1 : 1
    if (depth === 0) return { inner: html.slice(from, tag.start), end: tag.end }
  }
}

/** The first open tag with this name, after `from`. */
export function findOpen(html: string, name: string, from = 0): Tag | null {
  let cursor = from
  for (;;) {
    const tag = nextTag(html, cursor)
    if (tag === null) return null
    if (tag.name === name && !tag.closing) return tag
    cursor = tag.end
  }
}

export function stripTags(html: string): string {
  const re = new RegExp(TAG_SOURCE, 'g')
  return html.replace(re, '')
}

export function textOf(html: string): string {
  return decodeEntities(stripTags(html)).replace(/\s+/g, ' ').trim()
}

/** Rule 7 of CNV-001: unknown markup never throws; the region becomes plain text. */
export function plainText(html: string): string {
  return decodeEntities(stripTags(html))
}

export function escapePipes(text: string): string {
  return text.replace(/\|/g, '\\|')
}

export function collapseOutsideFences(markdown: string): string {
  const lines = markdown.split('\n')
  let inside = false
  const out: string[] = []
  for (const line of lines) {
    const fence = /^\s*(`{3,}|~{3,})/.exec(line)
    if (fence !== null) {
      inside = !inside
      out.push(line.replace(/[ \t]+$/g, ''))
      continue
    }
    if (inside) {
      out.push(line)
      continue
    }
    const lead = /^[ \t]*/.exec(line)?.[0] ?? ''
    out.push(
      `${lead}${line
        .slice(lead.length)
        .replace(/[ \t]+/g, ' ')
        .replace(/[ \t]+$/g, '')}`,
    )
  }
  return out.join('\n')
}

export function collapseBlankLines(markdown: string): string {
  return markdown
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}
