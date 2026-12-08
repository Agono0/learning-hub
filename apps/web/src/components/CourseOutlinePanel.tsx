'use client'

/**
 * Course outline on the course page (spec 20/21 syllabus, LMS-208). It shows the syllabus with
 * card and minute counts, states the structural checks that an author would fix next, and exports
 * the outline as Markdown. Read-only: it never edits a lesson and never writes a learner record.
 * Access is whatever the server sent: a locked lesson is shown as locked, not hidden and not opened.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  allocateStudyMinutes,
  outlineToMarkdown,
  placeOutline,
  searchOutline,
  type CourseOutline,
  type ImportFinding,
  type OutlineDiff,
  type OutlineFinding,
  type OutlineProgress,
  type OutlineStats,
  type ParsedOutline,
} from '@learning-hub/core/courses'
import { Button, Panel } from '@/ui'
import { writeClipboardText } from '@/lib/clipboard'
import { apiDownload, apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'
import '@/ui/lane-catalogs/subsets/src-components--s6an-placement'

interface OutlineResponse {
  outline: CourseOutline
  /** Where the learner's placement check put them; null when they never took it. */
  placement?: { placedModuleId: number; title: string } | null
  findings: OutlineFinding[]
  progress: OutlineProgress
  stats: OutlineStats
}

type OutlineTranslator = ReturnType<typeof useAppTranslator>

/**
 * Words an outline finding from its code (#7903). The producer's `message` is English and stays
 * the fallback: a finding that arrives without `params` reads as the sentence rather than a dotted
 * key. Each `t()` call here is literal so the surface subset records the keys.
 */
function findingText(finding: OutlineFinding, t: OutlineTranslator): string {
  const { params } = finding
  switch (finding.code) {
    case 'no_modules':
      return t.t('l9.outline.finding.no_modules')
    case 'untitled_module':
      return t.t('l9.outline.finding.untitled_module', {
        position: String(params?.position ?? 0),
      })
    case 'empty_module':
      return t.t('l9.outline.finding.empty_module', { title: params?.title ?? '' })
    case 'lesson_without_cards':
      return t.t('l9.outline.finding.lesson_without_cards', { title: params?.title ?? '' })
    case 'lesson_without_objective':
      return t.t('l9.outline.finding.lesson_without_objective', { title: params?.title ?? '' })
    case 'duplicate_lesson_title':
      return t.t('l9.outline.finding.duplicate_lesson_title', {
        title: params?.title ?? '',
        first: String(params?.first ?? 0),
      })
    default:
      return finding.message
  }
}

interface PreviewResponse {
  parsed: ParsedOutline
  findings: ImportFinding[]
  diff: OutlineDiff
  applies: false
}

/**
 * Words an import finding from its code (#7903), the way `findingText` words an outline check. The
 * producer's `message` stays the fallback for a code this build does not know, and the line number
 * is not part of the sentence because the list prints it beside one. Each `t()` call is literal so
 * the surface subset records the keys.
 */
function importFindingText(finding: ImportFinding, t: OutlineTranslator): string {
  const { params } = finding
  switch (finding.code) {
    case 'no_title':
      return t.t('l9.outline.import.finding.no_title')
    case 'no_modules':
      return t.t('l9.outline.import.finding.no_modules')
    case 'lesson_outside_module':
      return t.t('l9.outline.import.finding.lesson_outside_module', { title: params?.title ?? '' })
    case 'empty_lesson_title':
      return t.t('l9.outline.import.finding.empty_lesson_title')
    case 'unreadable_line':
      return t.t('l9.outline.import.finding.unreadable_line', { text: params?.text ?? '' })
    default:
      return finding.message
  }
}

