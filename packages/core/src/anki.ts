/**
 * The .apkg half of the Anki import: everything that can reach a SQLite driver.
 *
 * Kept out of `./anki-core` and out of the package index on purpose. The default opener lazily
 * imports better-sqlite3, so this module is importable anywhere, but a barrel that re-exported it
 * still made every client importer of `@learning-hub/core` ship an async chunk for a Node-only
 * driver (#6289). Node callers import `@learning-hub/core/anki`, which re-exports both halves.
 *
 * On browser/webview runtimes, pass `{ openDatabase }` to {@link parseApkg} with an adapter over
 * any SQLite implementation (sql.js, wa-sqlite, …).
 */
export * from './anki-core'
import { type ParsedCard, type ParsedDeck, parseTags } from './anki-core'
import { APKG_LIMITS, ArchiveLimitError, openBoundedZip } from './archive-limits'
import { mapUnmatchedModel, type MappedNote } from './anki-import'
import { parseCloze } from './cards'

/** The byte Anki uses between fields inside a note's `flds`. */
const ANKI_FIELD_SEPARATOR = '\x1f'

// ─── .apkg import ───────────────────────────────────────────────────────────

/**
 * Minimal synchronous statement surface the .apkg parser consumes — the exact
 * subset of better-sqlite3's `Statement` it needs (`.get()` / `.all()`, no
 * parameters bound). Rows come back untyped; the parser narrows them.
 */
export interface SqliteStatement {
  /** First row of the result set, or `undefined` when the result is empty. */
  get(): unknown
  /** Every row of the result set (empty array when there are none). */
  all(): unknown[]
}

/**
 * Minimal synchronous SQLite handle the .apkg parser consumes — the exact
 * subset of better-sqlite3's `Database` it needs. Structural on purpose:
 * better-sqlite3's `Database` satisfies it as-is, and adapters over sql.js /
 * wa-sqlite / expo-sqlite can implement it in a few lines.
 */
export interface SqliteHandle {
  prepare(sql: string): SqliteStatement
  close(): void
  /**
   * Capability flag: the adapter guarantees this handle cannot write (the equivalent of
   * `PRAGMA query_only=ON` plus `trusted_schema=OFF`). parseApkg only sets those pragmas
   * itself on its default better-sqlite3 opener; for a custom opener it refuses a handle
   * that does not declare `readOnly: true`, unless the caller passes `trustCustomOpener`.
   */
  readOnly?: boolean
}

/** Options for {@link parseApkg}. */
export interface ParseApkgOptions {
  /** Custom SQLite driver (portable runtimes). Default: better-sqlite3 on Node. */
  openDatabase?: SqliteOpener
  /**
   * Explicit opt-out for a custom opener: skips the SQLite magic check, the `readOnly`
   * capability requirement and the sqlite_master table check. Without it every custom
   * opener gets the portable checks. Tests with fake openers use this; production adapters
   * should implement `readOnly` and answer sqlite_master instead.
   */
  trustCustomOpener?: boolean
  /**
   * Called once per model the notetype-driven path refused, with a stable reason code.
   * Diagnostics only: the public result still lists the plain model name in `skippedModels`.
   */
  onDiagnostic?: (d: ApkgModelDiagnostic) => void
}

/** Why a notetype was left in `skippedModels` (diagnostic, not part of the result shape). */
export interface ApkgModelDiagnostic {
  model: string
  code: string
  detail: string
}

/**
 * Opens the raw SQLite database image (the `collection.anki2` bytes unzipped
 * from a .apkg). Node default: better-sqlite3, loaded lazily at call time so
 * this module stays importable on runtimes without Node.
 */
export type SqliteOpener = (bytes: Uint8Array) => SqliteHandle

/** Minimal shape of the notetype JSON stored in `col.models`. */
interface AnkiModel {
  id: number | string
  name: string
  /** 0 = standard, 1 = cloze */
  type: number
  flds?: unknown[]
  tmpls?: unknown[]
}

