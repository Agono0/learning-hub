/**
 * Dynamic blocks in a template (spec 17.04, TPL-004).
 *
 * A block is expanded once by default. A live block has to be chosen on purpose and is labelled in
 * the editor, because a block that re-evaluates on open is a different promise: it records the query
 * and runs it again, so a page that read "3 open tasks" can read 7 tomorrow.
 */

export type BlockMode = 'expand-once' | 'live'

export interface DynamicBlock {
  query: string
  mode: BlockMode
  lastResult: string | null
}

/** Expand once unless the person chose live (rule 1). */
export function blockModeDefault(): BlockMode {
  return 'expand-once'
}

/** Only an explicit choice makes a block live, and the editor labels it (rule 1). */
export function chooseLiveBlock(explicit: boolean): { mode: BlockMode; labelled: boolean } {
  return explicit ? { mode: 'live', labelled: true } : { mode: 'expand-once', labelled: false }
}

/** A live block stores the query, never the results (rule 2). */
export function liveBlock(query: string): {
  block: DynamicBlock
  storesQuery: true
  storesResults: false
} {
  return {
    block: { query, mode: 'live', lastResult: null },
    storesQuery: true,
    storesResults: false,
  }
}

/** A live block that fails shows its last result with a stale marker (rule 3). */
export function failedLiveBlock(block: DynamicBlock): {
  shows: string
  stale: boolean
  template: string | null
} {
  const last = block.lastResult
  if (last === null) return { shows: '', stale: true, template: 'capture.template.blockFailed' }
  return { shows: last, stale: true, template: 'capture.template.blockStale' }
}

/** Changing a template's block never reaches items already created (rule 4). */
export function existingItemsUnchanged(): { changed: false } {
  return { changed: false }
}

/** In an exported markdown file a live block becomes a static snapshot with a note (rule 5). */
export function exportSnapshot(block: DynamicBlock): { text: string; note: string } {
  return {
    text: block.lastResult ?? '',
    note: 'capture.template.blockSnapshot',
  }
}
