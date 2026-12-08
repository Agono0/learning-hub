'use client'

/**
 * The library's two writing surfaces: publishing with a licence, and rating what you installed.
 *
 * Kept out of the page so both can be rendered on their own with fixture data (the screenshot
 * check in scripts/render-online-library.mjs does exactly that).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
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
import { localizedFailureText } from '@/lib/localized-failure'
import { refusalCode, refusalKeyForCode } from '@/lib/server-refusal'
import { useAppTranslator } from '@/lib/use-app-translator'
import './online-lane-catalogs'

type Translate = ReturnType<typeof useAppTranslator>['t']

/**
 * The refusals `/api/online/library` names, in the person's language (#6445). The route already
 * sends `code` next to its English message; this page was reading the message - and, on the thrown
 * path, painting `writeFailureText`'s English over it. An unmapped code keeps the classified
 * recovery line.
 *
 * The name says KEY because `scripts/gen-surface-catalogs.mjs` reads a map of dotted strings by its
 * binding name; without it these keys reach no subset and the panel paints the raw key.
 */
const PUBLISH_REFUSAL_KEYS: Record<string, string | undefined> = {
  register_required: 'online.hub.library.panel.publish.refused.register',
  verification_unavailable: 'online.hub.library.panel.publish.refused.unverified',
  signature_rejected: 'online.hub.library.panel.publish.refused.signature',
  marketplace_closed: 'online.hub.library.panel.publish.refused.closed',
}

/** The licence an item carries, in the words a reader understands. */
export function licenceLabel(license: string | undefined, t: Translate): string {
  if (!license) return t('online.hub.library.panel.lic.unstated')
  return (LICENSES as readonly string[]).includes(license)
    ? license
    : t('online.hub.library.panel.lic.unstated')
}

/** One line on what a licence allows, for the publish form's picker. */
function licencePlain(license: License, t: Translate): string {
  return t(`online.hub.library.panel.lic.${license}`)
}

interface PublishAnswer {
  ok: boolean
  /** The refusal's code. It is the contract; `error` is the English sentence written for logs. */
  code?: string
  error?: string
  creditLine?: string | null
  localDuplicate?: boolean
  localOnly?: boolean
  item?: { id: string }
}

