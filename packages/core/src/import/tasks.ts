/**
 * Import an outside task list with a dry run (19.8, PLN-174). The preview classifies every row as
 * create, merge or skip and writes nothing. The commit needs the counts back, applies all of its
 * operations or none, and can be undone as one batch. Pure rules: the task rows here mirror what a
 * task store would hold, and the `import_batches` table does not exist yet.
 */
import { parseCsv } from './csv'

/** Largest file accepted, in rows (`proposal` in the spec). */
export const TASK_IMPORT_ROW_CAP = 5000

export interface ExistingTask {
  id: string
  title: string
  /** ISO date, YYYY-MM-DD. */
  dueDate: string
  minutes: number | null
  course: string | null
  /** Set on tasks an import created, so the batch can be undone. */
  importBatchId?: string | null
}

export type SkipReason = 'missing-title' | 'missing-date' | 'bad-date' | 'duplicate-in-file'

export interface PreviewRow {
  /** 1-based row number in the file, the header being row 1. */
  row: number
  action: 'create' | 'merge' | 'skip'
  reason?: SkipReason
  title?: string
  dueDate?: string
  minutes?: number | null
  course?: string | null
  /** For a merge: the task it merges into, and what it would fill. */
  mergeInto?: string
  fills?: 'minutes'[]
  /** Set when a minutes cell was present but not usable. The row is still imported. */
  minutesIgnored?: boolean
}

export interface TaskImportPreview {
  ok: true
  rows: PreviewRow[]
  counts: { create: number; merge: number; skip: number }
  /** Skipped rows with their numbers, so the user can fix them at the source. */
  skipped: { row: number; reason: SkipReason }[]
}

export type PreviewResult =
  | TaskImportPreview
  | { ok: false; reason: 'too-many-rows'; cap: number }
  | { ok: false; reason: 'missing-title-column' }
  | { ok: false; reason: 'empty-file' }

const HEADERS = {
  title: ['title', 'task', 'name', 'العنوان', 'المهمة'],
  due: ['due date', 'due', 'date', 'due_date', 'duedate', 'تاريخ الاستحقاق', 'التاريخ'],
  minutes: ['minutes', 'min', 'mins', 'duration', 'الدقائق'],
  course: ['course', 'subject', 'المقرر', 'المادة'],
} as const

function col(header: string[], names: readonly string[]): number {
  const wanted = names.map((n) => n.toLowerCase())
  return header.findIndex((h) => wanted.includes(h.trim().toLowerCase()))
}

/** Arabic-Indic and Persian digits to ASCII, so Arabic files parse by the same rules. */
function asciiDigits(s: string): string {
  return s
    .replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (c) => String(c.charCodeAt(0) - 0x06f0))
}

/** Same title for merge purposes: trimmed, NFC, case folded, inner spaces collapsed. */
export function normalizeTitle(title: string): string {
  return title.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase()
}

/**
 * Parse a date cell. Only year-first forms are accepted (2027-01-20, 2027/01/20, 2027.01.20). A
 * day-first or month-first form is refused, not guessed, and a date that is not on the calendar is
 * refused (PLN-174 rule 4). Returns null when unparseable.
 */
