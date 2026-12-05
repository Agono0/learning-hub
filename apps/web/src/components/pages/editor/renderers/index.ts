/**
 * Lane IDE's renderer set for the live-preview block editor (PR-A). The
 * editor core (lane 34) receives this map through LivePreviewEditorProps.
 */
import type { BlockRenderers } from '../contract'
import { BookmarkBlock } from './BookmarkBlock'
import { CalloutBlock } from './CalloutBlock'
import { ColumnsBlock } from './ColumnsBlock'
import { EditorDateBlock } from './DateBlock'
import { FootnoteBlock } from './FootnoteBlock'
import { MathBlock } from './MathBlock'
import { MediaBlock } from './MediaBlock'
import { MermaidBlock } from './MermaidBlock'
import { TableEditor } from './TableEditor'
import { ToggleBlock } from './ToggleBlock'

export const editorRenderers: BlockRenderers = {
  callout: CalloutBlock,
  math: MathBlock,
  footnote: FootnoteBlock,
  mermaid: MermaidBlock,
  toggle: ToggleBlock,
  columns: ColumnsBlock,
  bookmark: BookmarkBlock,
  date: EditorDateBlock,
  media: MediaBlock,
  table: TableEditor,
}

export {
  BookmarkBlock,
  CalloutBlock,
  ColumnsBlock,
  EditorDateBlock,
  FootnoteBlock,
  MathBlock,
  MediaBlock,
  MermaidBlock,
  TableEditor,
  ToggleBlock,
}
