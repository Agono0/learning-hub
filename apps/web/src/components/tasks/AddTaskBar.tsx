'use client'

/**
 * AddTaskBar (S3-20) — the SP-parity quick capture input.
 *
 * One input, one grammar: the core short-syntax parser (S3-09) turns
 * `Buy milk #errands +home 10m @tom p1 !2026-12-01 @every 3d` into
 * structured fields. Live token suggestions come from `suggestAt` (tags,
 * projects, due/deadline words, priorities, repeat cadences, estimates);
 * unknown tag/project names are CREATED on submit (SP behavior), so
 * capture never blocks on setup. Parsed fields render as preview chips +
 * warnings — the user always sees what the input meant before it lands.
 */
import './tasks-lane-catalogs'
import React, { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Plus } from 'lucide-react'
import {
  describePasteResult,
  isMarkdownPaste,
  parseMarkdownPaste,
} from '@learning-hub/core/tasks/markdown'
import {
  findNaturalPhrases,
  stripPhrase,
  type NaturalMatch,
} from '@learning-hub/core/tasks/natural-dates'
import {
  parseShortSyntax,
  suggestAt,
  type ShortSyntaxSuggestion,
  type ShortSyntaxTokenKind,
} from '@learning-hub/core/tasks/short-syntax'
import { formatTrackedDuration } from '@learning-hub/core/i18n/format-dates'
import { apiSend } from '@/lib/transport'
import { Badge, Button, TextField } from '@/ui'
import { TaskTemplatePicker } from './TaskTemplatePicker'
import { useTasksText } from './use-tasks-text'
export interface TagRow {
  id: number
  name: string
  color: string | null
}
export interface ProjectRow {
  id: number
  title: string
  color: string | null
}

/** Reply of POST /api/tasks/paste. */
interface PastedTasksResponse {
  created: Array<{ id: number; subtaskIds: number[] }>
  total: number
  withSubtasks: number
  skippedNoTitle: number
}

interface CreateTaskBody {
  title: string
  tagIds: number[]
  projectId: number | null
  estimateMs: number | null
  due: string | null
  deadline: string | null
  priority: 'none' | 'low' | 'medium' | 'high'
  repeatCfgId: number | null
}

/** Due/deadline words the grammar understands (autocomplete + hint chip). */
const DATE_WORDS = ['today', 'tom', '+1', '+3', '+7'] as const
/** Repeat cadence args for `@every`. */
const REPEAT_ARGS = ['d', 'w', 'm', 'y', '2w', '3d'] as const
/** Priority tokens (p1 = high on SP's ladder). */
const PRIORITY_ARGS = ['p1', 'p2', 'p3'] as const

interface AddTaskBarProps {
  /** ISO day for date resolution (`today`/`tom`); null until the client clock effect ran (SSR-safe). */
  todayIso: string | null
  tags: TagRow[]
  projects: ProjectRow[]
  /** Called after a task was created — the page invalidates its queries. */
  onCreated: () => void
}

/** Suggestion options for one token kind, filtered by the typed query. */
function optionsFor(
  kind: ShortSyntaxTokenKind,
  query: string,
  tags: TagRow[],
  projects: ProjectRow[],
): string[] {
  const q = query.toLowerCase()
  switch (kind) {
    case 'due':
    case 'deadline':
      return DATE_WORDS.filter((w) => w.startsWith(q))
    case 'tag':
      return tags.filter((t) => t.name.toLowerCase().includes(q)).map((t) => t.name)
    case 'project':
      return projects.filter((p) => p.title.toLowerCase().includes(q)).map((p) => p.title)
    case 'repeat':
      return REPEAT_ARGS.filter((a) => a.startsWith(q))
    case 'priority':
      return PRIORITY_ARGS.filter((a) => a.startsWith(q))
    default:
      return []
  }
}

