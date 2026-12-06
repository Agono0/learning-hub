/**
 * A sealed vault archive (spec 27, ENC-036): the whole vault leaves the device as one file encrypted
 * with a passphrase the product never keeps, and comes back through the same item rules the editor
 * uses.
 *
 * Why this exists: the tree already has a plain Markdown export of the *workspace* vault
 * (`packages/core/src/vault/export.ts`), and `private-vault/vault-export.ts` states the policy for a
 * private-vault export without ever sealing anything. The rules ENC-036 asks for are about the file
 * itself, so they live here: titles travel inside the ciphertext, a wrong passphrase and a tampered
 * byte are one refusal, every imported item is validated before a single row is written, and the
 * id collision question is asked once with three answers.
 *
 * The envelope is the one the product already ships for backups and sync (`../sync-crypto`:
 * PBKDF2-HMAC-SHA256 + AES-256-GCM, a fresh 16 byte salt and 12 byte iv per call, iterations stored
 * with the ciphertext). No new primitive is introduced by this module.
 *
 * The item shape is the one this vault stores: one sealed text body per item, with a title and an
 * optional expiry (`vault-items/lifecycle`). The five kinds and their field bounds (ENC-030,
 * ENC-034) belong to the items model that `vault-items/item-validation.ts` validates and the CSV
 * import fills; this vault has never stored fields, so an archive of it cannot carry them and this
 * module does not pretend otherwise.
 */
import { DEFAULT_PBKDF2_ITERATIONS, decryptSyncPayload, encryptSyncPayload } from '../sync-crypto'
import type { Expiry } from './lifecycle'

/** Written into the file so a future reader can tell what it is without decrypting it. */
export const ARCHIVE_FORMAT = 'lh-vault-archive'
export const ARCHIVE_VERSION = 1

/** The same bounds the editor enforces, declared here so an import cannot be laxer than a save. */
export const ARCHIVE_TITLE_MAX = 120
export const ARCHIVE_BODY_MAX = 20_000
/** ENC-030 rule 6: the item count per vault. */
export const ARCHIVE_ITEM_CAP = 2000
/** ENC-002: a fresh passphrase is at least 12 characters. */
export const ARCHIVE_PASSPHRASE_MIN = 12
/** A file above this is refused before it is parsed, so a malformed upload cannot exhaust memory. */
export const ARCHIVE_MAX_BYTES = 16 * 1024 * 1024

/**
 * ENC-036 rule 5: a wrong passphrase and a tampered file refuse with one sentence, so the file never
 * tells an attacker which of the two they have. The screen renders this key.
 */
export const ARCHIVE_REFUSAL_KEY = 'vaultArchive.refused'

/** ENC-036 rule 4: the collision question, asked once, with exactly these three answers. */
export const ARCHIVE_CONFLICT_CHOICES = ['replace_all', 'keep_both', 'cancel'] as const
export type ArchiveConflictChoice = (typeof ARCHIVE_CONFLICT_CHOICES)[number]

export interface ArchiveItem {
  id: string
  title: string
  body: string
  updatedAt: number
  /** ENC-075: when the item deletes itself. Absent means never. */
  expiry?: Expiry | null
}

export type ArchiveProblemCode =
  | 'id_missing'
  | 'title_required'
  | 'title_too_long'
  | 'body_missing'
  | 'body_too_long'
  | 'updated_at_bad'
  | 'expiry_bad'
  | 'duplicate_id'

/**
 * One thing wrong with one item. It names the position and the field, never the value: an import
 * screen must be able to say what to fix without printing a secret (ENC-034 rule 5).
 */
export interface ArchiveProblem {
  /** Zero-based position in the archive. */
  index: number
  field: string
  code: ArchiveProblemCode
  /** For `duplicate_id`: the earlier position that already carried this id. */
  position?: number
}

export type ArchiveErrorCode =
  | 'passphrase_short'
  | 'no_items'
  | 'too_many'
  | 'invalid_items'
  | 'not_an_archive'
  | 'unsupported_version'
  | 'refused'
  | 'too_large'

export class ArchiveError extends Error {
  constructor(
    public code: ArchiveErrorCode,
    public problems: ArchiveProblem[] = [],
  ) {
    super(code)
    this.name = 'ArchiveError'
  }
}

export interface OpenedArchive {
  items: ArchiveItem[]
  exportedAt: string
}

export interface SealOptions {
  iterations?: number
  now?: () => string
}

function isExpiry(v: unknown): v is Expiry {
  if (v === undefined || v === null) return true
  if (typeof v !== 'object') return false
  const e = v as Partial<Expiry> & { kind?: unknown }
  if (e.kind === 'after-first-open') return true
  return e.kind === 'at' && typeof (e as { at?: unknown }).at === 'number'
}

/**
 * ENC-036 rule 3: every item is validated before anything is written. A file that repeats an id is
 * refused too, because importing it would silently drop one of the two rows.
 */
