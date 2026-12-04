'use client'

/**
 * The library's two writing surfaces: publishing with a licence, and rating what you installed.
 *
 * Kept out of the page so both can be rendered on their own with fixture data (the screenshot
 * check in scripts/render-online-library.mjs does exactly that).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, RefreshCw, Star } from 'lucide-react'
import React, { useState } from 'react'
import { LICENSES, type License } from '@learning-hub/core/online/license'
// Direct modules, not the '@/ui' barrel: the barrel also re-exports Markdown, which drags the
// maths renderer into every page that needs a button.
import { Badge, Callout } from '@/ui/Feedback'
import { Button } from '@/ui/Button'
import { Panel } from '@/ui/Panel'
import { SelectField, TextField } from '@/ui/Field'
import { apiGet, apiSend } from '@/lib/transport'

const LICENSE_PLAIN: Readonly<Record<License, string>> = {
  CC0: 'CC0 — anyone may reuse it, no credit needed',
  'CC-BY-4.0': 'CC BY 4.0 — reuse with credit',
  'CC-BY-SA-4.0': 'CC BY-SA 4.0 — reuse with credit, share alike',
  ARR: 'All rights reserved — kept on this device only',
}

/** The licence an item carries, in the words a reader understands. */
export function licenceLabel(license: string | undefined): string {
  if (!license) return 'Licence not stated'
  return (LICENSES as readonly string[]).includes(license) ? license : 'Licence not stated'
}

interface PublishAnswer {
  ok: boolean
  error?: string
  creditLine?: string | null
  localDuplicate?: boolean
  localOnly?: boolean
  item?: { id: string }
}

export function LibraryPublishPanel({ onPublished }: { onPublished: () => void }) {
  const [type, setType] = useState<'deck' | 'course'>('deck')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [tags, setTags] = useState('')
  const [license, setLicense] = useState<License>('CC-BY-4.0')
  const [notice, setNotice] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null)

  const publish = useMutation({
    mutationFn: () =>
      apiSend<PublishAnswer>('/api/online/library', 'POST', {
        type,
        title: title.trim(),
        description: description.trim() || undefined,
        tags: tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        shareString: `LH1_${type}_${Date.now()}`,
        license,
        timestamp: Date.now(),
        nonce: crypto.randomUUID(),
      }),
    onSuccess: (data) => {
      if (!data.ok) {
        setNotice({ tone: 'danger', text: data.error ?? 'The publish was refused.' })
        return
      }
      setNotice({
        tone: 'success',
        text: data.localDuplicate
          ? 'Saved as a local copy. An all-rights item is never uploaded.'
          : data.localOnly
            ? 'Published on this device only: the library server could not be reached.'
            : `Published${data.creditLine ? ` — ${data.creditLine}` : ''}.`,
      })
      setTitle('')
      setDescription('')
      setTags('')
      onPublished()
    },
    onError: (error) => {
      setNotice({
        tone: 'danger',
        text: error instanceof Error && error.message ? error.message : 'The publish failed.',
      })
    },
  })

  return (
    <Panel className="space-y-4">
      <div>
        <h3 className="font-bold">Publish to the library</h3>
        <p className="text-xs text-tertiary">
          Say what licence it carries before it leaves this device. A remix keeps the credit line of
          the item it came from.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          label="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What the deck or course is about"
        />
        <SelectField
          label="Type"
          value={type}
          onChange={(e) => setType(e.target.value as 'deck' | 'course')}
        >
          <option value="deck">Flashcard deck</option>
          <option value="course">Course</option>
        </SelectField>
      </div>

      <TextField
        label="Description"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="One or two lines a reader can scan"
      />
      <TextField
        label="Tags"
        value={tags}
        onChange={(e) => setTags(e.target.value)}
        placeholder="psychology, memory"
      />
      <SelectField
        label="Licence"
        value={license}
        onChange={(e) => setLicense(e.target.value as License)}
      >
        {LICENSES.map((value) => (
          <option key={value} value={value}>
            {LICENSE_PLAIN[value]}
          </option>
        ))}
      </SelectField>

      {notice && (
        <Callout tone={notice.tone === 'success' ? 'success' : 'danger'} title="Publish">
          {notice.text}
        </Callout>
      )}

      <Button
        variant="primary"
        disabled={publish.isPending || title.trim().length === 0}
        onClick={() => publish.mutate()}
      >
        <Plus className="h-4 w-4" /> {publish.isPending ? 'Publishing…' : 'Publish'}
      </Button>
    </Panel>
  )
}