export function AddTaskBar({ todayIso, tags, projects, onCreated }: AddTaskBarProps) {
  const { t, locale, numerals } = useTasksText()
  const [input, setInput] = useState('')
  const [caret, setCaret] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  // A date or repeat phrase the user accepted from the suggestions (PLN-102): used when the line
  // carries no `@` date of its own. Phrases are only ever offered, never applied silently.
  const [accepted, setAccepted] = useState<NaturalMatch | null>(null)
  const [keepDone, setKeepDone] = useState(false)

  const suggestion: ShortSyntaxSuggestion | null = todayIso ? suggestAt(input, caret) : null
  const suggestionOptions = useMemo(
    () =>
      suggestion && todayIso ? optionsFor(suggestion.kind, suggestion.query, tags, projects) : [],
    [suggestion, todayIso, tags, projects],
  )

  const parsed = useMemo(
    () =>
      todayIso && input.trim().length > 0
        ? parseShortSyntax(input, `${todayIso}T12:00:00.000Z`)
        : null,
    [input, todayIso],
  )

  useEffect(() => {
    setError(null)
  }, [input])

  // Plain-language dates in the title ("tomorrow", "next friday", "غدا", "كل جمعة"). Only repeats the
  // task model can store (every day, week, month, year, or every N of them) are offered.
  const phrases = useMemo(
    () =>
      todayIso && input.trim().length > 0 && !accepted
        ? findNaturalPhrases(input, `${todayIso}T12:00:00.000Z`).filter(
            (m) =>
              m.kind === 'date' ||
              (m.repeat !== null && m.repeat.weekday === null && !m.repeat.weekdaysOnly),
          )
        : [],
    [input, todayIso, accepted],
  )

  function acceptPhrase(m: NaturalMatch): void {
    setInput(stripPhrase(input, m))
    setAccepted(m)
  }

  /** Apply a suggestion: replace the trailing token text with the chosen option. */
  function applySuggestion(option: string): void {
    if (!suggestion) return
    const before = input.slice(0, caret)
    const after = input.slice(caret)
    const replaced = before.replace(
      /(?:^|\s)(\S+)$/,
      (m) => `${m.slice(0, m.length - m.trimEnd().length)}${suggestion.trigger}${option} `,
    )
    setInput(`${replaced}${after}`)
  }

  async function ensureTag(name: string): Promise<number> {
    const existing = tags.find((tg) => tg.name === name)
    if (existing) return existing.id
    const { tag } = await apiSend<{ tag: TagRow }>('/api/tasks-tags', 'POST', { name })
    return tag.id
  }

  async function ensureProject(title: string): Promise<number | null> {
    const existing = projects.find((p) => p.title === title)
    if (existing) return existing.id
    const { project } = await apiSend<{ project: ProjectRow }>('/api/tasks-projects', 'POST', {
      title,
    })
    return project.id
  }

  async function ensureRepeat(
    repeat: { cycle: 'd' | 'w' | 'm' | 'y'; interval: number } | null,
  ): Promise<number | null> {
    if (!repeat || !todayIso) return null
    const { repeatCfg } = await apiSend<{ repeatCfg: { id: number } }>(
      '/api/tasks-repeat-cfgs',
      'POST',
      {
        cycle: repeat.cycle,
        interval: repeat.interval,
        startDate: todayIso,
        skipDates: [],
        reAnchor: 'completion',
      },
    )
    return repeatCfg.id
  }

  async function submit(): Promise<void> {
    if (!parsed || !todayIso || parsed.title.trim().length === 0 || busy) return
    setBusy(true)
    setError(null)
    try {
      const tagIds: number[] = []
      for (const name of parsed.tags) tagIds.push(await ensureTag(name))
      const projectId = parsed.project ? await ensureProject(parsed.project) : null
      const repeatCfgId = await ensureRepeat(
        parsed.repeat ??
          (accepted?.kind === 'repeat' && accepted.repeat
            ? { cycle: accepted.repeat.cycle, interval: accepted.repeat.interval }
            : null),
      )
      const body: CreateTaskBody = {
        title: parsed.title.trim(),
        tagIds,
        projectId,
        estimateMs: parsed.estimateMs,
        due: parsed.due?.day ?? accepted?.day ?? null,
        deadline: parsed.deadline?.day ?? null,
        priority: parsed.priority ?? 'none',
        repeatCfgId,
      }
      await apiSend('/api/tasks', 'POST', body)
      setInput('')
      setAccepted(null)
      onCreated()
    } catch (e) {
      setError(t('taskspanels.addbar-error'))
    } finally {
      setBusy(false)
    }
  }

  /**
   * Markdown paste (S3-36, MDQ-002): a pasted list becomes tasks through ONE bulk request that
   * creates parents first and nests subtasks under the new parent id, in one transaction. The
   * short syntax pipeline runs per line on the server (`#tag +project @due p1` behave as typed),
   * tags and projects are looked up once per name, and a failure rolls everything back so the
   * pasted text stays and a retry never doubles tasks. Checked lines make open tasks unless the
   * "keep as done" box is on (a paste never silently checks work off).
   */
  async function pasteTasks(text: string): Promise<void> {
    if (!todayIso || busy) return
    const parsedPaste = parseMarkdownPaste(text)
    if (parsedPaste.drafts.length === 0) return
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const result = await apiSend<PastedTasksResponse>('/api/tasks/paste', 'POST', {
        drafts: parsedPaste.drafts,
        keepDone,
        today: todayIso.slice(0, 10),
      })
      setInput('')
      setNotice(
        describePasteResult({
          total: result.total,
          withSubtasks: result.withSubtasks,
          candidateLines: parsedPaste.candidateLines,
          truncated: parsedPaste.truncated,
          checkedLines: parsedPaste.checkedLines,
          keepDone,
          unclosedFence: parsedPaste.unclosedFence,
          skippedNoTitle: result.skippedNoTitle,
        }),
      )
      onCreated()
    } catch (e) {
      // The whole paste rolled back, so nothing was made and the text is still in the box.
      setError(t('taskspanels.addbar-paste-failed'))
    } finally {
      setBusy(false)
    }
  }

  const kindLabel: Record<ShortSyntaxTokenKind, string> = {
    text: t('taskspanels.kind-text'),
    due: t('taskspanels.kind-due'),
    tag: t('taskspanels.kind-tag'),
    project: t('taskspanels.kind-project'),
    estimate: t('taskspanels.kind-estimate'),
    priority: t('taskspanels.kind-priority'),
    deadline: t('taskspanels.kind-deadline'),
    repeat: t('taskspanels.kind-repeat'),
    quoted: t('taskspanels.kind-text'),
    unknown: t('taskspanels.kind-token'),
  }
  const priorityLabel = {
    low: t('taskspanels.priority-low'),
    medium: t('taskspanels.priority-medium'),
    high: t('taskspanels.priority-high'),
  } as const

  return (
    <div className="flex flex-col gap-2">
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <TextField
          label={t('taskspanels.addbar-label')}
          className="flex-1"
          value={input}
          onChange={(e) => {
            setInput(e.target.value)
            setCaret(e.target.selectionStart ?? e.target.value.length)
          }}
          onPaste={(e) => {
            const text = e.clipboardData?.getData('text/plain') ?? ''
            if (!isMarkdownPaste(text)) return
            e.preventDefault()
            void pasteTasks(text)
          }}
          onKeyUp={(e) => setCaret(e.currentTarget.selectionStart ?? input.length)}
          placeholder={t('taskspanels.addbar-placeholder')}
          hint={t('taskspanels.addbar-hint')}
          // The parse/paste failure belongs to this field: Field puts the message in
          // aria-describedby and marks the input invalid, so tabbing back re-announces it.
          error={error ?? undefined}
          disabled={busy}
        />
        <Button
          type="submit"
          className="min-h-[44px]"
          disabled={busy || !parsed || parsed.title.trim().length === 0}
        >
          <Plus className="size-4" aria-hidden />
          {t('taskspanels.addbar-add')}
        </Button>
      </form>

      <div className="flex flex-wrap gap-2">
        <TaskTemplatePicker onCreated={onCreated} />
      </div>

      {suggestion && suggestionOptions.length > 0 && (
        <div
          className="scroll-x -mx-1 flex gap-1.5 px-1"
          role="listbox"
          aria-label={t('taskspanels.addbar-suggestions', { kind: kindLabel[suggestion.kind] })}
        >
          {suggestionOptions.map((option) => (
            <Button
              key={option}
              variant="ghost"
              role="option"
              aria-selected={false}
              onClick={() => applySuggestion(option)}
              className="shrink-0 rounded-full border border-neutral-200 px-3 py-1.5 dark:border-(--hub-border)"
            >
              {option}
            </Button>
          ))}
        </div>
      )}

      {parsed && (
        <div className="flex flex-col gap-1 text-sm">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone="neutral">{parsed.title.trim() || '…'}</Badge>
            {parsed.project && <Badge tone="neutral">+{parsed.project}</Badge>}
            {parsed.tags.map((tg) => (
              <Badge key={tg} tone="neutral">
                <bdi dir="auto">#{tg}</bdi>
              </Badge>
            ))}
            {parsed.due && <Badge tone="neutral">@{parsed.due.day}</Badge>}
            {parsed.deadline && <Badge tone="neutral">!{parsed.deadline.day}</Badge>}
            {parsed.estimateMs !== null && (
              <Badge tone="neutral">
                {formatTrackedDuration(parsed.estimateMs, locale, numerals, 'narrow')}
              </Badge>
            )}
            {parsed.priority && parsed.priority !== 'none' && (
              <Badge tone="neutral">{priorityLabel[parsed.priority]}</Badge>
            )}
            {parsed.repeat && (
              <Badge tone="neutral">
                @every {parsed.repeat.interval === 1 ? '' : parsed.repeat.interval}
                {parsed.repeat.cycle}
              </Badge>
            )}
          </div>
          {parsed.warnings.map((w) => (
            <p key={w} className="flex items-center gap-1 text-status-warning-text">
              <AlertTriangle className="size-3.5 shrink-0" aria-hidden />
              {w}
            </p>
          ))}
        </div>
      )}

      {accepted && (
        <p className="flex items-center gap-2 text-sm">
          <Badge tone="neutral">
            {accepted.kind === 'repeat' ? t('taskspanels.kind-repeat') : t('taskspanels.kind-due')}
          </Badge>
          <bdi>{accepted.raw}</bdi> ({accepted.day})
          <button type="button" className="min-h-11 underline" onClick={() => setAccepted(null)}>
            {t('taskspanels.addbar-remove')}
          </button>
        </p>
      )}
      {phrases.length > 0 && (
        <div
          role="group"
          aria-label={t('taskspanels.addbar-dates-group')}
          className="flex flex-wrap gap-2 text-sm"
        >
          {phrases.map((m) => (
            <button
              key={`${m.start}-${m.end}`}
              type="button"
              className="min-h-11 rounded border px-2"
              onClick={() => acceptPhrase(m)}
            >
              {t(
                m.kind === 'repeat'
                  ? 'taskspanels.addbar-use-repeat'
                  : 'taskspanels.addbar-use-due',
                {
                  raw: m.raw,
                  day: m.day,
                },
              )}
            </button>
          ))}
        </div>
      )}

      <label className="flex items-center gap-2 text-sm text-neutral-600 dark:text-neutral-300 py-0.5 [@media(pointer:coarse)]:min-h-11">
        <input type="checkbox" checked={keepDone} onChange={(e) => setKeepDone(e.target.checked)} />
        {t('taskspanels.addbar-keep-done')}
      </label>

      {notice && (
        <p role="status" className="text-sm">
          {notice}
        </p>
      )}
    </div>
  )
}