export function CourseOutlinePanel({ courseId, locale }: { courseId: number; locale?: string }) {
  const t = useAppTranslator(locale)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [data, setData] = useState<OutlineResponse | null>(null)
  const [copied, setCopied] = useState(false)
  // A refused copy used to leave the button reading "Copy", indistinguishable from a copy nobody
  // asked for (#5661).
  const [copyFailed, setCopyFailed] = useState(false)
  const [query, setQuery] = useState('')
  const [weeklyMinutes, setWeeklyMinutes] = useState(120)
  const [markdown, setMarkdown] = useState('')
  const [preview, setPreview] = useState<PreviewResponse | null>(null)
  const [previewState, setPreviewState] = useState<'idle' | 'running' | 'error'>('idle')

  useEffect(() => {
    let alive = true
    setStatus('loading')
    apiGet<OutlineResponse>(`/api/curriculum/courses/${courseId}/outline`)
      .then((res) => {
        if (!alive) return
        setData(res)
        setStatus('ready')
      })
      .catch(() => {
        if (alive) setStatus('error')
      })
    return () => {
      alive = false
    }
  }, [courseId])

  const exported = useMemo(
    () => (data ? outlineToMarkdown(data.outline, data.findings) : ''),
    [data],
  )

  const plan = useMemo(
    () =>
      data
        ? allocateStudyMinutes(
            placeOutline(data.outline, data.placement?.placedModuleId ?? null),
            weeklyMinutes,
          )
        : null,
    [data, weeklyMinutes],
  )

  const copy = useCallback(async () => {
    const written = await writeClipboardText(exported)
    setCopied(written)
    setCopyFailed(!written)
    if (written) window.setTimeout(() => setCopied(false), 2000)
  }, [exported])

  const runPreview = useCallback(async () => {
    setPreviewState('running')
    try {
      const res = await apiSend<PreviewResponse>(
        `/api/curriculum/courses/${courseId}/outline/preview`,
        'POST',
        { markdown },
      )
      setPreview(res)
      setPreviewState('idle')
    } catch {
      setPreview(null)
      setPreviewState('error')
    }
  }, [courseId, markdown])

  const downloadCsv = useCallback(async () => {
    await apiDownload(
      `/api/curriculum/courses/${courseId}/outline?format=csv`,
      `course-${courseId}-outline.csv`,
    )
  }, [courseId])

  const downloadHtml = useCallback(async () => {
    await apiDownload(
      `/api/curriculum/courses/${courseId}/outline?format=html`,
      `course-${courseId}-syllabus.html`,
    )
  }, [courseId])

  const downloadIcs = useCallback(async () => {
    const start = new Date()
    start.setDate(start.getDate() + ((7 - start.getDay()) % 7))
    const iso = start.toISOString().slice(0, 10)
    await apiDownload(
      `/api/curriculum/courses/${courseId}/outline/plan?minutesPerWeek=${weeklyMinutes}&start=${iso}`,
      `course-${courseId}-plan.ics`,
    )
  }, [courseId, weeklyMinutes])

  const downloadText = useCallback(async () => {
    await apiDownload(
      `/api/curriculum/courses/${courseId}/outline?format=text`,
      `course-${courseId}-outline.txt`,
    )
  }, [courseId])

  const downloadPlanCsv = useCallback(async () => {
    await apiDownload(
      `/api/curriculum/courses/${courseId}/outline/plan?minutesPerWeek=${weeklyMinutes}&format=csv`,
      `course-${courseId}-plan.csv`,
    )
  }, [courseId, weeklyMinutes])

  const download = useCallback(async () => {
    await apiDownload(
      `/api/curriculum/courses/${courseId}/outline?format=markdown`,
      `course-${courseId}-outline.md`,
    )
  }, [courseId])

  return (
    <Panel
      title={t.t('l9.outline.title')}
      data-testid="course-outline"
      actions={
        status === 'ready' ? (
          <div className="flex gap-2">
            <Button variant="ghost" onClick={copy} data-testid="outline-copy">
              {copied ? t.t('l9.outline.copied') : t.t('l9.outline.copy')}
              {copyFailed ? (
                <span role="alert" className="ms-2 text-xs text-danger">
                  {t.t('l9.outline.copy-failed')}
                </span>
              ) : null}
            </Button>
            <Button variant="ghost" onClick={download} data-testid="outline-download">
              {t.t('l9.outline.download')}
            </Button>
            <Button variant="ghost" onClick={downloadHtml} data-testid="outline-download-html">
              {t.t('l9.outline.print')}
            </Button>
            <Button variant="ghost" onClick={downloadCsv} data-testid="outline-download-csv">
              {t.t('l9.outline.csv')}
            </Button>
            <Button variant="ghost" onClick={downloadText} data-testid="outline-download-text">
              {t.t('l9.outline.text')}
            </Button>
          </div>
        ) : null
      }
    >
      {status === 'loading' ? (
        <p className="text-sm text-tertiary">{t.t('l9.outline.loading')}</p>
      ) : status === 'error' || !data ? (
        <p role="alert" className="text-sm text-danger" data-testid="outline-error">
          {t.t('l9.outline.error')}
        </p>
      ) : data.outline.lessonCount === 0 ? (
        <p className="text-sm text-tertiary" data-testid="outline-empty">
          {t.t('l9.outline.empty')}
        </p>
      ) : (
        <div className="space-y-4" dir={t.dir}>
          <p className="text-sm text-secondary" data-testid="outline-summary">
            {t.t('l9.outline.summary', {
              modules: data.outline.moduleCount ?? 0,
              lessons: data.outline.lessonCount ?? 0,
              cards: data.outline.cardCount ?? 0,
              minutes: data.outline.estMinutes ?? 0,
            })}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-sm" htmlFor={`outline-search-${courseId}`}>
              {t.t('l9.outline.search.label')}
            </label>
            <input
              id={`outline-search-${courseId}`}
              className="input w-56"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t.t('l9.outline.search.placeholder')}
              data-testid="outline-search"
            />
          </div>
          <div data-testid="outline-progress" className="space-y-1">
            <div className="flex items-center gap-2">
              <div
                className="h-2 flex-1 overflow-hidden rounded bg-surface-sunken"
                role="progressbar"
                aria-valuenow={data.progress.percent ?? 0}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full bg-hub-accent"
                  style={{ width: `${data.progress.percent ?? 0}%` }}
                />
              </div>
              <span className="text-sm text-secondary" data-testid="outline-progress-percent">
                {data.progress.percent === null
                  ? t.t('l9.outline.progress.none')
                  : t.t('l9.outline.progress.summary', {
                      percent: String(data.progress.percent),
                      done: String(data.progress.completed),
                      total: data.progress.lessons,
                    })}
              </span>
            </div>
            {data.progress.nextLesson ? (
              <p className="text-sm text-secondary" data-testid="outline-progress-next">
                {t.t('l9.outline.progress.next', {
                  title: data.progress.nextLesson.title,
                  module: data.progress.nextLesson.moduleTitle,
                })}
              </p>
            ) : null}
            <p className="text-xs text-tertiary" data-testid="outline-progress-remaining">
              {t.t('l9.outline.progress.remaining', {
                minutes: data.progress.remainingMinutes,
              })}
            </p>
            <p className="text-xs text-tertiary" data-testid="outline-stats">
              {t.t('l9.outline.stats.line', {
                cards: data.stats.cardsPerLesson ?? 0,
                perCard: data.stats.minutesPerCard ?? 0,
                heavy: data.stats.heaviestModule?.title ?? t.t('l9.outline.stats.none'),
                over: data.stats.lessonsOverThreshold.count ?? 0,
                threshold: data.stats.lessonsOverThreshold.threshold ?? 0,
              })}
            </p>
          </div>
          <OutlineListView
            outline={data.outline}
            query={query}
            locale={locale}
            progress={data.progress}
          />
          <div data-testid="outline-checks">
            <p className="text-sm font-medium">{t.t('l9.outline.checks')}</p>
            {data.findings.length === 0 ? (
              <p className="text-sm text-tertiary" data-testid="outline-clean">
                {t.t('l9.outline.clean')}
              </p>
            ) : (
              <ul className="mt-1 space-y-1">
                {data.findings.map((finding) => (
                  <li
                    key={`${finding.code}-${finding.moduleId ?? 0}-${finding.lessonId ?? 0}`}
                    className="text-sm text-secondary"
                  >
                    <span className="text-xs uppercase text-tertiary">
                      {t.t(`l9.outline.severity.${finding.severity}`)}
                    </span>{' '}
                    {findingText(finding, t)}
                  </li>
                ))}
              </ul>
            )}
          </div>
          {plan ? (
            <div data-testid="outline-plan" className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-sm" htmlFor={`plan-minutes-${courseId}`}>
                  {t.t('l9.outline.plan.label')}
                </label>
                <input
                  id={`plan-minutes-${courseId}`}
                  className="input w-24"
                  type="number"
                  min={0}
                  step={15}
                  value={weeklyMinutes}
                  onChange={(event) => setWeeklyMinutes(Number(event.target.value) || 0)}
                />
              </div>
              {data?.placement ? (
                <p className="text-sm text-secondary" data-testid="outline-plan-placement">
                  {t.t('placementCheck.plan.note', { unit: data.placement.title })}
                </p>
              ) : null}
              {plan.weeks.length === 0 ? (
                <p className="text-sm text-tertiary">{t.t('l9.outline.plan.none')}</p>
              ) : (
                <>
                  <p className="text-sm text-secondary" data-testid="outline-plan-summary">
                    {t.t('l9.outline.plan.summary', {
                      weeks: plan.weeks.length ?? 0,
                      minutes: plan.totalMinutes ?? 0,
                    })}
                  </p>
                  {plan.shortfallMinutes > 0 ? (
                    <p className="text-sm text-warning" data-testid="outline-plan-short">
                      {t.t('l9.outline.plan.short', { minutes: plan.shortfallMinutes })}
                    </p>
                  ) : null}
                  <ol className="space-y-1">
                    {plan.weeks.map((week) => (
                      <li key={week.week} className="text-sm text-secondary">
                        {t.t('l9.outline.plan.week', {
                          week: String(week.week),
                          minutes: week.minutes,
                          lessons: week.lessons.map((l) => l.lessonTitle).join(', '),
                        })}
                      </li>
                    ))}
                  </ol>
                </>
              )}
              <Button
                variant="ghost"
                onClick={downloadIcs}
                disabled={plan.weeks.length === 0}
                data-testid="outline-plan-ics"
              >
                {t.t('l9.outline.plan.ics')}
              </Button>
              <Button
                variant="ghost"
                onClick={downloadPlanCsv}
                disabled={plan.weeks.length === 0}
                data-testid="outline-plan-csv"
              >
                {t.t('l9.outline.plan.csv')}
              </Button>
              <p className="text-xs text-tertiary">{t.t('l9.outline.plan.icsHint')}</p>
            </div>
          ) : null}
          <div data-testid="outline-preview" className="space-y-2">
            <label className="text-sm font-medium" htmlFor={`outline-md-${courseId}`}>
              {t.t('l9.outline.preview.label')}
            </label>
            <p className="text-xs text-tertiary">{t.t('l9.outline.preview.hint')}</p>
            <textarea
              id={`outline-md-${courseId}`}
              className="input min-h-32 w-full font-mono text-xs"
              value={markdown}
              onChange={(event) => setMarkdown(event.target.value)}
              placeholder={exported.slice(0, 400)}
            />
            <Button
              variant="ghost"
              onClick={runPreview}
              disabled={markdown.trim() === '' || previewState === 'running'}
              data-testid="outline-preview-run"
            >
              {previewState === 'running'
                ? t.t('l9.outline.preview.running')
                : t.t('l9.outline.preview.run')}
            </Button>
            {previewState === 'error' ? (
              <p role="alert" className="text-sm text-danger">
                {t.t('l9.outline.preview.error')}
              </p>
            ) : null}
            {preview ? (
              <div className="space-y-1" data-testid="outline-preview-result">
                <p className="text-sm text-secondary">
                  {t.t('l9.outline.preview.diff', {
                    added: String(preview.diff.added),
                    removed: String(preview.diff.removed),
                    moved: String(preview.diff.moved),
                    recounted: String(preview.diff.recounted),
                  })}
                </p>
                {preview.diff.changes.length === 0 ? (
                  <p className="text-sm text-tertiary">{t.t('l9.outline.preview.same')}</p>
                ) : (
                  <ul className="space-y-1">
                    {preview.diff.changes.map((change) => (
                      <li
                        key={`${change.kind}-${change.module}-${change.lesson}`}
                        className="text-sm text-secondary"
                      >
                        <span className="text-xs uppercase text-tertiary">{change.kind}</span>{' '}
                        {change.lesson}: {change.detail}
                      </li>
                    ))}
                  </ul>
                )}
                {preview.findings.length > 0 ? (
                  <ul className="space-y-1">
                    {preview.findings.map((finding) => (
                      <li key={`${finding.code}-${finding.line}`} className="text-sm text-warning">
                        <span className="text-xs uppercase text-tertiary">
                          {t.t('l9.outline.import.line', { line: String(finding.line) })}
                        </span>{' '}
                        {importFindingText(finding, t)}
                      </li>
                    ))}
                  </ul>
                ) : null}
                <p className="text-xs text-tertiary">{t.t('l9.outline.preview.readonly')}</p>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </Panel>
  )
}

/**
 * The syllabus list on its own, so it can be rendered and checked without a fetch: modules in order,
 * lessons numbered across the course, and a search that keeps a module when any of its lessons match.
 * Filtering is a view concern only; it never changes the outline or what the course contains.
 */
export function OutlineListView({
  outline,
  query = '',
  locale,
  progress,
}: {
  outline: CourseOutline
  query?: string
  locale?: string
  /** Completion the caller already read. Omitted means "do not show progress", not "none done". */
  progress?: OutlineProgress
}) {
  const t = useAppTranslator(locale)
  // One filter, in core: the panel, the printable page and the text export all read a syllabus
  // the same way instead of each keeping its own version of the match.
  const found = searchOutline(outline, query)
  const modules = found.modules
  const shown = found.shown
  const needle = found.query.trim() !== ''
  const byModule = new Map((progress?.modules ?? []).map((module) => [module.id, module]))

  if (needle && shown === 0) {
    return (
      <p className="text-sm text-tertiary" data-testid="outline-search-none">
        {t.t('l9.outline.search.none', { query })}
      </p>
    )
  }

  return (
    <div className="space-y-2">
      {needle ? (
        <p className="text-xs text-tertiary" data-testid="outline-search-count">
          {t.t('l9.outline.search.matches', {
            shown: shown,
            total: outline.lessonCount,
          })}
        </p>
      ) : null}
      <ol className="space-y-4">
        {modules.map((module) => (
          <li key={module.id} data-testid={`outline-module-${module.id}`}>
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-sm font-medium">
                {module.position}. {module.title}
              </p>
              {byModule.get(module.id) ? (
                <span
                  className="shrink-0 text-xs text-tertiary"
                  data-testid={`outline-module-progress-${module.id}`}
                >
                  {t.t('l9.outline.module.done', {
                    done: String(byModule.get(module.id)!.completed),
                    total: byModule.get(module.id)!.lessons,
                  })}
                </span>
              ) : null}
            </div>
            <ol className="mt-1 space-y-1 ps-4">
              {module.lessons.map((lesson) => (
                <li
                  key={lesson.id}
                  className="flex items-baseline justify-between gap-3 text-sm"
                  data-testid={`outline-lesson-${lesson.id}`}
                >
                  <span className="text-secondary">
                    {lesson.position}. {lesson.title}
                  </span>
                  <span className="shrink-0 text-xs text-tertiary">
                    {lesson.status === 'completed'
                      ? `${t.t('l9.outline.lesson.completed')} · `
                      : lesson.status === 'in_progress'
                        ? `${t.t('l9.outline.lesson.in_progress')} · `
                        : ''}
                    {lesson.locked
                      ? t.t('l9.outline.locked')
                      : t.t('l9.outline.lesson', {
                          cards: lesson.cardCount ?? 0,
                          minutes: lesson.estMinutes ?? 0,
                        })}
                  </span>
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ol>
    </div>
  )
}
