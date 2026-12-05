/**
 * The flake report as a pure function (spec 22/12 REL-1401, REL-1402).
 *
 * Input is the stored retries only: one record per test that passed on a
 * retry. A test that never flaked cannot appear, because nothing feeds it in
 * (REL-1402 rule 3). The report carries names and counts, never output
 * (REL-1402 rule 7).
 */
import { daysBetween } from './quarantine-rules.mjs'

/** REL-1402 rule 4: a test with no flake in this many days drops off. */
export const WINDOW_DAYS = 30
/** REL-1401 rule 8 (commit flag): more flakes than this in one commit is flagged. */
export const COMMIT_FLAG_AT = 5

const day = (value) => String(value ?? '').slice(0, 10)

/**
 * records:   [{ test, job, at, commit? }]  at is an ISO time or YYYY-MM-DD
 * jobSeconds: { [job]: seconds }           job duration from the CI file
 * owners:    { [test]: person }            from the repository owner file
 * opts:      { today, windowDays?, topN? }
 */
export function buildFlakeReport(
  records,
  { today, jobSeconds = {}, owners = {}, windowDays = WINDOW_DAYS, topN = 20 },
) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today ?? ''))
    throw new Error('buildFlakeReport needs today as YYYY-MM-DD')

  const byTest = new Map()
  const perCommit = new Map()
  for (const record of Array.isArray(records) ? records : []) {
    if (!record?.test || !record?.job) continue
    const at = day(record.at)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(at)) continue
    const age = daysBetween(at, today)
    if (age > windowDays) continue
    const row = byTest.get(record.test) ?? {
      test: record.test,
      flakes: 0,
      cost: 0,
      jobs: new Set(),
      lastFlake: at,
    }
    row.flakes += 1
    row.cost += Number(jobSeconds[record.job] ?? 0)
    row.jobs.add(record.job)
    if (at > row.lastFlake) row.lastFlake = at
    byTest.set(record.test, row)
    if (record.commit) perCommit.set(record.commit, (perCommit.get(record.commit) ?? 0) + 1)
  }

  const rows = [...byTest.values()]
    .map((row) => ({
      test: row.test,
      flakes: row.flakes,
      cost: row.cost,
      jobs: [...row.jobs].sort(),
      lastFlake: row.lastFlake,
      owner: owners[row.test] ?? null,
    }))
    .sort((a, b) => b.cost - a.cost || b.flakes - a.flakes || a.test.localeCompare(b.test))

  const flaggedCommits = [...perCommit.entries()]
    .filter(([, count]) => count > COMMIT_FLAG_AT)
    .map(([commit, count]) => ({ commit, flakes: count }))

  return {
    windowDays,
    testCount: rows.length,
    unownedCount: rows.filter((row) => !row.owner).length,
    rows: rows.slice(0, topN).map((row) => ({ ...row, owner: row.owner ?? 'unowned' })),
    flaggedCommits,
  }
}