/**
 * Local resource policy (not an Anki or ZIP rule): `meta` is read only when it declares at
 * most this many bytes. Two layers enforce it. (1) Before any inflating, `read()` refuses an
 * entry whose DECLARED size is over `maxEntryBytes` (archive-limits.ts, the check ahead of the
 * output allocation). (2) The output buffer is allocated at the declared size and the inflater
 * aborts as soon as the real output would pass it, so a header that lies low cannot inflate
 * past the cap either. The second `openBoundedZip` below is a separate view of the same bytes
 * with only `maxEntryBytes` lowered: opening validates the central directory and local
 * headers and inflates nothing, and the lowered cap applies only to entries passed to
 * `read()`, so the collection (up to the normal APKG_LIMITS) is never read or refused by it.
 */
export const APKG_META_MAX_BYTES = 4096

/**
 * Package version from a `.apkg` `meta` entry, or undefined when there is no `meta` entry.
 * `meta` is a protobuf message; only field 1 (varint Version) is used. Unknown fields are
 * skipped by wire type, a repeated field 1 keeps the last value, and a truncated or
 * overrunning field, a group, a reserved wire type or field number 0 is malformed. A missing
 * or 0 version, or one outside 1..3, is refused as unknown.
 */
function readApkgMetaVersion(
  bytes: Uint8Array,
  zip: ReturnType<typeof openBoundedZip>,
): 1 | 2 | 3 | undefined {
  if (!zip.has('meta')) return undefined
  let meta: Uint8Array
  try {
    meta = openBoundedZip(bytes, { ...APKG_LIMITS, maxEntryBytes: APKG_META_MAX_BYTES }).read(
      'meta',
    )
  } catch (err) {
    if (err instanceof ArchiveLimitError) {
      throw new Error(
        err.code === 'limit'
          ? `invalid .apkg: meta is larger than ${APKG_META_MAX_BYTES} bytes`
          : `invalid .apkg: ${err.message}`,
      )
    }
    throw err
  }
  const malformed = (why: string): Error => new Error(`invalid .apkg: malformed meta (${why})`)
  let i = 0
  const varint = (): bigint => {
    let v = 0n
    for (let shift = 0n, n = 0; n < 10; n++, shift += 7n) {
      if (i >= meta.length) throw malformed('truncated varint')
      const b = meta[i++]!
      v |= BigInt(b & 0x7f) << shift
      if ((b & 0x80) === 0) return v
    }
    throw malformed('varint longer than 10 bytes')
  }
  const skip = (n: bigint): void => {
    if (n > BigInt(meta.length - i)) throw malformed('field overruns the entry')
    i += Number(n)
  }
  let version: bigint | undefined
  while (i < meta.length) {
    const tag = varint()
    const field = tag >> 3n
    const wire = Number(tag & 7n)
    if (field === 0n) throw malformed('field number 0')
    if (field === 1n && wire !== 0) throw malformed('version has the wrong wire type')
    if (wire === 0) {
      const v = varint()
      if (field === 1n) version = v
    } else if (wire === 1) skip(8n)
    else if (wire === 2) skip(varint())
    else if (wire === 5) skip(4n)
    else throw malformed('group or reserved wire type')
  }
  if (version === undefined || version === 0n || version > 3n) {
    throw new Error(
      `unsupported .apkg: meta declares ${version === undefined ? 'no package version' : `unknown package version ${version}`} ` +
        '(this reader understands versions 1 to 3); re-export the deck from a supported Anki version',
    )
  }
  return Number(version) as 1 | 2 | 3
}

/**
 * Parse an Anki deck package (`.apkg`): a ZIP holding a legacy Anki 2 SQLite
 * collection (`collection.anki2` / `collection.anki21`). Maps the standard
 * models — `Basic`, `Basic (and reversed card)` (→ two reciprocal basic cards)
 * and `Cloze` (type-1 models, `{{cN::…}}` syntax is identical to ours) — onto
 * basic/cloze ParsedCards. Other normal (type 0) models go through
 * `anki-import/mapUnmatchedModel`, which maps plain-text templates onto basic cards
 * from the existing cards(nid, ord) rows, all-or-nothing per model. Every model it
 * refuses is reported by plain name in `skippedModels` (typed reasons only through
 * `options.onDiagnostic`). Media and scheduling state are ignored.
 *
 * The database is opened through `options.openDatabase` when given (portable
 * runtimes); otherwise the Node default lazily imports better-sqlite3 — the
 * ONLY code path that touches it. Async: unzipping is sync, but the lazy
 * driver load is not.
 *
 * A `meta` entry, when present, selects the collection (version 1 = collection.anki2,
 * 2 = collection.anki21, 3 = compressed layout, refused). Throws when `buffer` is not a ZIP,
 * has no readable legacy collection, or declares the compressed `collection.anki21b` layout.
 */
