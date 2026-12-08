/**
 * Tabs block rules (BLK-062.1, BLK-062.2, BLK-270).
 *
 * A tabs block holds `tab` children (2 to 8), each with a plain-text `label` and any blocks except
 * another tabs block. The active tab is view state: it is never stored in the document, so
 * nothing here writes it anywhere. Keyboard movement follows the ARIA tabs pattern.
 */

export const TABS_MIN = 2
export const TABS_MAX = 8
export const TAB_LABEL_MAX = 60

/** A label as stored: single line, trimmed, capped. */
export function cleanTabLabel(raw: unknown): string {
  return typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim().slice(0, TAB_LABEL_MAX) : ''
}

/** BLK-270 rule 3: an empty label is refused, never a reason to delete the tab. */
export function labelAccepted(raw: unknown): boolean {
  return cleanTabLabel(raw) !== ''
}

/** The tab shown first: the stored default is the first tab, and a stale index falls back to it. */
export function activeIndex(count: number, requested: number | null | undefined): number {
  if (count <= 0) return 0
  return typeof requested === 'number' &&
    Number.isInteger(requested) &&
    requested >= 0 &&
    requested < count
    ? requested
    : 0
}

export type TabKey = 'ArrowLeft' | 'ArrowRight' | 'Home' | 'End'

/**
 * ARIA tabs keyboard model. `dir` is the writing direction: in right to left the arrows swap so
 * the arrow points the way the tab bar reads. Returns the index to focus and activate.
 */
export function nextTabIndex(
  count: number,
  current: number,
  key: string,
  dir: 'ltr' | 'rtl' = 'ltr',
): number {
  if (count <= 0) return 0
  const last = count - 1
  const step = dir === 'rtl' ? -1 : 1
  if (key === 'Home') return 0
  if (key === 'End') return last
  if (key === 'ArrowRight') return (current + step + count) % count
  if (key === 'ArrowLeft') return (current - step + count) % count
  return current
}

/** True when a block of this type may sit inside a tab (BLK-270 rule 1: no tabs in tabs). */
export function allowedInTab(type: string): boolean {
  return type !== 'tabs'
}

/** Stable DOM ids for the tab and its panel, so `aria-controls` and `aria-labelledby` line up. */
export function tabIds(blockId: string, index: number): { tab: string; panel: string } {
  return { tab: `${blockId}-tab-${index}`, panel: `${blockId}-panel-${index}` }
}

/** New tabs Markdown: `n` empty labeled tabs (the slash menu inserts this). */
export function newTabsMarkdown(n: number, labels: readonly string[] = []): string {
  const count = Math.min(TABS_MAX, Math.max(TABS_MIN, Math.floor(n)))
  const lines = ['<!--lh:block {"type":"tabs","props":{}}-->']
  for (let i = 0; i < count; i += 1) {
    const label = cleanTabLabel(labels[i]) || `Tab ${i + 1}`
    lines.push(`  <!--lh:block ${JSON.stringify({ type: 'tab', props: { label } })}-->`, '    ')
  }
  return lines.join('\n')
}

export interface TabPart {
  label: string
  /** The tab's blocks as Markdown, dedented to the tab's own level. */
  body: string
}

const TABS_RE = /^<!--lh:block (\{.*?\})-->\s*$/
const TAB_RE = /^ {2}<!--lh:block (\{.*?\})-->\s*$/

function carrierProps(json: string, type: string): Record<string, unknown> | null {
  try {
    const o = JSON.parse(json) as { type?: unknown; props?: Record<string, unknown> }
    return o.type === type ? (o.props ?? {}) : null
  } catch {
    return null
  }
}

/** True for a `tabs` carrier line. */
export function isTabsLine(line: string): boolean {
  const m = TABS_RE.exec(line)
  return m !== null && carrierProps(m[1]!, 'tabs') !== null
}