export function validateArchiveItems(input: unknown):
  | {
      ok: true
      items: ArchiveItem[]
    }
  | { ok: false; problems: ArchiveProblem[] } {
  if (!Array.isArray(input))
    return { ok: false, problems: [{ index: 0, field: 'items', code: 'body_missing' }] }
  const problems: ArchiveProblem[] = []
  const seen = new Map<string, number>()
  const items: ArchiveItem[] = []
  input.forEach((raw, index) => {
    if (!raw || typeof raw !== 'object') {
      problems.push({ index, field: 'item', code: 'body_missing' })
      return
    }
    const it = raw as Partial<ArchiveItem>
    if (typeof it.id !== 'string' || it.id === '')
      problems.push({ index, field: 'id', code: 'id_missing' })
    else if (seen.has(it.id)) {
      problems.push({ index, field: 'id', code: 'duplicate_id', position: seen.get(it.id)! })
    } else seen.set(it.id, index)

    if (typeof it.title !== 'string' || it.title.trim() === '')
      problems.push({ index, field: 'title', code: 'title_required' })
    else if (it.title.length > ARCHIVE_TITLE_MAX)
      problems.push({ index, field: 'title', code: 'title_too_long' })

    if (typeof it.body !== 'string') problems.push({ index, field: 'body', code: 'body_missing' })
    else if (it.body.length > ARCHIVE_BODY_MAX)
      problems.push({ index, field: 'body', code: 'body_too_long' })

    if (typeof it.updatedAt !== 'number' || !Number.isFinite(it.updatedAt))
      problems.push({ index, field: 'updatedAt', code: 'updated_at_bad' })

    if (!isExpiry(it.expiry)) problems.push({ index, field: 'expiry', code: 'expiry_bad' })

    if (problems.every((p) => p.index !== index)) {
      items.push({
        id: it.id as string,
        title: (it.title as string).trim(),
        body: it.body as string,
        updatedAt: it.updatedAt as number,
        expiry: (it.expiry as Expiry | null | undefined) ?? null,
      })
    }
  })
  return problems.length === 0 ? { ok: true, items } : { ok: false, problems }
}

function byteLength(text: string): number {
  return new TextEncoder().encode(text).length
}

/**
 * Seal the vault into one file (ENC-036 rules 1 and 2). The file's readable part carries the format,
 * the version and the exported time only; every title and body is inside the envelope.
 */
export async function sealVaultArchive(
  items: readonly ArchiveItem[],
  passphrase: string,
  opts: SealOptions = {},
): Promise<string> {
  if (passphrase.length < ARCHIVE_PASSPHRASE_MIN) throw new ArchiveError('passphrase_short')
  if (items.length === 0) throw new ArchiveError('no_items')
  if (items.length > ARCHIVE_ITEM_CAP) throw new ArchiveError('too_many')
  const checked = validateArchiveItems(items)
  if (!checked.ok) throw new ArchiveError('invalid_items', checked.problems)

  const exportedAt = (opts.now ?? (() => new Date().toISOString()))()
  const payload = JSON.stringify({
    format: ARCHIVE_FORMAT,
    v: ARCHIVE_VERSION,
    exportedAt,
    items: checked.items,
  })
  const envelope = await encryptSyncPayload(payload, passphrase, {
    iterations: opts.iterations ?? DEFAULT_PBKDF2_ITERATIONS,
  })
  const file = JSON.stringify({ format: ARCHIVE_FORMAT, v: ARCHIVE_VERSION, exportedAt, envelope })
  if (byteLength(file) > ARCHIVE_MAX_BYTES) throw new ArchiveError('too_large')
  return file
}

/**
 * Open a sealed archive (ENC-036 rules 3 and 5). A file that is not this format, a version this build
 * cannot read, a wrong passphrase and a tampered byte are four distinct refusals here, and the screen
 * shows one sentence for the last two.
 */
export async function openVaultArchive(file: string, passphrase: string): Promise<OpenedArchive> {
  if (byteLength(file) > ARCHIVE_MAX_BYTES) throw new ArchiveError('too_large')
  let outer: unknown
  try {
    outer = JSON.parse(file)
  } catch {
    throw new ArchiveError('not_an_archive')
  }
  const o = outer as { format?: unknown; v?: unknown; exportedAt?: unknown; envelope?: unknown }
  if (!o || typeof o !== 'object' || o.format !== ARCHIVE_FORMAT || !o.envelope) {
    throw new ArchiveError('not_an_archive')
  }
  if (o.v !== ARCHIVE_VERSION) throw new ArchiveError('unsupported_version')

  let plain: string
  try {
    plain = await decryptSyncPayload(o.envelope, passphrase)
  } catch {
    // One code on purpose: the file must not tell a wrong guess from a damaged one.
    throw new ArchiveError('refused')
  }

  let payload: unknown
  try {
    payload = JSON.parse(plain)
  } catch {
    throw new ArchiveError('refused')
  }
  const p = payload as { format?: unknown; v?: unknown; exportedAt?: unknown; items?: unknown }
  if (p?.format !== ARCHIVE_FORMAT || p.v !== ARCHIVE_VERSION)
    throw new ArchiveError('not_an_archive')
  const checked = validateArchiveItems(p.items)
  if (!checked.ok) throw new ArchiveError('invalid_items', checked.problems)
  return {
    items: checked.items,
    exportedAt: typeof p.exportedAt === 'string' ? p.exportedAt : (o.exportedAt as string),
  }
}

