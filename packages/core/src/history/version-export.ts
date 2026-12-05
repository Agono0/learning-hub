/**
 * HIS-027 rule 5: a pinned version can be exported as JSON or Markdown without restoring it. This
 * is the pure half: the caller reads the stored version and hands the pieces in, so the export can
 * never write to the page.
 */
import type { StoredBlock } from './snapshots'

export type VersionExportFormat = 'json' | 'markdown'

export interface VersionExportInput {
  pageId: string
  title: string
  version: number
  createdAt: number
  name: string | null
  markdown: string
  blocks: readonly StoredBlock[]
  props: Record<string, unknown>
}

export interface VersionExportFile {
  filename: string
  contentType: string
  body: string
}

/** A filename that survives every filesystem: letters, digits, dashes, one dash per gap. */
export function exportSlug(title: string): string {
  const slug = title
    .normalize('NFKD')
    .toLowerCase()
    // Drop combining marks so an Arabic or Vietnamese title slugs to its letters, not to gaps.
    .replace(/\p{M}+/gu, '')
    .replace(/[^\p{Letter}\p{Number}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '')
  return slug || 'page'
}

export function exportVersion(
  input: VersionExportInput,
  format: VersionExportFormat,
): VersionExportFile {
  const stem = `${exportSlug(input.title)}-v${input.version}`
  if (format === 'markdown')
    return {
      filename: `${stem}.md`,
      contentType: 'text/markdown; charset=utf-8',
      body: input.markdown,
    }
  return {
    filename: `${stem}.json`,
    contentType: 'application/json; charset=utf-8',
    body: JSON.stringify(
      {
        page: { id: input.pageId, title: input.title },
        version: {
          number: input.version,
          createdAt: new Date(input.createdAt).toISOString(),
          name: input.name,
        },
        props: input.props,
        blocks: input.blocks,
        markdown: input.markdown,
      },
      null,
      2,
    ),
  }
}
