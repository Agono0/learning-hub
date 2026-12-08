'use client'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { pagesRequest } from '@/lib/pages-api'
import { FocusTrap } from '@/ui/FocusTrap'
import { useModalOverlay } from '@/lib/modal-overlay'
import { useAppTranslator } from '@/lib/use-app-translator'

export type ShareLevel = 'full' | 'edit' | 'comment' | 'view'
export type LinkState = 'off' | 'workspace' | 'anyone'

export interface SharePerson {
  id: string
  displayName: string
  level: ShareLevel
  isOwner: boolean
}

export interface ShareState {
  inheritPermissions: boolean
  broken: boolean
  link: { state: LinkState; level: 'view' | 'comment'; address: string | null }
  linkStates: { state: LinkState; enabled: boolean; reasonKey: string | null }[]
  people: SharePerson[]
}

/**
 * The role a refusal names, as the key that says it (PRM-084 rule 2).
 *
 * A map of sentences here is the case a screen cannot test: a value that is a key and a value that is
 * a sentence look identical until the page is not English. The name carries KEY so the subset
 * generator sees these values, and every one resolves through `share.level.*`.
 */
const ROLE_LABEL_KEY: Record<string, string> = {
  owner: 'share.level.full',
  admin: 'share.level.full',
  editor: 'share.level.edit',
  commenter: 'share.level.comment',
  viewer: 'share.level.view',
}

/** A refusal the server sent with a code and the parent it came from (PRM-084). */
export interface InheritanceRefusal {
  code: 'above_parent' | 'conflicts_with_parent'
  parentRole: string | null
  parentPageId: string | null
}

const LEVEL_LABEL_KEY: Record<ShareLevel, string> = {
  full: 'share.level.full',
  edit: 'share.level.edit',
  comment: 'share.level.comment',
  view: 'share.level.view',
}

const LINK_LABEL_KEY: Record<LinkState, string> = {
  off: 'm1.share.dialog.link.off',
  workspace: 'm1.share.dialog.link.workspace',
  anyone: 'm1.share.dialog.link.anyone',
}

/** The address the dialog shows for the link, or null while the link is off. */
export function shareUrl(address: string | null): string | null {
  const t = useAppTranslator().t
  return address ? `https://app.learning-hub.local/s/${address}` : null
}

/** The refusal a failed grant carries, or null when the failure was something else. */
export function inheritanceRefusalFrom(error: unknown): InheritanceRefusal | null {
  const candidate = error as { code?: unknown; detail?: unknown } | null
  if (!candidate || typeof candidate.code !== 'string') return null
  if (candidate.code !== 'above_parent' && candidate.code !== 'conflicts_with_parent') return null
  const detail = (candidate.detail ?? {}) as { parentRole?: unknown; parentPageId?: unknown }
  return {
    code: candidate.code,
    parentRole: typeof detail.parentRole === 'string' ? detail.parentRole : null,
    parentPageId: typeof detail.parentPageId === 'string' ? detail.parentPageId : null,
  }
}

/**
 * The share dialog: who can open the page, the link row, and the inheritance line. Each change
 * reloads the saved state, so the dialog never shows a level the server refused.
 */
