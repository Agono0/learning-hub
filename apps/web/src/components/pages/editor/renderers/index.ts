/**
 * Lane IDE's renderer set for the live-preview block editor (PR-A). The
 * editor core (lane 34) receives this map through LivePreviewEditorProps.
 */
import type { BlockRenderers } from '../contract'
import { CalloutBlock } from './CalloutBlock'
import { ColumnsBlock } from './ColumnsBlock'
import { FootnoteBlock } from './FootnoteBlock'
import { MathBlock } from './MathBlock'
import { MermaidBlock } from './MermaidBlock'
import { ToggleBlock } from './ToggleBlock'

export const editorRenderers: BlockRenderers = {
  callout: CalloutBlock,
  math: MathBlock,
  footnote: FootnoteBlock,
  mermaid: MermaidBlock,
  toggle: ToggleBlock,
  columns: ColumnsBlock,
}

export { CalloutBlock, ColumnsBlock, FootnoteBlock, MathBlock, MermaidBlock, ToggleBlock }
