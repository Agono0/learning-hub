/**
 * @file share-intake.ts
 * @description Classification of incoming and outgoing shares (spec 25, PLAT-202, PLAT-547, PLAT-548, PLAT-552).
 *
 * Pure, no I/O. Incoming: decide before any work whether a shared payload is accepted, too big, or a type the
 * app does not take. Outgoing: size check before generation, and metadata stripping so a share never leaks
 * app-internal ids or device names unless the user opts in.
 */

export type ShareKind = 'text' | 'url' | 'image' | 'file'

/** Limits are our proposals, not platform numbers. Platform share limits are unverified per platform. */
export const SHARE_LIMITS = {
  text: 256 * 1024,
  url: 8 * 1024,
  image: 20 * 1024 * 1024,
  file: 50 * 1024 * 1024,
  /** Clipboard shares have their own smaller limit (PLAT-547 rule 4). */
  clipboard: 64 * 1024,
} as const

const ACCEPTED_FILE_TYPES: readonly string[] = [
  'application/pdf',
  'application/json',
  'application/zip',
  'text/plain',
  'text/markdown',
  'text/csv',
]
const ACCEPTED_IMAGE_PREFIX = 'image/'

export interface IncomingShare {
  kind: ShareKind
  /** MIME type as the OS reports it, if any. */
  mime?: string
  sizeBytes: number
}

export type IncomingShareDecision =
  | { accept: true; kind: ShareKind }
  | {
      accept: false
      reason: 'empty' | 'unsupported_type' | 'too_large'
      /** The limit that was exceeded, so the message can name it (PLAT-202 rule 3). */
      limitBytes?: number
    }

/** Decide an incoming share before reading or storing any of it. Nothing is saved by this check. */
export function classifyIncomingShare(share: IncomingShare): IncomingShareDecision {
  if (!Number.isFinite(share.sizeBytes) || share.sizeBytes <= 0)
    return { accept: false, reason: 'empty' }
  const mime = (share.mime ?? '').toLowerCase().split(';')[0]?.trim() ?? ''
  if (share.kind === 'image' && mime !== '' && !mime.startsWith(ACCEPTED_IMAGE_PREFIX)) {
    return { accept: false, reason: 'unsupported_type' }
  }
  if (share.kind === 'file') {
    const accepted = mime.startsWith(ACCEPTED_IMAGE_PREFIX) || ACCEPTED_FILE_TYPES.includes(mime)
    if (!accepted) return { accept: false, reason: 'unsupported_type' }
  }
  const limit = SHARE_LIMITS[share.kind]
  if (share.sizeBytes > limit) return { accept: false, reason: 'too_large', limitBytes: limit }
  return { accept: true, kind: share.kind }
}

export interface OutgoingShareCheck {
  sizeBytes: number
  /** True for a clipboard copy, which has the smaller limit. */
  clipboard?: boolean
  /** The largest payload the target can take, when the platform reports one. */
  targetLimitBytes?: number
}

export type OutgoingShareDecision =
  | { send: true }
  | {
      send: false
      reason: 'too_large'
      sizeBytes: number
      limitBytes: number
      suggest: 'export_file'
    }

/** Check size before generating the payload, so nothing is built that cannot be sent (PLAT-547 rule 2). */
export function checkOutgoingShare(check: OutgoingShareCheck): OutgoingShareDecision {
  const limit = Math.min(
    check.clipboard ? SHARE_LIMITS.clipboard : SHARE_LIMITS.file,
    check.targetLimitBytes ?? Number.POSITIVE_INFINITY,
  )
  if (check.sizeBytes > limit) {
    return {
      send: false,
      reason: 'too_large',
      sizeBytes: check.sizeBytes,
      limitBytes: limit,
      suggest: 'export_file',
    }
  }
  return { send: true }
}

/** Keys that identify a device, account or sync state. Dropped from shares unless metadata is included. */
const INTERNAL_KEYS = new Set([
  'deviceid',
  'devicename',
  'device',
  'accountid',
  'account',
  'userid',
  'owner',
  'email',
  'syncstate',
  'synctoken',
  'revision',
  'rev',
  'updatedby',
  'createdby',
  'hostname',
])

function isInternalKey(key: string): boolean {
  const flat = key.replace(/[_\-\s]/g, '').toLowerCase()
  return (
    INTERNAL_KEYS.has(flat) || /^(device|account|user|owner|sync)(id|name|state|token)$/.test(flat)
  )
}

/**
 * Remove app-internal metadata from a JSON-like value before it is shared (PLAT-552 rules 1 and 2).
 * `includeMetadata` is the user's opt-in (rule 3) and returns the value untouched. Returns a copy.
 */
export function stripShareMetadata<T>(value: T, includeMetadata = false): T {
  if (includeMetadata) return value
  const walk = (node: unknown, depth: number): unknown => {
    if (depth > 32) return null
    if (Array.isArray(node)) return node.map((item) => walk(item, depth + 1))
    if (node && typeof node === 'object') {
      const out: Record<string, unknown> = {}
      for (const [key, inner] of Object.entries(node as Record<string, unknown>)) {
        if (isInternalKey(key)) continue
        out[key] = walk(inner, depth + 1)
      }
      return out
    }
    return node
  }
  return walk(value, 0) as T
}

/** What a share preview shows before sending (PLAT-552 rule 4): the kept keys, the dropped keys, the size. */
export function previewShare(
  value: unknown,
  includeMetadata = false,
): { kept: string[]; dropped: string[]; sizeBytes: number } {
  const dropped: string[] = []
  const kept: string[] = []
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const key of Object.keys(value as Record<string, unknown>)) {
      ;(!includeMetadata && isInternalKey(key) ? dropped : kept).push(key)
    }
  }
  const stripped = stripShareMetadata(value, includeMetadata)
  const text = JSON.stringify(stripped) ?? ''
  let bytes = 0
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0
    bytes += cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4
  }
  return { kept, dropped, sizeBytes: bytes }
}
