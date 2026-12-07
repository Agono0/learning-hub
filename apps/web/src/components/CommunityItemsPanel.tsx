'use client'

/**
 * The shared library (spec SOC-701, SOC-702). Sharing is off until the author ticks the rights
 * line, the item keeps a snapshot of its cards, and only a listed item appears here. A reviewer
 * lists, asks for changes or rejects with a reason from the fixed list, never on their own item.
 * The panel states each state plainly and mirrors under logical CSS.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface ItemCardView {
  prompt: string
  answer: string
}

export interface CommunityItemView {
  id: string
  kind: 'deck' | 'card_set' | 'quiz'
  author: string
  language: string
  licenceLine: string | null
  cards: ItemCardView[]
  copyCount: number
  state: 'pending' | 'listed' | 'changes_requested' | 'rejected' | 'unshared'
  createdAt: number
  updatedAt: number
}

export interface CopyView {
  id: string
  itemId: string
  deckId: string
  author: string
  kind: string
  credit: string | null
  creditVisible: boolean
  withdrawn: boolean
  createdAt: number
}

export interface ReportRowView {
  id: string
  itemId: string
  reporter: string | null
  reasonCode: string
  note: string | null
  state: 'open' | 'unfounded' | 'upheld'
  createdAt: number
  updatedAt: number
}

export interface CommunityItemsView {
  canReview: boolean
  listed: CommunityItemView[]
  item: CommunityItemView | null
  queue: CommunityItemView[] | null
  copies: CopyView[]
  reportCount: number
  reports: ReportRowView[] | null
}

/** One plain line for an API refusal. The server names the rule, the panel words it. */
export function communityErrorKey(code: unknown, detail?: { cardIndex?: number }): string {
  if (code === 'rights_required') return 'l9.community.err.rights'
  if (code === 'bad_kind') return 'l9.community.err.kind'
  if (code === 'no_answer') {
    return detail?.cardIndex === undefined
      ? 'l9.community.err.noAnswer'
      : 'l9.community.err.noAnswerCard'
  }
  if (code === 'blocked_card') return 'l9.community.err.blocked'
  if (code === 'self_review') return 'l9.community.err.self'
  if (code === 'bad_reason') return 'l9.community.err.reason'
  if (code === 'not_reviewable') return 'l9.community.err.state'
  if (code === 'not_author') return 'l9.community.err.notAuthor'
  if (code === 'not_moderator') return 'l9.community.err.notModerator'
  if (code === 'not_listed') return 'l9.community.err.notListed'
  if (code === 'library_full') return 'l9.community.err.libraryFull'
  if (code === 'not_copier') return 'l9.community.err.notCopier'
  if (code === 'note_required') return 'l9.community.err.note'
  if (code === 'too_many_unfounded') return 'l9.community.err.unfounded'
  if (code === 'already_closed') return 'l9.community.err.closed'
  if (code === 'suspended') return 'l9.community.err.suspended'
  return 'l9.community.err.generic'
}

const STATE_KEY: Record<CommunityItemView['state'], string> = {
  pending: 'l9.community.state.pending',
  listed: 'l9.community.state.listed',
  changes_requested: 'l9.community.state.changes',
  rejected: 'l9.community.state.rejected',
  unshared: 'l9.community.state.unshared',
}

/** Cards are typed one per line as `prompt => answer`, so a paste from notes works. */
export function parseCards(text: string): ItemCardView[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const at = line.indexOf('=>')
      if (at < 0) return { prompt: line, answer: '' }
      return { prompt: line.slice(0, at).trim(), answer: line.slice(at + 2).trim() }
    })
}

export function ItemRow({
  item,
  t,
  mine,
  onUnshare,
  onCopy,
  onReport,
}: {
  item: CommunityItemView
  t: Translator
  mine: boolean
  onUnshare: (id: string) => void
  onCopy?: (id: string) => void
  onReport?: (id: string) => void
}) {
  return (
    <li
      className="space-y-1 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-3 backdrop-blur transition-colors duration-200"
      data-testid="community-item"
    >
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm font-medium">{t.t(`l9.community.kind.${item.kind}`)}</p>
        <span className="rounded-full border border-neutral-200 dark:border-white/10 px-2 py-0.5 text-xs text-faint">
          {t.t(STATE_KEY[item.state])}
        </span>
        <span className="text-xs text-faint">
          {t.t('l9.community.cards', { n: item.cards.length })}
        </span>
      </div>
      <p className="text-xs text-faint">
        {item.author}
        {item.licenceLine ? ` · ${item.licenceLine}` : ''}
      </p>
      <div className="flex flex-wrap gap-2">
        {mine && item.state !== 'unshared' ? (
          <Button type="button" variant="secondary" onClick={() => onUnshare(item.id)}>
            {t.t('l9.community.unshare')}
          </Button>
        ) : null}
        {!mine && onCopy ? (
          <Button type="button" onClick={() => onCopy(item.id)}>
            {t.t('l9.community.copy')}
          </Button>
        ) : null}
        {!mine && onReport ? (
          <Button type="button" variant="secondary" onClick={() => onReport(item.id)}>
            {t.t('l9.community.report')}
          </Button>
        ) : null}
      </div>
    </li>
  )
}

