/**
 * Patches over the flat template document (VTB-210). A patch is a list of
 * operations in the JSON Patch family (RFC 6902 shape) with paths written as
 * arrays, so a node id containing a slash or tilde needs no escaping. Applying
 * a patch returns the new document and the inverse patch; the inverse is
 * stored with the patch so undo never recomputes.
 *
 * The apply step is pure: it never mutates its input. Operations are
 * normalized while applying: an `add` onto an existing object key becomes a
 * `replace`, so the inverse of the inverse equals the normalized original.
 */

export type PathSegment = string | number
export type Path = readonly PathSegment[]

export type PatchOp =
  | { op: 'add'; path: Path; value: unknown }
  | { op: 'replace'; path: Path; value: unknown }
  | { op: 'remove'; path: Path }

export type Patch = readonly PatchOp[]

export class PatchError extends Error {
  constructor(
    message: string,
    readonly path: Path,
  ) {
    super(message)
    this.name = 'PatchError'
  }
}

const FORBIDDEN = new Set(['__proto__', 'constructor', 'prototype'])

function isContainer(v: unknown): v is Record<string, unknown> | unknown[] {
  return typeof v === 'object' && v !== null
}

function clone<T>(v: T): T {
  return structuredClone(v)
}

function walk(root: unknown, path: Path, upTo: number): unknown {
  let cur: unknown = root
  for (let i = 0; i < upTo; i++) {
    const seg = path[i]
    if (typeof seg === 'string' && FORBIDDEN.has(seg))
      throw new PatchError('forbidden path segment', path)
    if (!isContainer(cur)) throw new PatchError('path goes through a non-container', path)
    if (Array.isArray(cur)) {
      if (typeof seg !== 'number' || !Number.isInteger(seg) || seg < 0 || seg >= cur.length) {
        throw new PatchError('array index out of range', path)
      }
      cur = cur[seg]
    } else {
      if (typeof seg !== 'string' || !Object.prototype.hasOwnProperty.call(cur, seg)) {
        throw new PatchError('missing path', path)
      }
      cur = cur[seg]
    }
  }
  return cur
}

/**
 * Apply one operation in place to a working copy. Returns the normalized
 * operation and its inverse.
 */
function applyOp(root: unknown, op: PatchOp): { norm: PatchOp; inverse: PatchOp } {
  const { path } = op
  if (path.length === 0) throw new PatchError('the document root cannot be patched', path)
  const parent = walk(root, path, path.length - 1)
  const last = path[path.length - 1]
  if (typeof last === 'string' && FORBIDDEN.has(last))
    throw new PatchError('forbidden path segment', path)
  if (!isContainer(parent)) throw new PatchError('parent is not a container', path)

  if (Array.isArray(parent)) {
    if (typeof last !== 'number' || !Number.isInteger(last) || last < 0) {
      throw new PatchError('array paths need an integer index', path)
    }
    if (op.op === 'add') {
      if (last > parent.length) throw new PatchError('array index out of range', path)
      parent.splice(last, 0, clone(op.value))
      return { norm: { op: 'add', path, value: clone(op.value) }, inverse: { op: 'remove', path } }
    }
    if (last >= parent.length) throw new PatchError('array index out of range', path)
    const prev = parent[last]
    if (op.op === 'replace') {
      parent[last] = clone(op.value)
      return {
        norm: { op: 'replace', path, value: clone(op.value) },
        inverse: { op: 'replace', path, value: clone(prev) },
      }
    }
    parent.splice(last, 1)
    return { norm: { op: 'remove', path }, inverse: { op: 'add', path, value: clone(prev) } }
  }

  if (typeof last !== 'string') throw new PatchError('object paths need a string key', path)
  const has = Object.prototype.hasOwnProperty.call(parent, last)
  if (op.op === 'add') {
    if (has) {
      const prev = parent[last]
      parent[last] = clone(op.value)
      return {
        norm: { op: 'replace', path, value: clone(op.value) },
        inverse: { op: 'replace', path, value: clone(prev) },
      }
    }
    parent[last] = clone(op.value)
    return { norm: { op: 'add', path, value: clone(op.value) }, inverse: { op: 'remove', path } }
  }
  if (!has) throw new PatchError('missing path', path)
  const prev = parent[last]
  if (op.op === 'replace') {
    parent[last] = clone(op.value)
    return {
      norm: { op: 'replace', path, value: clone(op.value) },
      inverse: { op: 'replace', path, value: clone(prev) },
    }
  }
  delete parent[last]
  return { norm: { op: 'remove', path }, inverse: { op: 'add', path, value: clone(prev) } }
}

export interface Applied<T> {
  doc: T
  /** The patch as applied (normalized). */
  patch: Patch
  /** Undoes `patch`: the inverse operations in reverse order. */
  inverse: Patch
}

/** Apply a patch to a copy of the document. Throws PatchError and changes nothing on failure. */
export function applyPatch<T>(doc: T, patch: Patch): Applied<T> {
  const work = clone(doc)
  const norm: PatchOp[] = []
  const inverse: PatchOp[] = []
  for (const op of patch) {
    const r = applyOp(work, op)
    norm.push(r.norm)
    inverse.unshift(r.inverse)
  }
  return { doc: work, patch: norm, inverse }
}

/** Compare two patches by value. */
export function patchesEqual(a: Patch, b: Patch): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}