/* ========================================================================= */
/* 3c. One rating per device key, with the score the library shows           */
/* ========================================================================= */

interface RatingAnswer {
  ok: boolean
  score: number
  count: number
  flagged?: boolean
}

export function LibraryRating({
  itemId,
  authorKey,
  installed,
}: {
  itemId: string
  authorKey?: string
  installed: boolean
}) {
  const qc = useQueryClient()
  const [refusal, setRefusal] = useState<string | null>(null)

  const ratingQuery = useQuery<RatingAnswer>({
    queryKey: ['library-rating', itemId],
    queryFn: () => apiGet(`/api/online/library/ratings?itemId=${encodeURIComponent(itemId)}`),
  })

  const rate = useMutation({
    mutationFn: (value: number) =>
      apiSend<RatingAnswer>('/api/online/library/ratings', 'POST', {
        itemId,
        value,
        installed,
        authorKey: authorKey ?? '',
      }),
    onSuccess: () => {
      setRefusal(null)
      void qc.invalidateQueries({ queryKey: ['library-rating', itemId] })
    },
    onError: (error) => {
      setRefusal(error instanceof Error && error.message ? error.message : 'Rating not saved.')
    },
  })

  const data = ratingQuery.data
  // The average, drawn: a reader believes the picture over the number, so the stars must agree
  // with the label. The control beside them is a separate thing and says so.
  const filled = data && data.count > 0 ? Math.round(data.score) : 0

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-tertiary">
      <span className="flex items-center gap-2">
        <span className="flex items-center gap-0.5 text-status-warning-text" aria-hidden="true">
          {[1, 2, 3, 4, 5].map((value) => (
            <Star
              key={value}
              className="h-3.5 w-3.5"
              fill={value <= filled ? 'currentColor' : 'none'}
            />
          ))}
        </span>
        <span>
          {data && data.count > 0
            ? `${data.score.toFixed(1)} out of 5 · ${data.count} rating${data.count === 1 ? '' : 's'}`
            : 'Not rated yet'}
        </span>
      </span>
      <span className="flex items-center gap-1">
        <span className="text-[11px] uppercase tracking-wide">Your rating</span>
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            aria-label={`Rate ${value} out of 5`}
            title={installed ? `Rate ${value} out of 5` : 'Import the item before rating it'}
            disabled={rate.isPending || !installed}
            onClick={() => rate.mutate(value)}
            className="rounded p-0.5 text-tertiary disabled:opacity-40"
          >
            <Star className="h-3.5 w-3.5" />
          </button>
        ))}
      </span>
      {refusal && <span className="text-xs text-status-danger-text">{refusal}</span>}
    </div>
  )
}

/* ========================================================================= */
/* Installed themes: what is on this device, and the way back               */
/* ========================================================================= */

interface InstalledThemeAnswer {
  ok: boolean
  themes: Array<{
    themeId: string
    name: string
    version: string
    author: string
    license: string
    rtl: boolean
    previousVersion: string | null
    rollbackAvailable: boolean
    updatedAt: string
  }>
}

