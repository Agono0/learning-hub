/**
 * Wire shape of an op (zod at the boundary). Ops are stored and relayed as plain JSON, so every
 * field a peer can set is bounded here before it reaches the log or a `PageDoc`.
 */
import { z } from 'zod'
import { idKey, type ElemId } from './rga'
import type { Op } from './page-doc'

const replicaId = z.string().min(1).max(128)
const elemId = z
  .object({ c: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER), r: replicaId })
  .strict()
const blockId = z.string().min(1).max(128)
/** One Unicode code point per text op, so at most two UTF-16 units. */
const oneChar = z
  .string()
  .min(1)
  .max(2)
  .refine((s) => Array.from(s).length === 1, 'one character')

export const opSchema = z.discriminatedUnion('k', [
  z.object({ k: z.literal('bi'), id: elemId, after: elemId.nullable(), block: blockId }).strict(),
  z.object({ k: z.literal('bd'), id: elemId }).strict(),
  z
    .object({
      k: z.literal('ti'),
      block: blockId,
      id: elemId,
      after: elemId.nullable(),
      ch: oneChar,
    })
    .strict(),
  z.object({ k: z.literal('td'), block: blockId, id: elemId }).strict(),
])

export const MAX_OPS_PER_REQUEST = 500

export const opsBatchSchema = z
  .object({
    pageId: z.string().min(1).max(128),
    /** The replica the sender writes as. Every op it creates carries this id; deletes name older ids. */
    replica: replicaId,
    ops: z.array(opSchema).min(1).max(MAX_OPS_PER_REQUEST),
  })
  .strict()

/** Stable key of an op, the same one `PageDoc` uses to drop duplicates. */
export function opStorageKey(op: Op): string {
  return op.k === 'bi' || op.k === 'ti' ? `i:${idKey(op.id)}` : `d:${op.k}:${idKey(op.id)}`
}

/** True when the op was created by `replica`: inserts must carry the sender's own replica id. */
export function opCreatedBy(op: Op, replica: string): boolean {
  if (op.k === 'bi' || op.k === 'ti') return (op.id as ElemId).r === replica
  return true
}
