'use client'

/**
 * Moving exam content in and out (spec 24/16, 24/22, 24/25), on the profiles screen.
 *
 * Import always previews first. The preview lists every row with its status and the reason a row
 * was left out, and nothing is saved until the person confirms. For deck text the confirm sends the
 * fingerprint the preview returned, so a file that changed in between is refused instead of written.
 * Export has three shapes: the paper with its questions, the structure only, and the learner's own
 * data. Templates keep a paper's structure and never its questions.
 */
import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiDownload, apiGet, apiSend, HubApiError } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import { Button } from '@/ui/Button'
import { Callout } from '@/ui/Feedback'
import { SelectField, TextField } from '@/ui/Field'
import { Panel } from '@/ui/Panel'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import './exam-profiles-lane-catalogs'

type T = (key: string, vars?: Record<string, string | number>) => string
type Format = 'profile' | 'anki-txt' | 'hub-deck'

export interface ContentProfile {
  id: number
  nameEn: string
  nameAr: string
}

interface DeckPreviewRow {
  row: number
  status: 'new' | 'duplicate' | 'invalid' | 'unsupported'
  excerpt: string
  reasonKey?: string
  reasonParams?: Record<string, string | number>
}

interface DeckPreview {
  preview: true
  fingerprint: string
  counts: { new: number; duplicate: number; invalid: number; unsupported: number; total: number }
  rows: DeckPreviewRow[]
}

interface ProfilePreview {
  preview: true
  profile: { nameEn: string; nameAr: string; sections: number }
  questions: number
  passages: number
}

type Preview = { kind: 'deck'; data: DeckPreview } | { kind: 'profile'; data: ProfilePreview }

interface TemplateRow {
  id: number
  nameEn: string
  nameAr: string
  sections: number
  totalMinutes: number
}

const STATUS_TONE: Record<DeckPreviewRow['status'], string> = {
  new: 'text-success',
  duplicate: 'text-tertiary',
  invalid: 'text-danger',
  unsupported: 'text-warning',
}

