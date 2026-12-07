'use client'

/**
 * Notes transfer — the screen where a learner takes their notes out and puts them back.
 *
 * Why this file exists: the six endpoints behind it (`/api/notes/export`,
 * `/api/notes/import`, `[id]`, `[id]/confirm`, `[id]/rollback`, `import/mappings`)
 * already did real work, but nothing in the app called any of them. A learner could
 * not reach import or export at all, and the caller gate still counted the modules as
 * wired because a handler registry entry is a route. This is the surface that closes
 * that gap (spec 15, XAR-002 export and archive; IPT-001 dry run before any write;
 * IPT-004 repeat import, update and rollback).
 *
 * The shape of an import is the rule, not a preference:
 * - choose a file, which only reads it and creates a dry-run job;
 * - the screen shows the report, including what cannot be kept;
 * - the confirm sends back the fingerprint the report carried, so the file cannot
 *   change between the report and the write;
 * - the repeat choice decides what happens to a note that is already here;
 * - and the import can be undone from this screen, which says what it kept rather
 *   than claiming a clean undo.
 *
 * `NotesTransferApi` is injected so a test drives this screen instead of the handler.
 */
import React, { useCallback, useMemo, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileArchive,
  FileText,
  RotateCcw,
  Table2,
  Upload,
} from 'lucide-react'
import type { DryRunReport } from '@learning-hub/core/import'
import { ReadOutcome } from '@/components/ReadOutcome'
import { useReadResult, type ReadResult } from '@/lib/read-state'
import { apiDownload, apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, Callout, EmptyState, PageHeader, Skeleton } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './notes-lane-catalogs'

export type TransferFormat = 'archive' | 'markdown' | 'csv'
export type RepeatChoice = 'skip' | 'update' | 'copy'

/** Where the screen is in one import, in the words a person sees. */
export type TransferPhase =
  'idle' | 'reading' | 'ready' | 'importing' | 'done' | 'failed' | 'undoing' | 'undone'

export interface TransferJobRow {
  id: number
  source: string
  status: string
  fileName: string | null
  createdAt: string
  completedAt?: string | null
  rolledBackAt?: string | null
}

export interface ImportOutcome {
  created: number
  updated: number
  skipped: number
  copied: number
}

export interface UndoOutcome {
  removed: number
  kept: string[]
}

/** The five calls this screen makes. Injected, so a test can drive the screen itself. */
export interface NotesTransferApi {
  preview(
    format: TransferFormat,
    fileName: string,
    files: readonly { path: string; base64: string }[],
  ): Promise<{ jobId: number; report: DryRunReport }>
  confirm(jobId: number, fingerprint: string, choice: RepeatChoice): Promise<ImportOutcome>
  undo(jobId: number): Promise<UndoOutcome>
  jobs(): Promise<TransferJobRow[]>
  exportNotes(format: TransferFormat): Promise<string | null>
}

/** The real transport. Every path here is a registered hub route, not a bare handler. */
export const transportApi: NotesTransferApi = {
  async preview(format, fileName, files) {
    const body =
      format === 'csv'
        ? { source: 'csv' as const, fileName, csvBase64: files[0]?.base64 ?? '' }
        : format === 'archive'
          ? { source: 'archive' as const, fileName, archiveBase64: files[0]?.base64 ?? '' }
          : {
              source: 'markdown' as const,
              fileName,
              files: files.map((file) => ({ path: file.path, bytesBase64: file.base64 })),
            }
    const res = await apiSend<{ job: { id: number }; report: DryRunReport }>(
      '/api/notes/import',
      'POST',
      body,
    )
    return { jobId: res.job.id, report: res.report }
  },
  confirm: async (jobId, fingerprint, choice) => {
    const res = await apiSend<ImportOutcome>(`/api/notes/import/${jobId}/confirm`, 'POST', {
      fingerprint,
      choice,
    })
    return {
      created: res.created,
      updated: res.updated,
      skipped: res.skipped,
      copied: res.copied,
    }
  },
  async undo(jobId) {
    const res = await apiSend<UndoOutcome>(`/api/notes/import/${jobId}/rollback`, 'POST', {})
    return { removed: res.removed, kept: res.kept ?? [] }
  },
  async jobs() {
    const res = await apiGet<{ jobs: TransferJobRow[] }>('/api/notes/import')
    return res.jobs ?? []
  },
  exportNotes(format) {
    const name =
      format === 'csv' ? 'notes.csv' : format === 'archive' ? 'notes.zip' : 'notes-md.zip'
    return apiDownload(`/api/notes/export?format=${format}`, name)
  },
}

