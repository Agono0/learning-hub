/**
 * Tasks — markdown paste service (S3-36): convert pasted markdown into task
 * drafts, and render tasks back out as a markdown checklist (SP's "paste a
 * list, get tasks" flow, S3-87 wires it end-to-end through the UI).
 *
 * Contract (deliberately boring, so round-trips are exact):
 * - Every non-empty, non-heading line becomes a task draft — checkbox items
 *   (`- [ ]` / `- [x]`, any bullet marker, ordered lists too) AND bare lines
 *   (pasting a plain column of items is the common shape).
 * - Headings (`# …`) are document structure, not work — skipped.
 * - Fenced blocks (``` / ~~~) are content, not work — skipped whole.
 * - Indentation (2 spaces or 1 tab per level) nests a line under the nearest
 *   shallower task. The task model allows exactly ONE nesting level (S3-04),
 *   so deeper levels FLATTEN to level 2 (they keep their own checkbox state).
 * - `done` comes only from a checked checkbox — a bare `- [x]`-less line is
 *   open work, and the UI creates open tasks (a paste never silently checks
 *   work off).
 * - Totals are capped: 200 tasks in all (subtasks count), 50 subtasks per task,
 *   500-char titles (the task schema's own cap) so pasting a novel cannot wedge
 *   the UI. Dropped lines are counted, never promoted (MDQ-001).
 * - Rules, tables and quote markers are not work; an unclosed fence is reported
 *   and the lines after it are kept; bullet dots, dashes and Arabic-Indic
 *   numbering are list markers.
 *
 * Pure module: no I/O, no clock — the caller owns task creation.
 */

/** One draft task parsed out of markdown. */
/** One draft task parsed out of markdown. */
export interface MarkdownTaskDraft {
  /** 1-500 chars, trimmed - safe for `createTaskInputSchema`. */
  title: string
  /** Checked checkbox (`[x]`); unchecked/absent -> false. */
  isDone: boolean
  /** One nesting level (S3-04), at most 50; deeper markdown levels flatten here. */
  subtasks: MarkdownTaskDraftSubtask[]
}

/** One subtask of a pasted draft: same title bound as the parent. */
export interface MarkdownTaskDraftSubtask {
  /** 1-500 chars. */
  title: string
  isDone: boolean
}

/** Maximum tasks (top level and subtasks together) one paste can produce (MDQ-001 rule 11). */
export const MAX_PASTE_TASKS = 200

/** Maximum subtasks one pasted task can carry; the rest are dropped, never promoted (rule 12). */
export const MAX_PASTE_SUBTASKS = 50

/** The task title cap (`createTaskInputSchema` shares it). */
const TITLE_MAX = 500

/**
 * What a paste produced, and what it left out. The page uses the counts for its preview line
 * ("First 200 of 340 lines will be made") and the fence note (MDQ-001 UI, MDQ-002 rule 9).
 */
export interface MarkdownPasteResult {
  drafts: MarkdownTaskDraft[]
  /** Lines that were work items: they became a task or were dropped by a cap. */
  candidateLines: number
  /** Tasks made, top level and subtasks together. */
  madeTasks: number
  /** Work lines dropped by the total cap or the per task subtask cap. Never promoted. */
  droppedLines: number
  /** True when `droppedLines` is above zero. */
  truncated: boolean
  /** A fence was opened and never closed; the lines after it were kept as tasks. */
  unclosedFence: boolean
  /** Lines whose checkbox was checked, so the preview can offer "Keep as done". */
  checkedLines: number
}

/**
 * Maps Arabic-Indic (U+0660..0669) and Persian (U+06F0..06F9) digits to ASCII so an ordered
 * marker such as `\u0661.` or `\u06F2)` is read like `1.` and `2)` (MDQ-001 rule 14).
 */
function asciiDigits(text: string): string {
  return text.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (c) => {
    const code = c.charCodeAt(0)
    return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660)
  })
}

