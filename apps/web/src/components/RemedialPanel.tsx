'use client'

/**
 * Remedial-pause panel for /curriculum — wires the previously-orphaned
 * `/api/curriculum/graph/remedial` endpoint: checks a concept's prerequisite
 * chain against REAL skill mastery and returns the honest verdict (blocked
 * with the blocking concept, or clear to proceed).
 */
import { useQuery } from '@tanstack/react-query'
import { ShieldAlert, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { RemedialCheckResult } from '@learning-hub/core/knowledge-graph'
import { apiGet } from '@/lib/transport'
import { cx } from '@/ui/cx'
import {
  formatMastery,
  prereqCoverage,
  prereqLine,
  verdictSentence,
  type PrereqRow,
} from '@/lib/remedial-verdict'
import {
  activeOverride,
  addOverride,
  clearOverride,
  overrideRemainingText,
  parseOverrides,
  serializeOverrides,
  OVERRIDE_STORAGE_KEY,
  type OverrideMap,
} from '@/lib/remedial-override'
import { useAnnounce } from '@/ui/LiveAnnouncer'

export interface RemedialPanelProps {
  /** Skill/concept titles offered as quick checks (from the curriculum list) */
  concepts?: { id: number; title: string }[]
  className?: string
}

interface RemedialResponse {
  ok: boolean
  /** Null for the two honest "cannot judge yet" answers, which come with a message instead. */
  result: RemedialCheckResult | null
  prereqs?: PrereqRow[]
  coverage?: { withData: number; total: number }
  message?: string
}

/**
 * Pick a concept, get the verdict. The server resolves mastery from real
 * skill rows matched by name — this panel adds no fabricated mastery data.
 */
export function RemedialPanel({ concepts = [], className }: RemedialPanelProps) {
  const [conceptId, setConceptId] = useState('')

  const q = useQuery({
    queryKey: ['curriculum-remedial', conceptId],
    enabled: conceptId.length > 0,
    queryFn: () =>
      apiGet<RemedialResponse>(
        `/api/curriculum/graph/remedial?conceptId=${encodeURIComponent(conceptId)}`,
      ),
  })

  // "Continue anyway" is local and per browser: read it after mount, never during render.
  const [overrides, setOverrides] = useState<OverrideMap>({})
  const announce = useAnnounce()
  useEffect(() => {
    try {
      setOverrides(parseOverrides(window.localStorage.getItem(OVERRIDE_STORAGE_KEY), Date.now()))
    } catch {
      setOverrides({})
    }
  }, [])

  const now = Date.now()
  const override = conceptId === '' ? null : activeOverride(overrides, conceptId, now)

  const remember = (next: OverrideMap): void => {
    setOverrides(next)
    try {
      window.localStorage.setItem(OVERRIDE_STORAGE_KEY, serializeOverrides(next))
    } catch {
      /* a blocked storage quota must never break the check itself */
    }
  }

  /** Record the choice with what the check said at the time, so a review can see it later. */
  const handleContinueAnyway = (): void => {
    const weakest = (q.data?.prereqs ?? []).reduce<PrereqRow | null>((worst, prereq) => {
      if (prereq.masteryPct === null) return worst ?? prereq
      if (worst === null) return prereq
      return prereq.masteryPct < (worst.masteryPct ?? 1) ? prereq : worst
    }, null)
    remember(
      addOverride(overrides, {
        concept: conceptId,
        prereq: weakest?.name ?? null,
        masteryPct: weakest?.masteryPct ?? null,
        now: Date.now(),
      }),
    )
    announce('Continuing anyway. The pause is hidden for this concept for 24 hours.')
  }

  return (
    <div className={cx('panel space-y-3', className)} data-testid="remedial-panel">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-neutral-800 dark:text-neutral-100">
        <ShieldCheck className="h-4 w-4 text-ac-text" />
        Prerequisite check
      </h3>
      <p className="text-xs text-tertiary dark:text-faint">
        The knowledge graph can pause a concept whose prerequisites are still weak — better 3 days
        on a foundation than 3 weeks re-learning a collapsed floor.
      </p>
      {concepts.length > 0 ? (
        <select
          value={conceptId}
          onChange={(e) => setConceptId(e.target.value)}
          aria-label="Concept to check"
          className="w-full rounded-lg border border-neutral-300 bg-transparent px-2 py-2 text-sm dark:border-(--hub-border)"
        >
          <option value="">Choose a concept…</option>
          {concepts.map((c) => (
            <option key={c.id} value={c.title}>
              {c.title}
            </option>
          ))}
        </select>
      ) : (
        <p className="text-xs text-tertiary dark:text-faint">
          Import a curriculum to enable prerequisite checks — the graph builds from course units.
        </p>
      )}

      {q.isLoading && conceptId && (
        <div className="h-12 animate-pulse rounded-lg bg-neutral-200 dark:bg-neutral-800" />
      )}
      {q.isError && (
        <div className="flex items-center gap-2">
          <p className="text-xs text-danger-text dark:text-danger-text">Check failed.</p>
          <button
            type="button"
            onClick={() => void q.refetch()}
            className="rounded-lg border border-neutral-300 px-2 py-1 text-xs dark:border-(--hub-border)"
          >
            Retry
          </button>
        </div>
      )}
      {/* The route's own answer when it cannot judge yet: never an empty card. */}
      <div role="status" aria-live="polite" className="space-y-2">
        {q.data && !q.data.result && q.data.message && (
          <p className="text-xs text-secondary dark:text-secondary">{q.data.message}</p>
        )}
        {q.data?.prereqs && q.data.prereqs.length > 0 && (
          <ul className="space-y-1 text-xs text-secondary dark:text-secondary">
            {q.data.prereqs.map((prereq) => (
              <li key={prereq.name} className="flex items-center justify-between gap-2">
                <span className="truncate">{prereq.name}</span>
                <span className="font-mono text-tertiary">{prereqLine(prereq)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {q.data?.result && (!q.data.result.blocked || !override) && (
        <div
          className={cx(
            'flex items-start gap-2.5 rounded-xl border p-3 text-xs',
            q.data.result.blocked
              ? 'border-amber-500/30 bg-amber-500/5 text-status-warning-text dark:text-status-warning-text'
              : 'border-emerald-500/30 bg-emerald-500/5 text-status-success-text dark:text-status-success-text',
          )}
        >
          {q.data.result.blocked ? (
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <div>
            <strong>
              {verdictSentence({
                blocked: q.data.result.blocked,
                coverage: prereqCoverage(q.data.prereqs ?? []),
              })}
            </strong>
            {q.data.result.reason && <p className="mt-1 leading-relaxed">{q.data.result.reason}</p>}
            {q.data.result.blocked && (
              <button
                type="button"
                onClick={handleContinueAnyway}
                className="mt-2 rounded-lg border border-neutral-300 px-3 py-2 text-xs font-medium text-secondary dark:border-(--hub-border)"
              >
                Continue anyway
              </button>
            )}
          </div>
        </div>
      )}

      {/* A pause is advice, never a lock: the learner's choice is kept for 24 hours. */}
      {override && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-300 p-3 text-xs dark:border-(--hub-border)">
          <span className="text-secondary dark:text-secondary">
            You chose to continue anyway.{' '}
            {override.prereq
              ? `Weak prerequisite: ${override.prereq} (${formatMastery(override.masteryPct)}). `
              : ''}
            {overrideRemainingText(override.until, now)}
          </span>
          <button
            type="button"
            onClick={() => remember(clearOverride(overrides, conceptId))}
            className="rounded-lg border border-neutral-300 px-2 py-1 text-xs dark:border-(--hub-border)"
          >
            Undo
          </button>
        </div>
      )}
    </div>
  )
}