export function parseTaskDate(cell: string): string | null {
  const m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(asciiDigits(cell.trim()))
  if (!m) return null
  const y = Number(m[1])
  const mo = Number(m[2])
  const d = Number(m[3])
  const dt = new Date(Date.UTC(y, mo - 1, d))
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null
  return `${String(y).padStart(4, '0')}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

function parseMinutes(cell: string): number | null {
  const t = asciiDigits(cell.trim())
  if (!/^\d{1,4}$/.test(t)) return null
  const n = Number(t)
  return n >= 1 && n <= 1440 ? n : null
}

/**
 * Classify every row. Nothing is written. A row with no title or an unusable date is skipped with
 * its row number. A row whose title and date match an existing task is a merge, and a merge only
 * fills an empty minutes field and never touches a title or date (rules 2 and 5). A second copy of
 * the same title and date inside the file is skipped, so the file cannot create it twice.
 */
export function previewTaskImport(
  csvText: string,
  existing: readonly ExistingTask[],
): PreviewResult {
  const parsed = parseCsv(csvText, { maxRows: TASK_IMPORT_ROW_CAP + 1 })
  if (parsed.header.length === 0) return { ok: false, reason: 'empty-file' }
  if (parsed.rows.length > TASK_IMPORT_ROW_CAP) {
    return { ok: false, reason: 'too-many-rows', cap: TASK_IMPORT_ROW_CAP }
  }
  const iTitle = col(parsed.header, HEADERS.title)
  const iDue = col(parsed.header, HEADERS.due)
  const iMin = col(parsed.header, HEADERS.minutes)
  const iCourse = col(parsed.header, HEADERS.course)
  if (iTitle < 0) return { ok: false, reason: 'missing-title-column' }

  const byKey = new Map<string, ExistingTask>()
  for (const t of existing) byKey.set(`${normalizeTitle(t.title)}\u0000${t.dueDate}`, t)
  const seen = new Set<string>()
  const rows: PreviewRow[] = []
  parsed.rows.forEach((cells, idx) => {
    const row = parsed.rowNumbers[idx]!
    const title = (cells[iTitle] ?? '').trim()
    if (title === '') {
      rows.push({ row, action: 'skip', reason: 'missing-title' })
      return
    }
    const dueCell = iDue >= 0 ? (cells[iDue] ?? '').trim() : ''
    if (dueCell === '') {
      rows.push({ row, action: 'skip', reason: 'missing-date', title })
      return
    }
    const dueDate = parseTaskDate(dueCell)
    if (dueDate === null) {
      rows.push({ row, action: 'skip', reason: 'bad-date', title })
      return
    }
    const minCell = iMin >= 0 ? (cells[iMin] ?? '').trim() : ''
    const minutes = minCell === '' ? null : parseMinutes(minCell)
    const course =
      iCourse >= 0 && (cells[iCourse] ?? '').trim() !== '' ? cells[iCourse]!.trim() : null
    const key = `${normalizeTitle(title)}\u0000${dueDate}`
    if (seen.has(key)) {
      rows.push({ row, action: 'skip', reason: 'duplicate-in-file', title, dueDate })
      return
    }
    seen.add(key)
    const base = {
      row,
      title,
      dueDate,
      minutes,
      course,
      ...(minCell !== '' && minutes === null ? { minutesIgnored: true } : {}),
    }
    const hit = byKey.get(key)
    if (hit) {
      rows.push({
        ...base,
        action: 'merge',
        mergeInto: hit.id,
        fills: hit.minutes === null && minutes !== null ? ['minutes'] : [],
      })
    } else {
      rows.push({ ...base, action: 'create' })
    }
  })
  const counts = {
    create: rows.filter((r) => r.action === 'create').length,
    merge: rows.filter((r) => r.action === 'merge').length,
    skip: rows.filter((r) => r.action === 'skip').length,
  }
  return {
    ok: true,
    rows,
    counts,
    skipped: rows
      .filter((r) => r.action === 'skip')
      .map((r) => ({ row: r.row, reason: r.reason! })),
  }
}

export interface ImportBatch {
  id: string
  kind: 'tasks'
  rowCount: number
  createdAt: number
  undoneAt: number | null
  /** The tasks this batch made, and the tasks whose minutes it filled. */
  createdIds: string[]
  filledIds: string[]
}

export type ImportOp =
  { op: 'create'; task: ExistingTask } | { op: 'fill-minutes'; taskId: string; minutes: number }

export type CommitResult =
  | { ok: true; batch: ImportBatch; ops: ImportOp[] }
  | { ok: false; refusal: 'counts-not-confirmed' | 'nothing-to-import' }

/**
 * Turn a confirmed preview into operations. The caller passes back the counts the user saw; a
 * mismatch is refused, so the confirm cannot run against a different preview (rule 3). `newId`
 * supplies ids so a test can fix them.
 */
export function commitTaskImport(
  preview: TaskImportPreview,
  confirmedCounts: { create: number; merge: number; skip: number },
  batchId: string,
  newId: (row: number) => string,
  now: number,
): CommitResult {
  const c = preview.counts
  if (
    c.create !== confirmedCounts.create ||
    c.merge !== confirmedCounts.merge ||
    c.skip !== confirmedCounts.skip
  ) {
    return { ok: false, refusal: 'counts-not-confirmed' }
  }
  const ops: ImportOp[] = []
  for (const r of preview.rows) {
    if (r.action === 'create') {
      ops.push({
        op: 'create',
        task: {
          id: newId(r.row),
          title: r.title!,
          dueDate: r.dueDate!,
          minutes: r.minutes ?? null,
          course: r.course ?? null,
          importBatchId: batchId,
        },
      })
    } else if (r.action === 'merge' && r.fills?.includes('minutes') && r.minutes != null) {
      ops.push({ op: 'fill-minutes', taskId: r.mergeInto!, minutes: r.minutes })
    }
  }
  if (ops.length === 0) return { ok: false, refusal: 'nothing-to-import' }
  return {
    ok: true,
    ops,
    batch: {
      id: batchId,
      kind: 'tasks',
      rowCount: c.create + c.merge,
      createdAt: now,
      undoneAt: null,
      createdIds: ops
        .filter((o) => o.op === 'create')
        .map((o) => (o as { task: ExistingTask }).task.id),
      filledIds: ops
        .filter((o) => o.op === 'fill-minutes')
        .map((o) => (o as { taskId: string }).taskId),
    },
  }
}

export type ApplyResult =
  | { ok: true; tasks: ExistingTask[] }
  | { ok: false; refusal: 'task-missing' | 'would-overwrite' | 'id-taken'; tasks: ExistingTask[] }

/**
 * Apply every operation or none (rule 6). A fill that would overwrite a minutes value already
 * there, a fill for a task that is gone, or a create with a taken id fails the whole batch, and
 * the original rows come back untouched.
 */
export function applyImportOps(
  tasks: readonly ExistingTask[],
  ops: readonly ImportOp[],
): ApplyResult {
  const next = tasks.map((t) => ({ ...t }))
  for (const o of ops) {
    if (o.op === 'create') {
      if (next.some((t) => t.id === o.task.id))
        return { ok: false, refusal: 'id-taken', tasks: [...tasks] }
      next.push({ ...o.task })
    } else {
      const t = next.find((x) => x.id === o.taskId)
      if (!t) return { ok: false, refusal: 'task-missing', tasks: [...tasks] }
      if (t.minutes !== null) return { ok: false, refusal: 'would-overwrite', tasks: [...tasks] }
      t.minutes = o.minutes
    }
  }
  return { ok: true, tasks: next }
}

/**
 * Undo one batch and only that batch: the tasks it created go, the minutes it filled go back to
 * empty, and every other task is untouched (PLN-174 rule 7). Undoing twice does nothing more.
 */
export function undoImportBatch(
  tasks: readonly ExistingTask[],
  batch: ImportBatch,
  now: number,
): { tasks: ExistingTask[]; batch: ImportBatch } {
  if (batch.undoneAt !== null) return { tasks: [...tasks], batch }
  const gone = new Set(batch.createdIds)
  const filled = new Set(batch.filledIds)
  const next = tasks
    .filter((t) => !(gone.has(t.id) && t.importBatchId === batch.id))
    .map((t) => (filled.has(t.id) ? { ...t, minutes: null } : t))
  return { tasks: next, batch: { ...batch, undoneAt: now } }
}