/** Everything the screen renders, as plain props. */
export interface NotesTransferViewProps {
  phase: TransferPhase
  report: DryRunReport | null
  fileName: string | null
  choice: RepeatChoice
  error: string | null
  outcome: ImportOutcome | null
  undo: UndoOutcome | null
  /**
   * The jobs list's own read. It carries the outcome, so a read that failed draws the failure
   * notice with a retry instead of the "nothing imported yet" sentence a real empty list draws.
   */
  jobs: ReadResult<TransferJobRow[]>
  onRetryJobs: () => void
  /** The job this screen just imported, so the undo acts on it and not on whatever is newest. */
  undoJobId: number | null
  onPick: (format: TransferFormat, files: File[]) => void
  onChoice: (choice: RepeatChoice) => void
  onConfirm: () => void
  onCancel: () => void
  onUndo: (jobId: number) => void
  onExport: (format: TransferFormat) => void
}

const FORMATS: { format: TransferFormat; label: string; icon: typeof FileArchive }[] = [
  { format: 'archive', label: 'notes.transfer.export.archive', icon: FileArchive },
  { format: 'markdown', label: 'notes.transfer.export.markdown', icon: FileText },
  { format: 'csv', label: 'notes.transfer.export.csv', icon: Table2 },
]

export function NotesTransferView({
  phase,
  report,
  fileName,
  choice,
  error,
  outcome,
  undo,
  jobs,
  onRetryJobs,
  undoJobId,
  onPick,
  onChoice,
  onConfirm,
  onCancel,
  onUndo,
  onExport,
}: NotesTransferViewProps) {
  const { t, dir } = useAppTranslator(useStoredSetting<string>('language.locale'))
  const busy = phase === 'reading' || phase === 'importing' || phase === 'undoing'
  const canImport = phase === 'ready' && report !== null

  return (
    <div dir={dir} className="space-y-5 pb-8">
      <PageHeader
        title={t('notes.transfer.title')}
        subtitle={t('notes.transfer.subtitle')}
        icon={<Upload className="h-5 w-5" />}
      />

      <section aria-labelledby="notes-transfer-export" className="space-y-3">
        <h2 id="notes-transfer-export" className="text-base font-semibold text-strong">
          {t('notes.transfer.export.heading')}
        </h2>
        <p className="max-w-prose text-sm text-secondary">{t('notes.transfer.export.hint')}</p>
        <div className="flex flex-wrap gap-2">
          {FORMATS.map(({ format, label, icon: Icon }) => (
            <Button
              key={format}
              variant="secondary"
              icon={<Icon className="h-4 w-4" />}
              onClick={() => onExport(format)}
            >
              {t(label)}
            </Button>
          ))}
        </div>
      </section>

      <section aria-labelledby="notes-transfer-import" className="space-y-3">
        <h2 id="notes-transfer-import" className="text-base font-semibold text-strong">
          {t('notes.transfer.import.heading')}
        </h2>
        <p className="max-w-prose text-sm text-secondary">{t('notes.transfer.import.hint')}</p>

        <div className="flex flex-wrap gap-2">
          {(['archive', 'markdown', 'csv'] as const).map((format) => (
            <label key={format} className="btn-secondary cursor-pointer">
              <Download className="h-4 w-4" aria-hidden />
              <span>
                {format === 'archive'
                  ? t('notes.transfer.import.pick.archive')
                  : format === 'markdown'
                    ? t('notes.transfer.import.pick.markdown')
                    : t('notes.transfer.import.pick.csv')}
              </span>
              <input
                type="file"
                className="sr-only"
                aria-label={t(
                  format === 'archive'
                    ? 'notes.transfer.import.pick.archive'
                    : format === 'markdown'
                      ? 'notes.transfer.import.pick.markdown'
                      : 'notes.transfer.import.pick.csv',
                )}
                accept={
                  format === 'csv'
                    ? '.csv,text/csv'
                    : format === 'archive'
                      ? '.zip,application/zip'
                      : '.md,.markdown,text/markdown'
                }
                multiple={format === 'markdown'}
                disabled={busy}
                onChange={(event) => {
                  const files = Array.from(event.target.files ?? [])
                  if (files.length > 0) onPick(format, files)
                }}
              />
            </label>
          ))}
        </div>

        {phase === 'reading' && (
          <div role="status" className="space-y-2">
            <p className="text-sm text-secondary">{t('notes.transfer.reading')}</p>
            <Skeleton className="h-4 w-48" />
          </div>
        )}

        {report && phase !== 'done' && phase !== 'undone' && (
          <div className="space-y-2 rounded-[16px] border border-hairline p-3">
            <h3 className="text-sm font-semibold text-strong">
              {t('notes.transfer.preview.heading')}
            </h3>
            <p className="text-sm text-secondary">
              {t('notes.transfer.preview.counts', {
                notes: report.counts.pages || report.counts.csvRows,
                properties: report.counts.properties,
                links: report.counts.links,
              })}
            </p>
            {report.unrepresentable.length > 0 && (
              <Callout
                tone="warning"
                title={t('notes.transfer.preview.unrepresentable', {
                  count: report.unrepresentable.length,
                })}
              >
                <ul className="list-disc space-y-1 ps-5 text-sm">
                  {report.unrepresentable.slice(0, 5).map((item) => (
                    <li key={`${item.location}:${item.item}`}>
                      {item.location}: {item.reason}
                    </li>
                  ))}
                </ul>
              </Callout>
            )}
            {report.issues.length > 0 && (
              <p className="text-sm text-secondary">
                {t('notes.transfer.preview.issues', { count: report.issues.length })}
              </p>
            )}

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-strong">
                {t('notes.transfer.choice.label')}
              </legend>
              <div className="flex flex-wrap gap-3">
                {(['skip', 'update', 'copy'] as const).map((option) => (
                  <label
                    key={option}
                    className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11"
                  >
                    <input
                      type="radio"
                      name="notes-transfer-repeat"
                      value={option}
                      checked={choice === option}
                      onChange={() => onChoice(option)}
                    />
                    <span>{t(`notes.transfer.choice.${option}`)}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="flex flex-wrap gap-2">
              <Button variant="primary" disabled={!canImport} onClick={onConfirm}>
                {t('notes.transfer.confirm')}
              </Button>
              <Button variant="ghost" onClick={onCancel}>
                {t('notes.transfer.cancel')}
              </Button>
            </div>
          </div>
        )}

        {phase === 'importing' && (
          <div role="status" className="flex items-center gap-2 text-sm text-secondary">
            <CheckCircle2 className="h-4 w-4 animate-pulse" aria-hidden />
            {t('notes.transfer.importing')}
          </div>
        )}

        {phase === 'done' && outcome && (
          <Callout tone="success" title={fileName ?? t('notes.transfer.import.heading')}>
            <p>
              {t('notes.transfer.done', {
                created: outcome.created,
                updated: outcome.updated,
                skipped: outcome.skipped,
              })}
            </p>
            {outcome.copied > 0 && (
              <p>{t('notes.transfer.done.copy', { copied: outcome.copied })}</p>
            )}
          </Callout>
        )}

        {phase === 'failed' && error && (
          <Callout tone="danger" title={t('notes.transfer.failed', { message: error })}>
            <p>{t('notes.transfer.failed.hint')}</p>
          </Callout>
        )}

        {(phase === 'undoing' || phase === 'undone') && (
          <div role="status" className="space-y-1 text-sm text-secondary">
            {phase === 'undoing' && <p>{t('notes.transfer.undoing')}</p>}
            {phase === 'undone' && undo && (
              <>
                <p>{t('notes.transfer.undone', { removed: undo.removed })}</p>
                {undo.kept.length > 0 && (
                  <p>
                    {t('notes.transfer.undone.kept', {
                      count: undo.kept.length,
                      names: undo.kept.join(', '),
                    })}
                  </p>
                )}
              </>
            )}
          </div>
        )}
      </section>

      <section aria-labelledby="notes-transfer-jobs" className="space-y-2">
        <h2 id="notes-transfer-jobs" className="text-base font-semibold text-strong">
          {t('notes.transfer.jobs.heading')}
        </h2>
        <ReadOutcome
          state={jobs}
          what={t('notes.transfer.jobs.heading')}
          onRetry={onRetryJobs}
          loading={<Skeleton className="h-10 w-full" />}
          empty={<EmptyState title={t('notes.transfer.jobs.empty')} />}
          isEmpty={(rows) => rows.length === 0}
        >
          {(rows) => (
            <ul className="space-y-2">
              {rows.map((job) => {
                const undone = Boolean(job.rolledBackAt)
                const imported = job.status === 'completed'
                return (
                  <li
                    key={job.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-hairline px-3 py-2 text-sm"
                  >
                    <span className="min-w-0 truncate">
                      {job.fileName ?? job.source}
                      <span className="ms-2 text-tertiary">
                        {undone
                          ? t('notes.transfer.jobs.rolledback')
                          : imported
                            ? t('notes.transfer.jobs.completed')
                            : t('notes.transfer.jobs.pending')}
                      </span>
                    </span>
                    {imported && !undone && (
                      <Button
                        variant="ghost"
                        icon={<RotateCcw className="h-4 w-4" />}
                        onClick={() => onUndo(job.id)}
                        disabled={busy}
                      >
                        {t('notes.transfer.jobs.undo')}
                      </Button>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </ReadOutcome>
      </section>

      {phase === 'done' && outcome && (
        <Button
          variant="danger"
          icon={<AlertTriangle className="h-4 w-4" />}
          onClick={() => {
            if (undoJobId !== null) onUndo(undoJobId)
          }}
          disabled={undoJobId === null}
        >
          {t('notes.transfer.undo')}
        </Button>
      )}
    </div>
  )
}

/** Bytes to base64 without a stack-blowing spread on a large file. */
function toBase64(bytes: Uint8Array): string {
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

async function readFiles(files: File[]): Promise<{ path: string; base64: string }[]> {
  const out: { path: string; base64: string }[] = []
  for (const file of files) {
    const bytes = new Uint8Array(await file.arrayBuffer())
    const relative = (file as File & { webkitRelativePath?: string }).webkitRelativePath
    out.push({
      path: relative && relative.length > 0 ? relative : file.name,
      base64: toBase64(bytes),
    })
  }
  return out
}

/** The container: it owns the phases and talks to the endpoints through `api`. */
export function NotesTransferPanel({ api = transportApi }: { api?: NotesTransferApi } = {}) {
  const [phase, setPhase] = useState<TransferPhase>('idle')
  const [report, setReport] = useState<DryRunReport | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)
  const [jobId, setJobId] = useState<number | null>(null)
  const [choice, setChoice] = useState<RepeatChoice>('skip')
  const [error, setError] = useState<string | null>(null)
  const [outcome, setOutcome] = useState<ImportOutcome | null>(null)
  const [undo, setUndo] = useState<UndoOutcome | null>(null)
  // The jobs list keeps its own outcome. It used to catch the rejection and set the list to empty,
  // so a read that failed drew the same "you have not imported any notes yet" sentence a real empty
  // list draws (#2854).
  const jobsRead = useReadResult<TransferJobRow[]>(() => api.jobs(), 'notes-transfer-jobs')
  const reloadJobs = jobsRead.reload

  const onPick = useCallback(
    async (format: TransferFormat, files: File[]) => {
      setError(null)
      setOutcome(null)
      setUndo(null)
      setPhase('reading')
      setFileName(files[0]?.name ?? null)
      try {
        const read = await readFiles(files)
        const planned = await api.preview(format, files[0]?.name ?? format, read)
        setReport(planned.report)
        setJobId(planned.jobId)
        setPhase('ready')
      } catch (cause) {
        setReport(null)
        setJobId(null)
        setError(messageOf(cause))
        setPhase('failed')
      }
    },
    [api],
  )

  const onConfirm = useCallback(async () => {
    if (!report || jobId === null) return
    setPhase('importing')
    setError(null)
    try {
      const result = await api.confirm(jobId, report.fingerprint, choice)
      setOutcome(result)
      setPhase('done')
      reloadJobs()
    } catch (cause) {
      setError(messageOf(cause))
      setPhase('failed')
    }
  }, [api, choice, jobId, reloadJobs, report])

  const onUndo = useCallback(
    async (id: number) => {
      if (id < 0) return
      setPhase('undoing')
      setError(null)
      try {
        const result = await api.undo(id)
        setUndo(result)
        setPhase('undone')
        reloadJobs()
      } catch (cause) {
        setError(messageOf(cause))
        setPhase('failed')
      }
    },
    [api, reloadJobs],
  )

  const onCancel = useCallback(() => {
    setReport(null)
    setJobId(null)
    setPhase('idle')
  }, [])

  const onExport = useCallback(
    (format: TransferFormat) => {
      void api.exportNotes(format).catch((cause) => {
        setError(messageOf(cause))
        setPhase('failed')
      })
    },
    [api],
  )

  const props = useMemo<NotesTransferViewProps>(
    () => ({
      phase,
      report,
      fileName,
      choice,
      error,
      outcome,
      undo,
      jobs: jobsRead.state,
      onRetryJobs: reloadJobs,
      undoJobId: jobId,
      onPick: (format, files) => void onPick(format, files),
      onChoice: setChoice,
      onConfirm: () => void onConfirm(),
      onCancel,
      onUndo: (id) => void onUndo(id),
      onExport,
    }),
    [
      choice,
      error,
      fileName,
      jobsRead.state,
      jobId,
      onCancel,
      onConfirm,
      onExport,
      onPick,
      onUndo,
      outcome,
      phase,
      reloadJobs,
      report,
      undo,
    ],
  )

  return <NotesTransferView {...props} />
}

function messageOf(cause: unknown): string {
  if (cause instanceof Error && cause.message) return cause.message
  if (typeof cause === 'string' && cause.length > 0) return cause
  return 'the server did not say why'
}
