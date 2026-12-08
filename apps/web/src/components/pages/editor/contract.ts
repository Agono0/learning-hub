/**
 * Plug-in contract for the live-preview block editor (PR-A).
 *
 * The editor core (lane 34) owns the surface, caret, selection and IME. Other
 * lanes plug in through the two slots below and never edit core files:
 *  - `BlockRenderers`: how an INACTIVE block of a given kind is drawn (callout,
 *    math, footnote, mermaid). The active block always shows its raw Markdown.
 *  - `TriggerHandlers`: called when the caret sits in a "/" or "[[" trigger so a
 *    menu or autocomplete can open, filter and write the choice back.
 *
 * Markdown stays the source of truth. A renderer reads `source` (the block's raw
 * Markdown) and must be pure: no fetching, no writes. All offsets are UTF-16 code
 * unit indexes into the whole document string, so they are safe with Arabic text.
 */
import type { ComponentType, Ref } from 'react'
import type { RefSpan } from './refLinks'

/** Kinds that have a pluggable inactive rendering. Unknown kinds use the core renderer. */
export type RenderableKind =
  | 'callout'
  | 'math'
  | 'footnote'
  | 'mermaid'
  | 'toggle'
  | 'columns'
  | 'bookmark'
  | 'embed'
  | 'tabs'
  | 'date'
  | 'media'
  | 'table'

export interface BlockRenderProps {
  /** Raw Markdown of this block, exactly as stored (no trailing newline). */
  source: string
  /** Resolved direction of the block text: 'rtl' when it starts with a strong RTL letter. */
  dir: 'ltr' | 'rtl'
  /** Parsed hint for the kind, e.g. callout kind and title, or math display mode. */
  meta: BlockMeta
  /**
   * Ask the editor to make this block active (shows raw Markdown). Call on click or Enter.
   *
   * `at` is a character offset inside this block's own source, and the editor clamps it to that
   * source. A block nested in a column or a tab passes the offset of the line that was clicked, so
   * the caret lands on that block rather than at the end of its container (#4733).
   */
  activate: (at?: number) => void
  /** Read-only pages and locked pages set this; renderers must not offer edit controls. */
  readOnly: boolean
  /** Replace this block's raw Markdown (the toggle writes its shared open state here). */
  setSource?: (next: string) => void
  /**
   * How to draw a block nested inside this one (a column's or a tab's body). The editor passes its
   * own map down, so a nested body renders through the same renderers as the top level without a
   * renderer importing the map that contains it.
   *
   * Required, and nullable on purpose. A caller with no map - print, export, a test that draws one
   * block - passes `null`, which says "there is no map here" at the call site. An optional prop
   * would let a caller forget instead, and the only symptom would be a nested block quietly drawn
   * as a Markdown preview, which still looks like content.
   */
  renderers: BlockRenderers | null
}

export type BlockMeta =
  | {
      kind: 'callout'
      calloutKind: string
      title: string
      body: string
      /** '+' foldable and open, '-' foldable and closed, '' fixed. Absent from older callers. */
      fold?: '+' | '-' | ''
    }
  | { kind: 'math'; display: boolean; tex: string }
  | { kind: 'footnote'; label: string; body: string }
  | { kind: 'mermaid'; code: string }
  | {
      kind: 'bookmark'
      url: string
      host: string
      title: string
      description: string
      fetched: boolean
    }
  | {
      kind: 'media'
      mediaKind: 'image' | 'video' | 'audio' | 'pdf' | 'file'
      src: string
      external: boolean
      host: string
      alt: string
      caption: string
      width: number | 'full' | null
      align: 'start' | 'center' | 'end'
      href: string | null
      startAt: number | null
      page: number | null
      name: string
      size: number | null
    }
  | { kind: 'table' }
  | { kind: 'date'; day: string | null }
  | {
      kind: 'embed'
      url: string
      provider: string
      /** Sandboxed player, or null when the address is empty or its host is not allowlisted. */
      target: { provider: string; url: string; src: string; sandbox: string; aspect: number } | null
      height: number | null
    }
  | { kind: 'tabs'; tabs: { label: string; body: string }[] }
  | { kind: 'columns'; columns: { ratio: number; body: string }[] }
  | { kind: 'toggle'; open: boolean; title: string; body: string; viewKey: string }

export type BlockRenderers = Partial<Record<RenderableKind, ComponentType<BlockRenderProps>>>

export type TriggerKind = 'slash' | 'wikilink'

export interface TriggerEvent {
  kind: TriggerKind
  /** Text typed after the trigger, without the trigger characters. */
  query: string
  /** Document range covering the trigger plus the query. [start, end) */
  range: { start: number; end: number }
  /** Caret position on screen (viewport coordinates) for placing a popup. */
  anchor: { left: number; top: number; bottom: number }
  /** Caret offset in the document string (UTF-16 code units). Live getter: current at read time. */
  readonly caret: number
  /** Full document Markdown. Live getter: current at read time, also inside onTriggerKey. */
  readonly text: string
  /**
   * Replace any document range [start, end) with `text`. The caret lands at `caret`
   * (a document offset after the replacement, for example between code fences) or, when
   * omitted, right after the inserted text.
   */
  replaceRange: (start: number, end: number, text: string, caret?: number) => void
  /** Text direction at the caret so popups can mirror. */
  dir: 'ltr' | 'rtl'
  /**
   * Replace `range` with `text` and put the caret after it. Closes the trigger.
   * For a wikilink pass the full `[[Target]]` text; the editor does not add brackets.
   */
  replace: (text: string) => void
  /** Close the trigger without writing. */
  dismiss: () => void
}

