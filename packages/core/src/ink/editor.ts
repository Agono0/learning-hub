/**
 * The ink editor's state machine: tools, history and selection as a pure
 * reducer, so the pad component stays a thin view and every rule is testable
 * without a browser (spec 18/01 INK-002 to INK-005, INK-010).
 *
 * History stores whole stroke lists (structural sharing keeps this cheap: a
 * stroke object is never mutated, only replaced), capped so memory stays flat.
 * Undo and redo are per document. A new edit after an undo drops the redo
 * branch, as every editor does.
 */
import {
  copyStrokes,
  eraseStrokes,
  erasePixels,
  moveStrokes,
  scaleStrokes,
  selectInside,
  simplifyStroke,
  type Box,
  type InkPoint,
  type InkStroke,
  type InkStrokeKind,
} from './index'
import type { PenPattern } from './presets'

export type InkTool = 'pen' | 'highlighter' | 'stroke-eraser' | 'pixel-eraser' | 'select'

export const HISTORY_LIMIT = 100
/** Smoothing tolerance in page units applied when a stroke is committed. */
export const SIMPLIFY_EPSILON = 0.4

export interface InkEditorState {
  strokes: InkStroke[]
  past: InkStroke[][]
  future: InkStroke[][]
  tool: InkTool
  color: string
  width: number
  /** Line pattern of the next stroke, from the active pen preset. */
  pattern: PenPattern
  /** Ids of selected strokes. */
  selection: string[]
  /** Next numeric id suffix. Part of state so the reducer stays pure. */
  nextId: number
  /** Stroke ids are `<idPrefix><n>`. A per-pad random prefix keeps ids unique across devices (see {@link newInkIdPrefix}). */
  idPrefix: string
}

/**
 * A prefix for the stroke ids one pad creates, from a random source the caller supplies (the reducer
 * stays pure). Two devices drawing on the same page get different prefixes, so their strokes never share
 * an id and a sync merge keeps both. The leading `s-` has no digit after the `s`, so it never reads as a
 * legacy `s<n>` id when the next counter value is worked out.
 */
export function newInkIdPrefix(random: () => number = Math.random): string {
  let r = ''
  for (let i = 0; i < 10; i++) r += Math.floor(random() * 36).toString(36)
  return `s-${r}-`
}

export function initialInkState(
  strokes: InkStroke[] = [],
  opts: { idPrefix?: string } = {},
): InkEditorState {
  const maxId = strokes.reduce((m, s) => {
    const n = Number(/^s(\d+)/.exec(s.id)?.[1] ?? -1)
    return n > m ? n : m
  }, -1)
  return {
    strokes,
    past: [],
    future: [],
    tool: 'pen',
    color: '#6366f1',
    width: 3,
    pattern: 'solid',
    selection: [],
    nextId: maxId + 1,
    idPrefix: opts.idPrefix ?? 's',
  }
}

export type InkAction =
  | { type: 'tool'; tool: InkTool }
  | { type: 'color'; color: string }
  | { type: 'width'; width: number }
  | { type: 'pattern'; pattern: PenPattern }
  | {
      type: 'commit-stroke'
      points: InkPoint[]
      /** Width after the preset's pressure response; replaces the base width when given. */
      width?: number
    }
  | {
      type: 'replace-points'
      /** The stroke the clean points belong to (a hold-to-snap shape, HNG-003). */
      id: string
      /** The stroke's points after the change; the previous points stay in history. */
      points: InkPoint[]
    }
  | { type: 'erase-at'; x: number; y: number; radius: number }
  | { type: 'select-rect'; rect: Box }
  | { type: 'clear-selection' }
  | { type: 'move-selection'; dx: number; dy: number }
  | { type: 'scale-selection'; factor: number; cx: number; cy: number }
  | { type: 'delete-selection' }
  | { type: 'duplicate-selection' }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'clear' }

/** Replace the strokes as ONE history step. */
function commit(s: InkEditorState, strokes: InkStroke[], selection = s.selection): InkEditorState {
  return {
    ...s,
    strokes,
    selection,
    past: [...s.past, s.strokes].slice(-HISTORY_LIMIT),
    future: [],
  }
}

function kindOf(tool: InkTool): InkStrokeKind {
  return tool === 'highlighter' ? 'highlighter' : 'pen'
}

