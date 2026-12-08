'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import type { Issue } from '@learning-hub/core/curriculum'
import type {
  LessonFrontier,
  LintFinding,
  PlanResult,
  Unlocker,
} from '@learning-hub/core/course-path'
import {
  Badge,
  Button,
  Callout,
  EmptyState,
  PageHeader,
  Panel,
  SelectField,
  TextArea,
  TextField,
} from '@/ui'
// The lane this studio paints, not the shared registry: `@/components/shared-lane-catalogs` registers
// ninety lanes at module scope, and this file's words are all in `s4-ar-studios`. Every page mounting
// the studio carried every lane's English copy otherwise. `@/ui/lane-catalogs/s4-ar-studios` is the
// one-lane module, the shape InterleavingStudio and s57-hud-keys already use.
import '@/ui/lane-catalogs/s4-ar-studios'
import { useAppTranslator } from '@/lib/use-app-translator'
import { analyze, type Analysis } from './analyze'
import { EXAMPLE_COURSE } from './example-course'
import {
  COURSE_PATH_STORAGE_KEY,
  MASTERY_LEVELS,
  defaultPrefs,
  readPrefs,
  writePrefs,
  type MasteryLevelId,
  type PathPrefs,
} from './state'

const UNMET_SHOWN = 5
const WEEKDAY_INDEXES = [0, 1, 2, 3, 4, 5, 6]