export interface TriggerHandlers {
  /** Called on open and on every query change while the trigger stays active. */
  onTrigger?: (event: TriggerEvent) => void
  /** Called when the trigger ends (caret left, Escape, or after replace). */
  onTriggerEnd?: (kind: TriggerKind) => void
  /**
   * Keys the editor forwards while a trigger is open so a popup can drive its list:
   * return true to consume the key. Only ArrowUp, ArrowDown, Enter, Tab, Escape are sent,
   * and Enter is sent before the editor would insert a newline. `event` is current at key
   * time. An Escape that is not consumed dismisses the trigger.
   */
  onTriggerKey?: (kind: TriggerKind, key: string, event: TriggerEvent) => boolean
}

/**
 * One local edit step the editor recorded, for a host that mirrors local edits as co-editing
 * operations (COL-010 rule 4). The editor reports only steps a person made in this editor:
 * a value that arrives through `value` from outside, an undo or redo replay, and every edit on
 * a read-only page stay silent, which is what keeps remote work out of the local undo stack.
 */
export interface LocalUndoStep {
  /**
   * Names this step for `undoTo`. A burst of typing that folds into one undo step keeps the same
   * id and reports a longer `after` each time, so a host treats a repeated id as an update to the
   * step it already has, not as a new step.
   */
  id: string
  /**
   * The block the caret is in after the step: its own `^ID` token when the block carries one,
   * otherwise `block-<n>` for its position in the document at this step. A positional label is
   * only meaningful for that document state; add a `^ID` token when a stable id is needed.
   */
  blockId: string
  /** Raw Markdown of the block before the step: the block the caret was in when it began. */
  before: string
  /** Raw Markdown of that block after the step. */
  after: string
  /** Document offset of the caret after the step, in UTF-16 code units, as elsewhere in this file. */
  at: number
}

/** Imperative handle for hosts (outline jump). */
export interface LivePreviewEditorHandle {
  /** Move the caret to [from, to) of the document, make that block active and scroll it into view. */
  scrollToOffset: (from: number, to?: number) => void
  /**
   * Put the document back to the state it had before the local step with this id, undoing that
   * step and every later local step, and leave the redo tail there. Returns false for an id this
   * editor does not hold (older than the 200 steps it keeps, or from another editor) and for a
   * read-only page. Replaying a step this way reports no new step.
   */
  undoTo?: (entryId: string) => boolean
  /**
   * The text selected inside the block being edited, as document offsets [start, end), or null when
   * nothing is selected. Reads the live textarea, so it still answers after focus moved to a button.
   */
  getSelection?: () => { start: number; end: number } | null
}

/**
 * Click-through for `[[...]]` links in drawn blocks. The host owns the page list,
 * navigation and the dirty guard; the editor only draws and reports clicks.
 */
export interface RefHandlers {
  /** Style hint for a link: 'resolved' opens a page, anything else draws as unresolved. */
  status: (span: RefSpan) => 'resolved' | 'ambiguous' | 'unresolved'
  /** Called on click or Enter on a drawn link. */
  open: (span: RefSpan) => void
  /**
   * What a drawn `![[...]]` shows: the target's Markdown (a whole page, a heading section or one
   * block), or null when there is nothing to show. Omit it and embeds draw as links.
   */
  embed?: (span: RefSpan) => Promise<{ markdown: string; truncated: boolean } | null>
}

export interface LivePreviewEditorProps extends TriggerHandlers {
  /** Markdown source of truth. */
  value: string
  onChange: (next: string) => void
  readOnly?: boolean
  /** Fallback text direction for empty blocks; 'auto' follows the first strong letter. */
  dir?: 'auto' | 'ltr' | 'rtl'
  renderers?: BlockRenderers
  id?: string
  /** Click-through for drawn `[[...]]` links. Omit for plain text links. */
  refs?: RefHandlers
  /** DOM id of the highlighted menu option, set as aria-activedescendant on the editing surface. */
  activeDescendant?: string | null
  /** Called with the caret offset whenever it changes (for the outline's active heading). */
  onCaretChange?: (caret: number) => void
  /** Receives the imperative handle. */
  editorRef?: Ref<LivePreviewEditorHandle>
  /** Accessible name for the editing surface. */
  label: string
  /**
   * Reports each local edit step so a host can mirror it as a co-editing operation. Optional:
   * omit it and the editor behaves exactly as before. See `LocalUndoStep` for what is reported
   * and what is deliberately never reported.
   */
  onLocalUndoStep?: (step: LocalUndoStep) => void
}
