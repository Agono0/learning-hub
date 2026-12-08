/**
 * Reminder catch-up repository (spec 13 RMD-005).
 *
 * The rules live in `@learning-hub/core/reminders/catchup`; this file answers
 * one question for them: which reminders came due, and which of those has this
 * device already dismissed. It reads `task_reminders` joined to its task and
 * writes only the dismissal marker.
 *
 * Raw SQL, no `schema.ts` entry: the table is created by migration 566 and
 * `schema.ts` is frozen while #577 is open. The fire time follows the two rules
 * `core/tasks/reminders.ts` already states (at_time fires at `remind_at`;
 * relative fires at the task's due moment plus the offset), and a task that is
 * done or won't-do never catches up.
 */
import { getRawDb } from '../client'
import { reminderKey, type DueReminder } from '@learning-hub/core/reminders/catchup'
import { MISSED_WINDOW_HOURS } from '@learning-hub/core/reminders/schedule'

interface TaskReminderRow {
  reminder_id: number
  task_id: number
  type: string
  remind_at: string | null
  offset_ms: number | null
  task_title: string
  task_due: string | null
}

const DUE_ROWS_SQL = `
  SELECT r.id AS reminder_id,
         r.task_id AS task_id,
         r.type AS type,
         r.remind_at AS remind_at,
         r.offset_ms AS offset_ms,
         t.title AS task_title,
         t.due AS task_due
    FROM task_reminders r
    JOIN task_items t ON t.id = r.task_id
   WHERE t.is_done = 0
     AND t.wontDo = 0
   ORDER BY r.id ASC
`

/**
 * The moment a stored reminder fires, or null when it can never fire (an
 * at_time row without a readable time, a relative row whose task has no due).
 * A date-only `due` ("YYYY-MM-DD") resolves to UTC midnight, exactly as
 * `planTaskReminders` reads it, so both paths agree to the millisecond.
 */
function fireAtMs(row: TaskReminderRow): number | null {
  if (row.type === 'relative') {
    if (row.task_due === null || row.offset_ms === null) return null
    const dueMs = Date.parse(row.task_due)
    return Number.isNaN(dueMs) ? null : dueMs + row.offset_ms
  }
  if (row.remind_at === null) return null
  const at = Date.parse(row.remind_at)
  return Number.isNaN(at) ? null : at
}

/** Keys this device has already dismissed, as `key|dueIso`. */
function acknowledgedKeys(sinceIso: string): Set<string> {
  const rows = getRawDb()
    .prepare(`SELECT reminder_key, due_at FROM reminder_catchup_acks WHERE due_at >= ?`)
    .all(sinceIso) as { reminder_key: string; due_at: string }[]
  return new Set(rows.map((row) => `${row.reminder_key}|${row.due_at}`))
}

/**
 * Every reminder that came due inside the window and has not been dismissed on
 * this device. Anything in the future is not late, so it is not here.
 */
export function collectDueReminders(
  opts: {
    nowMs?: number
    windowHours?: number
  } = {},
): DueReminder[] {
  const nowMs = opts.nowMs ?? Date.now()
  const windowHours = opts.windowHours ?? MISSED_WINDOW_HOURS
  const floorMs = nowMs - windowHours * 3_600_000
  const acknowledged = acknowledgedKeys(new Date(floorMs).toISOString())
  const rows = getRawDb().prepare(DUE_ROWS_SQL).all() as TaskReminderRow[]
  const due: DueReminder[] = []
  for (const row of rows) {
    const at = fireAtMs(row)
    if (at === null || at > nowMs || at < floorMs) continue
    const id = reminderKey('task', row.reminder_id)
    const dueIso = new Date(at).toISOString()
    if (acknowledged.has(`${id}|${dueIso}`)) continue
    due.push({
      id,
      kind: 'task',
      title: row.task_title,
      dueAt: at,
      sourceId: row.reminder_id,
      acknowledged: false,
    })
  }
  return due
}

/**
 * Record dismissals. Idempotent per (reminder, due moment): dismissing twice,
 * or from two tabs at once, leaves one row. Rows older than 90 days are pruned
 * in the same write, because a dismissal only ever matters inside the window.
 */
export function acknowledgeReminders(
  entries: readonly { id: string; dueAt: number }[],
  atIso = new Date().toISOString(),
): number {
  if (entries.length === 0) return 0
  const raw = getRawDb()
  const insert = raw.prepare(
    `INSERT INTO reminder_catchup_acks (reminder_key, due_at, acknowledged_at)
       VALUES (?, ?, ?)
       ON CONFLICT(reminder_key, due_at) DO NOTHING`,
  )
  const pruneBefore = new Date(Date.parse(atIso) - 90 * 86_400_000).toISOString()
  return raw
    .transaction(() => {
      let written = 0
      for (const entry of entries) {
        const result = insert.run(entry.id, new Date(entry.dueAt).toISOString(), atIso)
        written += Number(result.changes ?? 0)
      }
      raw.prepare(`DELETE FROM reminder_catchup_acks WHERE due_at < ?`).run(pruneBefore)
      return written
    })
    .immediate()
}
