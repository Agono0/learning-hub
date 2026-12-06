/**
 * Local drafts store for the template builder. One versioned envelope. Loading never throws and
 * never overwrites data it cannot read: the host keeps the raw value (same rule as the blueprint studio).
 */
import { parseTemplateDocument, TEMPLATE_LIMITS, type TemplateDocument } from '../template-doc'

export const DRAFTS_VERSION = 1 as const
export const MAX_STORED_CHARS = 4_000_000
export const MAX_DRAFTS = 50

export interface StoredRelease {
  version: string
  createdAt: number
  hash: string
  doc: TemplateDocument
  /** Channel-key signature of the manifest (VTB-400.3); absent on releases made before signing. */
  signature?: { alg: string; value: string }
  /** When the creator confirmed rights and no personal data before publishing (VTB-430). */
  rightsConfirmedAt?: number
}

export const MAX_RELEASES = 20

export interface StoredDraft {
  id: string
  updatedAt: number
  doc: TemplateDocument
  /** Local release history, newest first. A release is never edited (VTB-400 rule 4). */
  releases?: StoredRelease[]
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
    const releases = readReleases((item as { releases?: unknown }).releases)
    drafts.push({
      id: d.id,
      updatedAt: d.updatedAt,
      doc: parsed.doc,
      ...(releases.length ? { releases } : {}),
    })
  }
  return { drafts, status: 'loaded', dropped, unreadable: false }
}

/** Insert or replace one draft, newest first. */
export function upsertDraft(drafts: readonly StoredDraft[], next: StoredDraft): StoredDraft[] {
  return [next, ...drafts.filter((d) => d.id !== next.id)].slice(0, MAX_DRAFTS)
}

function readReleases(input: unknown): StoredRelease[] {
  if (!Array.isArray(input)) return []
  const out: StoredRelease[] = []
  for (const r of input.slice(0, MAX_RELEASES)) {
    const x = r as {
      version?: unknown
      createdAt?: unknown
      hash?: unknown
      doc?: unknown
      signature?: unknown
      rightsConfirmedAt?: unknown
    }
    const parsed = parseTemplateDocument(x?.doc)
    if (
      typeof x?.version !== 'string' ||
      typeof x.createdAt !== 'number' ||
      typeof x.hash !== 'string' ||
      !parsed.ok
    )
      continue
    const sig = x.signature as { alg?: unknown; value?: unknown } | undefined
    const signature =
      typeof sig?.alg === 'string' && typeof sig.value === 'string'
        ? { alg: sig.alg, value: sig.value }
        : undefined
    out.push({
      version: x.version,
      createdAt: x.createdAt,
      hash: x.hash,
      doc: parsed.doc,
      ...(signature ? { signature } : {}),
      ...(typeof x.rightsConfirmedAt === 'number'
        ? { rightsConfirmedAt: x.rightsConfirmedAt }
        : {}),
    })
  }
  return out
}

/** Add a release to the front, keeping the newest MAX_RELEASES. */
/**
 * Replace one stored release by version, for the fields a publish adds afterwards (the rights
 * confirmation and the signature over the manifest that now carries it). The document and hash
 * never change: a release is never edited (VTB-400 rule 4), so a different hash is refused.
 */
export function replaceRelease(draft: StoredDraft, release: StoredRelease): StoredDraft {
  const list = draft.releases ?? []
  const at = list.findIndex((r) => r.version === release.version)
  if (at < 0 || list[at].hash !== release.hash) return draft
  return { ...draft, releases: list.map((r, i) => (i === at ? release : r)) }
}

export function addRelease(draft: StoredDraft, release: StoredRelease): StoredDraft {
  return { ...draft, releases: [release, ...(draft.releases ?? [])].slice(0, MAX_RELEASES) }
}
