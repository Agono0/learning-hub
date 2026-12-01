/**
 * What a frozen copy may hold (spec 09 COL-1084). A turn in follows the same bounds as a share
 * version: at most 100,000 nodes and depth 32. Over a limit names the limit that failed.
 * Attachments travel by reference, never copied, and a reference whose file is gone shows as
 * missing in the copy. The total size is known before the member turns in.
 */
import { MAX_CONTENT_DEPTH, MAX_CONTENT_NODES } from '../share-channels/bounded-body'

export { MAX_CONTENT_DEPTH, MAX_CONTENT_NODES }

export const SUBMISSION_TOO_LARGE = 'submission_too_large'

export type SizeProblem = { code: typeof SUBMISSION_TOO_LARGE; limit: 'nodes' | 'depth' }

/** Nodes and depth of a JSON body, counted the same way a share version is. */
export function measureContent(value: unknown): { nodes: number; depth: number } {
  let nodes = 0
  let depth = 0
  const walk = (node: unknown, level: number) => {
    nodes += 1
    if (level > depth) depth = level
    if (Array.isArray(node)) {
      for (const child of node) walk(child, level + 1)
      return
    }
    if (node !== null && typeof node === 'object') {
      for (const child of Object.values(node as Record<string, unknown>)) walk(child, level + 1)
    }
  }
  walk(value, 1)
  return { nodes, depth }
}

/** Which limit a frozen copy breaks, or null when it fits. */
export function submissionSizeProblem(input: { nodes: number; depth: number }): SizeProblem | null {
  if (input.nodes > MAX_CONTENT_NODES) return { code: SUBMISSION_TOO_LARGE, limit: 'nodes' }
  if (input.depth > MAX_CONTENT_DEPTH) return { code: SUBMISSION_TOO_LARGE, limit: 'depth' }
  return null
}

export interface AttachmentRef {
  id: string
  name: string
  bytes: number
}

/** An attachment is included by reference: the copy names it and never carries its bytes. */
export function attachmentRefs(
  files: readonly { id?: string; name: string; bytes: number }[],
): AttachmentRef[] {
  return files.map((file, index) => ({
    id: file.id ?? `attachment-${index + 1}`,
    name: file.name,
    bytes: file.bytes,
  }))
}

/** References whose file no longer exists, which the copy shows as missing. */
export function missingAttachments(
  refs: readonly AttachmentRef[],
  liveIds: readonly string[],
): AttachmentRef[] {
  const live = new Set(liveIds)
  return refs.filter((ref) => !live.has(ref.id))
}

export function totalBytes(files: readonly { bytes: number }[]): number {
  return files.reduce((sum, file) => sum + Math.max(0, file.bytes), 0)
}