export async function parseApkg(
  buffer: Uint8Array | ArrayBuffer,
  options?: ParseApkgOptions,
): Promise<ParsedDeck> {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer)
  let zip: ReturnType<typeof openBoundedZip>
  try {
    zip = openBoundedZip(bytes, APKG_LIMITS)
  } catch (err) {
    if (err instanceof ArchiveLimitError) throw new Error(`invalid .apkg: ${err.message}`)
    throw err
  }
  // When the package carries a `meta` entry, its declared version selects the collection:
  // 1 reads collection.anki2, 2 reads collection.anki21 (the collection.anki2 beside it is a
  // placeholder), 3 is the zstd-compressed collection.anki21b layout and is refused before any
  // collection is read. A declared collection that is missing is refused, never replaced by
  // another entry. Without `meta` the original rule applies unchanged: exactly one of
  // collection.anki2 / collection.anki21 is accepted, and both present is refused as ambiguous.
  let collectionKey: string | undefined
  const version = readApkgMetaVersion(bytes, zip)
  if (version === undefined) {
    const present = ['collection.anki2', 'collection.anki21'].filter((k) => zip.has(k))
    if (present.length > 1) {
      throw new Error(
        'invalid .apkg: both collection.anki2 and collection.anki21 are present and which one ' +
          'holds the deck is ambiguous; re-export the deck from a single Anki version',
      )
    }
    collectionKey = present[0]
    if (!collectionKey) {
      throw new Error(
        'no legacy collection found in .apkg — expected collection.anki2 or collection.anki21 ' +
          '(zstd-compressed collection.anki21b exports are not supported; re-export with "support older Anki versions" enabled)',
      )
    }
  } else if (version === 3) {
    throw new Error(
      'unsupported .apkg: its meta declares the compressed (collection.anki21b) package layout, ' +
        'which is not supported; re-export the deck from Anki with "support older Anki versions" enabled',
    )
  } else {
    collectionKey = version === 1 ? 'collection.anki2' : 'collection.anki21'
    if (!zip.has(collectionKey)) {
      throw new Error(
        `invalid .apkg: its meta declares package version ${version} but ${collectionKey} is missing`,
      )
    }
  }

  let collection: Uint8Array
  try {
    collection = zip.read(collectionKey)
  } catch (err) {
    if (err instanceof ArchiveLimitError) throw new Error(`invalid .apkg: ${err.message}`)
    throw err
  }
  let db: SqliteHandle
  if (options?.openDatabase) {
    if (!options.trustCustomOpener) assertSqliteMagic(collection)
    db = options.openDatabase(collection)
    if (!options.trustCustomOpener) {
      try {
        if (db.readOnly !== true) {
          throw new ApkgBudgetError(
            'the custom SQLite opener does not declare readOnly: true (pass trustCustomOpener to opt out)',
          )
        }
        assertOrdinaryTables(db)
      } catch (err) {
        db.close()
        throw err
      }
    }
  } else {
    db = await openSqliteNode(collection)
  }
  try {
    const colRow = db
      .prepare(
        `SELECT substr(models, 1, ${APKG_SQLITE_BUDGETS.maxJsonChars + 1}) AS models, ` +
          `substr(decks, 1, ${APKG_SQLITE_BUDGETS.maxJsonChars + 1}) AS decks FROM col LIMIT 1`,
      )
      .get() as { models: string; decks: string } | undefined
    if (!colRow) throw new Error(`invalid ${collectionKey}: missing col table row`)

    const models = parseBoundedJson<Record<string, AnkiModel>>(colRow.models, 'col.models')
    const ankiDecks = parseBoundedJson<Record<string, { name?: string }>>(colRow.decks, 'col.decks')
    if (Object.keys(models).length > APKG_SQLITE_BUDGETS.maxModels) {
      throw new ApkgBudgetError(`col.models has more than ${APKG_SQLITE_BUDGETS.maxModels} entries`)
    }

    const notes = readNotesBounded(db)
    const deckRows = db
      .prepare(`SELECT DISTINCT did FROM cards LIMIT ${APKG_SQLITE_BUDGETS.maxDecks + 1}`)
      .all() as { did: number }[]
    if (deckRows.length > APKG_SQLITE_BUDGETS.maxDecks) {
      throw new ApkgBudgetError(`cards reference more than ${APKG_SQLITE_BUDGETS.maxDecks} decks`)
    }
    const deckIds = deckRows.map((r) => r.did).filter((did) => ankiDecks[String(did)]?.name)

    const cards: ParsedCard[] = []
    const skipped = new Set<string>()
    // Notes of notetypes the name-matched mapper does not handle, grouped by model id.
    const unmatched = new Map<string, NoteRow[]>()
    for (const note of notes) {
      const model = models[String(note.mid)]
      const fields = (note.flds ?? '').split(ANKI_FIELD_SEPARATOR)
      const tags = parseTags(note.tags)
      if (!model) {
        skipped.add(`unknown model id ${note.mid}`)
        continue
      }
      const mapped = mapAnkiModel(model, fields, tags)
      if (mapped === null) {
        const key = String(note.mid)
        const group = unmatched.get(key)
        if (group) group.push(note)
        else unmatched.set(key, [note])
        continue
      }
      cards.push(...mapped)
    }

    if (unmatched.size > 0) {
      const wanted = new Set<number>()
      for (const group of unmatched.values()) {
        for (const n of group) if (typeof n.id === 'number') wanted.add(n.id)
      }
      const ordsByNid = readCardOrdsBounded(db, wanted)
      for (const [mid, group] of unmatched) {
        const model = models[mid]!
        const name = model.name || `model ${mid}`
        const input: MappedNote[] = group.map((n) => ({
          id: n.id,
          tags: parseTags(n.tags),
          flds: n.flds ?? '',
        }))
        const result = mapUnmatchedModel(model, name, input, ordsByNid)
        if (result.ok) {
          cards.push(...result.cards)
        } else {
          skipped.add(name)
          options?.onDiagnostic?.({ model: name, code: result.code, detail: result.detail })
        }
      }
    }

    return {
      name: apkgDeckName(deckIds.map((did) => ankiDecks[String(did)]?.name ?? '').filter(Boolean)),
      cards,
      skippedModels: [...skipped],
    }
  } finally {
    db.close()
  }
}

