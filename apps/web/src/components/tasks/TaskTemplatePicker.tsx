'use client'

/**
 * TaskTemplatePicker (spec 19.6, PLN-151) — the template bank, the fill form and the import/export.
 *
 * A template is a task skeleton a person applies by hand: a title pattern with `{{name}}`
 * placeholders, an optional estimate, a checklist that becomes subtasks, and an optional project and
 * tag set. This sheet is the whole surface for them:
 *
 * - the list is in the server's order (last used first, never used last, then by title), so the
 *   template someone uses every day is one tap away (rule 8);
 * - picking one asks for its placeholders and then creates the task through
 *   `POST /api/task-templates/:id/use`; the form names the placeholder that is still empty (rule 2)
 *   and a filled title over the cap is refused rather than truncated;
 * - the new-template form saves through `POST /api/task-templates`, and the server refuses a fourth
 *   placeholder, a 21st checklist line or an unknown field, naming the field (rules 1 and 7);
 * - export copies the small JSON file (rule 6) and import posts it back; an unknown field in the
 *   file is refused with the field named, never silently dropped.
 *
 * Nothing here schedules or repeats a template: it makes a task when a person asks for one (rule 3).
 * Every string is translated, the list titles carry `dir="auto"` so an Arabic template keeps its
 * direction inside an English screen, and the placeholders are plain tokens that survive translation.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { ClipboardCopy, LayoutTemplate, Plus, Trash2 } from 'lucide-react'
import { templatePlaceholders } from '@learning-hub/core/planner/templates'
import { useStoredSetting } from '@/lib/settings-store'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { Badge, Button, EmptyState, Sheet, TextField, useToast } from '@/ui'
import { useConfirm } from '@/components/ui/use-confirm'
import './tasks-lane-catalogs'

/** One template as the API returns it. */
interface TemplateRow {
  id: number
  titlePattern: string
  estimateMs: number | null
  checklist: string[]
  projectTitle: string | null
  tags: string[]
  lastUsedAt: string | null
}

/** The reply of `POST /api/task-templates/:id/use`. */
interface AppliedTemplate {
  task: { id: number; title: string }
  subtaskIds: number[]
  template: TemplateRow
}

/** The error envelope every template route answers with (`detail` carries the field-level facts). */
interface TemplateErrorBody {
  error?: string
  code?: string
  detail?: { issues?: Array<{ field: string; message: string }>; missing?: string[] }
}

/** The first sentence a person should read from a failed template request. */
function messageOf(err: unknown, fallback: string): string {
  const body = (err as { body?: TemplateErrorBody })?.body
  const issue = body?.detail?.issues?.[0]?.message
  if (issue) return issue
  if (body?.error) return body.error
  return err instanceof Error && err.message ? err.message : fallback
}

const emptyDraft = {
  titlePattern: '',
  estimateMinutes: '',
  checklist: '',
  projectTitle: '',
  tags: '',
}

