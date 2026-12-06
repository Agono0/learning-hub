/**
 * Public surface of the block model (spec 02-editor-blocks, BLK-001..BLK-021).
 *
 * `defaultRegistry` holds the built-in block types and is frozen on import, so
 * built-ins cannot be replaced at runtime and only namespaced plugin types
 * (`vendor:name`) may be added afterwards (BLK-002). Tests that need a mutable
 * registry call `createRegistry()` and register `BUILTIN_SPECS` themselves.
 */
import { createRegistry, type BlockRegistry } from './registry'
import { BUILTIN_SPECS } from './specs'

export * from './ids'
export * from './order'
export * from './refs'
export * from './text'
export * from './registry'
export * from './specs'
export * from './tree'
export {
  escapeInline,
  markdownToRuns,
  runsToMarkdown,
  textToMarkdownLines,
} from './markdown-inline'
export * from './markdown'
export * from './live-preview'
export * from './document-history'
export * from './checklist'
export * from './links'
export * from './columns'
export * from './tabs'
export * from './bookmark'
export * from './date-line'
export * from './media'
export * from './table-edit'

function buildDefaultRegistry(): BlockRegistry {
  const registry = createRegistry()
  for (const spec of BUILTIN_SPECS) registry.register(spec)
  registry.freeze()
  return registry
}

/** The shared registry: built-ins registered, then frozen. */
export const defaultRegistry: BlockRegistry = buildDefaultRegistry()
export { activeOutlineIndex, extractOutline, type OutlineItem } from './outline'
export * from './embed-extract'

export * as autoformat from './autoformat'
export * as blocksClipboard from './clipboard'
export * as blocksBidi from './bidi'
export * as editorPrefs from './editor-prefs'
export * as blocksPaste from './paste'
export * from './table'
export * from './flashcard'
export * from './turn-into'
export * from './autoformat'
export * from './block-menu'