/** Parse a `tabs` segment. Null when the first line is not a tabs carrier. */
export function parseTabs(source: string): { tabs: TabPart[] } | null {
  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  if (!isTabsLine(lines[0] ?? '')) return null
  const found: { label: string; lines: string[] }[] = []
  for (const line of lines.slice(1)) {
    const m = TAB_RE.exec(line)
    const props = m ? carrierProps(m[1]!, 'tab') : null
    if (props) found.push({ label: cleanTabLabel(props.label), lines: [] })
    else if (found.length > 0) found[found.length - 1]!.lines.push(line.replace(/^ {4}/, ''))
  }
  return {
    tabs: found.slice(0, TABS_MAX).map((t) => ({
      label: t.label,
      body: t.lines.join('\n').replace(/^\s+|\s+$/g, ''),
    })),
  }
}

/** Write tabs back as Markdown: the tabs carrier, then each tab carrier with its body one level in. */
export function serializeTabs(tabs: readonly TabPart[]): string {
  const esc = (v: unknown) => JSON.stringify(v).replace(/-->/g, '--\\u003e')
  const out = [`<!--lh:block ${esc({ type: 'tabs', props: {} })}-->`]
  for (const t of tabs) {
    out.push(`  <!--lh:block ${esc({ type: 'tab', props: { label: t.label } })}-->`)
    if (t.body.trim() !== '')
      for (const l of t.body.split('\n')) out.push(l === '' ? '' : `    ${l}`)
  }
  return out.join('\n')
}

/** Rename one tab. An empty label is refused: the source comes back unchanged (BLK-270 rule 3). */
export function renameTab(source: string, index: number, label: string): string {
  const parsed = parseTabs(source)
  if (!parsed || !labelAccepted(label) || index < 0 || index >= parsed.tabs.length) return source
  const tabs = parsed.tabs.map((t, i) => (i === index ? { ...t, label: cleanTabLabel(label) } : t))
  return serializeTabs(tabs)
}

/** Add an empty tab at the end. At the cap the source comes back unchanged. */
export function addTab(source: string, label = ''): string {
  const parsed = parseTabs(source)
  if (!parsed || parsed.tabs.length >= TABS_MAX) return source
  const name = cleanTabLabel(label) || `Tab ${parsed.tabs.length + 1}`
  return serializeTabs([...parsed.tabs, { label: name, body: '' }])
}

/**
 * Remove a tab, moving its content to the previous tab (the next one for the first tab). Below
 * the minimum the source comes back unchanged (BLK-270 rule 4; the confirm is the caller's).
 */
export function removeTab(source: string, index: number): string {
  const parsed = parseTabs(source)
  if (!parsed || parsed.tabs.length <= TABS_MIN || index < 0 || index >= parsed.tabs.length) {
    return source
  }
  const tabs = parsed.tabs.map((t) => ({ ...t }))
  const [gone] = tabs.splice(index, 1)
  const into = tabs[index === 0 ? 0 : index - 1]!
  if (gone!.body.trim() !== '') {
    into.body =
      index === 0 ? `${gone!.body}\n\n${into.body}`.trim() : `${into.body}\n\n${gone!.body}`.trim()
  }
  return serializeTabs(tabs)
}

/** One line of a tab body with the tab's own level taken off: the dedent `parseTabs` does. */
function dedentTabLine(line: string): string {
  return line.replace(/^ {4}/, '')
}

/** The whitespace `dedentTabLine` takes off a line, so a rewrite can put the same amount back. */
function tabIndent(line: string): string {
  return line.slice(0, line.length - dedentTabLine(line).length)
}

/** Line range of tab `index`'s body: after its carrier, up to the next tab carrier or the end. */
function tabBodyLines(
  lines: readonly string[],
  index: number,
): { at: number; stop: number } | null {
  const carriers: number[] = []
  for (let i = 1; i < lines.length; i += 1) {
    const m = TAB_RE.exec(lines[i]!)
    if (m && carrierProps(m[1]!, 'tab') !== null) carriers.push(i)
  }
  const at = carriers[index]
  if (at === undefined) return null
  return { at, stop: index + 1 < carriers.length ? carriers[index + 1]! : lines.length }
}

