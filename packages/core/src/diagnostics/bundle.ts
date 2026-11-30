/**
 * Diagnostics bundle for support (spec 22/01 REL-103). Pure builder: it takes
 * counts and ids, never content. The shape is an allowlist, so a new field
 * cannot slip in by accident, and a final guard refuses anything that looks
 * like an email address or a long free text string.
 */

export const DIAGNOSTICS_BUNDLE_VERSION = 1
export const MAX_BUNDLE_ERRORS = 20

export interface DiagnosticsErrorEntry {
  at: string
  code: string
  kind: string
}

export interface DiagnosticsInput {
  appVersion: string
  platform: string
  abi?: string
  schemaVersion: number
  migrationVersion: number
  /** Table name to row count. */
  tableCounts: Record<string, number>
  /** Card state (new, learning, review, relearning) to count. */
  cardCountsByState: Record<string, number>
  deckCount: number
  recentErrors: readonly DiagnosticsErrorEntry[]
  /** Deck health summary by deck id (never the deck name). */
  deckHealth: ReadonlyArray<{ deckId: number; score: number; findings: number }>
  /** Vault counts; omitted entirely while the vault is locked. */
  vaultCounts?: Record<string, number> | null
}

export interface DiagnosticsBundle {
  bundleVersion: number
  app: { version: string; platform: string; abi: string | null }
  schema: { version: number; migration: number }
  counts: {
    tables: Record<string, number>
    cardsByState: Record<string, number>
    decks: number
  }
  recentErrors: DiagnosticsErrorEntry[]
  deckHealth: Array<{ deckId: number; score: number; findings: number }>
  vault?: Record<string, number>
}

const EMAIL_RE = /[^\s@]+@[^\s@]+\.[^\s@]+/
const SAFE_ID_RE = /^[A-Za-z0-9._:/+-]{1,80}$/

function safeCounts(input: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {}
  for (const [k, v] of Object.entries(input)) {
    if (!SAFE_ID_RE.test(k)) continue // a key that is not a plain identifier could be content
    out[k] = Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0
  }
  return out
}

function safeToken(value: string, max = 80): string {
  return SAFE_ID_RE.test(value) ? value : value.replace(/[^A-Za-z0-9._:/+-]/g, '').slice(0, max)
}

export function buildDiagnosticsBundle(input: DiagnosticsInput): DiagnosticsBundle {
  const bundle: DiagnosticsBundle = {
    bundleVersion: DIAGNOSTICS_BUNDLE_VERSION,
    app: {
      version: safeToken(input.appVersion),
      platform: safeToken(input.platform),
      abi: input.abi ? safeToken(input.abi) : null,
    },
    schema: {
      version: Math.floor(input.schemaVersion),
      migration: Math.floor(input.migrationVersion),
    },
    counts: {
      tables: safeCounts(input.tableCounts),
      cardsByState: safeCounts(input.cardCountsByState),
      decks: Math.max(0, Math.floor(input.deckCount)),
    },
    // Last 20, oldest first, with only the three listed fields.
    recentErrors: input.recentErrors.slice(-MAX_BUNDLE_ERRORS).map((e) => ({
      at: safeToken(e.at, 40),
      code: safeToken(e.code, 60),
      kind: safeToken(e.kind, 20),
    })),
    deckHealth: input.deckHealth.map((d) => ({
      deckId: Math.floor(d.deckId),
      score: Number.isFinite(d.score) ? Math.round(d.score * 100) / 100 : 0,
      findings: Math.max(0, Math.floor(d.findings)),
    })),
  }
  // A locked vault contributes no counts and nothing is decrypted to get them.
  if (input.vaultCounts) bundle.vault = safeCounts(input.vaultCounts)
  return bundle
}

/** Strings anywhere in the bundle that look like content: emails or free text. */
export function findContentLeaks(bundle: unknown, path = '$'): string[] {
  if (typeof bundle === 'string') {
    return EMAIL_RE.test(bundle) || !SAFE_ID_RE.test(bundle) ? [path] : []
  }
  if (Array.isArray(bundle)) return bundle.flatMap((v, i) => findContentLeaks(v, `${path}[${i}]`))
  if (bundle && typeof bundle === 'object') {
    return Object.entries(bundle).flatMap(([k, v]) => {
      const here = SAFE_ID_RE.test(k) ? [] : [`${path}.<key>`]
      return [...here, ...findContentLeaks(v, `${path}.${k}`)]
    })
  }
  return []
}

export interface BundlePreview {
  topLevelKeys: string[]
  sizeBytes: number
}

/** What the export screen shows before the share action. */
export function previewBundle(bundle: DiagnosticsBundle): BundlePreview {
  return {
    topLevelKeys: Object.keys(bundle),
    sizeBytes: new TextEncoder().encode(JSON.stringify(bundle)).length,
  }
}

export type ParseBundleResult =
  | { ok: true; bundle: DiagnosticsBundle }
  | { ok: false; reason: 'not_json' | 'unknown_version' | 'bad_shape' }

/** Read-only parse for support tooling: refuses a version this build does not know. */
export function parseDiagnosticsBundle(text: string): ParseBundleResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, reason: 'not_json' }
  }
  if (!raw || typeof raw !== 'object') return { ok: false, reason: 'bad_shape' }
  const v = (raw as { bundleVersion?: unknown }).bundleVersion
  if (v !== DIAGNOSTICS_BUNDLE_VERSION) return { ok: false, reason: 'unknown_version' }
  const b = raw as Partial<DiagnosticsBundle>
  if (!b.app || !b.schema || !b.counts || !Array.isArray(b.recentErrors)) {
    return { ok: false, reason: 'bad_shape' }
  }
  return { ok: true, bundle: raw as DiagnosticsBundle }
}