/** What the preview says before anything is written (ENC-036 rule 6). */
export interface ArchiveImportCounts {
  add: number
  replace: number
  keepBoth: number
  total: number
}

export interface ArchiveImportPlan {
  counts: ArchiveImportCounts
  /** Items whose id is already in this vault. */
  collisions: ArchiveItem[]
  /** The archive in file order. Kept so the resolve step needs only the plan, not the file. */
  incoming: ArchiveItem[]
  /** ENC-036 rule 4: null when there is nothing to ask. */
  question: {
    template: 'vaultArchive.conflict.question'
    choices: typeof ARCHIVE_CONFLICT_CHOICES
  } | null
  /** ENC-030 rule 6: the worst case of the three answers, so the warning can be shown up front. */
  capExceeded: boolean
  problems: ArchiveProblem[]
  existingCount: number
  cap: number
}

export function planArchiveImport(input: {
  existingIds: readonly string[]
  incoming: readonly ArchiveItem[]
  cap?: number
}): ArchiveImportPlan {
  const cap = input.cap ?? ARCHIVE_ITEM_CAP
  const existing = new Set(input.existingIds)
  const checked = validateArchiveItems(input.incoming)
  const incoming = checked.ok ? checked.items : []
  const problems = checked.ok ? [] : checked.problems
  const collisions = incoming.filter((it) => existing.has(it.id))
  const others = incoming.filter((it) => !existing.has(it.id))
  const add = others.length
  return {
    counts: {
      add,
      replace: collisions.length,
      keepBoth: collisions.length,
      total: incoming.length,
    },
    collisions,
    incoming,
    question:
      collisions.length > 0
        ? { template: 'vaultArchive.conflict.question', choices: ARCHIVE_CONFLICT_CHOICES }
        : null,
    capExceeded: input.existingIds.length + incoming.length > cap,
    problems,
    existingCount: input.existingIds.length,
    cap,
  }
}

export type ArchiveWrite = { op: 'add'; item: ArchiveItem } | { op: 'replace'; item: ArchiveItem }

export type ArchiveImportResult =
  | { ok: true; writes: ArchiveWrite[]; counts: ArchiveImportCounts & { skipped: number } }
  | {
      ok: false
      error: 'invalid_items' | 'needs_choice' | 'cap_exceeded'
      problems?: ArchiveProblem[]
      cap?: number
    }

/**
 * Apply one of the three answers. Nothing is written for `cancel`, an invalid plan writes nothing, and
 * a plan that would pass the cap is refused whole rather than partly imported.
 */
export function resolveArchiveImport(
  plan: ArchiveImportPlan,
  choice: ArchiveConflictChoice | null,
  newId: () => string,
): ArchiveImportResult {
  if (plan.problems.length > 0)
    return { ok: false, error: 'invalid_items', problems: plan.problems }
  if (plan.question && choice === null) return { ok: false, error: 'needs_choice' }

  const effective: ArchiveConflictChoice = plan.question
    ? (choice as ArchiveConflictChoice)
    : 'keep_both'
  if (effective === 'cancel') {
    return {
      ok: true,
      writes: [],
      counts: {
        add: 0,
        replace: 0,
        keepBoth: 0,
        total: plan.counts.total,
        skipped: plan.counts.total,
      },
    }
  }

  // The archive's own order is kept, so the preview and the write agree on what lands where.
  const all = plan.incoming
  const collisionIds = new Set(plan.collisions.map((it) => it.id))

  const writes: ArchiveWrite[] = []
  let add = 0
  let replace = 0
  let keepBoth = 0
  for (const item of all) {
    if (!collisionIds.has(item.id)) {
      writes.push({ op: 'add', item })
      add++
    } else if (effective === 'replace_all') {
      writes.push({ op: 'replace', item })
      replace++
    } else {
      writes.push({ op: 'add', item: { ...item, id: newId() } })
      keepBoth++
    }
  }

  // A replace rewrites a row that already exists, so only the adds grow the vault.
  const growing = add + keepBoth
  if (plan.existingCount + growing > plan.cap) {
    return { ok: false, error: 'cap_exceeded', cap: plan.cap }
  }

  return {
    ok: true,
    writes,
    counts: { add, replace, keepBoth, total: plan.counts.total, skipped: 0 },
  }
}
