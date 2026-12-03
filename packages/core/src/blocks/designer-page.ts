/**
 * The page a designer draws (DSG-11700, DSG-13900..13904, DSG-14000..14002, DSG-14100..14101,
 * DSG-15100..15104, DSG-15400..15402, DSG-15500..15504).
 *
 * The designer is a view over the page's block tree: it draws the blocks a person can see, turns
 * their presses into the operations the block API already takes, and reads each block type's props
 * into the shape its component expects. All of that lives here rather than in the component, so the
 * rules - which block moves where, which one stays when a selection is deleted, what a counter does
 * at its floor - are tested without a browser.
 *
 * Nothing here invents content. A block that carries no steps reads as one empty step, a page with
 * no hidden block gets no control, and a counter with a bad number reads as zero rather than
 * refusing the page.
 */
import { captionText } from './caption'
import { parseCounter, type CounterState } from './counter'
import { collectFootnotes, type FootnoteEntry } from './footnotes'
import { hiddenList, isBlockHidden, type HiddenList } from './hidden'
import { newLinkList, type LinkRow } from './link-list'
import { isBlockLocked } from './locked'
import { moveBlock, type MoveDirection } from './move'
import { sortSiblings } from './order'
import { pinnedBlock } from './pinned'
import { EMPTY_SELECTION, selectBlock, toggleBlock, type BlockSelection } from './selection'
import { newSteps, type Step } from './steps'
import { toPlainText } from './text'
import type { Block } from './tree'

/** One row the designer draws: the block, how deep it sits, and its own children. */
export interface DesignerRow {
  block: Block
  /** 0 for a top level block, 1 for a child, and so on. */
  depth: number
}

/** A move the designer asks the API to make. `position` is the key the moved block takes. */
export interface DesignerMove {
  id: string
  parentId: string | null
  index: number
  position: string
}

/** What a delete of a selection does: the blocks it removes and the locked ones that stay. */
export interface DeletePlan {
  remove: string[]
  /** Locked blocks the person selected: they stay and one line says so. */
  stayed: string[]
}

/** The props a block of each type reads, in the shape its component takes. */
export type DesignerKindProps =
  | { kind: 'counter'; counter: CounterState }
  | { kind: 'steps'; steps: Step[] }
  | { kind: 'link_list'; rows: LinkRow[] }

function live(blocks: readonly Block[]): Block[] {
  return blocks.filter((block) => block.deletedAt === null)
}

function propsOf(block: Pick<Block, 'props'>): Record<string, unknown> {
  return (block.props as Record<string, unknown> | null) ?? {}
}

/** The top level blocks in their own order. Deleted blocks never draw. */
export function topLevelBlocks(blocks: readonly Block[]): Block[] {
  return sortSiblings(live(blocks).filter((block) => block.parentId === null))
}

/** The children of one block in their own order. */
export function childBlocks(blocks: readonly Block[], parentId: string): Block[] {
  return sortSiblings(live(blocks).filter((block) => block.parentId === parentId))
}

/**
 * The rows a page draws: every top level block that is not hidden, in order, with its children
 * under it. A hidden block keeps its place in the tree and takes no room here.
 */
export function designerRows(blocks: readonly Block[]): DesignerRow[] {
  const rows: DesignerRow[] = []
  const walk = (parentId: string | null, depth: number) => {
    const siblings = sortSiblings(
      live(blocks).filter((block) => block.parentId === parentId && !isBlockHidden(block)),
    )
    for (const block of siblings) {
      rows.push({ block, depth })
      walk(block.id, depth + 1)
    }
  }
  walk(null, 0)
  return rows
}

/** The one control a page with hidden blocks offers, or null when it has none. */
export function hiddenSummary(blocks: readonly Block[]): HiddenList | null {
  return hiddenList(live(blocks))
}

/** The block pinned to the top of the page, or null. */
export function pinnedRow(blocks: readonly Block[]): Block | null {
  const pinned = pinnedBlock(live(blocks))
  return pinned === null || pinned.deletedAt !== null ? null : pinned
}