/**
 * Replace tab `index`'s body in `source` (BLK-062, the write half of a nested block).
 *
 * Only the lines that hold the body are rewritten. The tabs carrier, every tab carrier and every
 * line outside that run comes back byte for byte, so a write can never drop a carrier and delete a
 * tab or the block itself, and an unchanged body returns `source` itself:
 * `setTabBody(source, i, parseTabs(source)!.tabs[i]!.body) === source`.
 */
export function setTabBody(source: string, index: number, body: string): string {
  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  const span = tabBodyLines(lines, index)
  if (!span) return source
  const run = lines.slice(span.at + 1, span.stop)
  if (
    run
      .map(dedentTabLine)
      .join('\n')
      .replace(/^\s+|\s+$/g, '') === body
  )
    return source
  // Blank lines above and below the body are the spacing around the block, so they stay put.
  const first = run.findIndex((l) => l.trim() !== '')
  const last =
    first < 0 ? -1 : run.length - 1 - [...run].reverse().findIndex((l) => l.trim() !== '')
  const written: string[] = []
  if (body !== '') {
    body.split('\n').forEach((line, k) => {
      const was = first >= 0 && first + k <= last ? run[first + k]! : undefined
      if (line === '') written.push(was !== undefined && was.trim() === '' ? was : '')
      else written.push(`${was !== undefined ? tabIndent(was) : '    '}${line}`)
    })
  }
  const out =
    first < 0
      ? [...lines.slice(0, span.at + 1), ...written, ...run, ...lines.slice(span.stop)]
      : [
          ...lines.slice(0, span.at + 1 + first),
          ...written,
          ...run.slice(last + 1),
          ...lines.slice(span.stop),
        ]
  return out.join('\n')
}

/**
 * `setTabBody`, but only when the result still parses to the same block: the same number of tabs,
 * `body` in tab `index`, and every other tab's body and label untouched.
 *
 * `setTabBody` never rewrites a carrier line, so a write cannot drop a tab or rename one. What it
 * can do is put a body line back at the indent of the line it replaces, and where a source writes
 * its bodies two spaces in - a hand-edited or imported page, not one this editor produced - that
 * indent is the one `parseTabs` reads a `tab` carrier at. The block would then parse as one tab
 * more than it has, and the tab bar could no longer draw what it parsed. A nested block's write
 * comes through here so that this is refused instead of written.
 *
 * Null when the write is refused: the caller writes nothing and the block keeps its source.
 */
export function setTabBodyKeepingShape(
  source: string,
  index: number,
  body: string,
): string | null {
  const before = parseTabs(source)
  if (!before || index < 0 || index >= before.tabs.length) return null
  const next = setTabBody(source, index, body)
  const after = parseTabs(next)
  if (!after || after.tabs.length !== before.tabs.length) return null
  const kept = after.tabs.every((tab, i) =>
    i === index
      ? tab.body === body && tab.label === before.tabs[i]!.label
      : tab.body === before.tabs[i]!.body && tab.label === before.tabs[i]!.label,
  )
  return kept ? next : null
}

/**
 * Offset in `source` of body line `line` of tab `index`, or null when the tab has no such line.
 *
 * A click on a block inside a tab has to put the caret on that block's own line rather than at the
 * end of the tabs block (#4733). The parsed body is dedented and trimmed, so an offset inside it is
 * not an offset in the source; the line count is the mapping that survives, because `parseTabs` and
 * `setTabBody` keep every blank line where it is.
 *
 * The offset points at the line's first non-space character, so a caret placed there sits in the
 * block rather than in the indentation before it.
 */
export function tabBodyLineOffset(source: string, index: number, line: number): number | null {
  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  const span = tabBodyLines(lines, index)
  if (!span || line < 0) return null
  const at = span.at + 1 + line
  if (at >= span.stop) return null
  const text = lines[at]!
  let offset = 0
  for (let i = 0; i < at; i += 1) offset += lines[i]!.length + 1
  return offset + (text.length - text.trimStart().length)
}
