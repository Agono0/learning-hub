'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Button, Callout, EmptyState, PageHeader, Panel } from '@/ui'
import {
  compareSources,
  courseToText,
  loadCourse,
  mergeSources,
  reviewCourse,
  reviewMarkdown,
} from './analysis'
import { ActionHelpers } from './helpers'
import { DuplicateDismissals } from './DuplicateDismissals'
import { DanglingFixes } from './DanglingFixes'
import { EXAMPLE_COURSE } from './example-course'
import { ExportView, DiffList, MergeView, RefactorForm, SourceBox } from './ActionPanels'
import { PublishCheckPanel } from './PublishCheckPanel'
import {
  AlignmentTable,
  Disclaimer,
  FindingList,
  IgnoredRules,
  LevelBars,
  OutcomeTable,
  ParseIssues,
  StatsLine,
  SummaryBadges,
  TimeTable,
} from './panels'
import { applyDuplicateDismissals, dismissalFor } from '@learning-hub/core/curriculum/authoring'
import {
  AUTHORING_STORAGE_KEY,
  MAX_SOURCE_CHARS,
  defaultState,
  readState,
  writeState,
  type AuthoringState,
  type TabId,
} from './state'
import { useAppTranslator } from '@/lib/use-app-translator'
import './course-authoring-lane-catalogs'

const TAB_ITEMS: { key: TabId; label: string }[] = [
  { key: 'review', label: 'Review' },
  { key: 'alignment', label: 'Alignment' },
  { key: 'refactor', label: 'Restructure' },
  { key: 'compare', label: 'Compare' },
  { key: 'export', label: 'Export' },
]

