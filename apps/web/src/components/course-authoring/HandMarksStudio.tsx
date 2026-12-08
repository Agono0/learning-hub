'use client'

/**
 * Hand marks (LMS-295, 297, 300, 302, 279, 288): the page where an author overrules the automatic
 * alignment and Bloom readings, checks hand slugs, lays a course's time estimates into study days
 * and acknowledges learner-progress changes before a merge.
 *
 * It reads the course the author already saved on /course-authoring and never writes to it. Marks
 * live in their own browser key. Every section states what the automatic reading said next to the
 * author's mark.
 */
import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { type Translator } from '@learning-hub/core/i18n/index'
import type { LhcfCourse } from '@learning-hub/core/curriculum'
import {
  BLOOM_LEVELS,
  acknowledgeProgress,
  checkHandSlug,
  checkProgressAck,
  effectiveAlignment,
  mergeCourses,
  progressAckState,
  slugRenameWarning,
  type BloomLevel,
  type HandIssue,
  type HandOverrides,
  type ProgressAck,
} from '@learning-hub/core/curriculum/authoring'
import { planFromEstimates } from '@learning-hub/core/planner'
import { Badge, Button, Callout, EmptyState, SelectField, Skeleton, TextField } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { compositeKeyIndex } from '@/lib/composite-navigation'
import { AUTHORING_STORAGE_KEY, readState } from './state'
import { loadCourse } from './analysis'
import {
  HAND_MARKS_STORAGE_KEY,
  clearMark,
  markCounts,
  marksFor,
  readHandMarks,
  setLevel,
  setMatch,
  setOutcomeLessons,
  withMarks,
  writeHandMarks,
  type HandMarksStored,
} from './hand-marks-state'
import { useAppTranslator } from '@/lib/use-app-translator'
import './course-authoring-lane-catalogs'

type View =
  | { kind: 'loading' }
  | { kind: 'empty' }
  | { kind: 'error'; errors: { path?: string; message: string }[] }
  | { kind: 'ok'; course: LhcfCourse; base: string; theirs: string }

/** Read the saved authoring state in the browser. Pure enough to test with a string. */
export function viewFromStorage(raw: string | null): View {
  const { state, unreadable } = readState(raw)
  if (unreadable) return { kind: 'error', errors: [{ message: 'unreadable' }] }
  const loaded = loadCourse(state.source)
  if (loaded.ok)
    return { kind: 'ok', course: loaded.course, base: state.base, theirs: state.theirs }
  if (loaded.empty) return { kind: 'empty' }
  return { kind: 'error', errors: loaded.errors }
}