/**
 * Explicit budgets for the collection database. Every limit is checked on values the query
 * has already capped (`substr`, `LIMIT`), and exceeding one is a named refusal, never a
 * silent truncation. These bound what JS receives and parses; they do NOT bound the SQLite
 * engine's own work on a hostile image (no interrupt API exists in better-sqlite3 13.x), which
 * is a stated residual. Row counts and character totals are in JS string units (UTF-16).
 */
export const APKG_SQLITE_BUDGETS = {
  /** Max chars read from `col.models` / `col.decks` each. */
  maxJsonChars: 8 * 1024 * 1024,
  maxModels: 10_000,
  maxDecks: 100_000,
  maxNotes: 200_000,
  /** Rows fetched per keyset page. */
  pageSize: 1_000,
  /** Max chars of one note's `flds`. */
  maxFieldsChars: 1024 * 1024,
  maxTagsChars: 64 * 1024,
  /** Max chars of `flds` + `tags` summed over all notes. */
  maxTotalChars: 64 * 1024 * 1024,
  /** Max `cards` rows scanned when mapping unmatched notetypes. */
  maxCardRows: 1_000_000,
} as const

/** A collection exceeded an {@link APKG_SQLITE_BUDGETS} limit or is structurally unacceptable. */
export class ApkgBudgetError extends Error {
  constructor(message: string) {
    super(`invalid .apkg: ${message}`)
    this.name = 'ApkgBudgetError'
  }
}

