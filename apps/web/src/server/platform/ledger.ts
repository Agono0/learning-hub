/**
 * The delivery ledger for the platform server's outbound work (unit C6).
 *
 * The weekly digest job and every webhook fan-out it performs leave one record per attempt here. The
 * record is what `/diagnostics` reads to show a failed delivery with its verdict, and what the retry
 * pass reads to find work that is due. It is a file rather than a table on purpose: this is
 * operational history that a person inspects and clears, not learner data, and it must survive a
 * database that is being migrated underneath it.
 *
 * Two rules hold the shape. A record never carries a webhook URL - the URL is a capability, so the
 * ledger stores the subscriber id and, at most, the redacted failure message. And appends are
 * read-modify-write under a single writer: the digest run is the only writer, and it writes the whole
 * file once per run rather than once per attempt.
 */
import { artifactPath } from '@/server/artifact-file'

/** What one attempt at one target ended as. */
export interface DeliveryRecord {
  /** Stable id: run id plus target id plus attempt. */
  id: string
  /** ISO instant of the attempt. */
  at: string
  /** Which run produced it. */
  runId: string
  /** The subscriber id, never the URL. */
  target: string
  /** 1-based attempt number. */
  attempt: number
  /** The response status, absent when the transport failed before answering. */
  status?: number
  /** What the retry policy said to do with this attempt. */
  outcome: 'delivered' | 'retry' | 'give-up'
  /** Why it gave up, when it did. */
  reason?: 'not-retryable' | 'attempts-exhausted'
  /** The failure, redacted of every fragment of the URL. */
  message?: string
  /** The host a redirect pointed at, when the answer was a redirect. */
  redirectHost?: string
  /** When the policy says to try again, in epoch milliseconds. Absent unless `outcome` is retry. */
  nextAttemptAt?: number
}

/** How many records the ledger keeps: a week of runs, which is what the screens read. */
export const LEDGER_LIMIT = 500

/** The ledger's path, under the workspace's data directory. */
export function ledgerPath(): string {
  return artifactPath('..', '..', 'data', 'platform-deliveries.json')
}

async function fs() {
  return import('node:fs/promises')
}

/** Every record the ledger holds, oldest first. A missing or unreadable file is an empty ledger. */
export async function readLedger(path: string = ledgerPath()): Promise<DeliveryRecord[]> {
  if (typeof process === 'undefined' || process.versions?.node === undefined) return []
  try {
    const { readFile } = await fs()
    const raw = await readFile(path, 'utf8')
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter((row): row is DeliveryRecord => typeof row === 'object' && row !== null)
  } catch {
    return []
  }
}

/** Append records, trimming to the newest `LEDGER_LIMIT`. Returns the whole ledger as written. */
export async function appendRecords(
  records: readonly DeliveryRecord[],
  path: string = ledgerPath(),
): Promise<DeliveryRecord[]> {
  if (typeof process === 'undefined' || process.versions?.node === undefined) return [...records]
  const existing = await readLedger(path)
  const next = [...existing, ...records].slice(-LEDGER_LIMIT)
  const { writeFile, mkdir } = await fs()
  const { dirname } = await import('node:path')
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, `${JSON.stringify(next, null, 2)}\n`, 'utf8')
  return next
}

/** Records that a retry pass should pick up at `now`. */
export function dueRetries(
  records: readonly DeliveryRecord[],
  now: number = Date.now(),
): DeliveryRecord[] {
  const due = new Map<string, DeliveryRecord>()
  for (const record of records) {
    if (record.outcome !== 'retry') continue
    if (record.nextAttemptAt === undefined || record.nextAttemptAt > now) continue
    // The newest attempt for a target is the one that decides; an older retry it superseded is not
    // due any more.
    const current = due.get(record.target)
    if (!current || current.attempt < record.attempt) due.set(record.target, record)
  }
  return [...due.values()]
}

/** The attempts a run made, newest first, for a screen that shows the last run. */
export function lastRunRecords(
  records: readonly DeliveryRecord[],
  runId: string,
): DeliveryRecord[] {
  return records.filter((record) => record.runId === runId).reverse()
}