export function inkReducer(s: InkEditorState, a: InkAction): InkEditorState {
  switch (a.type) {
    case 'tool':
      return { ...s, tool: a.tool, selection: a.tool === 'select' ? s.selection : [] }
    case 'color':
      return { ...s, color: a.color }
    case 'width':
      return a.width > 0 && Number.isFinite(a.width) ? { ...s, width: Math.min(60, a.width) } : s
    case 'pattern':
      return { ...s, pattern: a.pattern }
    case 'commit-stroke': {
      if (s.tool !== 'pen' && s.tool !== 'highlighter') return s
      if (a.points.length === 0) return s
      const points = simplifyStroke(a.points, SIMPLIFY_EPSILON)
      const stroke: InkStroke = {
        id: `${s.idPrefix}${s.nextId}`,
        kind: kindOf(s.tool),
        color: s.color,
        // A highlighter is a wide, translucent mark; the width setting scales it.
        width: a.width ?? (s.tool === 'highlighter' ? s.width * 4 : s.width),
        points,
        ...(s.pattern !== 'solid' ? { pattern: s.pattern } : {}),
      }
      return { ...commit(s, [...s.strokes, stroke], []), nextId: s.nextId + 1 }
    }
    // A snap is an edit of one stroke, so it is one history step and undo puts the drawn
    // stroke back exactly as it was (HNG-003 rule 3).
    case 'replace-points': {
      const index = s.strokes.findIndex((stroke) => stroke.id === a.id)
      if (index === -1 || a.points.length < 2) return s
      const next = s.strokes.map((stroke, i) =>
        i === index ? { ...stroke, points: a.points } : stroke,
      )
      return commit(s, next)
    }
    case 'erase-at': {
      if (s.tool === 'stroke-eraser') {
        const r = eraseStrokes(s.strokes, a.x, a.y, a.radius)
        if (r.removed.length === 0) return s
        return commit(
          s,
          r.kept,
          s.selection.filter((id) => !r.removed.includes(id)),
        )
      }
      if (s.tool === 'pixel-eraser') {
        let changed = false
        let nextId = s.nextId
        const out: InkStroke[] = []
        for (const stroke of s.strokes) {
          const parts = erasePixels(stroke, a.x, a.y, a.radius)
          if (parts.length === 1 && parts[0] === stroke) {
            out.push(stroke)
            continue
          }
          changed = true
          // Give each piece a fresh, collision-free id.
          for (const p of parts) out.push({ ...p, id: `${s.idPrefix}${nextId++}` })
        }
        if (!changed) return s
        return { ...commit(s, out, []), nextId }
      }
      return s
    }
    case 'select-rect':
      return { ...s, selection: selectInside(s.strokes, a.rect).map((x) => x.id) }
    case 'clear-selection':
      return s.selection.length === 0 ? s : { ...s, selection: [] }
    case 'move-selection': {
      if (s.selection.length === 0 || (a.dx === 0 && a.dy === 0)) return s
      const chosen = new Set(s.selection)
      const moved = moveStrokes(
        s.strokes.filter((x) => chosen.has(x.id)),
        a.dx,
        a.dy,
      )
      const byId = new Map(moved.map((m) => [m.id, m]))
      return commit(
        s,
        s.strokes.map((x) => byId.get(x.id) ?? x),
      )
    }
    case 'scale-selection': {
      if (s.selection.length === 0 || !(a.factor > 0) || a.factor === 1) return s
      const chosen = new Set(s.selection)
      const scaled = scaleStrokes(
        s.strokes.filter((x) => chosen.has(x.id)),
        a.factor,
        a.cx,
        a.cy,
      )
      const byId = new Map(scaled.map((m) => [m.id, m]))
      return commit(
        s,
        s.strokes.map((x) => byId.get(x.id) ?? x),
      )
    }
    case 'delete-selection': {
      if (s.selection.length === 0) return s
      const chosen = new Set(s.selection)
      return commit(
        s,
        s.strokes.filter((x) => !chosen.has(x.id)),
        [],
      )
    }
    case 'duplicate-selection': {
      if (s.selection.length === 0) return s
      const chosen = new Set(s.selection)
      let nextId = s.nextId
      const copies = copyStrokes(
        s.strokes.filter((x) => chosen.has(x.id)),
        () => `${s.idPrefix}${nextId++}`,
      )
      return {
        ...commit(
          s,
          [...s.strokes, ...copies],
          copies.map((c) => c.id),
        ),
        nextId,
      }
    }
    case 'undo': {
      const prev = s.past[s.past.length - 1]
      if (!prev) return s
      const alive = new Set(prev.map((x) => x.id))
      return {
        ...s,
        strokes: prev,
        past: s.past.slice(0, -1),
        future: [s.strokes, ...s.future].slice(0, HISTORY_LIMIT),
        selection: s.selection.filter((id) => alive.has(id)),
      }
    }
    case 'redo': {
      const next = s.future[0]
      if (!next) return s
      const alive = new Set(next.map((x) => x.id))
      return {
        ...s,
        strokes: next,
        past: [...s.past, s.strokes].slice(-HISTORY_LIMIT),
        future: s.future.slice(1),
        selection: s.selection.filter((id) => alive.has(id)),
      }
    }
    case 'clear':
      return s.strokes.length === 0 ? s : commit(s, [], [])
  }
}

export const canUndo = (s: InkEditorState) => s.past.length > 0
export const canRedo = (s: InkEditorState) => s.future.length > 0