function parseBoundedJson<T extends object>(text: unknown, what: string): T {
  if (typeof text !== 'string') throw new ApkgBudgetError(`${what} is not text`)
  if (text.length > APKG_SQLITE_BUDGETS.maxJsonChars) {
    throw new ApkgBudgetError(`${what} is larger than ${APKG_SQLITE_BUDGETS.maxJsonChars} chars`)
  }
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    // includes RangeError from pathologically deep nesting
    throw new ApkgBudgetError(`${what} is not parseable JSON`)
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new ApkgBudgetError(`${what} is not a JSON object`)
  }
  return value as T
}

type NoteRow = { id?: number; mid: number | string; tags: string; flds: string }

/**
 * Reads `notes` in rowid-keyset pages (`WHERE rowid > last ORDER BY rowid LIMIT n`): bounded
 * result sets, no OFFSET rescans. Paging stops on a short page, so openers that return all
 * rows at once still work. Statements take no bound parameters, so the integer cursor is
 * inlined; it only ever comes from a prior row's rowid after a `typeof === 'number'` check.
 */
function readNotesBounded(db: SqliteHandle): NoteRow[] {
  const b = APKG_SQLITE_BUDGETS
  const out: NoteRow[] = []
  let total = 0
  let after = 0
  for (;;) {
    const page = db
      .prepare(
        `SELECT rowid AS id, mid, substr(tags, 1, ${b.maxTagsChars + 1}) AS tags, ` +
          `substr(flds, 1, ${b.maxFieldsChars + 1}) AS flds FROM notes ` +
          `WHERE rowid > ${after} ORDER BY rowid LIMIT ${b.pageSize}`,
      )
      .all() as (NoteRow & { id?: unknown })[]
    for (const row of page) {
      if (out.length >= b.maxNotes) throw new ApkgBudgetError(`more than ${b.maxNotes} notes`)
      const flds = row.flds ?? ''
      const tags = row.tags ?? ''
      if (typeof flds !== 'string' || typeof tags !== 'string') {
        throw new ApkgBudgetError('a note has non-text fields or tags')
      }
      if (flds.length > b.maxFieldsChars) {
        throw new ApkgBudgetError(`a note's fields exceed ${b.maxFieldsChars} chars`)
      }
      if (tags.length > b.maxTagsChars) {
        throw new ApkgBudgetError(`a note's tags exceed ${b.maxTagsChars} chars`)
      }
      total += flds.length + tags.length
      if (total > b.maxTotalChars) {
        throw new ApkgBudgetError(`notes exceed ${b.maxTotalChars} chars in total`)
      }
      out.push({ id: typeof row.id === 'number' ? row.id : undefined, mid: row.mid, tags, flds })
    }
    if (page.length < b.pageSize) return out
    const last = page[page.length - 1]!.id
    if (typeof last !== 'number' || !(last > after)) {
      throw new ApkgBudgetError('notes paging cursor did not advance')
    }
    after = last
  }
}

/**
 * Reads `cards(id, nid, ord)` in id-keyset pages and keeps the ordinals of the wanted notes
 * only. Bounded by `maxCardRows` scanned rows (named refusal, never truncation). Same paging
 * contract as the notes read: a short page ends it; a full page with no advancing numeric id
 * is refused.
 */
function readCardOrdsBounded(db: SqliteHandle, wanted: ReadonlySet<number>): Map<number, number[]> {
  const b = APKG_SQLITE_BUDGETS
  const out = new Map<number, number[]>()
  let scanned = 0
  let after = 0
  for (;;) {
    const page = db
      .prepare(`SELECT id, nid, ord FROM cards WHERE id > ${after} ORDER BY id LIMIT ${b.pageSize}`)
      .all() as { id?: unknown; nid?: unknown; ord?: unknown }[]
    for (const row of page) {
      if (++scanned > b.maxCardRows) {
        throw new ApkgBudgetError(`more than ${b.maxCardRows} cards rows`)
      }
      if (typeof row.nid !== 'number' || typeof row.ord !== 'number') continue
      if (!wanted.has(row.nid)) continue
      const list = out.get(row.nid)
      if (list) list.push(row.ord)
      else out.set(row.nid, [row.ord])
    }
    if (page.length < b.pageSize) return out
    const last = page[page.length - 1]!.id
    if (typeof last !== 'number' || !(last > after)) {
      throw new ApkgBudgetError('cards paging cursor did not advance')
    }
    after = last
  }
}