export function InstalledThemesPanel() {
  const qc = useQueryClient()
  const [notice, setNotice] = useState<string | null>(null)

  const themesQuery = useQuery<InstalledThemeAnswer>({
    queryKey: ['online-themes'],
    queryFn: () => apiGet('/api/online/themes'),
  })

  const act = useMutation({
    mutationFn: (input: { action: 'rollback' | 'remove'; themeId: string }) =>
      apiSend('/api/online/themes', 'POST', {
        action: input.action,
        manifest: { id: input.themeId },
      }),
    onSuccess: (_data, input) => {
      setNotice(
        input.action === 'rollback'
          ? 'Went back to the version you had.'
          : 'Theme removed from this device.',
      )
      void qc.invalidateQueries({ queryKey: ['online-themes'] })
    },
    onError: (error) => {
      setNotice(error instanceof Error && error.message ? error.message : 'That did not work.')
    },
  })

  const themes = themesQuery.data?.themes ?? []

  return (
    <Panel className="space-y-4">
      <div>
        <h3 className="font-bold">Themes on this device</h3>
        <p className="text-xs text-tertiary">
          A theme installs with the licence its author gave it. An update keeps the version it
          replaced until you decide, so going back is one press.
        </p>
      </div>

      {themes.length === 0 ? (
        <p className="text-xs text-faint">No themes installed yet. Install one from the library.</p>
      ) : (
        <ul className="space-y-3">
          {themes.map((theme) => (
            <li
              key={theme.themeId}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-neutral-200 p-3 dark:border-(--hub-border)"
            >
              <span className="space-y-0.5">
                <span className="flex items-center gap-1.5">
                  <span className="text-sm font-bold">{theme.name}</span>
                  <Badge tone="neutral">{theme.license}</Badge>
                  {theme.rtl && <Badge tone="success">RTL</Badge>}
                </span>
                <span className="block text-xs text-tertiary">
                  Version {theme.version}
                  {theme.previousVersion ? ` · replaces ${theme.previousVersion}` : ''}
                </span>
              </span>
              <span className="flex items-center gap-2">
                {theme.rollbackAvailable && (
                  <Button
                    variant="ghost"
                    disabled={act.isPending}
                    onClick={() => act.mutate({ action: 'rollback', themeId: theme.themeId })}
                  >
                    <RefreshCw className="h-4 w-4" /> Back to {theme.previousVersion}
                  </Button>
                )}
                <Button
                  variant="ghost"
                  disabled={act.isPending}
                  onClick={() => act.mutate({ action: 'remove', themeId: theme.themeId })}
                >
                  Remove
                </Button>
              </span>
            </li>
          ))}
        </ul>
      )}

      {notice && <p className="text-xs text-tertiary">{notice}</p>}
    </Panel>
  )
}

interface StatusAnswer {
  ok: boolean
  open: boolean
  reason?: string | null
  describe?: string
  installedItemsWork?: boolean
  checkedAt?: number | null
}

/**
 * Whether the library is open right now, asked of the server from the browser.
 *
 * The page is a client component, so the market state it shows has to come over HTTP like every
 * other fact on it - otherwise the screen would only ever know what the server knew at render time.
 */
export function LibraryStatusChip() {
  const statusQuery = useQuery<StatusAnswer>({
    queryKey: ['online-status'],
    queryFn: () => apiGet('/api/online/status'),
    refetchInterval: 60_000,
  })
  const status = statusQuery.data

  if (statusQuery.isPending) {
    return <Badge tone="neutral">Checking whether the library is open…</Badge>
  }
  if (statusQuery.isError || !status) {
    return <Badge tone="neutral">Could not reach the library just now</Badge>
  }
  if (status.open) return <Badge tone="success">Library open</Badge>
  return (
    <Badge tone="warning">
      Library closed{status.reason ? ` (${status.reason})` : ''} — items already on this device keep
      working
    </Badge>
  )
}

interface InsightItem {
  id: string
  kind: string
  series: {
    buckets: { day: string; installs: number | null; activeInstalls: number | null }[]
    empty: boolean
    visibleUntil: string
  }
}

interface InsightsAnswer {
  ok: boolean
  visibleUntil: string
  items: InsightItem[]
}

