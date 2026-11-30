/**
 * Local drafts store for the template builder. One versioned envelope. Loading never throws and
 * never overwrites data it cannot read: the host keeps the raw value (same rule as the blueprint studio).
 */
import { parseTemplateDocument, TEMPLATE_LIMITS, type TemplateDocument } from '../template-doc'

export const DRAFTS_VERSION = 1 as const
export const MAX_STORED_CHARS = 4_000_000
export const MAX_DRAFTS = 50

export interface StoredDraft {
  id: string
  updatedAt: number
  doc: TemplateDocument
}

export type DraftsStatus = 'empty' | 'loaded' | 'corrupt' | 'unsupported-version' | 'too-large'
export interface DraftsLoad {
  drafts: StoredDraft[]
  status: DraftsStatus
  dropped: number
  unreadable: boolean
}

export function serializeDrafts(drafts: readonly StoredDraft[]): string {
  return JSON.stringify({ version: DRAFTS_VERSION, drafts: drafts.slice(0, MAX_DRAFTS) })
}

export function loadDrafts(raw: string | null | undefined): DraftsLoad {
  const bad = (status: DraftsStatus): DraftsLoad => ({
    drafts: [],
    status,
    dropped: 0,
    unreadable: true,
  })
  if (raw === null || raw === undefined || raw === '')
    return { drafts: [], status: 'empty', dropped: 0, unreadable: false }
  if (raw.length > MAX_STORED_CHARS) return bad('too-large')
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return bad('corrupt')
  }
  if (typeof data !== 'object' || data === null) return bad('corrupt')
  const env = data as { version?: unknown; drafts?: unknown }
  if (env.version !== DRAFTS_VERSION) return bad('unsupported-version')
  if (!Array.isArray(env.drafts)) return bad('corrupt')
  const seen = new Set<string>()
  const drafts: StoredDraft[] = []
  let dropped = 0
  for (const item of env.drafts) {
    const d = item as { id?: unknown; updatedAt?: unknown; doc?: unknown }
    const parsed = parseTemplateDocument(d?.doc)
    if (
      typeof d?.id !== 'string' ||
      seen.has(d.id) ||
      typeof d.updatedAt !== 'number' ||
      !parsed.ok ||
      drafts.length >= MAX_DRAFTS ||
      JSON.stringify(parsed.doc).length > TEMPLATE_LIMITS.maxJsonBytes
    ) {
      dropped++
      continue
    }
    seen.add(d.id)
    drafts.push({ id: d.id, updatedAt: d.updatedAt, doc: parsed.doc })
  }
  return { drafts, status: 'loaded', dropped, unreadable: false }
}

/** Insert or replace one draft, newest first. */
export function upsertDraft(drafts: readonly StoredDraft[], next: StoredDraft): StoredDraft[] {
  return [next, ...drafts.filter((d) => d.id !== next.id)].slice(0, MAX_DRAFTS)
}
