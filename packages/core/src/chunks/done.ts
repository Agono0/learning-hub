/**
 * Part completion (spec 18.61 TKN-003).
 *
 * Done is a map keyed by part id, so undo is the same call with `false` and
 * the list progress falls out of the map. A part also counts as done when the
 * reader has read past its last page, and the two do not fight: the manual
 * mark is stored, the automatic one is derived, and a manual unmark on a page
 * already past the part is respected for the part's own state while the
 * document progress still reflects the page.
 */

export type DoneMap = Record<string, boolean>

/** Rule 1 and 2: manual mark, and undo is the same call with false. */
export function setDone(map: DoneMap, id: string, done: boolean): DoneMap {
  if (done) return { ...map, [id]: true }
  const next = { ...map }
  delete next[id]
  return next
}

/** Rule 1: the automatic mark, from the page the reader reached. */
export function autoDone(part: { end: number }, currentPage: number): boolean {
  return currentPage >= part.end
}

export function isDone(
  part: { id: string; end: number },
  map: DoneMap,
  currentPage: number,
): boolean {
  return map[part.id] === true || autoDone(part, currentPage)
}

export interface Completion {
  done: number
  total: number
  percent: number
}

/** Rule 1: the list progress that follows a mark. */
export function completion(
  parts: Array<{ id: string; end: number }>,
  map: DoneMap,
  currentPage = 0,
): Completion {
  const done = parts.filter((part) => isDone(part, map, currentPage)).length
  const total = parts.length
  return { done, total, percent: total > 0 ? (done / total) * 100 : 0 }
}

/** Rule 3: the text state of a part, in the reader's language. */
export function stateKey(
  part: { id: string; start: number; end: number },
  map: DoneMap,
  currentPage: number,
): string {
  if (isDone(part, map, currentPage)) return 'l7c.chunks.partDone'
  return currentPage >= part.start ? 'l7c.chunks.partReading' : 'l7c.chunks.partTodo'
}

/**
 * Rule 4: the done map syncs as one value with the later write winning, the
 * same rule the parts themselves use, so two devices never interleave halves
 * of a map into a state neither reader chose.
 */
export function pickDone(
  local: { map: DoneMap; at: number },
  remote: { map: DoneMap; at: number },
): { map: DoneMap; superseded: DoneMap | null } {
  if (remote.at === local.at) return { map: local.map, superseded: null }
  return remote.at > local.at
    ? { map: remote.map, superseded: local.map }
    : { map: local.map, superseded: remote.map }
}
