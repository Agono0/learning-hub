/** Page export (DSG-9002): one file holding one page's name, blocks, positions and settings. */
import { serializeBlock, type Block } from '../blocks/tree'

export const PAGE_EXPORT_VERSION = 1

export interface PageExportInput {
  id: string
  title: string
}

export interface PageExportFile {
  /** The file name the user's device saves the page under. */
  name: string
  text: string
}

/** A name from the page's own words: letters in any script stay, a path character becomes a dash. */
export function pageExportName(title: string): string {
  const kept = title
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, ' ')
    .slice(0, 60)
  return `${kept.length > 0 ? kept : 'page'}.json`
}

/**
 * The file's words. Only this page's blocks are written, each with its own position and settings,
 * so the file never carries a neighbour page and never needs the server to be read back.
 */
export function pageExportFile(page: PageExportInput, blocks: readonly Block[]): PageExportFile {
  const own = blocks.filter((block) => block.pageId === page.id)
  return {
    name: pageExportName(page.title),
    text: JSON.stringify(
      {
        version: PAGE_EXPORT_VERSION,
        kind: 'page',
        name: page.title,
        blocks: own.map(serializeBlock),
      },
      null,
      2,
    ),
  }
}

/** A file is worth saving only when it has a name and words; a failed build writes nothing. */
export function canSavePageFile(file: PageExportFile): boolean {
  return file.name.endsWith('.json') && file.name.length > 5 && file.text.length > 0
}