/** A horizontal rule: three or more of one of `-`, `*`, `_`, spaces allowed between. */
const RULE_RE = /^\s*([-*_])(?:\s*\1){2,}\s*$/
/** A table row or separator row: starts with a pipe. */
const TABLE_RE = /^\s*\|/
/** A line of nothing but a bullet character, so no work item. */
const LONE_BULLET_RE = /^\s*[-*+\u2022\u2013\u2014\u2023\u25E6\u25AA]\s*$/
/** Quote markers at the start of a line; they are removed and the rest is read as a line. */
const QUOTE_RE = /^(\s*)(?:>\s?)+/
/** Headings are document structure, never tasks. */
const HEADING_RE = /^\s*#{1,6}\s/
/**
 * A list marker: ASCII bullet, bullet dot, triangle bullet, en dash, em dash, or a number with
 * a dot or a parenthesis (ASCII, Arabic-Indic or Persian digits are normalised before matching).
 */
const MARKER_RE = /^(\s*)(?:[-*+\u2022\u2023\u25E6\u25AA\u2013\u2014]|\d+[.)])\s+/
/** A checkbox at the start of what is left after the marker, with or without a space after it. */
const CHECKBOX_RE = /^\[( |x|X)?\]\s*/

/**
 * Parse pasted markdown into task drafts with the numbers a preview needs (MDQ-001). Total: junk in
 * gives an empty result, never throws. Rules, in order of application per line:
 *
 * 1. Fences (``` or ~~~) are skipped whole and only a matching marker closes one. A fence that
 *    never closes is reported and its opening line is skipped, but the lines after it are read
 *    as normal lines so a stray fence cannot hide the rest of the paste.
 * 2. Empty lines, headings, horizontal rules, table rows and lone bullets are not work.
 * 3. Quote markers are removed and the rest of the line is read normally.
 * 4. A marker and an optional checkbox are removed; a checked box sets `isDone` on the draft.
 * 5. Indentation nests one level. Deeper lines flatten to level 2 (the task model allows one
 *    nesting level). A level 2 line over the per task cap is dropped, never promoted to top level.
 * 6. The total cap counts top level tasks and subtasks together and is checked before every work
 *    line, so a cap can never cut a task's subtasks in a way that hides the drop: every dropped
 *    work line is counted.
 */
export function parseMarkdownPaste(markdown: string): MarkdownPasteResult {
  const lines = String(markdown ?? '')
    .replace(/\r\n?/g, '\n')
    .split('\n')

  const result: MarkdownPasteResult = {
    drafts: [],
    candidateLines: 0,
    madeTasks: 0,
    droppedLines: 0,
    truncated: false,
    unclosedFence: false,
    checkedLines: 0,
  }
  interface Frame {
    indent: number
    depth: 1 | 2
    /** Where children attach: level-1 frames own their draft's subtasks. */
    children: Array<{ title: string; isDone: boolean }> | null
  }
  const stack: Frame[] = []

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i].replace(/\t/g, '  ')

    // 1. Fences. Look ahead for a matching close; with none, the fence is reported and ignored.
    const fence = /^\s*(```|~~~)/.exec(line)
    if (fence) {
      let close = -1
      for (let j = i + 1; j < lines.length; j++) {
        const f = /^\s*(```|~~~)/.exec(lines[j])
        if (f && f[1] === fence[1]) {
          close = j
          break
        }
      }
      if (close === -1) result.unclosedFence = true
      else i = close
      continue
    }

    // 2 and 3. Structure lines are not work; a quote loses its marker.
    if (line.trim().length === 0) continue
    line = line.replace(QUOTE_RE, '$1')
    if (line.trim().length === 0) continue
    if (HEADING_RE.test(line) || RULE_RE.test(line) || TABLE_RE.test(line)) continue
    if (LONE_BULLET_RE.test(line)) continue

    // 4. Marker and checkbox.
    const normal = asciiDigits(line)
    const indent = normal.length - normal.trimStart().length
    let rest = normal.trim()
    const marker = MARKER_RE.exec(normal)
    if (marker) rest = normal.slice(marker[0].length).trim()
    let isDone = false
    const box = CHECKBOX_RE.exec(rest)
    if (box && (marker !== null || box[1] !== undefined)) {
      isDone = box[1] !== undefined && box[1].toLowerCase() === 'x'
      rest = rest.slice(box[0].length).trim()
    }
    // The title keeps the original digits and script, so cut it from the unnormalised line.
    const cut = normal.length - rest.length
    const title = line.slice(cut).trim().slice(0, TITLE_MAX)
    if (title.length === 0) continue

    result.candidateLines++
    if (isDone) result.checkedLines++

    // 6. The total cap, before the line is placed.
    if (result.madeTasks >= MAX_PASTE_TASKS) {
      result.droppedLines++
      continue
    }

    // 5. Nesting. Pop frames at or past this indent; the remaining top is the parent.
    while (stack.length > 0 && stack[stack.length - 1].indent >= indent) stack.pop()
    const parent = stack.length > 0 ? stack[stack.length - 1] : undefined

    if (parent === undefined) {
      const draft: MarkdownTaskDraft = { title, isDone, subtasks: [] }
      result.drafts.push(draft)
      result.madeTasks++
      stack.push({ indent, depth: 1, children: draft.subtasks })
      continue
    }
    // Level 2, or deeper (flattened to level 2): attach to the nearest level-1 draft.
    const level1 = parent.depth === 1 ? parent : [...stack].reverse().find((f) => f.depth === 1)
    if (
      level1 === undefined ||
      level1.children === null ||
      level1.children.length >= MAX_PASTE_SUBTASKS
    ) {
      result.droppedLines++
      continue
    }
    level1.children.push({ title, isDone })
    result.madeTasks++
    stack.push({ indent, depth: 2, children: level1.children })
  }

  result.truncated = result.droppedLines > 0
  return result
}