/** The rows of a preview, one line each, with the reason a row is left out. */
export function ImportPreviewRows({ rows, t }: { rows: readonly DeckPreviewRow[]; t: T }) {
  if (rows.length === 0) return null
  return (
    <div className="space-y-1" data-testid="exam-import-rows">
      <h4 className="text-xs font-semibold text-secondary">{t('exam.content.import.rowsTitle')}</h4>
      <ul className="max-h-64 divide-y divide-subtle overflow-y-auto rounded-lg border border-subtle">
        {rows.map((r) => (
          <li key={r.row} className="flex flex-col gap-0.5 p-2 text-sm sm:flex-row sm:gap-3">
            <span className="shrink-0 text-xs text-tertiary">
              {t('exam.content.import.row', { row: r.row })}
            </span>
            <span className={`shrink-0 text-xs font-medium ${STATUS_TONE[r.status]}`}>
              {t(`exam.content.import.status.${r.status}`)}
            </span>
            <span className="min-w-0 break-words" dir="auto">
              {r.excerpt}
              {r.reasonKey ? (
                <span className="block text-xs text-tertiary">
                  {t(r.reasonKey, r.reasonParams ?? {})}
                </span>
              ) : null}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function ExamContentView({
  profiles,
  t,
  arabic,
}: {
  profiles: readonly ContentProfile[]
  t: T
  arabic: boolean
}) {
  const qc = useQueryClient()
  const fileRef = useRef<HTMLInputElement>(null)
  const [format, setFormat] = useState<Format>('profile')
  const [targetId, setTargetId] = useState('')
  const [text, setText] = useState<string | null>(null)
  const [fileName, setFileName] = useState('')
  const [preview, setPreview] = useState<Preview | null>(null)
  const [message, setMessage] = useState<{ tone: 'success' | 'warning'; text: string } | null>(null)
  const [exportId, setExportId] = useState('')
  const [startFrom, setStartFrom] = useState<TemplateRow | null>(null)
  const [newNameEn, setNewNameEn] = useState('')
  const [newNameAr, setNewNameAr] = useState('')

  const name = (p: ContentProfile) => (arabic ? p.nameAr || p.nameEn : p.nameEn || p.nameAr)
  const templatesQ = useQuery({
    queryKey: ['exam-templates'],
    queryFn: () => apiGet<{ templates: TemplateRow[] }>('/api/exam-profiles/templates'),
  })

  const importUrl = (opts: { preview: boolean; fingerprint?: string }) => {
    const q = new URLSearchParams()
    if (format !== 'profile') {
      q.set('format', format)
      q.set('profileId', targetId)
      if (fileName) q.set('sourceRef', fileName)
    }
    if (opts.preview) q.set('preview', '1')
    if (opts.fingerprint) q.set('fingerprint', opts.fingerprint)
    const qs = q.toString()
    return `/api/exam-profiles/import${qs ? `?${qs}` : ''}`
  }

  const body = (): unknown => (format === 'profile' ? JSON.parse(text ?? '') : { text })

  const explain = (err: unknown): string => {
    if (err instanceof SyntaxError) return t('exam.content.import.unreadable')
    if (err instanceof HubApiError) {
      if (err.code === 'preview_stale') return t('exam.content.import.stale')
      if (err.code === 'format_version_newer') return t('exam.content.import.newer')
      if (err.code === 'invalid_deck_file') return t('exam.content.import.unreadable')
    }
    return t('exam.content.import.failed')
  }

  const previewMut = useMutation({
    mutationFn: async () => {
      const data = await apiSend<DeckPreview | ProfilePreview>(
        importUrl({ preview: true }),
        'POST',
        body(),
      )
      return format === 'profile'
        ? ({ kind: 'profile', data } as Preview)
        : ({ kind: 'deck', data } as Preview)
    },
    onMutate: () => setMessage(null),
    onSuccess: setPreview,
    onError: (err) => {
      setPreview(null)
      setMessage({ tone: 'warning', text: explain(err) })
    },
  })

  const confirmMut = useMutation({
    mutationFn: async () => {
      const fingerprint = preview?.kind === 'deck' ? preview.data.fingerprint : undefined
      return apiSend<{ imported?: number; questions?: number }>(
        importUrl({ preview: false, ...(fingerprint ? { fingerprint } : {}) }),
        'POST',
        body(),
      )
    },
    onSuccess: (res) => {
      setMessage({
        tone: 'success',
        text:
          format === 'profile'
            ? t('exam.content.import.doneProfile', { count: res.questions ?? 0 })
            : t('exam.content.import.done', { count: res.imported ?? 0 }),
      })
      setPreview(null)
      setText(null)
      setFileName('')
      if (fileRef.current) fileRef.current.value = ''
      void qc.invalidateQueries({ queryKey: ['exam-profiles'] })
    },
    onError: (err) => {
      if (err instanceof HubApiError && err.code === 'preview_stale') setPreview(null)
      setMessage({ tone: 'warning', text: explain(err) })
    },
  })

  const download = useMutation({
    mutationFn: (suffix: string) =>
      apiDownload(`/api/exam-profiles/${exportId}/export`.concat(suffix), 'exam-profile.json'),
    onError: () => setMessage({ tone: 'warning', text: t('exam.content.export.failed') }),
  })

  const saveTemplate = useMutation({
    mutationFn: () =>
      apiSend('/api/exam-profiles/templates', 'POST', { profileId: Number(exportId) }),
    onSuccess: () => {
      setMessage({ tone: 'success', text: t('exam.content.templates.saved') })
      void qc.invalidateQueries({ queryKey: ['exam-templates'] })
    },
    onError: (err) =>
      setMessage({
        tone: 'warning',
        text:
          err instanceof HubApiError && err.code === 'name_taken'
            ? t('exam.content.templates.taken')
            : t('exam.content.templates.failed'),
      }),
  })

  const startMut = useMutation({
    mutationFn: (tpl: TemplateRow) =>
      apiSend(`/api/exam-profiles/templates/${tpl.id}/start`, 'POST', {
        nameEn: newNameEn.trim(),
        nameAr: newNameAr.trim(),
      }),
    onSuccess: () => {
      setMessage({ tone: 'success', text: t('exam.content.templates.started') })
      setStartFrom(null)
      void qc.invalidateQueries({ queryKey: ['exam-profiles'] })
    },
    onError: () => setMessage({ tone: 'warning', text: t('exam.content.templates.failed') }),
  })

  const readFile = async (file: File | undefined) => {
    setPreview(null)
    setMessage(null)
    if (!file) {
      setText(null)
      setFileName('')
      return
    }
    setFileName(file.name)
    setText(await file.text())
  }

  const needsTarget = format !== 'profile'
  const canPreview = text !== null && (!needsTarget || targetId !== '')
  const newCount = preview?.kind === 'deck' ? preview.data.counts.new : 1
  const picker = (value: string, onChange: (v: string) => void, label: string) => (
    <SelectField label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{t('exam.content.import.targetNone')}</option>
      {profiles.map((p) => (
        <option key={p.id} value={String(p.id)}>
          {name(p)}
        </option>
      ))}
    </SelectField>
  )

  return (
    <section className="space-y-4" data-testid="exam-content">
      <div>
        <h2 className="text-sm font-semibold">{t('exam.content.title')}</h2>
        <p className="text-sm text-secondary">{t('exam.content.intro')}</p>
      </div>
      {message && <Callout tone={message.tone}>{message.text}</Callout>}

      <Panel className="space-y-3 p-4" data-testid="exam-import">
        <h3 className="text-sm font-semibold">{t('exam.content.import.title')}</h3>
        <SelectField
          label={t('exam.content.import.format')}
          value={format}
          onChange={(e) => {
            setFormat(e.target.value as Format)
            setPreview(null)
          }}
        >
          {(['profile', 'anki-txt', 'hub-deck'] as const).map((f) => (
            <option key={f} value={f}>
              {t(`exam.content.import.format.${f}`)}
            </option>
          ))}
        </SelectField>
        {needsTarget &&
          picker(
            targetId,
            (v) => {
              setTargetId(v)
              setPreview(null)
            },
            t('exam.content.import.target'),
          )}
        <div className="space-y-1">
          <span className="label" id="exam-import-file-label">
            {t('exam.content.import.file')}
          </span>
          {/* The native file control is a system button with its own type scale and no theme tokens,
              so it is hidden and this label is the control: the whole target opens the picker, the
              chosen file name is the state, and the chip says what the click does. */}
          <label
            className="input flex cursor-pointer items-center justify-between gap-3"
            aria-describedby="exam-import-file-label"
            data-testid="exam-import-file"
          >
            <span
              className={`min-w-0 truncate ${fileName ? 'text-strong' : 'text-tertiary'}`}
              dir="auto"
              data-testid="exam-import-file-name"
            >
              {fileName || t('exam.content.import.noFile')}
            </span>
            <span className="shrink-0 rounded-lg border border-subtle px-2.5 py-1 text-xs font-semibold">
              {fileName ? t('exam.content.import.replace') : t('exam.content.import.choose')}
            </span>
            <input
              ref={fileRef}
              type="file"
              accept=".json,.txt,text/plain,application/json"
              className="sr-only"
              onChange={(e) => void readFile(e.target.files?.[0])}
            />
          </label>
        </div>
        <p className="text-xs text-tertiary">{t('exam.content.import.previewNote')}</p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            disabled={!canPreview || previewMut.isPending}
            onClick={() => previewMut.mutate()}
          >
            {previewMut.isPending
              ? t('exam.content.import.reading')
              : t('exam.content.import.preview')}
          </Button>
          {preview && (
            <Button
              disabled={newCount === 0 || confirmMut.isPending}
              onClick={() => confirmMut.mutate()}
            >
              {format === 'profile'
                ? t('exam.content.import.confirmProfile')
                : t('exam.content.import.confirm')}
            </Button>
          )}
        </div>
        {preview?.kind === 'deck' && (
          <div className="space-y-2" data-testid="exam-import-preview">
            <p className="text-sm" role="status">
              {t('exam.content.import.summary', preview.data.counts)}
            </p>
            {newCount === 0 && (
              <p className="text-xs text-tertiary">{t('exam.content.import.nothingNew')}</p>
            )}
            <ImportPreviewRows rows={preview.data.rows} t={t} />
          </div>
        )}
        {preview?.kind === 'profile' && (
          <p className="text-sm" role="status" data-testid="exam-import-preview" dir="auto">
            {t('exam.content.import.profileSummary', {
              name: arabic ? preview.data.profile.nameAr : preview.data.profile.nameEn,
              sections: preview.data.profile.sections ?? 0,
              questions: preview.data.questions ?? 0,
              passages: preview.data.passages ?? 0,
            })}
          </p>
        )}
      </Panel>

      <Panel className="space-y-3 p-4" data-testid="exam-export">
        <h3 className="text-sm font-semibold">{t('exam.content.export.title')}</h3>
        {picker(exportId, setExportId, t('exam.content.export.paper'))}
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            disabled={exportId === '' || download.isPending}
            onClick={() => download.mutate('')}
          >
            {t('exam.content.export.withQuestions')}
          </Button>
          <Button
            variant="secondary"
            disabled={exportId === '' || download.isPending}
            onClick={() => download.mutate('?questions=0')}
          >
            {t('exam.content.export.structure')}
          </Button>
          <Button
            variant="secondary"
            disabled={exportId === '' || download.isPending}
            onClick={() => download.mutate('?scope=data')}
          >
            {t('exam.content.export.data')}
          </Button>
        </div>
        <p className="text-xs text-tertiary">{t('exam.content.export.dataNote')}</p>
      </Panel>

      <Panel className="space-y-3 p-4" data-testid="exam-templates">
        <h3 className="text-sm font-semibold">{t('exam.content.templates.title')}</h3>
        <p className="text-xs text-tertiary">{t('exam.content.templates.intro')}</p>
        <Button
          variant="secondary"
          disabled={exportId === '' || saveTemplate.isPending}
          onClick={() => saveTemplate.mutate()}
        >
          {t('exam.content.templates.save')}
        </Button>
        {/* The empty claim below is already gated on the data, so a failed read drew the section
            with nothing in it and no sentence at all. This is the sentence. */}
        {templatesQ.isError ? (
          <LocalizedLoadFailure
            error={templatesQ.error}
            what={t('failure.what.examTemplates')}
            onRetry={() => void templatesQ.refetch()}
          />
        ) : null}
        {templatesQ.data && (templatesQ.data.templates ?? []).length === 0 && (
          <p className="text-sm text-tertiary">{t('exam.content.templates.empty')}</p>
        )}
        <ul className="space-y-2">
          {(templatesQ.data?.templates ?? []).map((tpl) => (
            <li key={tpl.id} className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium" dir="auto">
                  {arabic ? tpl.nameAr || tpl.nameEn : tpl.nameEn || tpl.nameAr}
                </p>
                <p className="text-xs text-tertiary">
                  {t('exam.content.templates.meta', {
                    sections: tpl.sections ?? 0,
                    minutes: tpl.totalMinutes ?? 0,
                  })}
                </p>
              </div>
              <Button
                variant="secondary"
                onClick={() => {
                  setStartFrom(tpl)
                  setNewNameEn(tpl.nameEn)
                  setNewNameAr(tpl.nameAr)
                }}
              >
                {t('exam.content.templates.start')}
              </Button>
            </li>
          ))}
        </ul>
        {startFrom && (
          <div className="space-y-2 rounded-lg border border-subtle p-3">
            <TextField
              label={t('exam.content.templates.nameEn')}
              value={newNameEn}
              dir="ltr"
              onChange={(e) => setNewNameEn(e.target.value)}
            />
            <TextField
              label={t('exam.content.templates.nameAr')}
              value={newNameAr}
              dir="rtl"
              onChange={(e) => setNewNameAr(e.target.value)}
            />
            <Button
              disabled={newNameEn.trim() === '' || newNameAr.trim() === '' || startMut.isPending}
              onClick={() => startMut.mutate(startFrom)}
            >
              {t('exam.content.templates.create')}
            </Button>
          </div>
        )}
      </Panel>
    </section>
  )
}

/** The panel with its translator and the profiles it can export from. */
export function ExamContentPanel({ profiles }: { profiles: readonly ContentProfile[] }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  return <ExamContentView profiles={profiles} t={t} arabic={locale.startsWith('ar')} />
}
