/**
 * CNV-005: an ordered list keeps its numbers, a nested list keeps its depth, a task item keeps its
 * checkbox, a definition list keeps its terms, and a style attribute that cannot be expressed is
 * counted rather than dropped silently (spec 17.09).
 */
import { findOpen, findRegion, nextTag, textOf } from './html'
import { addLoss, mergeLosses, type LossList } from './loss'

export const MAX_LIST_DEPTH = 6
export const BULLET_INDENT = 2
export const NUMBER_INDENT = 3

export type ListConverter = (html: string, depth: number) => { markdown: string; losses: LossList }

export interface ListResult {
  markdown: string
  losses: LossList
}

interface Nested {
  kind: 'ul' | 'ol'
  inner: string
  attrs: Record<string, string>
}

function splitItem(inner: string): { own: string; nested: Nested[] } {
  const nested: Nested[] = []
  let own = ''
  let cursor = 0
  let scan = 0
  for (;;) {
    const tag = nextTag(inner, scan)
    if (tag === null) break
    scan = tag.end
    if (tag.closing || (tag.name !== 'ul' && tag.name !== 'ol')) continue
    const region = findRegion(inner, tag.name, tag.end)
    own += inner.slice(cursor, tag.start)
    if (region === null) {
      cursor = tag.end
      scan = tag.end
      continue
    }
    nested.push({ kind: tag.name, inner: region.inner, attrs: tag.attrs })
    cursor = region.end
    scan = region.end
  }
  own += inner.slice(cursor)
  return { own, nested }
}

function countItems(inner: string): number {
  let count = 0
  let cursor = 0
  for (;;) {
    const itemOpen = findOpen(inner, 'li', cursor)
    if (itemOpen === null) return count
    const region = findRegion(inner, 'li', itemOpen.end)
    count += 1
    cursor = region === null ? itemOpen.end : region.end
  }
}

const CHECKBOX = /<input[^>]*type\s*=\s*["']?checkbox["']?[^>]*>/i

function taskMarker(own: string): { marker: string; rest: string } | null {
  const match = CHECKBOX.exec(own)
  if (match === null) return null
  const checked = /checked/i.test(match[0])
  return {
    marker: checked ? '[x]' : '[ ]',
    rest: own.replace(CHECKBOX, ''),
  }
}

function indentLines(markdown: string, width: number): string {
  const lines = markdown.split('\n')
  return lines
    .map((line, index) => (index === 0 || line === '' ? line : `${' '.repeat(width)}${line}`))
    .join('\n')
}

/** Rules 1, 2, 4, 5, 6, 7 and 9 for one ul or ol. */
export function listToMarkdown(
  inner: string,
  kind: 'ul' | 'ol',
  attrs: Record<string, string>,
  depth: number,
  convert: ListConverter,
): ListResult {
  let losses: LossList = {}
  const effectiveDepth = Math.min(depth, MAX_LIST_DEPTH)
  if (depth > MAX_LIST_DEPTH) losses = addLoss(losses, 'list_depth')
  if (kind === 'ol' && attrs.type !== undefined && attrs.type.toLowerCase() !== '1') {
    losses = addLoss(losses, 'list_style')
  }
  const reversed = attrs.reversed !== undefined
  const itemCount = countItems(inner)
  const declared = Number.parseInt(attrs.start ?? (reversed ? String(itemCount) : '1'), 10)
  let counter = Number.isFinite(declared) ? declared : 1
  const step = reversed ? -1 : 1
  const indentWidth = kind === 'ol' ? NUMBER_INDENT : BULLET_INDENT
  const indent = ' '.repeat(effectiveDepth * indentWidth)
  const lines: string[] = []
  let cursor = 0
  for (;;) {
    const itemOpen = findOpen(inner, 'li', cursor)
    if (itemOpen === null) break
    const region = findRegion(inner, 'li', itemOpen.end)
    const itemInner = region === null ? '' : region.inner
    cursor = region === null ? itemOpen.end : region.end
    const { own, nested } = splitItem(itemInner)
    const task = taskMarker(own)
    const ownMarkdown = convert(task === null ? own : task.rest, effectiveDepth + 1)
    losses = mergeLosses(losses, ownMarkdown.losses)
    const text =
      ownMarkdown.markdown.trim() === '' ? '' : ownMarkdown.markdown.trim().replace(/\n{2,}/g, '\n')
    const marker = kind === 'ol' ? `${counter}.` : '-'
    counter += step
    const head = task === null ? `${marker} ${text}` : `${marker} ${task.marker} ${text}`.trimEnd()
    lines.push(`${indent}${indentLines(head, indent.length + marker.length + 1)}`)
    for (const child of nested) {
      const childResult = listToMarkdown(
        child.inner,
        child.kind,
        child.attrs,
        effectiveDepth + 1,
        convert,
      )
      losses = mergeLosses(losses, childResult.losses)
      if (childResult.markdown !== '') lines.push(childResult.markdown)
    }
  }
  return { markdown: lines.join('\n'), losses }
}

/** Rule 8: a definition list becomes bold term lines with indented definitions. */
export function definitionListToMarkdown(inner: string, convert: ListConverter): ListResult {
  let losses: LossList = {}
  const lines: string[] = []
  let cursor = 0
  let pendingTerm: string | null = null
  for (;;) {
    const tag = nextTag(inner, cursor)
    if (tag === null) break
    cursor = tag.end
    if (tag.closing) continue
    if (tag.name !== 'dt' && tag.name !== 'dd') continue
    const region = findRegion(inner, tag.name, tag.end)
    const text = region === null ? '' : region.inner
    cursor = region === null ? tag.end : region.end
    if (tag.name === 'dt') {
      if (pendingTerm !== null) lines.push(`**${pendingTerm}**`)
      pendingTerm = textOf(text)
      continue
    }
    const converted = convert(text, 1)
    losses = mergeLosses(losses, converted.losses)
    if (pendingTerm !== null) {
      lines.push(`**${pendingTerm}**`)
      pendingTerm = null
    }
    const definition = converted.markdown.trim()
    lines.push(
      definition
        .split('\n')
        .map((line) => (line === '' ? line : `${' '.repeat(BULLET_INDENT)}${line}`))
        .join('\n'),
    )
  }
  if (pendingTerm !== null) lines.push(`**${pendingTerm}**`)
  return { markdown: lines.filter((line) => line !== '').join('\n'), losses }
}