/**
 * The move one arrow press makes: the block takes a place between its new neighbours, only its own
 * key changes, and the first block never wraps to the end and the last never wraps to the start.
 */
export function arrowMove(
  blocks: readonly Block[],
  id: string,
  direction: MoveDirection,
): DesignerMove | null {
  const target = live(blocks).find((block) => block.id === id)
  if (!target) return null
  const siblings = sortSiblings(
    live(blocks).filter((block) => block.parentId === target.parentId),
  )
  const result = moveBlock(siblings, id, direction)
  if (!result.moved || result.position === null) return null
  return {
    id,
    parentId: target.parentId,
    index: result.index,
    position: result.position,
  }
}

/** A press on a block: a plain press selects it, an extended press adds it to the selection. */
export function selectionFor(
  selection: BlockSelection,
  id: string,
  opts: { editable: boolean; extend: boolean },
): BlockSelection {
  return selectBlock(selection, id, opts)
}

/** A ctrl, cmd or shift press on a block already in the selection takes it out again. */
export function selectionToggle(
  selection: BlockSelection,
  id: string,
  opts: { editable: boolean },
): BlockSelection {
  return toggleBlock(selection, id, opts)
}

/** A press on empty space clears the selection. A page the person cannot edit never holds one. */
export function selectionCleared(opts: { editable: boolean }): BlockSelection {
  return opts.editable ? EMPTY_SELECTION : EMPTY_SELECTION
}

/**
 * What deleting a selection does. A locked block stays where it is, the rest go, and the page
 * itself is never deleted by this path.
 */
export function deletePlan(blocks: readonly Block[], ids: readonly string[]): DeletePlan {
  const byId = new Map(live(blocks).map((block) => [block.id, block]))
  const remove: string[] = []
  const stayed: string[] = []
  for (const id of ids) {
    const block = byId.get(id)
    if (!block) continue
    if (isBlockLocked(block)) stayed.push(id)
    else remove.push(id)
  }
  return { remove, stayed }
}

/** A counter block's stored state, read into the numbers its component draws. */
export function counterProps(block: Pick<Block, 'props'>): CounterState {
  return parseCounter(propsOf(block))
}

/** A steps block's steps, or one empty step for a block that carries none. */
export function stepsProps(block: Pick<Block, 'props'>): Step[] {
  const raw = propsOf(block).steps
  if (!Array.isArray(raw)) return newSteps()
  const steps: Step[] = []
  for (const entry of raw) {
    if (entry === null || typeof entry !== 'object') continue
    const record = entry as { text?: unknown; done?: unknown }
    steps.push({
      text: typeof record.text === 'string' ? record.text : '',
      done: record.done === true,
    })
  }
  return steps.length > 0 ? steps : newSteps()
}

/** A link list's rows, or one empty row for a list that carries none. */
export function linkRowsProps(block: Pick<Block, 'props'>): LinkRow[] {
  const raw = propsOf(block).rows
  if (!Array.isArray(raw)) return newLinkList()
  const rows: LinkRow[] = []
  for (const entry of raw) {
    if (entry === null || typeof entry !== 'object') continue
    const record = entry as { name?: unknown; address?: unknown; touched?: unknown }
    rows.push({
      name: typeof record.name === 'string' ? record.name : '',
      address: typeof record.address === 'string' ? record.address : '',
      touched: record.touched === true,
    })
  }
  return rows.length > 0 ? rows : newLinkList()
}

/** The caption a picture block holds, or null when the person wrote none. */
export function captionOf(block: Pick<Block, 'props'>): string | null {
  const caption = propsOf(block).caption
  return captionText(typeof caption === 'string' ? caption : null)
}

/** The page's own words, one line per block, which is what a footnote scan reads. */
export function pageText(blocks: readonly Block[]): string {
  return sortSiblings(live(blocks))
    .map((block) => toPlainText(block.text ?? []))
    .join('\n')
}

/** Every footnote the page defines, in the order they were defined. */
export function pageFootnotes(blocks: readonly Block[]): FootnoteEntry[] {
  return collectFootnotes(pageText(blocks))
}