const SQLITE_MAGIC = 'SQLite format 3\0'

function assertSqliteMagic(bytes: Uint8Array): void {
  let head = ''
  for (let i = 0; i < SQLITE_MAGIC.length; i++) head += String.fromCharCode(bytes[i] ?? 256)
  if (head !== SQLITE_MAGIC) throw new ApkgBudgetError('collection is not a SQLite database image')
}

/**
 * Portable post-open check (uses only `prepare().all()`): `col`, `notes` and `cards`, the only
 * names parseApkg queries, must be ordinary tables in sqlite_master, not views or virtual
 * tables. Queries are unqualified; a freshly deserialized image has an empty `temp` schema, so
 * they resolve to `main`. Views, triggers, indexes and other tables are not inspected or
 * refused, and none is ever queried by name; triggers need a write, which query_only (default
 * opener) or a readOnly adapter refuses. A missing table surfaces as the driver's own error.
 */
function assertOrdinaryTables(db: SqliteHandle): void {
  const rows = db
    .prepare("SELECT name, type, sql FROM sqlite_master WHERE name IN ('col', 'notes', 'cards')")
    .all() as { name: string; type: string; sql: string | null }[]
  for (const want of ['col', 'notes', 'cards']) {
    const row = rows.find((r) => r.name === want)
    if (!row) continue
    if (row.type !== 'table' || /^\s*CREATE\s+VIRTUAL\s/i.test(row.sql ?? '')) {
      throw new ApkgBudgetError(`${want} is not an ordinary table`)
    }
  }
}

/**
 * Node default opener: better-sqlite3, imported lazily so that merely loading
 * this module (and the barrel) never resolves the driver, the dynamic import
 * only fires when parseApkg runs WITHOUT a custom `openDatabase`.
 *
 * Hardening applied here, and ONLY here: the SQLite magic check, `query_only=ON` and
 * `trusted_schema=OFF` (verified: they read back 1 / 0 on better-sqlite3 13.x), then the portable
 * table check. Custom openers get the magic check and the table check from parseApkg, and must
 * declare `readOnly: true` for the pragmas they own.
 */
async function openSqliteNode(bytes: Uint8Array): Promise<SqliteHandle> {
  const { default: Database } = await import('better-sqlite3')
  assertSqliteMagic(bytes)
  const db = new Database(Buffer.from(bytes))
  try {
    db.pragma('query_only = ON')
    db.pragma('trusted_schema = OFF')
    assertOrdinaryTables(db)
  } catch (err) {
    db.close()
    throw err
  }
  return db
}

/** Map one Anki note onto our card formats, or null when the model is unsupported. */
function mapAnkiModel(model: AnkiModel, fields: string[], tags: string[]): ParsedCard[] | null {
  const front = fields[0] ?? ''
  const back = fields[1] ?? ''
  const asBasic = (f: string, b: string): ParsedCard => ({
    format: 'basic',
    content: { basic: { front: f, back: b || '...' } },
    tags,
  })

  if (model.type === 1 || model.name === 'Cloze') {
    const parsed = parseCloze(front)
    if (parsed.answers.length > 0) {
      return [{ format: 'cloze', content: { cloze: parsed }, tags }]
    }
    // Cloze model without any {{cN::…}} marker: keep it as a plain basic card.
    return [asBasic(front, back)]
  }
  if (model.name === 'Basic') return [asBasic(front, back)]
  if (model.name === 'Basic (and reversed card)')
    return [asBasic(front, back), asBasic(back, front)]
  return null
}

/** One deck if all cards share it, else the common `::` parent, else a fallback. */
function apkgDeckName(names: string[]): string {
  if (names.length === 0) return 'Anki Import'
  if (names.length === 1) return names[0]!
  const prefix = commonPrefix(names)
  return prefix || 'Anki Import'
}

function commonPrefix(names: string[]): string {
  let prefix: string[] | null = null
  for (const name of names) {
    const parts = name.split('::')
    if (prefix === null) {
      prefix = parts
      continue
    }
    let i = 0
    while (i < prefix.length && i < parts.length && prefix[i] === parts[i]) i++
    prefix = prefix.slice(0, i)
  }
  return (prefix ?? []).join('::').trim()
}