export function HandMarksStudio({
  locale,
  initial,
}: {
  locale?: string
  /** Tests and the server render pass a view; the browser reads storage after mount. */
  initial?: View
}): React.ReactElement {
  const stored = useStoredSetting<string>('language.locale')
  const t = useAppTranslator(locale ?? stored ?? 'en')
  const [view, setView] = useState<View>(initial ?? { kind: 'loading' })
  const [marksStore, setMarksStore] = useState<HandMarksStored>({ courses: {} })
  const [saveFailed, setSaveFailed] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (initial) {
      setReady(true)
      return
    }
    try {
      setView(viewFromStorage(window.localStorage.getItem(AUTHORING_STORAGE_KEY)))
      setMarksStore(readHandMarks(window.localStorage.getItem(HAND_MARKS_STORAGE_KEY)).stored)
    } catch {
      setView({ kind: 'empty' })
    }
    setReady(true)
  }, [initial])

  const update = (courseSlug: string, marks: HandOverrides) => {
    const next = withMarks(marksStore, courseSlug, marks)
    setMarksStore(next)
    try {
      setSaveFailed(!writeHandMarks(window.localStorage, next))
    } catch {
      setSaveFailed(true)
    }
  }

  return (
    <div
      dir={t.dir}
      lang={t.locale}
      className="mx-auto max-w-4xl space-y-6 p-4"
      data-testid="hand-marks"
    >
      <header>
        <h1 className="text-2xl font-bold">{t.t('a14.hand.title')}</h1>
        <p className="mt-1 max-w-prose text-sm opacity-80">{t.t('a14.hand.intro')}</p>
        {/* The marks are browser-local by design (LMS-295/297/300). Until now the page never said so,
            and an author who marked a syllabus on a laptop had no way to know the work stays there. */}
        <p className="mt-1 max-w-prose text-sm opacity-80" data-testid="hand-local">
          {t.t('a14.hand.local')}
        </p>
      </header>
      {(view.kind === 'loading' || !ready) && view.kind === 'loading' && (
        <div data-testid="hand-loading" role="status" aria-live="polite" className="space-y-2">
          <span className="sr-only">{t.t('a14.hand.loading')}</span>
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-24 w-full" />
        </div>
      )}
      {view.kind === 'empty' && (
        <EmptyState title={t.t('a14.hand.empty.title')}>
          <p>{t.t('a14.hand.empty.body')}</p>
          <Link href="/course-authoring" className="underline">
            {t.t('a14.hand.empty.action')}
          </Link>
        </EmptyState>
      )}
      {view.kind === 'error' && (
        <Callout tone="danger" title={t.t('a14.hand.error.title')}>
          <ul className="list-disc ps-5" data-testid="hand-errors">
            {view.errors.slice(0, 8).map((e, i) => (
              <li key={i}>
                {e.path ? `${e.path}: ` : ''}
                {e.message}
              </li>
            ))}
          </ul>
          {view.errors.length > 8 && (
            <p>{t.t('a14.hand.error.more', { count: view.errors.length - 8 })}</p>
          )}
        </Callout>
      )}
      {view.kind === 'ok' && (
        <CourseMarks
          t={t}
          course={view.course}
          base={view.base}
          theirs={view.theirs}
          marks={marksFor(marksStore, view.course.slug)}
          onChange={(m) => update(view.course.slug, m)}
          saveFailed={saveFailed}
        />
      )}
    </div>
  )
}

function CourseMarks({
  t,
  course,
  base,
  theirs,
  marks,
  onChange,
  saveFailed,
}: {
  t: Translator
  course: LhcfCourse
  base: string
  theirs: string
  marks: HandOverrides
  onChange: (m: HandOverrides) => void
  saveFailed: boolean
}) {
  const { matrix, computed, report } = useMemo(
    () => effectiveAlignment(course, marks),
    [course, marks],
  )
  const counts = markCounts(marks)
  const [copied, setCopied] = useState(false)
  const [copyFailed, setCopyFailed] = useState(false)
  const lessons = useMemo(
    () => course.modules.flatMap((m) => m.lessons.map((l) => ({ slug: l.slug, title: l.title }))),
    [course],
  )
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-semibold">{course.title}</h2>
        <Badge>{t.t('a14.hand.counts', counts)}</Badge>
        <Button
          variant="secondary"
          onClick={() => {
            void navigator.clipboard
              ?.writeText(JSON.stringify(marks, null, 2))
              .then(() => {
                setCopied(true)
                setCopyFailed(false)
              })
              .catch(() => {
                setCopied(false)
                // A copy that failed says so: the label alone only ever reports success.
                setCopyFailed(true)
              })
          }}
        >
          {copied ? t.t('a14.hand.exported') : t.t('a14.hand.export')}
        </Button>
      </div>
      {saveFailed && (
        <Callout tone="warning">
          <span data-testid="hand-save-failed">{t.t('a14.hand.saveFailed')}</span>
        </Callout>
      )}
      {copyFailed && (
        <Callout tone="warning">
          <span data-testid="hand-copy-failed" role="status">
            {t.t('a14.hand.copyFailed')}
          </span>
        </Callout>
      )}
      <IssueList t={t} issues={report.issues} />
      <LevelsSection t={t} rows={matrix.rows} marks={marks} onChange={onChange} />
      <MatchesSection t={t} rows={matrix.rows} marks={marks} onChange={onChange} />
      <OutcomesSection
        t={t}
        outcomes={matrix.outcomes}
        lessons={lessons}
        marks={marks}
        onChange={onChange}
      />
      <SlugSection t={t} course={course} />
      <PlanSection t={t} course={course} />
      <MergeSection t={t} course={course} base={base} theirs={theirs} />
      <span hidden data-testid="hand-computed-rows">
        {computed.rows.length}
      </span>
    </div>
  )
}