export function TaskTemplatePicker({ onCreated }: { onCreated: () => void }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const { toast } = useToast()
  const { ask, confirmDialog } = useConfirm()

  /** One question before a template goes: the row used to delete on a single click (#5067). */
  const confirmRemoveTemplate = async (row: TemplateRow) => {
    const ok = await ask({
      title: t('pln.templates.delete'),
      confirmLabel: t('pln.templates.delete'),
      destructive: true,
    })
    if (ok) await removeTemplate(row)
  }

  const [open, setOpen] = useState(false)
  const [templates, setTemplates] = useState<TemplateRow[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  /** The template being filled, and the values typed so far. */
  const [filling, setFilling] = useState<TemplateRow | null>(null)
  const [values, setValues] = useState<Record<string, string>>({})
  const [draft, setDraft] = useState(emptyDraft)
  const [creating, setCreating] = useState(false)
  const [importText, setImportText] = useState('')

  const load = useCallback(async () => {
    try {
      const { templates: rows } = await apiGet<{ templates: TemplateRow[] }>('/api/task-templates')
      setTemplates(rows)
      setError(null)
    } catch (err) {
      setError(messageOf(err, t('pln.templates.loadFailed')))
    }
  }, [t])

  useEffect(() => {
    if (open && templates === null) void load()
  }, [open, templates, load])

  const placeholders = useMemo(
    () => (filling ? templatePlaceholders(filling.titlePattern) : []),
    [filling],
  )

  async function applyTemplate(): Promise<void> {
    if (!filling || busy) return
    setBusy(true)
    setError(null)
    try {
      const applied = await apiSend<AppliedTemplate>(
        `/api/task-templates/${filling.id}/use`,
        'POST',
        { values },
      )
      toast({
        title: t('pln.templates.created'),
        description: applied.task.title,
        tone: 'success',
      })
      setFilling(null)
      setValues({})
      setTemplates(null)
      onCreated()
    } catch (err) {
      // A missing placeholder comes back as a 400 naming it; the server's sentence is shown as is.
      setError(messageOf(err, t('pln.templates.useFailed')))
    } finally {
      setBusy(false)
    }
  }

  async function saveTemplate(): Promise<void> {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      const minutes = Number(draft.estimateMinutes)
      await apiSend('/api/task-templates', 'POST', {
        titlePattern: draft.titlePattern.trim(),
        estimateMs:
          draft.estimateMinutes.trim().length > 0 && Number.isFinite(minutes)
            ? Math.round(minutes * 60_000)
            : null,
        checklist: draft.checklist
          .split('\n')
          .map((line) => line.trim())
          .filter((line) => line.length > 0),
        projectTitle: draft.projectTitle.trim().length > 0 ? draft.projectTitle.trim() : null,
        tags: draft.tags
          .split(',')
          .map((tag) => tag.trim())
          .filter((tag) => tag.length > 0),
      })
      setDraft(emptyDraft)
      setCreating(false)
      setTemplates(null)
      await load()
      toast({ title: t('pln.templates.saved'), tone: 'success' })
    } catch (err) {
      setError(messageOf(err, t('pln.templates.saveFailed')))
    } finally {
      setBusy(false)
    }
  }

  async function removeTemplate(row: TemplateRow): Promise<void> {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await apiSend(`/api/task-templates/${row.id}`, 'DELETE')
      setTemplates(null)
      await load()
      toast({ title: t('pln.templates.deleted'), tone: 'neutral' })
    } catch (err) {
      setError(messageOf(err, t('pln.templates.deleteFailed')))
    } finally {
      setBusy(false)
    }
  }

  async function exportTemplate(row: TemplateRow): Promise<void> {
    try {
      const { file } = await apiGet<{ file: unknown }>(`/api/task-templates/${row.id}/export`)
      await navigator.clipboard.writeText(JSON.stringify(file, null, 2))
      toast({ title: t('pln.templates.copied'), tone: 'success' })
    } catch (err) {
      setError(messageOf(err, t('pln.templates.copyFailed')))
    }
  }

  async function importTemplate(): Promise<void> {
    if (busy || importText.trim().length === 0) return
    setBusy(true)
    setError(null)
    try {
      const file: unknown = JSON.parse(importText)
      await apiSend('/api/task-templates/import', 'POST', { file })
      setImportText('')
      setTemplates(null)
      await load()
      toast({ title: t('pln.templates.imported'), tone: 'success' })
    } catch (err) {
      // JSON.parse throws a SyntaxError with no body: say the file is not JSON rather than a network
      // failure, and keep the text so a small edit does not lose the paste.
      setError(
        err instanceof SyntaxError
          ? t('pln.templates.importNotJson')
          : messageOf(err, t('pln.templates.importFailed')),
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {confirmDialog}
      <Button
        type="button"
        variant="ghost"
        className="min-h-[44px]"
        onClick={() => setOpen(true)}
        aria-label={t('pln.templates.button')}
      >
        <LayoutTemplate className="size-4" aria-hidden />
        {t('pln.templates.button')}
      </Button>

      <Sheet open={open} onClose={() => setOpen(false)} title={t('pln.templates.title')} showHandle>
        <div className="flex flex-col gap-3">
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            {t('pln.templates.intro')}
          </p>

          {error && (
            <p dir="auto" role="alert" className="text-sm text-danger-text">
              {error}
            </p>
          )}

          {filling ? (
            <div className="flex flex-col gap-2">
              <p dir="auto" className="font-medium">
                {filling.titlePattern}
              </p>
              {placeholders.map((name) => (
                <TextField
                  key={name}
                  label={t('pln.templates.fillField', { name })}
                  value={values[name] ?? ''}
                  onChange={(e) => setValues((prev) => ({ ...prev, [name]: e.target.value }))}
                />
              ))}
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  className="min-h-[44px]"
                  disabled={busy}
                  onClick={() => void applyTemplate()}
                >
                  {t('pln.templates.createTask')}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="min-h-[44px]"
                  onClick={() => {
                    setFilling(null)
                    setValues({})
                  }}
                >
                  {t('pln.templates.cancel')}
                </Button>
              </div>
            </div>
          ) : (
            <>
              {templates === null ? (
                <p className="text-sm">{t('pln.templates.loading')}</p>
              ) : templates.length === 0 ? (
                <EmptyState title={t('pln.templates.empty')} body={t('pln.templates.emptyBody')} />
              ) : (
                <ul className="flex flex-col divide-y divide-neutral-200 dark:divide-(--hub-border)">
                  {templates.map((row) => (
                    <li key={row.id} className="flex flex-col gap-1 py-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <bdi dir="auto" className="font-medium">
                          {row.titlePattern}
                        </bdi>
                        {row.estimateMs !== null && (
                          <Badge tone="neutral">
                            {t('pln.templates.minutes', {
                              n: Math.round(row.estimateMs / 60_000),
                            })}
                          </Badge>
                        )}
                        {row.checklist.length > 0 && (
                          <Badge tone="neutral">
                            {t('pln.templates.subtasks', { n: row.checklist.length })}
                          </Badge>
                        )}
                        {row.projectTitle && (
                          <Badge tone="neutral">
                            <bdi dir="auto">{row.projectTitle}</bdi>
                          </Badge>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        <Button
                          type="button"
                          className="min-h-[44px]"
                          onClick={() => {
                            setFilling(row)
                            setValues({})
                          }}
                        >
                          <Plus className="size-4" aria-hidden />
                          {t('pln.templates.use')}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          className="min-h-[44px]"
                          onClick={() => void exportTemplate(row)}
                        >
                          <ClipboardCopy className="size-4" aria-hidden />
                          {t('pln.templates.export')}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          className="min-h-[44px]"
                          onClick={() => void confirmRemoveTemplate(row)}
                        >
                          <Trash2 className="size-4" aria-hidden />
                          {t('pln.templates.delete')}
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {creating ? (
                <div className="flex flex-col gap-2">
                  <TextField
                    label={t('pln.templates.field.titlePattern')}
                    hint={t('pln.templates.field.titleHint')}
                    value={draft.titlePattern}
                    onChange={(e) => setDraft({ ...draft, titlePattern: e.target.value })}
                  />
                  <TextField
                    label={t('pln.templates.field.estimate')}
                    inputMode="numeric"
                    value={draft.estimateMinutes}
                    onChange={(e) => setDraft({ ...draft, estimateMinutes: e.target.value })}
                  />
                  <label className="flex flex-col gap-1 text-sm">
                    <span>{t('pln.templates.field.checklist')}</span>
                    <textarea
                      className="input min-h-24"
                      dir="auto"
                      value={draft.checklist}
                      onChange={(e) => setDraft({ ...draft, checklist: e.target.value })}
                    />
                  </label>
                  <TextField
                    label={t('pln.templates.field.project')}
                    value={draft.projectTitle}
                    onChange={(e) => setDraft({ ...draft, projectTitle: e.target.value })}
                  />
                  <TextField
                    label={t('pln.templates.field.tags')}
                    value={draft.tags}
                    onChange={(e) => setDraft({ ...draft, tags: e.target.value })}
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      className="min-h-[44px]"
                      disabled={busy || draft.titlePattern.trim().length === 0}
                      onClick={() => void saveTemplate()}
                    >
                      {t('pln.templates.save')}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      className="min-h-[44px]"
                      onClick={() => setCreating(false)}
                    >
                      {t('pln.templates.cancel')}
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  className="min-h-[44px] self-start"
                  onClick={() => setCreating(true)}
                >
                  <Plus className="size-4" aria-hidden />
                  {t('pln.templates.new')}
                </Button>
              )}

              <div className="flex flex-col gap-2">
                <label className="flex flex-col gap-1 text-sm">
                  <span>{t('pln.templates.import')}</span>
                  <textarea
                    className="input min-h-20 font-mono text-xs"
                    dir="ltr"
                    placeholder={t('pln.templates.importHint')}
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                  />
                </label>
                <Button
                  type="button"
                  variant="ghost"
                  className="min-h-[44px] self-start"
                  disabled={busy || importText.trim().length === 0}
                  onClick={() => void importTemplate()}
                >
                  {t('pln.templates.importAction')}
                </Button>
              </div>
            </>
          )}
        </div>
      </Sheet>
    </>
  )
}
