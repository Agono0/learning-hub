/**
 * Applying a template to an open page (spec 04 PGS-262) and naming a new template (PGS-261 rule 4).
 * Pure text rules; the route owns the lock check, the transaction and the record.
 */
export type ApplyMode = 'insert' | 'replace'
export type ApplyRefusal = 'locked' | 'not-empty'

/** A body is blank when it is empty or one empty paragraph (only whitespace). */
export function isBlankBody(markdown: string): boolean {
  return markdown.trim() === ''
}

/** Replace is offered only on a blank page, never on one with content. Locked pages refuse both. */
export function applyRefusal(
  mode: ApplyMode,
  page: { locked: boolean; markdown: string },
): ApplyRefusal | null {
  if (page.locked) return 'locked'
  if (mode === 'replace' && !isBlankBody(page.markdown)) return 'not-empty'
  return null
}

/**
 * The new page body. Replace takes the expanded template whole. Insert places it after the block
 * that holds the caret (a block ends at the next blank line), separated by one blank line, and
 * keeps everything else untouched. A caret past the end, or none, appends.
 */
export function applyTemplateBody(
  mode: ApplyMode,
  pageMarkdown: string,
  rendered: string,
  caret?: number,
): { markdown: string; insertedAt: number } {
  const piece = rendered.replace(/^\n+|\n+$/g, '')
  if (mode === 'replace') return { markdown: piece + '\n', insertedAt: 0 }
  if (isBlankBody(pageMarkdown)) return { markdown: piece + '\n', insertedAt: 0 }
  const at =
    caret === undefined ? pageMarkdown.length : Math.max(0, Math.min(caret, pageMarkdown.length))
  const gap = pageMarkdown.indexOf('\n\n', at > 0 && pageMarkdown[at - 1] === '\n' ? at - 1 : at)
  const end = gap === -1 ? pageMarkdown.length : gap
  const head = pageMarkdown.slice(0, end).replace(/\n+$/, '')
  const tail = pageMarkdown.slice(end).replace(/^\n+/, '')
  const insertedAt = head.length + 2
  const markdown = head + '\n\n' + piece + (tail ? '\n\n' + tail : '\n')
  return { markdown, insertedAt }
}

/**
 * The default template name: the page title plus the given word, and a numeric suffix when the name
 * is taken (compared case folded). The word is localised by the caller.
 */
export function uniqueTemplateName(
  title: string,
  word: string,
  existing: readonly string[],
): string {
  const taken = new Set(existing.map((n) => n.trim().toLocaleLowerCase()))
  const base = `${title.trim() || word} ${word}`.trim()
  if (!taken.has(base.toLocaleLowerCase())) return base
  for (let n = 2; ; n += 1) {
    const candidate = `${base} ${n}`
    if (!taken.has(candidate.toLocaleLowerCase())) return candidate
  }
}

/** A name the user chose that collides gets a numeric suffix too; it never overwrites. */
export function dedupeTemplateName(name: string, existing: readonly string[]): string {
  const taken = new Set(existing.map((n) => n.trim().toLocaleLowerCase()))
  if (!taken.has(name.trim().toLocaleLowerCase())) return name
  for (let n = 2; ; n += 1) {
    const candidate = `${name} ${n}`
    if (!taken.has(candidate.toLocaleLowerCase())) return candidate
  }
}

/** The message key for an apply the server refused, from its machine-readable code and status. */
export function applyFailureKey(status: number, code?: string): string {
  if (code === 'locked') return 'pagesWs.apply.locked'
  if (code === 'not-empty') return 'pagesWs.apply.notEmpty'
  if (status === 404) return 'pagesWs.apply.missing'
  if (status === 400) return 'pagesWs.apply.needsValues'
  return 'pagesWs.apply.failed'
}

/** A property value counts as empty when it is missing, blank text, or an empty list. */
export function isEmptyPropertyValue(value: unknown): boolean {
  if (value === null || value === undefined) return true
  if (typeof value === 'string') return value.trim() === ''
  if (Array.isArray(value)) return value.length === 0
  return false
}

/**
 * Merge a template's properties into a page's (spec 04 PGS-262 rule 4). An empty property takes the
 * template value; a filled one is kept and the template value is dropped. `set` is what to write,
 * `previous` is what each written name held before so one undo can put it back, `kept` names the
 * filled properties whose template value was dropped.
 */
export function mergeTemplateProperties(
  existing: Readonly<Record<string, unknown>>,
  template: Readonly<Record<string, unknown>>,
): {
  set: Record<string, unknown>
  previous: Record<string, unknown>
  kept: string[]
} {
  const set: Record<string, unknown> = {}
  const previous: Record<string, unknown> = {}
  const kept: string[] = []
  for (const [name, value] of Object.entries(template)) {
    if (isEmptyPropertyValue(value)) continue
    if (isEmptyPropertyValue(existing[name])) {
      set[name] = value
      previous[name] = existing[name] ?? null
    } else kept.push(name)
  }
  return { set, previous, kept }
}