function IssueList({ t, issues }: { t: Translator; issues: HandIssue[] }) {
  if (issues.length === 0) return null
  return (
    <Callout tone="warning" title={t.t('a14.hand.issues.title', { count: issues.length })}>
      <ul className="list-disc ps-5" data-testid="hand-issues">
        {issues.map((i, n) => (
          <li key={n}>
            <code dir="ltr">{i.key || i.list}</code> {t.t(`a14.hand.issue.${i.kind}`)}
          </li>
        ))}
      </ul>
    </Callout>
  )
}

function Section({
  title,
  hint,
  children,
  id,
}: {
  title: string
  hint?: string
  children: React.ReactNode
  id: string
}) {
  return (
    <section aria-labelledby={`${id}-h`} className="space-y-3" data-testid={id}>
      <h3 id={`${id}-h`} className="text-base font-semibold">
        {title}
      </h3>
      {hint && <p className="max-w-prose text-sm opacity-80">{hint}</p>}
      {children}
    </section>
  )
}

function LevelsSection({
  t,
  rows,
  marks,
  onChange,
}: {
  t: Translator
  rows: ReturnType<typeof effectiveAlignment>['matrix']['rows']
  marks: HandOverrides
  onChange: (m: HandOverrides) => void
}) {
  return (
    <Section
      id="hand-levels"
      title={t.t('a14.hand.levels.title')}
      hint={t.t('a14.hand.levels.hint')}
    >
      <ul className="space-y-3">
        {rows.map((r) => {
          const hand = marks.levels[r.lessonSlug]
          return (
            <li
              key={r.lessonSlug}
              className="rounded-[16px] border border-border-subtle p-3"
              data-testid="hand-level-row"
            >
              <p className="text-sm font-medium">{r.objective}</p>
              <p className="text-xs opacity-80">
                {t.t('a14.hand.computed')}:{' '}
                {r.computedLevel
                  ? t.t(`a14.hand.level.${r.computedLevel}`)
                  : t.t('a14.hand.levels.unknown')}
              </p>
              <div className="mt-2 flex flex-wrap items-end gap-2">
                <SelectField
                  label={t.t('a14.hand.byHand')}
                  value={hand?.level ?? ''}
                  onChange={(e) => {
                    const v = e.target.value
                    if (!v) onChange(clearMark(marks, 'levels', r.lessonSlug))
                    else onChange(setLevel(marks, r.lessonSlug, v as BloomLevel, hand?.note))
                  }}
                >
                  <option value="">{t.t('a14.hand.computed')}</option>
                  {BLOOM_LEVELS.map((l) => (
                    <option key={l} value={l}>
                      {t.t(`a14.hand.level.${l}`)}
                    </option>
                  ))}
                </SelectField>
                {hand && (
                  <Button
                    variant="ghost"
                    onClick={() => onChange(clearMark(marks, 'levels', r.lessonSlug))}
                  >
                    {t.t('a14.hand.clear')}
                  </Button>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </Section>
  )
}

function MatchesSection({
  t,
  rows,
  marks,
  onChange,
}: {
  t: Translator
  rows: ReturnType<typeof effectiveAlignment>['matrix']['rows']
  marks: HandOverrides
  onChange: (m: HandOverrides) => void
}) {
  return (
    <Section
      id="hand-matches"
      title={t.t('a14.hand.matches.title')}
      hint={t.t('a14.hand.matches.hint')}
    >
      <ul
        className="space-y-3"
        // Two answers per exercise is one choice, so the arrow keys move between them the way they do
        // in a radio group; Tab reaches each pair once instead of stopping on every button.
        onKeyDown={(event) => {
          const target = event.target as HTMLElement
          if (!target.hasAttribute('data-match-choice')) return
          const row = target.closest('[data-testid="hand-match-row"]')
          if (!row) return
          const choices = [...row.querySelectorAll<HTMLButtonElement>('[data-match-choice]')]
          const next = compositeKeyIndex(
            choices.map((_, i) => ({ id: String(i) })),
            choices.indexOf(target as HTMLButtonElement),
            event.key,
            'horizontal',
            getComputedStyle(event.currentTarget).direction === 'rtl',
          )
          if (!next.handled || next.index < 0) return
          event.preventDefault()
          choices[next.index]?.focus()
        }}
      >
        {rows.map((r) => (
          <li key={r.lessonSlug} className="rounded-[16px] border border-border-subtle p-3">
            <p className="text-sm font-medium">{r.objective}</p>
            {r.cells.length === 0 && (
              <p className="text-xs opacity-80">{t.t('a14.hand.matches.noExercises')}</p>
            )}
            <ul className="mt-2 space-y-2">
              {r.cells.map((c) => {
                const hand = marks.matches[c.exercisePath]
                const autoState = c.computedMatched
                  ? t.t('a14.hand.matches.matched')
                  : t.t('a14.hand.matches.unmatched')
                return (
                  <li
                    key={c.exercisePath}
                    className="flex flex-wrap items-center gap-2"
                    data-testid="hand-match-row"
                    role="group"
                    aria-label={c.exercisePath}
                  >
                    <code dir="ltr" className="text-xs">
                      {c.exercisePath.replace(/^modules\[\d+\]\.lessons\[\d+\]\./, '')}
                    </code>
                    <span className="text-xs opacity-80">
                      {t.t('a14.hand.matches.auto', { state: autoState })} ·{' '}
                      {t.t('a14.hand.matches.overlap', { score: Math.round(c.score * 100) })}
                    </span>
                    <Button
                      variant={hand?.matched === true ? 'primary' : 'secondary'}
                      aria-pressed={hand?.matched === true}
                      data-match-choice="matched"
                      tabIndex={hand?.matched === false ? -1 : 0}
                      onClick={() => onChange(setMatch(marks, c.exercisePath, true, hand?.note))}
                    >
                      {t.t('a14.hand.matches.matched')}
                    </Button>
                    <Button
                      variant={hand?.matched === false ? 'primary' : 'secondary'}
                      aria-pressed={hand?.matched === false}
                      data-match-choice="unmatched"
                      tabIndex={hand?.matched === false ? 0 : -1}
                      onClick={() => onChange(setMatch(marks, c.exercisePath, false, hand?.note))}
                    >
                      {t.t('a14.hand.matches.unmatched')}
                    </Button>
                    {hand && (
                      <Button
                        variant="ghost"
                        onClick={() => onChange(clearMark(marks, 'matches', c.exercisePath))}
                      >
                        {t.t('a14.hand.clear')}
                      </Button>
                    )}
                  </li>
                )
              })}
            </ul>
          </li>
        ))}
      </ul>
    </Section>
  )
}

function OutcomesSection({
  t,
  outcomes,
  lessons,
  marks,
  onChange,
}: {
  t: Translator
  outcomes: ReturnType<typeof effectiveAlignment>['matrix']['outcomes']
  lessons: { slug: string; title: string }[]
  marks: HandOverrides
  onChange: (m: HandOverrides) => void
}) {
  return (
    <Section
      id="hand-outcomes"
      title={t.t('a14.hand.outcomes.title')}
      hint={t.t('a14.hand.outcomes.hint')}
    >
      <ul className="space-y-3">
        {outcomes.map((o) => {
          const chosen = new Set(o.lessons.map((l) => l.slug))
          return (
            <li
              key={o.outcome}
              className="rounded-[16px] border border-border-subtle p-3"
              data-testid="hand-outcome-row"
            >
              <p className="text-sm font-medium">{o.outcome}</p>
              <p className="text-xs opacity-80">
                {o.covered
                  ? t.t('a14.hand.outcomes.covered', { count: o.lessons.length })
                  : t.t('a14.hand.outcomes.uncovered')}{' '}
                · {o.source === 'hand' ? t.t('a14.hand.byHand') : t.t('a14.hand.computed')}
              </p>
              <fieldset className="mt-2 flex flex-wrap gap-3">
                <legend className="sr-only">{o.outcome}</legend>
                {lessons.map((l) => (
                  <label
                    key={l.slug}
                    className="flex items-center gap-1 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11"
                  >
                    <input
                      type="checkbox"
                      checked={chosen.has(l.slug)}
                      onChange={(e) => {
                        const next = new Set(chosen)
                        if (e.target.checked) next.add(l.slug)
                        else next.delete(l.slug)
                        onChange(
                          setOutcomeLessons(
                            marks,
                            o.outcome,
                            [...next],
                            marks.outcomes[o.outcome]?.note,
                          ),
                        )
                      }}
                    />
                    {l.title}
                  </label>
                ))}
              </fieldset>
              {marks.outcomes[o.outcome] && (
                <Button
                  variant="ghost"
                  onClick={() => onChange(clearMark(marks, 'outcomes', o.outcome))}
                >
                  {t.t('a14.hand.clear')}
                </Button>
              )}
            </li>
          )
        })}
      </ul>
    </Section>
  )
}

function SlugSection({ t, course }: { t: Translator; course: LhcfCourse }) {
  const items = useMemo(
    () => course.modules.flatMap((m) => m.lessons.map((l) => ({ slug: l.slug, title: l.title }))),
    [course],
  )
  const [typed, setTyped] = useState<Record<string, string>>({})
  return (
    <Section id="hand-slugs" title={t.t('a14.hand.slug.title')} hint={t.t('a14.hand.slug.hint')}>
      <ul className="space-y-3">
        {items.map((it) => {
          const value = typed[it.slug] ?? it.slug
          const siblings = new Set(items.filter((x) => x.slug !== it.slug).map((x) => x.slug))
          const r = checkHandSlug(value, it.title, siblings)
          const warn = r.ok ? slugRenameWarning({ from: it.slug, to: r.slug }, true) : null
          return (
            <li key={it.slug} data-testid="hand-slug-row">
              <TextField
                label={t.t('a14.hand.slug.field', { title: it.title })}
                value={value}
                dir="ltr"
                onChange={(e) => setTyped({ ...typed, [it.slug]: e.target.value })}
                error={r.ok ? undefined : t.t(`a14.hand.slug.problem.${r.problem ?? 'bad-shape'}`)}
              />
              {!r.ok && r.suggestion && (
                <Button
                  variant="ghost"
                  onClick={() => setTyped({ ...typed, [it.slug]: r.suggestion! })}
                >
                  {t.t('a14.hand.slug.suggest', { slug: r.suggestion })}
                </Button>
              )}
              {r.ok && warn && (
                <p className="text-xs" data-testid="hand-slug-warning">
                  {t.t('a14.hand.slug.renameLearners', { from: it.slug, to: r.slug })}
                </p>
              )}
            </li>
          )
        })}
      </ul>
    </Section>
  )
}

const DAY_MS = 86_400_000
export function studyDayKeys(start: string, count: number): string[] {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(start)
  if (!m) return []
  const t0 = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return Array.from({ length: Math.max(0, Math.min(366, count)) }, (_, i) =>
    new Date(t0 + i * DAY_MS).toISOString().slice(0, 10),
  )
}

function PlanSection({ t, course }: { t: Translator; course: LhcfCourse }) {
  const [perDay, setPerDay] = useState(45)
  const [dayCount, setDayCount] = useState(7)
  const [start, setStart] = useState('2026-12-03')
  const [doneText, setDoneText] = useState('')
  const done = useMemo(
    () =>
      new Set(
        doneText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      ),
    [doneText],
  )
  const plan = useMemo(
    () =>
      planFromEstimates(
        course,
        studyDayKeys(start, dayCount).map((d) => ({ date: d, budgetMinutes: perDay })),
        { completed: done },
      ),
    [course, start, dayCount, perDay, done],
  )
  const usedDays = new Set(plan.blocks.map((b) => b.date)).size
  return (
    <Section id="hand-plan" title={t.t('a14.hand.plan.title')} hint={t.t('a14.hand.plan.hint')}>
      <div className="flex flex-wrap gap-3">
        <TextField
          label={t.t('a14.hand.plan.perDay')}
          type="number"
          min={0}
          max={1440}
          value={perDay}
          onChange={(e) => setPerDay(Math.max(0, Math.min(1440, Number(e.target.value) || 0)))}
        />
        <TextField
          label={t.t('a14.hand.plan.days')}
          type="number"
          min={1}
          max={366}
          value={dayCount}
          onChange={(e) => setDayCount(Math.max(1, Math.min(366, Number(e.target.value) || 1)))}
        />
        <TextField
          label={t.t('a14.hand.plan.start')}
          type="date"
          dir="ltr"
          value={start}
          onChange={(e) => setStart(e.target.value)}
        />
        <TextField
          label={t.t('a14.hand.plan.done')}
          dir="ltr"
          value={doneText}
          onChange={(e) => setDoneText(e.target.value)}
        />
      </div>
      {plan.blocks.length === 0 && plan.unplaced.length === 0 ? (
        <p data-testid="hand-plan-empty">{t.t('a14.hand.plan.empty')}</p>
      ) : (
        <>
          <p className="text-sm" data-testid="hand-plan-summary">
            {t.t('a14.hand.plan.summary', { placed: plan.placedMinutes, days: usedDays })}
          </p>
          <ol className="space-y-1" data-testid="hand-plan-blocks">
            {plan.blocks.map((b, i) => (
              <li key={i} className="flex flex-wrap items-center gap-2 text-sm">
                <time dir="ltr">{b.date}</time>
                <span>{b.lessonSlug}</span>
                <span dir="auto">
                  {t.t('a14.hand.plan.blockMinutes', { minutes: b.minutes ?? 0 })}
                </span>
                {b.part && <Badge>{t.t('a14.hand.plan.part', b.part)}</Badge>}
                {b.source === 'reference' && (
                  <Badge tone="accent">{t.t('a14.hand.plan.fromContent')}</Badge>
                )}
                {b.farOff && <Badge tone="warning">{t.t('a14.hand.plan.farOff')}</Badge>}
              </li>
            ))}
          </ol>
          {plan.unplacedMinutes > 0 && (
            <Callout tone="warning">
              <span data-testid="hand-plan-unplaced">
                {t.t('a14.hand.plan.unplaced', { minutes: plan.unplacedMinutes })}
              </span>
            </Callout>
          )}
        </>
      )}
    </Section>
  )
}

function MergeSection({
  t,
  course,
  base,
  theirs,
}: {
  t: Translator
  course: LhcfCourse
  base: string
  theirs: string
}) {
  const [ack, setAck] = useState<ProgressAck | null>(null)
  const state = useMemo(() => {
    const b = loadCourse(base)
    const th = loadCourse(theirs)
    if (!b.ok || !th.ok) return { kind: 'no-inputs' as const }
    const r = mergeCourses(b.course, course, th.course)
    if (r.status !== 'clean') return { kind: 'conflicts' as const }
    return { kind: 'ready' as const, impact: r.progressImpact }
  }, [course, base, theirs])
  return (
    <Section id="hand-merge" title={t.t('a14.hand.merge.title')} hint={t.t('a14.hand.merge.hint')}>
      {state.kind === 'no-inputs' && (
        <p data-testid="hand-merge-none-inputs">{t.t('a14.hand.merge.noInputs')}</p>
      )}
      {state.kind === 'conflicts' && (
        <p data-testid="hand-merge-conflicts">{t.t('a14.hand.merge.conflicts')}</p>
      )}
      {state.kind === 'ready' && <MergeAck t={t} impact={state.impact} ack={ack} setAck={setAck} />}
    </Section>
  )
}

export function MergeAck({
  t,
  impact,
  ack,
  setAck,
}: {
  t: Translator
  impact: string[]
  ack: ProgressAck | null
  setAck: (a: ProgressAck | null) => void
}) {
  const s = progressAckState(impact)
  const verdict = checkProgressAck(impact, ack)
  if (!s.required) return <p data-testid="hand-merge-clear">{t.t('a14.hand.merge.none')}</p>
  return (
    <div className="space-y-2">
      <ul className="list-disc ps-5 text-sm" data-testid="hand-merge-impact">
        {s.impact.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <label className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
        <input
          type="checkbox"
          checked={verdict.ok}
          onChange={(e) =>
            setAck(e.target.checked ? acknowledgeProgress(impact, new Date()) : null)
          }
        />
        {t.t('a14.hand.merge.ack')}
      </label>
      <p role="status" data-testid="hand-merge-verdict">
        {verdict.ok
          ? t.t('a14.hand.merge.acked')
          : verdict.reason === 'stale'
            ? t.t('a14.hand.merge.stale')
            : t.t('a14.hand.merge.missing')}
      </p>
    </div>
  )
}