/** Parse pasted markdown into task drafts only (the original entry point; see parseMarkdownPaste). */
export function markdownToTaskDrafts(markdown: string): MarkdownTaskDraft[] {
  return parseMarkdownPaste(markdown).drafts
}

/**
 * The one line the page shows after a paste (MDQ-002 rule 9): "Made 12 tasks (3 with subtasks)",
 * then the truncation, checkbox and fence notes that apply. English text for the tasks page, which
 * is not translated yet; the counts come from the parser and the bulk route.
 */
export function describePasteResult(r: {
  total: number
  withSubtasks: number
  candidateLines: number
  truncated: boolean
  checkedLines: number
  keepDone: boolean
  unclosedFence: boolean
  skippedNoTitle?: number
}): string {
  const parts: string[] = []
  const noun = r.total === 1 ? 'task' : 'tasks'
  let made = `Made ${r.total} ${noun}`
  if (r.withSubtasks > 0) made += ` (${r.withSubtasks} with subtasks)`
  parts.push(`${made}.`)
  if (r.truncated) parts.push(`First ${r.total} of ${r.candidateLines} lines.`)
  if (r.checkedLines > 0 && !r.keepDone) {
    parts.push(
      `${r.checkedLines} checked ${r.checkedLines === 1 ? 'line was' : 'lines were'} made open.`,
    )
  }
  if (r.unclosedFence) parts.push('A code fence was left open, so the lines after it were kept.')
  if ((r.skippedNoTitle ?? 0) > 0) parts.push(`${r.skippedNoTitle} line(s) had no title.`)
  return parts.join(' ')
}

/** A minimal task shape the markdown renderer accepts. */
export interface MarkdownTaskLike {
  title: string
  isDone?: boolean
  subtasks?: ReadonlyArray<{ title: string; isDone?: boolean }>
}

/**
 * Render tasks as a markdown checklist (the inverse of
 * {@link markdownToTaskDrafts}): `- [ ] title` with two-space-indented
 * subtasks. Round-trip guaranteed: parse(render(tasks)) keeps titles, done
 * state and the one nesting level.
 */
export function tasksToMarkdown(tasks: ReadonlyArray<MarkdownTaskLike>): string {
  const out: string[] = []
  for (const task of tasks) {
    const title = String(task.title ?? '')
      .trim()
      .slice(0, TITLE_MAX)
    if (title.length === 0) continue
    out.push(task.isDone === true ? `- [x] ${title}` : `- [ ] ${title}`)
    for (const sub of task.subtasks ?? []) {
      const subTitle = String(sub.title ?? '')
        .trim()
        .slice(0, TITLE_MAX)
      if (subTitle.length === 0) continue
      out.push(sub.isDone === true ? `  - [x] ${subTitle}` : `  - [ ] ${subTitle}`)
    }
  }
  return out.join('\n')
}

/**
 * Decide whether pasted text should become multiple tasks (S3-36's UI gate):
 * multi-line text, or a single line starting with a list/checkbox marker.
 * A one-line plain sentence stays in the normal short-syntax input.
 */
export function isMarkdownPaste(text: string): boolean {
  const value = String(text ?? '')
  if (value.includes('\n')) return true
  return /^\s*(?:[-*+]|\d+[.)])\s+/.test(value)
}