/** The copier's own library: the credit line, the hide setting and any withdrawn notice. */
export function CopiesSection({
  copies,
  t,
  onCredit,
}: {
  copies: CopyView[]
  t: Translator
  onCredit: (id: string, visible: boolean) => void
}) {
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-medium">{t.t('l9.community.copies')}</h3>
      {copies.length === 0 ? (
        <p className="text-sm text-faint">{t.t('l9.community.copiesEmpty')}</p>
      ) : (
        <ul className="space-y-2">
          {copies.map((copy) => (
            <li
              key={copy.id}
              className="space-y-1 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-3 backdrop-blur transition-colors duration-200"
              data-testid="community-copy"
            >
              <p className="text-sm">{copy.credit ?? t.t('l9.community.creditHidden')}</p>
              {copy.withdrawn ? (
                <p className="text-xs text-faint">{t.t('l9.community.withdrawn')}</p>
              ) : null}
              <label className="flex items-center gap-2 text-xs text-faint py-0.5 [@media(pointer:coarse)]:min-h-11">
                <input
                  type="checkbox"
                  checked={copy.creditVisible}
                  onChange={(e) => onCredit(copy.id, e.target.checked)}
                />
                {t.t('l9.community.hideCredit')}
              </label>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-faint">{t.t('l9.community.creditNote')}</p>
    </section>
  )
}

export function CommunityItemsPanel({
  guildId,
  alias,
  canModerate,
  locale,
}: {
  guildId: number | null
  alias: string
  canModerate: boolean
  locale?: string
}) {
  const t = useAppTranslator(locale)
  const [kind, setKind] = useState<CommunityItemView['kind']>('deck')
  const [language, setLanguage] = useState('en')
  const [licence, setLicence] = useState('')
  const [rights, setRights] = useState(false)
  const [cardsText, setCardsText] = useState('')
  const [reason, setReason] = useState('other')
  const [reportTarget, setReportTarget] = useState<string | null>(null)
  const [reportReason, setReportReason] = useState('wrong_answers')
  const [reportNote, setReportNote] = useState('')
  const [view, setView] = useState<CommunityItemsView | null>(null)
  const [state, setState] = useState<'loading' | 'error' | 'ok'>('loading')
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (guildId === null) return
    try {
      const res = await apiGet<CommunityItemsView>(`/api/social/community-items?guildId=${guildId}`)
      setView(res)
      setState('ok')
    } catch {
      setState('error')
    }
  }, [guildId, alias])

  useEffect(() => {
    setState('loading')
    void load()
  }, [load])

  const post = async (body: Record<string, unknown>, done: string) => {
    setBusy(true)
    try {
      await apiSend('/api/social/community-items', 'POST', { ...body, guildId })
      setNote(t.t(done))
      await load()
    } catch (err) {
      const detail = (err as { detail?: { code?: string; cardIndex?: number } })?.detail
      setNote(t.t(communityErrorKey(detail?.code, detail)))
    } finally {
      setBusy(false)
    }
  }

  if (guildId === null) return null
  const canReview = canModerate || view?.canReview === true
  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir}>
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.community.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.community.intro')}</p>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      {state === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.community.loading')}
        </p>
      ) : state === 'error' || view === null ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.community.error')}
        </p>
      ) : (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void post(
                {
                  action: 'share',
                  kind,
                  language,
                  licenceLine: licence,
                  rightsConfirmed: rights,
                  cards: parseCards(cardsText),
                },
                'l9.community.shared',
              )
            }}
            className="space-y-2"
          >
            <div className="flex flex-wrap items-end gap-2">
              <label className="space-y-1 text-xs text-faint">
                {t.t('l9.community.kind')}
                <select
                  value={kind}
                  onChange={(e) => setKind(e.target.value as CommunityItemView['kind'])}
                  className="rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                >
                  <option value="deck">{t.t('l9.community.kind.deck')}</option>
                  <option value="card_set">{t.t('l9.community.kind.card_set')}</option>
                  <option value="quiz">{t.t('l9.community.kind.quiz')}</option>
                </select>
              </label>
              <label className="space-y-1 text-xs text-faint">
                {t.t('l9.community.language')}
                <input
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-24 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                  autoComplete="off"
                />
              </label>
              <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
                {t.t('l9.community.licence')}
                <input
                  value={licence}
                  onChange={(e) => setLicence(e.target.value)}
                  className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                  autoComplete="off"
                />
              </label>
            </div>
            <label className="block space-y-1 text-xs text-faint">
              {t.t('l9.community.cardsLabel')}
              <textarea
                value={cardsText}
                onChange={(e) => setCardsText(e.target.value)}
                rows={4}
                dir="auto"
                className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
              />
            </label>
            <label className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
              <input
                type="checkbox"
                checked={rights}
                onChange={(e) => setRights(e.target.checked)}
              />
              {t.t('l9.community.rights')}
            </label>
            <Button type="submit" disabled={busy || !rights || !parseCards(cardsText).length}>
              {t.t('l9.community.share')}
            </Button>
          </form>

          <h3 className="text-sm font-medium">{t.t('l9.community.library')}</h3>
          {view.listed.length === 0 ? (
            <p className="text-sm text-faint">{t.t('l9.community.empty')}</p>
          ) : (
            <ul className="space-y-2">
              {view.listed.map((item) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  t={t}
                  mine={item.author === alias}
                  onUnshare={(id) => void post({ action: 'unshare', id }, 'l9.community.unshared')}
                  onCopy={(id) =>
                    void post({ action: 'copy', id, deckId: `deck_${id}` }, 'l9.community.copied')
                  }
                  onReport={(id) => setReportTarget(id)}
                />
              ))}
            </ul>
          )}

          {reportTarget ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                void post(
                  {
                    action: 'report',
                    id: reportTarget,
                    reason: reportReason,
                    note: reportNote,
                  },
                  'l9.community.reported',
                )
                setReportTarget(null)
                setReportNote('')
              }}
              className="space-y-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-3 backdrop-blur"
            >
              <p className="text-sm font-medium">{t.t('l9.community.reportTitle')}</p>
              <div className="flex flex-wrap items-end gap-2">
                <label className="space-y-1 text-xs text-faint">
                  {t.t('l9.community.reason')}
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                  >
                    <option value="wrong_answers">{t.t('l9.community.reportReason.wrong')}</option>
                    <option value="copied_content">
                      {t.t('l9.community.reportReason.copied')}
                    </option>
                    <option value="offensive">{t.t('l9.community.reportReason.offensive')}</option>
                    <option value="spam">{t.t('l9.community.reportReason.spam')}</option>
                    <option value="other">{t.t('l9.community.reportReason.other')}</option>
                  </select>
                </label>
                <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
                  {t.t('l9.community.reportNote')}
                  <input
                    value={reportNote}
                    onChange={(e) => setReportNote(e.target.value)}
                    className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                    autoComplete="off"
                  />
                </label>
                <Button type="submit" disabled={busy}>
                  {t.t('l9.community.report')}
                </Button>
                <Button type="button" variant="secondary" onClick={() => setReportTarget(null)}>
                  {t.t('l9.community.cancel')}
                </Button>
              </div>
              <p className="text-xs text-faint">{t.t('l9.community.reportNote2')}</p>
            </form>
          ) : null}

          <CopiesSection
            copies={view.copies}
            t={t}
            onCredit={(id, visible) =>
              void post({ action: 'credit', id, visible }, 'l9.community.creditSet')
            }
          />

          {canReview ? (
            <>
              <h3 className="text-sm font-medium">{t.t('l9.community.queue')}</h3>
              <label className="block max-w-xs space-y-1 text-xs text-faint">
                {t.t('l9.community.reason')}
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                >
                  <option value="safety">{t.t('l9.community.reason.safety')}</option>
                  <option value="no_answer">{t.t('l9.community.reason.noAnswer')}</option>
                  <option value="missing_language">{t.t('l9.community.reason.language')}</option>
                  <option value="links">{t.t('l9.community.reason.links')}</option>
                  <option value="other">{t.t('l9.community.reason.other')}</option>
                </select>
              </label>
              {view.queue === null || view.queue.length === 0 ? (
                <p className="text-sm text-faint">{t.t('l9.community.queueEmpty')}</p>
              ) : (
                <ul className="space-y-2">
                  {view.queue.map((item) => (
                    <li
                      key={item.id}
                      className="space-y-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-3 backdrop-blur transition-colors duration-200"
                      data-testid="community-queue-item"
                    >
                      <p className="text-sm font-medium">{t.t(`l9.community.kind.${item.kind}`)}</p>
                      <p className="text-xs text-faint">
                        {item.author} · {item.language} ·{' '}
                        {t.t('l9.community.cards', { n: item.cards.length })}
                      </p>
                      {item.id === view.item?.id && view.reportCount > 0 ? (
                        <div className="space-y-1">
                          <p className="text-xs text-faint">
                            {t.t('l9.community.reportCount', { n: view.reportCount })}
                          </p>
                          <ul className="space-y-1">
                            {(view.reports ?? []).map((r) => (
                              <li key={r.id} className="text-xs text-faint">
                                {r.reporter ?? ''} ·{' '}
                                {t.t(`l9.community.reportReason.${r.reasonCode}`)}
                                {r.state === 'open' ? null : ` · ${r.state}`}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void post(
                              { action: 'review', id: item.id, decision: 'list', reason },
                              'l9.community.listedDone',
                            )
                          }
                        >
                          {t.t('l9.community.list')}
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={busy}
                          onClick={() =>
                            void post(
                              { action: 'review', id: item.id, decision: 'changes', reason },
                              'l9.community.changesDone',
                            )
                          }
                        >
                          {t.t('l9.community.changes')}
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={busy}
                          onClick={() =>
                            void post(
                              { action: 'review', id: item.id, decision: 'reject', reason },
                              'l9.community.rejectedDone',
                            )
                          }
                        >
                          {t.t('l9.community.reject')}
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : null}
        </>
      )}
    </Panel>
  )
}
