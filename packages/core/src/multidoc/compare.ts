/**
 * WDW-003: compare two versions of a text, locally, word by word, with a list
 * of changes the reader can walk through. Nothing leaves the device (rule 4).
 */
export type DiffOp = 'same' | 'added' | 'removed'

export interface DiffSegment {
  op: DiffOp
  text: string
}

export interface DiffChange {
  index: number
  removed: string
  added: string
}

/** A cap on the quadratic table, so a huge pair of documents cannot freeze the reader. */
const MAX_TOKENS = 1200

function tokenize(text: string): string[] {
  return text.split(/(\s+)/).filter((t) => t !== '')
}

export function diffWords(before: string, after: string): DiffSegment[] {
  const a = tokenize(before)
  const b = tokenize(after)
  if (a.length > MAX_TOKENS || b.length > MAX_TOKENS) {
    // Too big for the table: fall back to a whole-text comparison rather than
    // pretending to have compared it word by word.
    if (before === after) return [{ op: 'same', text: before }]
    return [
      { op: 'removed', text: before },
      { op: 'added', text: after },
    ]
  }

  const table: number[][] = Array.from({ length: a.length + 1 }, () =>
    new Array(b.length + 1).fill(0),
  )
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      table[i]![j] =
        a[i] === b[j] ? table[i + 1]![j + 1]! + 1 : Math.max(table[i + 1]![j]!, table[i]![j + 1]!)
    }
  }

  const segments: DiffSegment[] = []
  const push = (op: DiffOp, text: string) => {
    const last = segments.at(-1)
    if (last && last.op === op) last.text += text
    else segments.push({ op, text })
  }

  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      push('same', a[i]!)
      i += 1
      j += 1
    } else if (table[i + 1]![j]! >= table[i]![j + 1]!) {
      push('removed', a[i]!)
      i += 1
    } else {
      push('added', b[j]!)
      j += 1
    }
  }
  while (i < a.length) push('removed', a[i++]!)
  while (j < b.length) push('added', b[j++]!)
  return segments
}

/** The changes in reading order, each with what went and what came. */
export function diffChanges(segments: DiffSegment[]): DiffChange[] {
  const changes: DiffChange[] = []
  for (let i = 0; i < segments.length; i += 1) {
    const segment = segments[i]!
    if (segment.op === 'same') continue
    const next = segments[i + 1]
    if (segment.op === 'removed' && next?.op === 'added') {
      changes.push({ index: changes.length, removed: segment.text.trim(), added: next.text.trim() })
      i += 1
    } else if (segment.op === 'removed') {
      changes.push({ index: changes.length, removed: segment.text.trim(), added: '' })
    } else {
      changes.push({ index: changes.length, removed: '', added: segment.text.trim() })
    }
  }
  return changes
}

/** Rule 3: next and previous change, wrapping, so a reader can walk the list. */
export function navigateChange(count: number, current: number, direction: 1 | -1): number {
  if (count <= 0) return -1
  if (current < 0) return direction === 1 ? 0 : count - 1
  return (current + direction + count) % count
}

/** Rule 5: the change list exports as plain lines. */
export function changesToText(changes: DiffChange[]): string {
  return changes
    .map((c) => {
      if (c.removed && c.added) return `${c.index + 1}. "${c.removed}" became "${c.added}"`
      if (c.removed) return `${c.index + 1}. removed "${c.removed}"`
      return `${c.index + 1}. added "${c.added}"`
    })
    .join('\n')
}