export function ShareDialogView({
  open,
  state,
  loading,
  error,
  refusal = null,
  onClose,
  onLevelChange,
  onRemove,
  onAdd,
  onSetLink,
  onRevoke,
  onBreak,
  onRestore,
  onOpenParent,
  needsRestoreConfirm,
  busy,
}: {
  open: boolean
  state: ShareState | null
  loading: boolean
  error: string | null
  /** Set when the last change was refused by the page above; shown instead of the plain error. */
  refusal?: InheritanceRefusal | null
  onOpenParent?: (pageId: string) => void
  onClose: () => void
  onLevelChange: (person: SharePerson, level: ShareLevel) => void
  onRemove: (person: SharePerson) => void
  onAdd: (principalId: string, level: ShareLevel) => void
  onSetLink: (state: LinkState, level?: 'view' | 'comment') => void
  onRevoke: () => void
  onBreak: () => void
  onRestore: () => void
  needsRestoreConfirm: boolean
  busy: boolean
}) {
  const { t } = useAppTranslator()
  const [adding, setAdding] = useState('')
  const [newLevel, setNewLevel] = useState<ShareLevel>('comment')
  const rootRef = useRef<HTMLDivElement | null>(null)
  useModalOverlay(rootRef, true)
  if (!open) return null

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/20 p-4 backdrop-blur-sm"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('l2.share.dialog.aria')}
        data-testid="share-dialog"
        className="w-full max-w-lg rounded-2xl border border-white/60 bg-white/90 p-5 shadow-xl outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/30 dark:focus-visible:ring-white/30 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/90"
      >
        <FocusTrap className="contents" onEscape={onClose}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-medium text-neutral-900 dark:text-neutral-100">
                {t('l2.share.dialog.aria')}
              </h2>
              {state ? (
                <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                  {state.broken
                    ? t('m1.share.dialog.broken')
                    : t('m1.share.dialog.inherited')}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 rounded-xl px-3 text-sm text-neutral-600 hover:bg-neutral-900/5 dark:text-neutral-300 dark:hover:bg-white/10"
            >
              {t('m1.share.dialog.close')}
            </button>
          </div>

          {refusal ? (
            <p
              role="alert"
              data-testid="share-inheritance-refusal"
              className="mt-3 text-sm text-rose-600 dark:text-rose-400"
            >
              {refusal.code === 'above_parent' ? (
                <>
                  {t('m1.share.dialog.refusal.above')}{' '}
                  {refusal.parentRole && ROLE_LABEL_KEY[refusal.parentRole]
                    ? `${t('m1.share.dialog.refusal.gives')} ${t(ROLE_LABEL_KEY[refusal.parentRole])}.`
                    : t('m1.share.dialog.refusal.givesNothing')}
                </>
              ) : (
                t('m1.share.dialog.refusal.denied')
              )}{' '}
              {refusal.parentPageId && onOpenParent ? (
                <button
                  type="button"
                  onClick={() => onOpenParent(refusal.parentPageId!)}
                  className="underline underline-offset-2"
                >
                  {t('m1.share.dialog.refusal.openParent')}
                </button>
              ) : null}
            </p>
          ) : error ? (
            <p dir="auto" role="alert" className="mt-3 text-sm text-rose-600 dark:text-rose-400">
              {error}
            </p>
          ) : null}

          {loading ? (
            <p
              data-testid="share-loading"
              aria-live="polite"
              className="mt-4 text-sm text-neutral-500"
            >
              {t('m1.share.dialog.loading')}
            </p>
          ) : null}

          {state ? (
            <>
              <ul data-testid="share-people" className="mt-4 space-y-2">
                {state.people.length === 0 ? (
                  <li className="text-sm text-neutral-500 dark:text-neutral-400">
                    {t('m1.share.dialog.people.empty')}
                  </li>
                ) : (
                  state.people.map((person) => (
                    <li
                      key={person.id}
                      className="flex min-h-11 items-center justify-between gap-3 rounded-xl bg-neutral-900/[0.03] px-3 dark:bg-white/5"
                    >
                      <span className="truncate text-sm text-start text-neutral-800 dark:text-neutral-200">
                        {person.displayName}
                        {person.isOwner ? (
                          <span className="ms-2 text-xs text-neutral-500 dark:text-neutral-400">
                            {t('m1.share.dialog.people.owner')}
                          </span>
                        ) : null}
                      </span>
                      <span className="flex items-center gap-2">
                        <label className="sr-only" htmlFor={`level-${person.id}`}>
                          {t('m1.share.dialog.people.levelFor')} {person.displayName}
                        </label>
                        <select
                          id={`level-${person.id}`}
                          value={person.level}
                          disabled={busy}
                          onChange={(event) =>
                            onLevelChange(person, event.target.value as ShareLevel)
                          }
                          className="min-h-9 rounded-lg border border-neutral-200/80 bg-white/80 px-2 text-sm text-neutral-800 dark:border-neutral-700/70 dark:bg-neutral-900/70 dark:text-neutral-100"
                        >
                          {(Object.keys(LEVEL_LABEL_KEY) as ShareLevel[]).map((level) => (
                            <option key={level} value={level}>
                              {t(LEVEL_LABEL_KEY[level])}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => onRemove(person)}
                          disabled={busy}
                          className="min-h-9 rounded-lg px-2 text-sm text-neutral-500 hover:bg-neutral-900/5 dark:text-neutral-400 dark:hover:bg-white/10"
                        >
                          {t('m1.share.dialog.people.remove')}
                        </button>
                      </span>
                    </li>
                  ))
                )}
              </ul>

              <form
                className="mt-4 flex items-center gap-2"
                onSubmit={(event) => {
                  event.preventDefault()
                  const value = adding.trim()
                  if (value.length === 0) return
                  onAdd(value, newLevel)
                  setAdding('')
                }}
              >
                <label htmlFor="share-add" className="sr-only">
                  {t('m1.share.dialog.add.label')}
                </label>
                <input
                  id="share-add"
                  value={adding}
                  onChange={(event) => setAdding(event.target.value)}
                  placeholder={t('m1.share.dialog.add.placeholder')}
                  className="min-h-11 flex-1 rounded-xl border border-neutral-200/80 bg-white/80 px-3 text-sm text-start text-neutral-800 placeholder:text-neutral-400 dark:border-neutral-700/70 dark:bg-neutral-900/70 dark:text-neutral-100"
                />
                <label htmlFor="share-add-level" className="sr-only">
                  {t('m1.share.dialog.add.level')}
                </label>
                <select
                  id="share-add-level"
                  value={newLevel}
                  onChange={(event) => setNewLevel(event.target.value as ShareLevel)}
                  className="min-h-11 rounded-xl border border-neutral-200/80 bg-white/80 px-2 text-sm dark:border-neutral-700/70 dark:bg-neutral-900/70"
                >
                  {(Object.keys(LEVEL_LABEL_KEY) as ShareLevel[]).map((level) => (
                    <option key={level} value={level}>
                      {t(LEVEL_LABEL_KEY[level])}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={busy || adding.trim().length === 0}
                  className="min-h-11 rounded-xl bg-neutral-900 px-4 text-sm font-medium text-white disabled:opacity-40 dark:bg-white dark:text-neutral-900"
                >
                  {t('m1.share.dialog.add.submit')}
                </button>
              </form>

              <section className="mt-5 rounded-xl border border-neutral-200/70 p-3 dark:border-neutral-700/60">
                <h3 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">{t('m1.share.dialog.link.title')}</h3>
                <label htmlFor="share-link-state" className="sr-only">
                  {t('m1.share.dialog.link.who')}
                </label>
                <select
                  id="share-link-state"
                  value={state.link.state}
                  disabled={busy}
                  onChange={(event) => onSetLink(event.target.value as LinkState)}
                  className="mt-2 min-h-11 w-full rounded-xl border border-neutral-200/80 bg-white/80 px-2 text-sm dark:border-neutral-700/70 dark:bg-neutral-900/70"
                >
                  {state.linkStates.map((option) => (
                    <option key={option.state} value={option.state} disabled={!option.enabled}>
                      {t(LINK_LABEL_KEY[option.state])}
                    </option>
                  ))}
                </select>
                {state.link.state !== 'off' ? (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <label htmlFor="share-link-level" className="sr-only">
                      {t('m1.share.dialog.link.allows')}
                    </label>
                    <select
                      id="share-link-level"
                      value={state.link.level}
                      disabled={busy}
                      onChange={(event) =>
                        onSetLink(state.link.state, event.target.value as 'view' | 'comment')
                      }
                      className="min-h-11 rounded-xl border border-neutral-200/80 bg-white/80 px-2 text-sm dark:border-neutral-700/70 dark:bg-neutral-900/70"
                    >
                      <option value="view">{t('share.level.view')}</option>
                      <option value="comment">{t('share.level.comment')}</option>
                    </select>
                    <code
                      data-testid="share-link-url"
                      className="min-w-0 flex-1 truncate rounded-lg bg-neutral-900/[0.04] px-2 py-2 text-xs text-neutral-600 dark:bg-white/5 dark:text-neutral-300"
                    >
                      {shareUrl(state.link.address) ?? t('m1.share.dialog.link.creating')}
                    </code>
                    <button
                      type="button"
                      onClick={onRevoke}
                      disabled={busy}
                      className="min-h-11 rounded-xl px-3 text-sm text-neutral-600 hover:bg-neutral-900/5 dark:text-neutral-300 dark:hover:bg-white/10"
                    >
                      {t('m1.share.dialog.link.revoke')}
                    </button>
                  </div>
                ) : null}
              </section>

              <div className="mt-5 flex items-center justify-between gap-3">
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  {state.broken
                    ? t('m1.share.dialog.restore.why')
                    : t('m1.share.dialog.break.why')}
                </p>
                <button
                  type="button"
                  onClick={state.broken ? onRestore : onBreak}
                  disabled={busy}
                  className="min-h-11 rounded-xl border border-neutral-300/80 px-3 text-sm text-neutral-800 dark:border-neutral-600/80 dark:text-neutral-200"
                >
                  {state.broken
                    ? t('m1.share.dialog.restore.action')
                    : t('m1.share.dialog.break.action')}
                </button>
              </div>
              {needsRestoreConfirm ? (
                <p
                  role="alert"
                  data-testid="share-restore-confirm"
                  className="mt-2 text-sm text-amber-700 dark:text-amber-400"
                >
                  {t('m1.share.dialog.restore.confirm')}
                </p>
              ) : null}
            </>
          ) : null}
        </FocusTrap>
      </div>
    </div>
  )
}

/** The dialog wired to the permission routes. */
export function ShareDialog({
  workspaceId,
  pageId,
  open,
  onClose,
  onOpenParent,
}: {
  workspaceId: string
  pageId: string
  open: boolean
  onClose: () => void
  /** Opens another page, so the dialog can point at the page that set the ceiling. */
  onOpenParent?: (pageId: string) => void
}) {
  const [state, setState] = useState<ShareState | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [refusal, setRefusal] = useState<InheritanceRefusal | null>(null)
  const [needsRestoreConfirm, setNeedsRestoreConfirm] = useState(false)
  const { t } = useAppTranslator()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setState(
        await pagesRequest<ShareState>(
          `pages/${encodeURIComponent(pageId)}/permissions`,
          workspaceId,
        ),
      )
      setError(null)
    } catch {
      setError(t('m1.share.settingsNotLoaded'))
    } finally {
      setLoading(false)
    }
  }, [pageId, workspaceId, t])

  useEffect(() => {
    if (open) void load()
  }, [open, load])

  const run = useCallback(
    async (path: string, method: 'POST' | 'PATCH' | 'DELETE', body?: unknown) => {
      setBusy(true)
      setError(null)
      setRefusal(null)
      try {
        await pagesRequest(path, workspaceId, method, body)
        await load()
      } catch (caught) {
        // A refusal from the page above names the ceiling and the page it came from (PRM-084).
        const refused = inheritanceRefusalFrom(caught)
        if (refused) {
          setRefusal(refused)
          return
        }
        setError(t('m1.share.changeNotSaved'))
      } finally {
        setBusy(false)
      }
    },
    [workspaceId, load, t],
  )

  return (
    <ShareDialogView
      open={open}
      state={state}
      loading={loading}
      busy={busy}
      error={error}
      refusal={refusal}
      onOpenParent={onOpenParent}
      needsRestoreConfirm={needsRestoreConfirm}
      onClose={onClose}
      onLevelChange={(person, level) =>
        void run(`pages/${encodeURIComponent(pageId)}/grants`, 'POST', {
          principalId: person.id,
          level,
        })
      }
      onRemove={(person) =>
        void run(
          `pages/${encodeURIComponent(pageId)}/grants?principalId=${encodeURIComponent(person.id)}`,
          'DELETE',
        )
      }
      onAdd={(principalId, level) =>
        void run(`pages/${encodeURIComponent(pageId)}/grants`, 'POST', { principalId, level })
      }
      onSetLink={(linkState, level) =>
        void run(`pages/${encodeURIComponent(pageId)}/link-access`, 'POST', {
          state: linkState,
          level,
        })
      }
      onRevoke={() => void run(`pages/${encodeURIComponent(pageId)}/link-access/revoke`, 'POST')}
      onBreak={() =>
        void run(`pages/${encodeURIComponent(pageId)}/permissions`, 'POST', { inherit: false })
      }
      onRestore={() => {
        const next = !needsRestoreConfirm
        setNeedsRestoreConfirm(next)
        void run(`pages/${encodeURIComponent(pageId)}/permissions`, 'POST', {
          inherit: true,
          confirm: !next,
        })
      }}
    />
  )
}
