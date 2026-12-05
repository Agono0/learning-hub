/**
 * Quote export and share (spec 18.44 QTA-008). Markdown or text, comments optional, private tags left out.
 */

import type { Collection } from './collections'
import { collectionText } from './collections'
import type { Excerpt } from './create'

export interface ExportExcerpt {
  excerpt: Excerpt
  comment: string
  tags: readonly string[]
}

export interface ExportOptions {
  format: 'markdown' | 'text'
  /** Rule 2: the reader's own words are included only when asked for. */
  includeComments: boolean
}

/** Rule 4: a tag prefixed with `private:` never leaves the device, in any export. */
export function isPrivateTag(tag: string): boolean {
  return tag.trim().toLowerCase().startsWith('private:')
}

export function publicTags(tags: readonly string[]): string[] {
  return tags.filter((t) => !isPrivateTag(t))
}

/** Rule 3: order by the collection the reader arranged, and nothing else. */
export function exportCollection(
  collection: Collection,
  items: readonly ExportExcerpt[],
  options: ExportOptions,
): string {
  const byId = new Map(items.map((i) => [i.excerpt.id, i]))
  const ordered = collection.order
    .map((id) => byId.get(id))
    .filter((i): i is ExportExcerpt => i !== undefined)
  if (options.format === 'text') {
    return collectionText(
      collection,
      Object.fromEntries(ordered.map((i) => [i.excerpt.id, plainBlock(i, options)])),
    )
  }
  return ordered.map((i) => markdownBlock(i, options)).join('\n\n')
}

/** Rule 5: the file name comes from the collection, made safe for a filesystem. */
export function exportFileName(collection: Collection, format: 'markdown' | 'text'): string {
  const base =
    collection.name
      .trim()
      .replace(/[\\/:*?"<>|]+/g, '')
      .replace(/\s+/g, '-') || 'quotes'
  return `${base}.${format === 'markdown' ? 'md' : 'txt'}`
}

function plainBlock(item: ExportExcerpt, options: ExportOptions): string {
  const source = item.excerpt.pageLabel ? ` (${item.excerpt.pageLabel})` : ''
  const tags = publicTags(item.tags)
  const lines = [`"${item.excerpt.text}"${source}`]
  if (options.includeComments && item.comment.trim() !== '') lines.push(`Note: ${item.comment}`)
  if (tags.length) lines.push(`Tags: ${tags.join(', ')}`)
  return lines.join('\n')
}

function markdownBlock(item: ExportExcerpt, options: ExportOptions): string {
  const source = item.excerpt.pageLabel ? ` (${item.excerpt.pageLabel})` : ''
  const tags = publicTags(item.tags)
  const lines = [`> ${item.excerpt.text}`, '', `Source: ${item.excerpt.docId}${source}`]
  if (options.includeComments && item.comment.trim() !== '') lines.push('', item.comment)
  if (tags.length) lines.push('', tags.map((t) => `#${t}`).join(' '))
  return lines.join('\n')
}