/** What a publisher may see about their own items, fetched from the insights route. */
export function PublisherInsightsPanel() {
  const insightsQuery = useQuery<InsightsAnswer>({
    queryKey: ['online-insights'],
    queryFn: () => apiGet('/api/online/insights'),
  })

  if (insightsQuery.isPending) return <Panel>Loading your publisher insights…</Panel>
  if (insightsQuery.isError) {
    return (
      <Callout tone="danger" title="Insights unavailable">
        Your install numbers could not be read just now.
      </Callout>
    )
  }

  const answer = insightsQuery.data
  const items = answer?.items ?? []

  return (
    <Panel className="space-y-3">
      <div>
        <h3 className="font-bold">How your items are doing</h3>
        <p className="text-xs text-tertiary">
          Counts up to {answer?.visibleUntil ?? 'yesterday'}. A day with fewer than five installs
          reads as “under five” rather than a number, so nobody can be singled out from timing.
        </p>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-tertiary">Nothing of yours is listed yet.</p>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => {
            const latest = item.series.buckets[item.series.buckets.length - 1]
            return (
              <li key={item.id} className="flex items-center justify-between gap-3 text-sm">
                <span className="font-medium">
                  {item.kind} · {item.id}
                </span>
                <span className="text-tertiary">
                  {item.series.empty
                    ? 'No installs in the window yet'
                    : `Installed on ${latest?.activeInstalls ?? 'under five'} devices`}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </Panel>
  )
}

interface BundleAnswer {
  ok: boolean
  code?: string
  imported?: number
  failed?: number
  problems?: { kind: string; message: string }[]
}

/** Import a bundle file: the manifest goes to the bundle route, which writes one copy per entry. */
export function BundleImportPanel() {
  const qc = useQueryClient()
  const [text, setText] = useState('')
  const [deckId, setDeckId] = useState('')
  const [notice, setNotice] = useState<string | null>(null)

  const run = useMutation({
    mutationFn: async () => {
      let manifest: unknown
      try {
        manifest = JSON.parse(text)
      } catch {
        throw new Error('That is not a bundle file this app can read.')
      }
      return apiSend('/api/online/library/bundle', 'POST', { manifest, deckId })
    },
    onSuccess: (data) => {
      const answer = data as BundleAnswer
      setNotice(
        `Imported ${answer.imported ?? 0} item(s)` +
          ((answer.failed ?? 0) > 0 ? `, ${answer.failed} could not be imported.` : '.') +
          ' Nothing was activated and your default deck is unchanged.',
      )
      void qc.invalidateQueries({ queryKey: ['online-themes'] })
    },
    onError: (error) => {
      setNotice(error instanceof Error && error.message ? error.message : 'That did not work.')
    },
  })

  return (
    <Panel className="space-y-3">
      <div>
        <h3 className="font-bold">Import a bundle</h3>
        <p className="text-xs text-tertiary">
          A bundle is several items in one file. Each item keeps the licence its author gave it, and
          an item that is all rights reserved is refused on its own rather than stopping the rest.
        </p>
      </div>
      <TextField label="Bundle file" value={text} onChange={(e) => setText(e.target.value)} />
      <TextField
        label="Deck to put them in"
        value={deckId}
        onChange={(e) => setDeckId(e.target.value)}
      />
      <Button
        onClick={() => run.mutate()}
        disabled={run.isPending || text.trim() === '' || deckId.trim() === ''}
      >
        {run.isPending ? 'Importing…' : 'Import bundle'}
      </Button>
      {notice === null ? null : <p className="text-sm">{notice}</p>}
    </Panel>
  )
}

interface ChecklistRowView {
  item: string
  verified: boolean
  satisfied: boolean
}

interface ChecklistAnswer {
  ok: boolean
  rows: ChecklistRowView[]
  complete: boolean
  remaining: string[]
  code?: string
  record?: { completedBy: string; completedAt: number }
}

/** One line per checklist row: what it asks, and the control for the rows only a person can answer. */
const ROWS: Readonly<Record<string, { words: string; answer: keyof AnswersView | null }>> = {
  default_design: { words: 'A default design is set for this workspace', answer: null },
  policy_set: { words: 'The design policy is in place', answer: null },
  member_theme_decided: {
    words: 'Members may choose their own theme',
    answer: 'memberThemeDecided',
  },
  contrast_minimum: { words: 'We have chosen a contrast minimum', answer: 'contrastMinimumChosen' },
  audit_enabled: { words: 'Audit is on, so every change is recorded', answer: null },
  exit_plan: {
    words: 'We have written down how to switch sharing off again',
    answer: 'exitPlanStated',
  },
}

interface AnswersView {
  memberThemeDecided: boolean
  contrastMinimumChosen: boolean
  exitPlanStated: boolean
}

/** The state of one row, in words: a bare mark reads as uncertainty rather than as an answer. */
function stateWords(row: ChecklistRowView): string {
  if (row.verified) return row.satisfied ? 'checked by the app' : 'the app cannot see this yet'
  return row.satisfied ? 'you answered this' : 'not answered yet'
}

/**
 * The checklist before a workspace turns shared designs on: three rows the app verifies itself and
 * three only an admin can answer, each with its control on the row it answers. The route refuses a
 * partial checklist, so this panel cannot pretend the rollout is ready.
 */
export function GovernanceChecklistPanel() {
  const qc = useQueryClient()
  const [answers, setAnswers] = useState<AnswersView>({
    memberThemeDecided: false,
    contrastMinimumChosen: false,
    exitPlanStated: false,
  })
  const [notice, setNotice] = useState<string | null>(null)

  const listQuery = useQuery<ChecklistAnswer>({
    queryKey: ['online-governance'],
    queryFn: () => apiGet('/api/online/library/governance'),
  })

  const submit = useMutation({
    mutationFn: () =>
      apiSend('/api/online/library/governance', 'POST', { workspaceId: 'default', answers }),
    onSuccess: (data) => {
      const answer = data as ChecklistAnswer
      setNotice(
        answer.record
          ? `Recorded. Shared designs may be turned on; ${answer.record.completedBy} cleared the checklist.`
          : 'Every row is satisfied.',
      )
      void qc.invalidateQueries({ queryKey: ['online-governance'] })
    },
    onError: (error) => {
      setNotice(
        error instanceof Error && error.message
          ? error.message
          : 'Some rows are still open, so shared designs stay off.',
      )
    },
  })

  const rows = listQuery.data?.rows ?? []

  return (
    <Panel className="space-y-3">
      <div>
        <h3 className="font-bold">Before your workspace shares designs</h3>
        <p className="text-xs text-tertiary">
          Sharing stays off until every row is answered. Three of these the app checks itself; the
          other three are yours to tick.
        </p>
      </div>
      <ul className="space-y-2 text-sm">
        {rows.map((row) => {
          const entry = ROWS[row.item]
          const answerKey = entry?.answer ?? null
          return (
            <li key={row.item} className="flex items-start justify-between gap-3">
              <span className="flex items-start gap-2">
                {answerKey === null ? (
                  <span aria-hidden="true">{row.satisfied ? '✓' : '·'}</span>
                ) : (
                  <input
                    type="checkbox"
                    checked={answers[answerKey]}
                    aria-label={entry?.words ?? row.item}
                    onChange={(e) => setAnswers({ ...answers, [answerKey]: e.target.checked })}
                  />
                )}
                <span>{entry?.words ?? row.item}</span>
              </span>
              <span className="shrink-0 text-xs text-tertiary">{stateWords(row)}</span>
            </li>
          )
        })}
      </ul>
      <Button onClick={() => submit.mutate()} disabled={submit.isPending}>
        {submit.isPending ? 'Checking…' : 'Clear the checklist'}
      </Button>
      {notice === null ? null : <p className="text-sm">{notice}</p>}
    </Panel>
  )
}