export function CourseAuthoringStudio() {
  const { t } = useAppTranslator()
  const [state, setState] = useState<AuthoringState>(defaultState)
  const [unreadable, setUnreadable] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const [ready, setReady] = useState(false)
  const [lastApplied, setLastApplied] = useState<string | null>(null)
  // Clear drops the pasted source on one click, and every panel on the page reads it, so it asks
  // first: the work behind Review, Alignment, Restructure and Export goes with it.
  const [confirmClear, setConfirmClear] = useState(false)
  const tabListRef = useRef<HTMLDivElement>(null)

  // Keep the selected tab visible in the one-row strip, the way the kit's Tabs does.
  useEffect(() => {
    document
      .getElementById(`authoring-tab-${state.tab}`)
      ?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }, [state.tab])

  useEffect(() => {
    try {
      const r = readState(window.localStorage.getItem(AUTHORING_STORAGE_KEY))
      setState(r.state)
      setUnreadable(r.unreadable)
    } catch {
      /* storage blocked: start empty */
    }
    setReady(true)
  }, [])
  useEffect(() => {
    if (!ready || unreadable) return
    try {
      setSaveFailed(!writeState(window.localStorage, state))
    } catch {
      setSaveFailed(true)
    }
  }, [state, ready, unreadable])

  const update = (patch: Partial<AuthoringState>) => setState((s) => ({ ...s, ...patch }))
  const loaded = useMemo(() => loadCourse(state.source), [state.source])
  const report = useMemo(
    () => (loaded.ok ? reviewCourse(loaded.course, state.ignored) : null),
    [loaded, state.ignored],
  )
  const course = loaded.ok ? loaded.course : null

  const duplicates = useMemo(
    () => applyDuplicateDismissals(report?.findings ?? [], state.dismissed),
    [report, state.dismissed],
  )

  const ignore = (id: string) =>
    update({ ignored: state.ignored.includes(id) ? state.ignored : [...state.ignored, id] })
  const restore = (id: string) => update({ ignored: state.ignored.filter((x) => x !== id) })

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4">
      <PageHeader
        title={t('a14.authoring.title')}
        subtitle={t('a14.authoring.subtitle')}
      />
      {unreadable && (
        <Callout tone="warning" title={t('a14.authoring.saved.readFailed')}>
          <p>{t('a14.authoring.saved.resetBody')}</p>
          <Button
            variant="secondary"
            onClick={() => {
              try {
                const raw = window.localStorage.getItem(AUTHORING_STORAGE_KEY)
                if (raw !== null)
                  window.localStorage.setItem(`${AUTHORING_STORAGE_KEY}.backup`, raw)
                window.localStorage.removeItem(AUTHORING_STORAGE_KEY)
              } catch {
                /* ignore */
              }
              setUnreadable(false)
              setState(defaultState())
            }}
          >
            {t('a14.authoring.saved.reset')}
          </Button>
        </Callout>
      )}
      {saveFailed && (
        <Callout tone="warning">
          {t('a14.authoring.saveFailed')}
        </Callout>
      )}

      <Panel title={t('a14.authoring.panel.course')}>
        <SourceBox
          label={t('a14.authoring.course.fileLabel')}
          value={state.source}
          onChange={(v) => update({ source: v.slice(0, MAX_SOURCE_CHARS) })}
        />
        <div className="mt-2 flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() => update({ source: courseToText(EXAMPLE_COURSE) })}
          >
            {t('a14.authoring.course.loadExample')}
          </Button>
          {state.source && (
            <Button
              variant="danger"
              data-testid="course-authoring-clear"
              onClick={() => setConfirmClear(true)}
            >
              {t('a14.authoring.course.clear')}
            </Button>
          )}
        </div>
        {confirmClear && (
          <Callout tone="warning" title={t('a14.authoring.course.clearTitle')}>
            <p className="mt-1" data-testid="course-authoring-clear-body">
              {t('a14.authoring.course.clearBody')}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => setConfirmClear(false)}>
                {t('a14.authoring.course.keepIt')}
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  update({ source: '' })
                  setConfirmClear(false)
                }}
              >
                {t('a14.authoring.course.clearSource')}
              </Button>
            </div>
          </Callout>
        )}
        <p className="mt-2 text-xs opacity-80">
          {t('a14.authoring.course.privacy')}
        </p>
        {lastApplied && (
          <p className="mt-2 text-xs" data-testid="last-applied" role="status">
            {`Applied: ${lastApplied}. The course text above was updated.`}
          </p>
        )}
      </Panel>

      {!loaded.ok && !loaded.empty && <ParseIssues errors={loaded.errors} />}
      {!loaded.ok && loaded.empty && (
        <EmptyState title={t('a14.authoring.empty.title')}>
          {t('a14.authoring.empty.body')}
        </EmptyState>
      )}

      {/* Wrapped, not scrolled. This reverses an earlier decision to keep one row and scroll: the
          strip hides its own scrollbar, so on a phone the tabs past the fold are invisible and
          nothing on screen says they exist. Two rows of height is cheaper than four destinations a
          person never discovers. */}
      <div
        ref={tabListRef}
        role="tablist"
        aria-label={t('a14.hand.authoringTools')}
        data-testid="authoring-tabs"
        className="flex flex-wrap gap-1 rounded-xl p-1"
        onKeyDown={(e) => {
          const i = TAB_ITEMS.findIndex((t) => t.key === state.tab)
          const next =
            e.key === 'ArrowRight'
              ? i + 1
              : e.key === 'ArrowLeft'
                ? i - 1
                : e.key === 'Home'
                  ? 0
                  : e.key === 'End'
                    ? TAB_ITEMS.length - 1
                    : null
          if (next === null) return
          e.preventDefault()
          const t = TAB_ITEMS[(next + TAB_ITEMS.length) % TAB_ITEMS.length]!
          update({ tab: t.key })
          document.getElementById(`authoring-tab-${t.key}`)?.focus()
        }}
      >
        {TAB_ITEMS.map((t) => (
          <button
            key={t.key}
            id={`authoring-tab-${t.key}`}
            type="button"
            role="tab"
            aria-selected={state.tab === t.key}
            tabIndex={state.tab === t.key ? 0 : -1}
            onClick={() => update({ tab: t.key })}
            className={`shrink-0 rounded-lg px-3 py-1.5 text-sm whitespace-nowrap [@media(pointer:coarse)]:min-h-11 ${state.tab === t.key ? 'bg-white dark:bg-(--hub-panel) font-semibold ring-1 ring-border-subtle' : 'opacity-80'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {state.tab === 'review' && (
        <Panel title={t('a14.authoring.panel.review')}>
          {report ? (
            <div className="space-y-3">
              <StatsLine report={report} />
              <SummaryBadges report={report} />
              <Disclaimer text={report.disclaimer} />
              <IgnoredRules ignored={state.ignored} onRestore={restore} />
              <DuplicateDismissals
                findings={duplicates.open}
                dismissedCount={duplicates.dismissedCount}
                onDismiss={(finding) =>
                  update({
                    dismissed: [
                      ...state.dismissed.filter(
                        (d) => !(d.ruleId === finding.ruleId && d.path === finding.path),
                      ),
                      dismissalFor(finding),
                    ],
                  })
                }
                onRestoreAll={() => update({ dismissed: [] })}
              />
              {course !== null && (
                <DanglingFixes
                  course={course}
                  onFixed={(fixed) =>
                    update({ source: courseToText(fixed as Parameters<typeof courseToText>[0]) })
                  }
                />
              )}
              <FindingList findings={duplicates.others} onIgnore={ignore} />
              <ActionHelpers
                text={course ? reviewMarkdown(course, state.ignored) : ''}
                filename={course ? `${course.slug}-review.md` : 'review.md'}
              />
              {course !== null && <PublishCheckPanel course={course} />}
            </div>
          ) : (
            <p className="text-sm opacity-80">{t('a14.authoring.review.empty')}</p>
          )}
        </Panel>
      )}

      {state.tab === 'alignment' && (
        <Panel title={t('a14.authoring.panel.objectives')}>
          {report ? (
            <div className="space-y-4">
              <p className="text-xs opacity-80">
                {t('a14.authoring.objectives.overlap')}
              </p>
              <AlignmentTable matrix={report.alignment} />
              <h3 className="text-sm font-semibold">{t('a14.authoring.objectives.outcomes')}</h3>
              <OutcomeTable matrix={report.alignment} />
              <h3 className="text-sm font-semibold">{t('a14.authoring.objectives.verbs')}</h3>
              <LevelBars matrix={report.alignment} />
              <h3 className="text-sm font-semibold">{t('a14.authoring.objectives.time')}</h3>
              <TimeTable report={report} />
            </div>
          ) : (
            <p className="text-sm opacity-80">{t('a14.authoring.common.loadFirst')}</p>
          )}
        </Panel>
      )}

      {state.tab === 'refactor' && (
        <Panel title={t('a14.authoring.panel.restructure')}>
          {course ? (
            <RefactorForm
              course={course}
              onApply={(next, label) => {
                update({ source: courseToText(next) })
                setLastApplied(label)
              }}
            />
          ) : (
            <p className="text-sm opacity-80">{t('a14.authoring.common.loadFirst')}</p>
          )}
        </Panel>
      )}

      {state.tab === 'compare' && <ComparePanel state={state} update={update} />}

      {state.tab === 'export' && (
        <Panel title={t('a14.authoring.panel.export')}>
          {course ? (
            <ExportView course={course} ready />
          ) : (
            <ExportView course={EXAMPLE_COURSE} ready={false} />
          )}
        </Panel>
      )}
    </div>
  )
}

function ComparePanel({
  state,
  update,
}: {
  state: AuthoringState
  update: (patch: Partial<AuthoringState>) => void
}) {
  const { t } = useAppTranslator()
  const [mode, setMode] = useState<'diff' | 'merge'>('diff')
  const diff = useMemo(
    () => (mode === 'diff' && state.theirs ? compareSources(state.source, state.theirs) : null),
    [mode, state.source, state.theirs],
  )
  const merged = useMemo(
    () =>
      mode === 'merge' && state.base && state.theirs
        ? mergeSources(state.base, state.source, state.theirs)
        : null,
    [mode, state.base, state.source, state.theirs],
  )
  return (
    <Panel title={t('a14.authoring.panel.compare')}>
      <div className="flex flex-wrap gap-2">
        <Button variant={mode === 'diff' ? 'primary' : 'secondary'} onClick={() => setMode('diff')}>
          {t('a14.authoring.compare.diff')}
        </Button>
        <Button
          variant={mode === 'merge' ? 'primary' : 'secondary'}
          onClick={() => setMode('merge')}
        >
          {t('a14.authoring.compare.merge')}
        </Button>
      </div>
      <div className="mt-3 space-y-2">
        {mode === 'merge' && (
          <SourceBox
            label={t('a14.authoring.compare.base')}
            value={state.base}
            onChange={(v) => update({ base: v.slice(0, MAX_SOURCE_CHARS) })}
            rows={4}
          />
        )}
        <SourceBox
          label={t('a14.authoring.compare.theirs')}
          value={state.theirs}
          onChange={(v) => update({ theirs: v.slice(0, MAX_SOURCE_CHARS) })}
          rows={4}
        />
        <p className="text-xs opacity-80">
          {t('a14.authoring.compare.note')}
        </p>
      </div>
      {diff &&
        (diff.ok ? <DiffList diff={diff.diff} /> : <Callout tone="warning">{diff.error}</Callout>)}
      {merged &&
        (merged.ok ? (
          <MergeView
            key={`${state.base.length}-${state.theirs.length}-${state.source.length}`}
            result={merged.result}
            onUse={(text) => update({ source: text })}
          />
        ) : (
          <Callout tone="warning">{merged.error}</Callout>
        ))}
    </Panel>
  )
}
