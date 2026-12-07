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
        title="Course authoring"
        subtitle="Review a course file, restructure it safely, and merge two versions."
      />
      {unreadable && (
        <Callout tone="warning" title="Saved authoring data could not be read">
          <p>Your changes will not be saved until you reset.</p>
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
            Reset saved data
          </Button>
        </Callout>
      )}
      {saveFailed && (
        <Callout tone="warning">
          Could not save in this browser. The page still works until you leave it.
        </Callout>
      )}

      <Panel title="Course">
        <SourceBox
          label="Course file (JSON, YAML or Markdown)"
          value={state.source}
          onChange={(v) => update({ source: v.slice(0, MAX_SOURCE_CHARS) })}
        />
        <div className="mt-2 flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() => update({ source: courseToText(EXAMPLE_COURSE) })}
          >
            Load example course
          </Button>
          {state.source && (
            <Button
              variant="danger"
              data-testid="course-authoring-clear"
              onClick={() => setConfirmClear(true)}
            >
              Clear
            </Button>
          )}
        </div>
        {confirmClear && (
          <Callout tone="warning" title="Clear the course source?">
            <p className="mt-1" data-testid="course-authoring-clear-body">
              This removes the pasted course from this browser. Review, alignment, restructure and
              export all read it, so what they showed goes with it. It cannot be undone.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => setConfirmClear(false)}>
                Keep it
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  update({ source: '' })
                  setConfirmClear(false)
                }}
              >
                Clear the source
              </Button>
            </div>
          </Callout>
        )}
        <p className="mt-2 text-xs opacity-80">
          Everything stays in this browser. Nothing is uploaded or published from this page.
        </p>
        {lastApplied && (
          <p className="mt-2 text-xs" data-testid="last-applied" role="status">
            {`Applied: ${lastApplied}. The course text above was updated.`}
          </p>
        )}
      </Panel>

      {!loaded.ok && !loaded.empty && <ParseIssues errors={loaded.errors} />}
      {!loaded.ok && loaded.empty && (
        <EmptyState title="No course yet">
          Paste a course file above, or load the example, to see checks and restructure options.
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
        <Panel title="Review">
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
            <p className="text-sm opacity-80">Load a valid course to see the review.</p>
          )}
        </Panel>
      )}

      {state.tab === 'alignment' && (
        <Panel title="Objectives and exercises">
          {report ? (
            <div className="space-y-4">
              <p className="text-xs opacity-80">
                Overlap is shared words between an objective and an exercise, or a shared skill. It
                is not a judgment of fit.
              </p>
              <AlignmentTable matrix={report.alignment} />
              <h3 className="text-sm font-semibold">Course outcomes</h3>
              <OutcomeTable matrix={report.alignment} />
              <h3 className="text-sm font-semibold">Objective verbs by Bloom level</h3>
              <LevelBars matrix={report.alignment} />
              <h3 className="text-sm font-semibold">Time</h3>
              <TimeTable report={report} />
            </div>
          ) : (
            <p className="text-sm opacity-80">Load a valid course first.</p>
          )}
        </Panel>
      )}

      {state.tab === 'refactor' && (
        <Panel title="Restructure">
          {course ? (
            <RefactorForm
              course={course}
              onApply={(next, label) => {
                update({ source: courseToText(next) })
                setLastApplied(label)
              }}
            />
          ) : (
            <p className="text-sm opacity-80">Load a valid course first.</p>
          )}
        </Panel>
      )}

      {state.tab === 'compare' && <ComparePanel state={state} update={update} />}

      {state.tab === 'export' && (
        <Panel title="Export a packet">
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
    <Panel title="Compare and merge">
      <div className="flex flex-wrap gap-2">
        <Button variant={mode === 'diff' ? 'primary' : 'secondary'} onClick={() => setMode('diff')}>
          Compare two versions
        </Button>
        <Button
          variant={mode === 'merge' ? 'primary' : 'secondary'}
          onClick={() => setMode('merge')}
        >
          Merge with a base
        </Button>
      </div>
      <div className="mt-3 space-y-2">
        {mode === 'merge' && (
          <SourceBox
            label="Base version (the copy you both started from)"
            value={state.base}
            onChange={(v) => update({ base: v.slice(0, MAX_SOURCE_CHARS) })}
            rows={4}
          />
        )}
        <SourceBox
          label="The other version"
          value={state.theirs}
          onChange={(v) => update({ theirs: v.slice(0, MAX_SOURCE_CHARS) })}
          rows={4}
        />
        <p className="text-xs opacity-80">
          Your course above is the version called &quot;yours&quot;. Matching uses slugs and
          exercise ids. Exercises without ids are matched by wording, which can pair the wrong ones.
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
