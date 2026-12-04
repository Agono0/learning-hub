/**
 * Test data is built by each test, not shared between them (spec 22.16, REL-1801).
 *
 * A test creates the records it needs through a ledger and tears them down, so one test's state
 * cannot decide another's result (rule 1). The ledger is the teardown check: anything still created
 * when the test ends is a leak, and a leak fails rather than being tolerated (rule 5). Time is passed
 * in, never read, so a fixture cannot drift with the clock (rule 7). Two consecutive runs of the same
 * file are compared by row counts, which is what makes a leak visible as a number (rule 8).
 *
 * Ids are generated from a per-ledger counter rather than an autoincrement, because the reset between
 * files does not guarantee where a sequence starts (rule 3).
 */

export interface FixtureRecord {
  readonly id: string
  readonly kind: string
}

export interface FixtureLedger {
  /** Build one record. `at` is the test's own instant, not the clock. */
  create<T extends object>(kind: string, fields: T, at: string): T & FixtureRecord
  /** Records still open, in creation order. */
  open(): readonly FixtureRecord[]
  /** Drop one record, as a test's own cleanup does. */
  remove(id: string): boolean
  /** Rule 5: the teardown check. Empty means clean. */
  leaks(): readonly FixtureRecord[]
  /** Rule 8: counts per kind, for comparing two runs. */
  counts(): Readonly<Record<string, number>>
}

export function fixtureLedger(): FixtureLedger {
  const live: FixtureRecord[] = []
  let next = 0

  return {
    create<T extends object>(kind: string, fields: T, at: string): T & FixtureRecord {
      if (Number.isNaN(Date.parse(at)))
        throw new Error('a fixture takes a real instant, not a clock')
      next += 1
      const record = { ...fields, id: `${kind}-${next}`, kind }
      live.push({ id: record.id, kind })
      return record
    },
    open: () => [...live],
    remove(id: string) {
      const index = live.findIndex((record) => record.id === id)
      if (index < 0) return false
      live.splice(index, 1)
      return true
    },
    leaks: () => [...live],
    counts: () =>
      live.reduce<Record<string, number>>((totals, record) => {
        totals[record.kind] = (totals[record.kind] ?? 0) + 1
        return totals
      }, {}),
  }
}

/** Rule 8: two runs of the same file must leave the same counts, or the file leaks between runs. */
export function sameRowCounts(
  first: Readonly<Record<string, number>>,
  second: Readonly<Record<string, number>>,
): boolean {
  const kinds = new Set([...Object.keys(first), ...Object.keys(second)])
  for (const kind of kinds) {
    if ((first[kind] ?? 0) !== (second[kind] ?? 0)) return false
  }
  return true
}

/** Rule 4: a fixture used by three or more modules belongs in a shared module, and this says when. */
export const SHARED_FIXTURE_USERS = 3