function localDateKey(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

type Translate = ReturnType<typeof useAppTranslator>['t']

/** One `t('...')` per stage: a label chosen through a map is invisible to the surface subset scan. */
function stageLabel(t: Translate, stage: LessonFrontier['stage']): string {
  if (stage === 'completed') return t('s4m.coursepath.stage.done')
  if (stage === 'in-progress') return t('s4m.coursepath.stage.inProgress')
  if (stage === 'ready') return t('s4m.coursepath.stage.ready')
  return t('s4m.coursepath.stage.betterLater')
}

/** The same, for the mastery levels: the id stays canonical, the label is translated at paint. */
function levelLabel(t: Translate, id: MasteryLevelId): string {
  if (id === 'new') return t('s4m.coursepath.level.new')
  if (id === 'learning') return t('s4m.coursepath.level.learning')
  return t('s4m.coursepath.level.solid')
}

/** The "start with" skills that a lesson the learner has left can actually raise. */
function fixableRoots(f: LessonFrontier): string[] {
  return f.fixFirst.filter((s) => !f.untrainableBlockers.includes(s))
}

export function ParseIssues({ errors }: { errors: Issue[] }) {
  const { t } = useAppTranslator()
  return (
    <Callout tone="danger" title={t('s4m.coursepath.parse.title')}>
      <ul className="list-disc ps-5" data-testid="course-issues">
        {errors.slice(0, 8).map((e, i) => (
          <li key={i}>
            {e.path ? `${e.path}: ` : ''}
            {e.message}
            {e.hint ? ` ${e.hint}` : ''}
          </li>
        ))}
      </ul>
      {errors.length > 8 && <p>{t('s4m.coursepath.parse.more', { count: errors.length - 8 })}</p>}
    </Callout>
  )
}

export function LevelsNote() {
  const { t } = useAppTranslator()
  return (
    <p className="mt-2 text-xs opacity-80" data-testid="levels-note">
      {t('s4m.coursepath.levelsNote')}
    </p>
  )
}

export function UnlockerList({ unlockers }: { unlockers: Unlocker[] }) {
  const { t } = useAppTranslator()
  return (
    <ol className="list-decimal space-y-1 ps-5 text-sm" data-testid="unlockers">
      {unlockers.map((u) => (
        <li key={u.skill}>
          {u.minutesToTrain > 0
            ? t('s4m.coursepath.unlocker.train', {
                name: u.name,
                count: u.downstreamLessons,
                minutes: u.minutesToTrain,
              })
            : t('s4m.coursepath.unlocker.noLesson', {
                name: u.name,
                count: u.downstreamLessons,
              })}
        </li>
      ))}
    </ol>
  )
}

export function LessonList({
  analysis,
  onStatus,
}: {
  analysis: Analysis
  onStatus: (slug: string, done: boolean) => void
}) {
  const { t } = useAppTranslator()
  const stages = new Map(analysis.frontier.lessons.map((l) => [l.slug, l]))
  const skillName = new Map(analysis.model.skills.map((s) => [s.slug, s.name]))
  const names = (slugs: string[]) => slugs.map((s) => skillName.get(s) ?? s).join(', ')
  return (
    <div className="space-y-4" data-testid="lesson-list">
      {analysis.course.modules.map((mod) => (
        <section key={mod.slug} aria-label={mod.title}>
          <h3 className="mb-2 text-sm font-semibold">{mod.title}</h3>
          <ul className="space-y-2">
            {mod.lessons.map((l) => {
              const f = stages.get(l.slug)
              if (!f) return null
              return (
                <li
                  key={l.slug}
                  className="rounded-lg border p-2 text-sm"
                  data-testid={`lesson-${l.slug}`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="flex items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
                      <input
                        type="checkbox"
                        checked={f.stage === 'completed'}
                        onChange={(e) => onStatus(l.slug, e.target.checked)}
                      />
                      <span className="font-medium">{l.title}</span>
                    </label>
                    <Badge>{stageLabel(t, f.stage)}</Badge>
                    <span className="text-xs opacity-70">
                      {t('s4m.coursepath.minutes', { minutes: f.minutes })}
                    </span>
                  </div>
                  {f.stage === 'soft-locked' && (
                    <p className="mt-1 text-xs opacity-80" data-testid={`why-${l.slug}`}>
                      {t('s4m.coursepath.lesson.needs', { skills: names(f.blockedBy) })}
                      {fixableRoots(f).length > 0 &&
                      !fixableRoots(f).every((s) => f.blockedBy.includes(s))
                        ? t('s4m.coursepath.lesson.startWith', { skills: names(fixableRoots(f)) })
                        : ''}
                      {f.untrainableBlockers.length > 0
                        ? t('s4m.coursepath.lesson.untrainable', {
                            skills: names(f.untrainableBlockers),
                          })
                        : ''}
                      {t('s4m.coursepath.lesson.stillOpen')}
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}

export function PlanView({
  plan,
  note,
  lessonTitles = {},
  skillNames = {},
}: {
  plan: PlanResult | null
  note: string | null
  /** Optional slug to display name maps; slugs are shown when missing. */
  lessonTitles?: Record<string, string>
  skillNames?: Record<string, string>
}) {
  const { t } = useAppTranslator()
  const lt = (slug: string) => lessonTitles[slug] ?? slug
  const sn = (slug: string) => skillNames[slug] ?? slug
  if (!plan) return <EmptyState title={t('s4m.coursepath.plan.empty')}>{note ?? ''}</EmptyState>
  const day = (iso: string) =>
    formatMoment(`${iso}T00:00:00Z`, currentAppLocale(), 'date', {
      format: {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
        year: undefined,
      },
    }) ?? ''
  return (
    <div className="space-y-3" data-testid="plan">
      {plan.status === 'fits' && (
        <Callout tone="success" title={t('s4m.coursepath.plan.fits.title')}>
          {t('s4m.coursepath.plan.fits.body', {
            minutes: plan.totalRemainingMinutes,
            days: plan.days.filter((d) => d.entries.length).length,
            reviews: plan.reviewsScheduled,
          })}
        </Callout>
      )}
      {plan.status === 'fits-without-reviews' && (
        <Callout tone="warning" title={t('s4m.coursepath.plan.noReviews.title')}>
          <span data-testid="plan-no-reviews">{t('s4m.coursepath.plan.noReviews.body')}</span>
        </Callout>
      )}
      {plan.status === 'does-not-fit' && (
        <Callout tone="warning" title={t('s4m.coursepath.plan.noFit.title')}>
          <span data-testid="plan-shortfall">
            {t('s4m.coursepath.plan.noFit.body', { minutes: plan.shortfallMinutes })}
          </span>
        </Callout>
      )}
      {!plan.prerequisiteSafe && (
        <Callout tone="warning" title={t('s4m.coursepath.plan.unmet.title')}>
          <ul className="list-disc ps-5" data-testid="plan-unmet">
            {plan.unmetPrerequisites.slice(0, UNMET_SHOWN).map((u, i) => (
              <li key={i}>
                {t('s4m.coursepath.plan.unmet.item', {
                  lesson: lt(u.lesson),
                  prerequisite: sn(u.prerequisite),
                })}
              </li>
            ))}
            {plan.unmetPrerequisites.length > UNMET_SHOWN && (
              <li data-testid="plan-unmet-more">
                {t('s4m.coursepath.plan.unmet.more', {
                  count: plan.unmetPrerequisites.length - UNMET_SHOWN,
                })}
              </li>
            )}
            {plan.outOfOrder.map((o) => (
              <li key={o.lesson}>
                {t('s4m.coursepath.plan.unmet.order', { lesson: lt(o.lesson) })}
              </li>
            ))}
          </ul>
        </Callout>
      )}
      {plan.status === 'fits' &&
        (plan.reviewsOverdueUnscheduled > 0 || plan.reviewsAfterLastStudyDay > 0) && (
          <p className="text-xs opacity-80" data-testid="plan-review-counts">
            {t('s4m.coursepath.plan.reviewCounts', {
              overdue: plan.reviewsOverdueUnscheduled,
              after: plan.reviewsAfterLastStudyDay,
            })}
          </p>
        )}
      {plan.defaultEstimate.length > 0 && (
        <p className="text-xs opacity-80" data-testid="plan-defaults">
          {t('s4m.coursepath.plan.defaults', { count: plan.defaultEstimate.length })}
        </p>
      )}
      <ol className="space-y-2">
        {plan.days
          .filter((d) => d.entries.length)
          .map((d) => (
            <li key={d.date} className="rounded-lg border p-2 text-sm" data-testid="plan-day">
              <div className="flex justify-between font-medium">
                <span>{day(d.date)}</span>
                <span className="opacity-70">{`${d.minutes} min`}</span>
              </div>
              <ul className="mt-1 space-y-0.5">
                {d.entries.map((e, i) => (
                  <li key={i}>
                    {e.kind === 'review' ? t('s4m.coursepath.plan.reviewPrefix') : ''}
                    {e.title}
                    <span className="opacity-70">
                      {t('s4m.coursepath.plan.entryMeta', { minutes: e.minutes })}
                      {e.continues ? t('s4m.coursepath.plan.continues') : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
      </ol>
      {plan.unfinished.length > 0 && (
        <p className="text-xs" data-testid="plan-unfinished">
          {t('s4m.coursepath.plan.unfinished', {
            lessons: plan.unfinished
              .map(
                (u) =>
                  `${lt(u.lesson)} (${t('s4m.coursepath.minutes', { minutes: u.minutesLeft })})`,
              )
              .join(', '),
          })}
        </p>
      )}
    </div>
  )
}

export function LintList({ findings }: { findings: LintFinding[] }) {
  const { t } = useAppTranslator()
  if (!findings.length) return <p className="text-sm">{t('s4m.coursepath.lint.none')}</p>
  return (
    <ul className="space-y-2 text-sm" data-testid="lint-list">
      {findings.map((f, i) => (
        <li key={i} className="rounded-lg border p-2">
          <div className="flex items-center gap-2">
            <Badge>{f.severity}</Badge>
            <span>{f.message}</span>
          </div>
          <p className="mt-1 text-xs opacity-80">{f.hint}</p>
        </li>
      ))}
    </ul>
  )
}

export function CoursePathStudio() {
  const { t } = useAppTranslator()
  const [prefs, setPrefs] = useState<PathPrefs>(defaultPrefs)
  const [loaded, setLoaded] = useState(false)
  const [unreadable, setUnreadable] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  // Two controls on this panel throw work away: Clear wipes the course, the levels and the done
  // lessons, and the example loader resets the levels and the done lessons under a new course.
  // Both ask first once there is something to lose.
  const [pending, setPending] = useState<null | 'clear' | 'example'>(null)
  const [today, setToday] = useState('')

  useEffect(() => {
    let raw: string | null = null
    try {
      raw = window.localStorage.getItem(COURSE_PATH_STORAGE_KEY)
    } catch {
      /* blocked storage: start empty */
    }
    const r = readPrefs(raw)
    setPrefs(r.prefs)
    setUnreadable(r.unreadable)
    setToday(localDateKey(new Date()))
    setLoaded(true)
  }, [])

  useEffect(() => {
    if (!loaded || unreadable) return
    try {
      window.localStorage.setItem(COURSE_PATH_STORAGE_KEY, writePrefs(prefs))
      setSaveFailed(false)
    } catch {
      setSaveFailed(true)
    }
  }, [prefs, loaded, unreadable])

  const result = useMemo(() => (today ? analyze(prefs, today) : null), [prefs, today])
  const update = (patch: Partial<PathPrefs>) => setPrefs((p) => ({ ...p, ...patch }))
  const analysis = result?.ok ? result.value : null
  // The frontier names a lesson by slug; the model is the whole course. A slug the model does not
  // carry has no title to print, so the copy that needs one is only rendered when the lesson is
  // found - the alternative was passing `undefined` into a message parameter.
  const nextLesson = analysis
    ? (analysis.model.lessons.find((l) => l.slug === analysis.frontier.next) ?? null)
    : null

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4">
      <PageHeader title={t('s4m.coursepath.title')} subtitle={t('s4m.coursepath.subtitle')} />

      {unreadable && (
        <Callout tone="warning" title={t('s4m.coursepath.unreadable.title')}>
          <p>{t('s4m.coursepath.unreadable.body')}</p>
          <Button
            variant="secondary"
            onClick={() => {
              try {
                const raw = window.localStorage.getItem(COURSE_PATH_STORAGE_KEY)
                if (raw !== null)
                  window.localStorage.setItem(`${COURSE_PATH_STORAGE_KEY}.backup`, raw)
                window.localStorage.removeItem(COURSE_PATH_STORAGE_KEY)
              } catch {
                /* ignore */
              }
              setUnreadable(false)
              setPrefs(defaultPrefs())
            }}
          >
            {t('s4m.coursepath.unreadable.reset')}
          </Button>
        </Callout>
      )}
      {saveFailed && <Callout tone="warning">{t('s4m.coursepath.saveFailed')}</Callout>}

      <Panel title={t('s4m.coursepath.course.panel')}>
        <TextArea
          label={t('s4m.coursepath.course.fileLabel')}
          rows={6}
          value={prefs.source}
          onChange={(e) => update({ source: e.target.value.slice(0, 1_000_000) })}
        />
        <div className="mt-2 flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              const losing =
                Object.keys(prefs.levels).length > 0 || Object.keys(prefs.status).length > 0
              if (losing) setPending('example')
              else
                update({
                  source: JSON.stringify(EXAMPLE_COURSE, null, 2),
                  levels: {},
                  status: {},
                })
            }}
          >
            {t('s4m.coursepath.course.loadExample')}
          </Button>
          {prefs.source && (
            <Button
              variant="danger"
              data-testid="course-path-clear"
              onClick={() => setPending('clear')}
            >
              {t('s4m.coursepath.course.clear')}
            </Button>
          )}
        </div>
        {pending && (
          <Callout
            tone="warning"
            title={
              pending === 'clear'
                ? t('s4m.coursepath.confirm.clear.title')
                : t('s4m.coursepath.confirm.example.title')
            }
          >
            <p className="mt-1" data-testid="course-path-confirm-body">
              {pending === 'clear'
                ? t('s4m.coursepath.confirm.clear.body')
                : t('s4m.coursepath.confirm.example.body')}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => setPending(null)}>
                {t('s4m.coursepath.confirm.keep')}
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  update(
                    pending === 'clear'
                      ? { source: '', levels: {}, status: {} }
                      : {
                          source: JSON.stringify(EXAMPLE_COURSE, null, 2),
                          levels: {},
                          status: {},
                        },
                  )
                  setPending(null)
                }}
              >
                {pending === 'clear'
                  ? t('s4m.coursepath.confirm.clear.do')
                  : t('s4m.coursepath.confirm.example.do')}
              </Button>
            </div>
          </Callout>
        )}
        <p className="mt-2 text-xs opacity-80">{t('s4m.coursepath.course.storageNote')}</p>
      </Panel>

      {result && !result.ok && prefs.source.trim() && <ParseIssues errors={result.errors} />}
      {!prefs.source.trim() && (
        <EmptyState title={t('s4m.coursepath.empty.title')}>
          {t('s4m.coursepath.empty.body')}
        </EmptyState>
      )}

      {analysis && (
        <>
          <Callout tone="accent" title={analysis.course.title}>
            <span data-testid="next-lesson">
              {nextLesson
                ? t('s4m.coursepath.next.lesson', { title: nextLesson.title })
                : t('s4m.coursepath.next.allDone')}
            </span>
            {t('s4m.coursepath.next.progress', {
              completed: analysis.frontier.completed,
              total: analysis.frontier.total,
            })}
          </Callout>

          <Panel title={t('s4m.coursepath.skills.panel')}>
            <div className="grid gap-3 sm:grid-cols-2">
              {analysis.model.skills.map((s) => (
                <SelectField
                  key={s.slug}
                  label={s.name}
                  value={prefs.levels[s.slug] ?? 'new'}
                  onChange={(e) =>
                    update({
                      levels: { ...prefs.levels, [s.slug]: e.target.value as MasteryLevelId },
                    })
                  }
                >
                  {MASTERY_LEVELS.map((l) => (
                    <option key={l.id} value={l.id}>
                      {levelLabel(t, l.id)}
                    </option>
                  ))}
                </SelectField>
              ))}
            </div>
            <LevelsNote />
          </Panel>

          {analysis.frontier.unlockers.length > 0 && (
            <Panel title={t('s4m.coursepath.unlockers.panel')}>
              <UnlockerList unlockers={analysis.frontier.unlockers} />
            </Panel>
          )}

          <Panel title={t('s4m.coursepath.lessons.panel')}>
            <LessonList
              analysis={analysis}
              onStatus={(slug, done) =>
                update({ status: { ...prefs.status, [slug]: done ? 'completed' : 'not_started' } })
              }
            />
          </Panel>

          <Panel title={t('s4m.coursepath.planPanel.title')}>
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField
                label={t('s4m.coursepath.planPanel.lastDay')}
                type="date"
                value={prefs.deadline}
                min={today}
                onChange={(e) => update({ deadline: e.target.value })}
              />
              <TextField
                label={t('s4m.coursepath.planPanel.minutesPerDay')}
                type="number"
                min={1}
                max={1440}
                value={String(prefs.minutesPerDay)}
                onChange={(e) =>
                  update({ minutesPerDay: e.target.value === '' ? 0 : Number(e.target.value) })
                }
              />
            </div>
            <fieldset className="mt-3">
              <legend className="text-sm">{t('s4m.coursepath.planPanel.daysOff')}</legend>
              <div className="mt-1 flex flex-wrap gap-3 text-sm">
                {WEEKDAY_INDEXES.map((d) => (
                  <label
                    key={d}
                    className="flex items-center gap-1 py-0.5 [@media(pointer:coarse)]:min-h-11"
                  >
                    <input
                      type="checkbox"
                      checked={prefs.restWeekdays.includes(d)}
                      onChange={(e) =>
                        update({
                          restWeekdays: e.target.checked
                            ? [...prefs.restWeekdays, d]
                            : prefs.restWeekdays.filter((x) => x !== d),
                        })
                      }
                    />
                    {t(`s4m.coursepath.weekday.${d}`)}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="mt-3">
              <PlanView
                plan={analysis.plan}
                note={
                  prefs.minutesPerDay < 1
                    ? t('s4m.coursepath.planPanel.minMinutes')
                    : analysis.planNote
                }
                lessonTitles={Object.fromEntries(
                  analysis.model.lessons.map((l) => [l.slug, l.title]),
                )}
                skillNames={Object.fromEntries(analysis.model.skills.map((k) => [k.slug, k.name]))}
              />
            </div>
          </Panel>

          <Panel title={t('s4m.coursepath.checks.panel')}>
            <LintList findings={analysis.lint} />
          </Panel>
        </>
      )}
    </div>
  )
}