export function LibraryPublishPanel({ onPublished }: { onPublished: () => void }) {
  const { t } = useAppTranslator()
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
        // The route answers `{ ok: false, code, error }`: the code is the contract and the sentence
        // is English, so the refusal is said in the person's language here too - the same map the
        // thrown path above uses - and a code this page does not know keeps the generic line (#6445).
        const key = refusalKeyForCode(data.code, PUBLISH_REFUSAL_KEYS)
        setNotice({
          tone: 'danger',
          text: key ? t(key) : t('online.hub.library.panel.publish.refused'),
        })
        return
      }
      setNotice({
        tone: 'success',
        text: data.localDuplicate
          ? t('online.hub.library.panel.publish.savedLocal')
          : data.localOnly
            ? t('online.hub.library.panel.publish.localOnly')
            : data.creditLine
              ? t('online.hub.library.panel.publish.doneCredit', { credit: data.creditLine })
              : t('online.hub.library.panel.publish.done'),
      })
      setTitle('')
      setDescription('')
      setTags('')
      onPublished()
    },
    onError: (error) => {
      // The route refuses a publish with a code and a sentence; the sentence is English, so the
      // page says the refusal in the person's language and keeps the generic line for a code it
      // does not know.
      const key = refusalKeyForCode(refusalCode(error), PUBLISH_REFUSAL_KEYS)
      setNotice({
        tone: 'danger',
        text: key
          ? t(key)
          : localizedFailureText('write', error, t('s4.el.failure.what.change'), t),
      })
    },
  })

  return (
    <Panel className="space-y-4">
      <div>
        <h3 className="font-bold">{t('online.hub.library.panel.publish.title')}</h3>
        <p className="text-xs text-tertiary">{t('online.hub.library.panel.publish.intro')}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          label={t('online.hub.library.panel.publish.field.title')}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t('online.hub.library.panel.publish.field.titlePlaceholder')}
        />
        <SelectField
          label={t('online.hub.library.panel.publish.field.type')}
          value={type}
          onChange={(e) => setType(e.target.value as 'deck' | 'course')}
        >
          <option value="deck">{t('online.hub.library.panel.publish.type.deck')}</option>
          <option value="course">{t('online.hub.library.panel.publish.type.course')}</option>
        </SelectField>
      </div>

      <TextField
        label={t('online.hub.library.panel.publish.field.description')}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder={t('online.hub.library.panel.publish.field.descriptionPlaceholder')}
      />
      <TextField
        label={t('online.hub.library.panel.publish.field.tags')}
        value={tags}
        onChange={(e) => setTags(e.target.value)}
        placeholder={t('online.hub.library.panel.publish.field.tagsPlaceholder')}
      />
      <SelectField
        label={t('online.hub.library.panel.publish.field.licence')}
        value={license}
        onChange={(e) => setLicense(e.target.value as License)}
      >
        {LICENSES.map((value) => (
          <option key={value} value={value}>
            {licencePlain(value, t)}
          </option>
        ))}
      </SelectField>

      {notice && (
        <Callout
          tone={notice.tone === 'success' ? 'success' : 'danger'}
          title={t('online.hub.library.panel.publish.callout')}
        >
          {notice.text}
        </Callout>
      )}

      <Button
        variant="primary"
        disabled={publish.isPending || title.trim().length === 0}
        onClick={() => publish.mutate()}
      >
        <Plus className="h-4 w-4" />{' '}
        {publish.isPending
          ? t('online.hub.library.panel.publish.busy')
          : t('online.hub.library.panel.publish.action')}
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
  const { t } = useAppTranslator()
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
      setRefusal(localizedFailureText('write', error, t('s4.el.failure.what.change'), t))
    },
  })

  // The summary and the stars are this read. Without it the panel said "no ratings yet", which is a
  // statement about other readers rather than about the read, and it offered the rating buttons
  // against a state nobody had loaded.
  if (ratingQuery.isError) {
    return (
      <LocalizedLoadFailure
        error={ratingQuery.error}
        what={t('failure.what.rating')}
        onRetry={() => void ratingQuery.refetch()}
      />
    )
  }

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
            ? t('online.hub.library.panel.rating.summary', {
                max: 5,
                score: data.score.toFixed(1),
                count: data.count,
              })
            : t('online.hub.library.panel.rating.none')}
        </span>
      </span>
      <span className="flex items-center gap-1">
        <span className="text-11 uppercase tracking-wide">
          {t('online.hub.library.panel.rating.yours')}
        </span>
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            aria-label={t('online.hub.library.panel.rating.rate', { max: 5, value })}
            title={
              installed
                ? t('online.hub.library.panel.rating.rate', { max: 5, value })
                : t('online.hub.library.panel.rating.importFirst')
            }
            disabled={rate.isPending || !installed}
            onClick={() => rate.mutate(value)}
            className="rounded p-0.5 text-tertiary disabled:opacity-40 h-6 [@media(pointer:coarse)]:min-h-11 w-6 [@media(pointer:coarse)]:min-w-11"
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
  const { t } = useAppTranslator()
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
          ? t('online.hub.library.panel.themes.rolledBack')
          : t('online.hub.library.panel.themes.removed'),
      )
      void qc.invalidateQueries({ queryKey: ['online-themes'] })
    },
    onError: (error) => {
      setNotice(localizedFailureText('write', error, t('s4.el.failure.what.change'), t))
    },
  })

  const themes = themesQuery.data?.themes ?? []

  return (
    <Panel className="space-y-4">
      <div>
        <h3 className="font-bold">{t('online.hub.library.panel.themes.title')}</h3>
        <p className="text-xs text-tertiary">{t('online.hub.library.panel.themes.intro')}</p>
      </div>

      {themesQuery.isError && (
        <LocalizedLoadFailure
          error={themesQuery.error}
          what={t('failure.what.libraryThemes')}
          onRetry={() => void themesQuery.refetch()}
        />
      )}

      {!themesQuery.isError && themes.length === 0 ? (
        <p className="text-xs text-faint">{t('online.hub.library.panel.themes.empty')}</p>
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
                  {theme.rtl && (
                    <Badge tone="success">{t('online.hub.library.panel.themes.rtl')}</Badge>
                  )}
                </span>
                <span className="block text-xs text-tertiary">
                  {t('online.hub.library.panel.themes.version', { version: theme.version })}
                  {theme.previousVersion
                    ? ` · ${t('online.hub.library.panel.themes.replaces', { version: theme.previousVersion })}`
                    : ''}
                </span>
              </span>
              <span className="flex items-center gap-2">
                {theme.rollbackAvailable && (
                  <Button
                    variant="ghost"
                    disabled={act.isPending}
                    onClick={() => act.mutate({ action: 'rollback', themeId: theme.themeId })}
                  >
                    <RefreshCw className="h-4 w-4" />{' '}
                    {t('online.hub.library.panel.themes.back', {
                      version: theme.previousVersion ?? '',
                    })}
                  </Button>
                )}
                <Button
                  variant="ghost"
                  disabled={act.isPending}
                  onClick={() => act.mutate({ action: 'remove', themeId: theme.themeId })}
                >
                  {t('online.hub.library.panel.themes.remove')}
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
  const { t } = useAppTranslator()
  const statusQuery = useQuery<StatusAnswer>({
    queryKey: ['online-status'],
    queryFn: () => apiGet('/api/online/status'),
    refetchInterval: 60_000,
  })
  const status = statusQuery.data

  if (statusQuery.isPending) {
    return <Badge tone="neutral">{t('online.hub.library.panel.status.checking')}</Badge>
  }
  if (statusQuery.isError || !status) {
    return <Badge tone="neutral">{t('online.hub.library.panel.status.unreachable')}</Badge>
  }
  const reasonWords =
    status.reason === 'maintenance' || status.reason === 'incident' || status.reason === 'review'
      ? t(`online.hub.library.panel.status.reason.${status.reason}`)
      : null
  if (status.open) return <Badge tone="success">{t('online.hub.library.panel.status.open')}</Badge>
  return (
    <Badge tone="warning">
      {reasonWords
        ? t('online.hub.library.panel.status.closedReason', { reason: reasonWords })
        : t('online.hub.library.panel.status.closed')}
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
  const { t } = useAppTranslator()
  const insightsQuery = useQuery<InsightsAnswer>({
    queryKey: ['online-insights'],
    queryFn: () => apiGet('/api/online/insights'),
  })

  if (insightsQuery.isPending)
    return <Panel>{t('online.hub.library.panel.insights.loading')}</Panel>
  if (insightsQuery.isError) {
    return (
      <LocalizedLoadFailure
        error={insightsQuery.error}
        what={t('failure.what.installNumbers')}
        onRetry={() => void insightsQuery.refetch()}
      />
    )
  }

  const answer = insightsQuery.data
  const items = answer?.items ?? []

  return (
    <Panel className="space-y-3">
      <div>
        <h3 className="font-bold">{t('online.hub.library.panel.insights.title')}</h3>
        <p className="text-xs text-tertiary">
          {t('online.hub.library.panel.insights.intro', {
            date: answer?.visibleUntil ?? t('online.hub.library.panel.insights.yesterday'),
          })}
        </p>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-tertiary">{t('online.hub.library.panel.insights.empty')}</p>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => {
            const latest = item.series.buckets[item.series.buckets.length - 1]
            return (
              <li key={item.id} className="flex items-center justify-between gap-3 text-sm">
                <span className="font-medium">
                  {item.kind === 'deck' || item.kind === 'course'
                    ? t(`online.hub.library.panel.type.${item.kind}`)
                    : item.kind}{' '}
                  · {item.id}
                </span>
                <span className="text-tertiary">
                  {item.series.empty
                    ? t('online.hub.library.panel.insights.noInstalls')
                    : latest?.activeInstalls == null
                      ? t('online.hub.library.panel.insights.underFive')
                      : t('online.hub.library.panel.insights.installed', {
                          count: latest.activeInstalls,
                        })}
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

/** Raised when the pasted text is not JSON, so `onError` can say so in the catalog's words. */
class BundleUnreadable extends Error {}

/** Import a bundle file: the manifest goes to the bundle route, which writes one copy per entry. */
export function BundleImportPanel() {
  const { t } = useAppTranslator()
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
        throw new BundleUnreadable()
      }
      return apiSend('/api/online/library/bundle', 'POST', { manifest, deckId })
    },
    onSuccess: (data) => {
      const answer = data as BundleAnswer
      const imported = answer.imported ?? 0
      const failed = answer.failed ?? 0
      setNotice(
        failed > 0
          ? t('online.hub.library.panel.bundle.resultFailed', { imported, failed })
          : t('online.hub.library.panel.bundle.result', { imported }),
      )
      void qc.invalidateQueries({ queryKey: ['online-themes'] })
    },
    onError: (error) => {
      // The write helper never repeats an error's own message, so the one failure that is the
      // person's own to fix (a file that is not a bundle) is named here, in the catalog's words.
      setNotice(
        error instanceof BundleUnreadable
          ? t('online.hub.library.panel.bundle.unreadable')
          : localizedFailureText('write', error, t('s4.el.failure.what.change'), t),
      )
    },
  })

  return (
    <Panel className="space-y-3">
      <div>
        <h3 className="font-bold">{t('online.hub.library.panel.bundle.title')}</h3>
        <p className="text-xs text-tertiary">{t('online.hub.library.panel.bundle.intro')}</p>
      </div>
      <TextField
        label={t('online.hub.library.panel.bundle.file')}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <TextField
        label={t('online.hub.library.panel.bundle.deck')}
        value={deckId}
        onChange={(e) => setDeckId(e.target.value)}
      />
      <Button
        onClick={() => run.mutate()}
        disabled={run.isPending || text.trim() === '' || deckId.trim() === ''}
      >
        {run.isPending
          ? t('online.hub.library.panel.bundle.busy')
          : t('online.hub.library.panel.bundle.action')}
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

/** Which person-answered flag each checklist row carries; null rows the app checks itself. */
const ROW_ANSWER: Readonly<Record<string, keyof AnswersView | null>> = {
  default_design: null,
  policy_set: null,
  member_theme_decided: 'memberThemeDecided',
  contrast_minimum: 'contrastMinimumChosen',
  audit_enabled: null,
  exit_plan: 'exitPlanStated',
}

/** The row's words from the catalog; an unknown row id is shown as it came. */
function rowWords(item: string, t: Translate): string {
  return item in ROW_ANSWER ? t(`online.hub.library.panel.gov.row.${item}`) : item
}

interface AnswersView {
  memberThemeDecided: boolean
  contrastMinimumChosen: boolean
  exitPlanStated: boolean
}

/** The state of one row, in words: a bare mark reads as uncertainty rather than as an answer. */
function stateWords(row: ChecklistRowView, t: Translate): string {
  if (row.verified) {
    return row.satisfied
      ? t('online.hub.library.panel.gov.state.verifiedYes')
      : t('online.hub.library.panel.gov.state.verifiedNo')
  }
  return row.satisfied
    ? t('online.hub.library.panel.gov.state.answeredYes')
    : t('online.hub.library.panel.gov.state.answeredNo')
}

/**
 * The checklist before a workspace turns shared designs on: three rows the app verifies itself and
 * three only an admin can answer, each with its control on the row it answers. The route refuses a
 * partial checklist, so this panel cannot pretend the rollout is ready.
 */
export function GovernanceChecklistPanel() {
  const { t } = useAppTranslator()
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
          ? t('online.hub.library.panel.gov.recorded', { name: answer.record.completedBy })
          : t('online.hub.library.panel.gov.satisfied'),
      )
      void qc.invalidateQueries({ queryKey: ['online-governance'] })
    },
    onError: (error) => {
      setNotice(localizedFailureText('write', error, t('s4.el.failure.what.change'), t))
    },
  })

  const rows = listQuery.data?.rows ?? []

  return (
    <Panel className="space-y-3">
      <div>
        <h3 className="font-bold">{t('online.hub.library.panel.gov.title')}</h3>
        <p className="text-xs text-tertiary">{t('online.hub.library.panel.gov.intro')}</p>
      </div>
      {listQuery.isError && (
        <LocalizedLoadFailure
          error={listQuery.error}
          what={t('failure.what.libraryRows')}
          onRetry={() => void listQuery.refetch()}
        />
      )}
      <ul className="space-y-2 text-sm">
        {rows.map((row) => {
          const answerKey = ROW_ANSWER[row.item] ?? null
          const words = rowWords(row.item, t)
          return (
            <li key={row.item} className="flex items-start justify-between gap-3">
              <span className="flex items-start gap-2">
                {answerKey === null ? (
                  <span aria-hidden="true">{row.satisfied ? '✓' : '·'}</span>
                ) : (
                  <label className="inline-grid min-h-6 min-w-6 shrink-0 place-items-center [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 py-0.5 [@media(pointer:coarse)]:min-h-11">
                    <input
                      type="checkbox"
                      checked={answers[answerKey]}
                      aria-label={words}
                      onChange={(e) => setAnswers({ ...answers, [answerKey]: e.target.checked })}
                    />
                  </label>
                )}
                <span>{words}</span>
              </span>
              <span className="shrink-0 text-xs text-tertiary">{stateWords(row, t)}</span>
            </li>
          )
        })}
      </ul>
      <Button onClick={() => submit.mutate()} disabled={submit.isPending}>
        {submit.isPending
          ? t('online.hub.library.panel.gov.busy')
          : t('online.hub.library.panel.gov.action')}
      </Button>
      {notice === null ? null : <p className="text-sm">{notice}</p>}
    </Panel>
  )
}
