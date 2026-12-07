'use client'
/**
 * The publish surface (spec 04 PGS-290, PGS-291, PGS-293, PGS-295).
 *
 * `PublishControl` is the button in the page toolbar: it shows a published badge and opens the
 * dialog. `PublishDialog` is the dialog: the switch, the address with copy and regenerate, whether
 * children publish too, the property visibility list, the indexing toggle with its warning, the
 * expiry date, the private block count and the one sentence that says who can read the page.
 *
 * Every change reloads the saved state, so the dialog never shows a setting the server refused.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { pagesRequest } from '@/lib/pages-api'
import { useModalOverlay } from '@/lib/modal-overlay'
import { FocusTrap } from '@/ui/FocusTrap'
import './pages-lane-catalogs'

export type PublishStatus = 'off' | 'live' | 'gone'

export interface PublishState {
  status: PublishStatus
  token: string | null
  address: string | null
  includeChildren: boolean
  searchIndex: boolean
  visibleProperties: string[]
  /** True only in the response that created or regenerated the address; the row stores its hash. */
  addressKnown?: boolean
  publishedAt: number | null
  expiresAt: number | null
  revokedAt: number | null
  revokedBy: string | null
  revokedReason: string | null
}

export interface PublishPageInfo {
  id: string
  title: string
  locked: boolean
  hasChildren: boolean
  privateBlockCount: number
  properties: string[]
}

export interface PublishPayload {
  publish: PublishState
  page: PublishPageInfo
  linkState: 'off' | 'workspace' | 'anyone'
  canPublish: boolean
  rules: { visible: string[]; never: string[] }
}

type T = (key: string, params?: Record<string, string | number>) => string

/** The badge text for a state, or null when the page is not published. */
export function publishBadgeKey(state: PublishState | null): string | null {
  if (!state) return null
  if (state.status === 'live') return 'publish.badge.live'
  if (state.status === 'gone') return 'publish.badge.gone'
  return null
}

/**
 * True when the toolbar control should send the person to Share instead of opening the dialog:
 * the page is not shared publicly yet and is not live, so the dialog could only refuse. A live page
 * keeps the control even if its share row changed, because taking it down must stay reachable.
 */
export function publishNeedsShare(payload: PublishPayload | null): boolean {
  if (!payload) return false
  if (payload.publish.status === 'live') return false
  return payload.linkState !== 'anyone'
}

/** The full address a person can paste, from the path the server returns. */
export function absoluteAddress(address: string | null): string | null {
  if (!address) return null
  if (/^https?:\/\//i.test(address)) return address
  if (typeof window === 'undefined') return address
  return `${window.location.origin}${address}`
}

const field =
  'min-h-11 w-full rounded-lg border border-neutral-300 bg-transparent px-2 dark:border-neutral-600'
const btn = 'min-h-11 rounded-lg border border-neutral-300 px-3 text-sm dark:border-neutral-600'

/**
 * The pill that says a page is live, or was taken down. One definition, because the page header and
 * the toolbar control both show it and two copies of a status are two chances to disagree.
 */
export function PublishedBadge({
  t,
  status = 'live',
}: {
  t: T
  status?: Exclude<PublishStatus, 'off'>
}) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-700 dark:text-emerald-300">
      <span aria-hidden>●</span>
      {/* Both branches are literals, so each is written as its own call: a key chosen inside a
          ternary is invisible to the subset generator, which then drops it and paints the raw
          dotted key on the badge. */}
      {status === 'live' ? t('publish.badge.live') : t('publish.badge.gone')}
    </span>
  )
}

export function PublishControl({
  workspaceId,
  pageId,
  t,
  onRequestShare,
  onPublishedChange,
}: {
  workspaceId: string
  pageId: string
  t: T
  /** Open the share surface beside this control; the page has to be link-shared to publish. */
  onRequestShare: () => void
  /**
   * Told what the server says about this page, so the tree row and the page header can mark it
   * without a second read. Held in a ref: an inline callback from the host would otherwise rebuild
   * `load` on every render and the read would loop.
   */
  onPublishedChange?: (pageId: string, published: boolean) => void
}) {
  const [payload, setPayload] = useState<PublishPayload | null>(null)
  const [open, setOpen] = useState(false)
  const notify = useRef(onPublishedChange)
  // Assigned in an effect, not during render: the host may pass a fresh arrow every render and the
  // read must still not see a stale callback.
  useEffect(() => {
    notify.current = onPublishedChange
  })

  const load = useCallback(async () => {
    try {
      const next = await pagesRequest<PublishPayload>(
        `pages/${encodeURIComponent(pageId)}/publish`,
        workspaceId,
      )
      setPayload(next)
      notify.current?.(pageId, next.publish.status === 'live')
    } catch {
      // A failed read leaves the control on its plain "Publish" label; the dialog reports its own
      // load failure rather than this button guessing at a refusal.
      setPayload(null)
    }
  }, [pageId, workspaceId])

  useEffect(() => {
    void load()
  }, [load])

  const badge = publishBadgeKey(payload?.publish ?? null)
  const needsShare = publishNeedsShare(payload)
  return (
    <>
      <button
        type="button"
        onClick={() => (needsShare ? onRequestShare() : setOpen(true))}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-neutral-300/80 px-4 text-sm text-neutral-800 transition-colors hover:bg-neutral-900/5 dark:border-neutral-600/80 dark:text-neutral-200 dark:hover:bg-white/10"
      >
        {needsShare ? t('publish.shareFirst') : t('publish.open')}
        {badge ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-700 dark:text-emerald-300">
            <span aria-hidden>●</span>
            {badge === 'publish.badge.live' ? t('publish.badge.live') : t('publish.badge.gone')}
          </span>
        ) : null}
      </button>
      {needsShare ? null : (
        <PublishDialog
          workspaceId={workspaceId}
          pageId={pageId}
          open={open}
          onClose={() => {
            setOpen(false)
            void load()
          }}
          t={t}
        />
      )}
    </>
  )
}

export function PublishDialog({
  workspaceId,
  pageId,
  open,
  onClose,
  t,
}: {
  workspaceId: string
  pageId: string
  open: boolean
  onClose: () => void
  t: T
}) {
  const [payload, setPayload] = useState<PublishPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [expiry, setExpiry] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const next = await pagesRequest<PublishPayload>(
        `pages/${encodeURIComponent(pageId)}/publish`,
        workspaceId,
      )
      setPayload(next)
      setExpiry(
        next.publish.expiresAt ? new Date(next.publish.expiresAt).toISOString().slice(0, 10) : '',
      )
      setError(null)
    } catch {
      setError(t('publish.error.load'))
    } finally {
      setLoading(false)
    }
  }, [pageId, t, workspaceId])

  useEffect(() => {
    if (open) void load()
  }, [open, load])

  const run = useCallback(
    async (method: 'POST' | 'PATCH' | 'DELETE', body?: unknown) => {
      setBusy(true)
      setError(null)
      try {
        await pagesRequest(`pages/${encodeURIComponent(pageId)}/publish`, workspaceId, method, body)
        await load()
      } catch (failure) {
        const message = failure instanceof Error ? failure.message : ''
        setError(
          message.includes('link_not_public')
            ? t('publish.refusal.link_not_public')
            : t('publish.error.save'),
        )
      } finally {
        setBusy(false)
      }
    },
    [load, pageId, t, workspaceId],
  )

  const rootRef = useRef<HTMLElement | null>(null)
  useModalOverlay(rootRef, open)

  if (!open) return null

  const state = payload?.publish ?? null
  const page = payload?.page ?? null
  const live = state?.status === 'live'
  const address = absoluteAddress(state?.address ?? null)
  const zone = (() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone
    } catch {
      return 'UTC'
    }
  })()

  return (
    <FocusTrap
      onEscape={onClose}
      nodeRef={rootRef}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('publish.title')}
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl dark:bg-neutral-900 sm:rounded-2xl"
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold">{t('publish.title')}</h2>
          <button type="button" className={btn} onClick={onClose}>
            {t('publish.close')}
          </button>
        </div>

        {loading ? <p className="text-sm opacity-70">{t('publish.loading')}</p> : null}
        {error ? (
          <p
            role="alert"
            className="mb-3 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger-text"
          >
            {error}
          </p>
        ) : null}

        {page && !payload?.canPublish ? (
          <p className="mb-3 rounded-lg bg-amber-500/10 px-3 py-2 text-sm">
            {page.locked ? t('publish.refusal.page_locked') : t('publish.refusal.link_not_public')}
          </p>
        ) : null}

        {state ? (
          <div className="space-y-4">
            <p className="text-sm opacity-80">{t('publish.anyoneSentence')}</p>

            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium">{t('publish.switch')}</span>
              <button
                type="button"
                role="switch"
                aria-checked={live}
                aria-label={t('publish.switch')}
                disabled={busy || (!payload?.canPublish && !live)}
                onClick={() =>
                  live
                    ? void run('DELETE', {})
                    : void run('POST', { includeChildren: page?.hasChildren ? true : undefined })
                }
                className={`relative h-7 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 w-12 shrink-0 rounded-full transition-colors ${
                  live ? 'bg-emerald-500' : 'bg-neutral-300 dark:bg-neutral-700'
                } disabled:opacity-50`}
              >
                <span
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-[transform,opacity,box-shadow] ${
                    live ? 'start-6' : 'start-1'
                  }`}
                />
              </button>
            </div>

            {live && address ? (
              <div className="space-y-2">
                <label className="block text-sm font-medium">
                  {t('publish.address')}
                  <input
                    readOnly
                    dir="ltr"
                    value={address}
                    className={`${field} mt-1 font-mono text-sm`}
                    onFocus={(event) => event.currentTarget.select()}
                  />
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={btn}
                    onClick={() => {
                      void navigator.clipboard?.writeText(address)
                      setCopied(true)
                      window.setTimeout(() => setCopied(false), 1500)
                    }}
                  >
                    {copied ? t('publish.copied') : t('publish.copy')}
                  </button>
                  <button
                    type="button"
                    className={btn}
                    disabled={busy}
                    onClick={() => void run('POST', { regenerate: true })}
                  >
                    {t('publish.regenerate')}
                  </button>
                  <a className={btn} href={address} target="_blank" rel="noreferrer noopener">
                    {t('publish.openReader')}
                  </a>
                </div>
              </div>
            ) : null}

            {live && !address ? (
              <div className="space-y-2">
                <p className="rounded-lg bg-neutral-500/10 px-3 py-2 text-sm">
                  {t('publish.addressLost')}
                </p>
                <button
                  type="button"
                  className={btn}
                  disabled={busy}
                  onClick={() => void run('POST', { regenerate: true })}
                >
                  {t('publish.regenerate')}
                </button>
              </div>
            ) : null}

            {state.status === 'gone' ? (
              <p className="rounded-lg bg-neutral-500/10 px-3 py-2 text-sm">{t('publish.gone')}</p>
            ) : null}

            {live ? (
              <>
                {page?.hasChildren ? (
                  <label className="flex items-start gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
                    <input
                      type="checkbox"
                      checked={state.includeChildren}
                      disabled={busy}
                      onChange={(event) =>
                        void run('PATCH', { includeChildren: event.target.checked })
                      }
                    />
                    <span>
                      {t('publish.includeChildren')}
                      <span className="block opacity-70">{t('publish.includeChildrenHint')}</span>
                    </span>
                  </label>
                ) : null}

                <label className="flex items-start gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
                  <input
                    type="checkbox"
                    checked={state.searchIndex}
                    disabled={busy}
                    onChange={(event) => void run('PATCH', { searchIndex: event.target.checked })}
                  />
                  <span>
                    {t('publish.searchIndex')}
                    <span className="block opacity-70">{t('publish.searchIndexHint')}</span>
                  </span>
                </label>

                <div className="text-sm">
                  <span className="font-medium">{t('publish.properties')}</span>
                  <span className="block opacity-70">{t('publish.propertiesHint')}</span>
                  {page && page.properties.length > 0 ? (
                    <ul className="mt-1 space-y-1">
                      {page.properties.map((key) => (
                        <li key={key}>
                          <label className="flex items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
                            <input
                              type="checkbox"
                              checked={state.visibleProperties.includes(key)}
                              disabled={busy}
                              onChange={(event) => {
                                const next = event.target.checked
                                  ? [...state.visibleProperties, key]
                                  : state.visibleProperties.filter((k) => k !== key)
                                void run('PATCH', { visibleProperties: next })
                              }}
                            />
                            <span dir="auto">{key}</span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 opacity-70">{t('publish.noProperties')}</p>
                  )}
                </div>

                <label className="block text-sm font-medium">
                  {t('publish.expiry')}
                  <input
                    type="date"
                    dir="ltr"
                    value={expiry}
                    disabled={busy}
                    className={`${field} mt-1`}
                    onChange={(event) => {
                      const value = event.target.value
                      setExpiry(value)
                      void run('PATCH', {
                        expiresAt: value === '' ? null : value,
                        timeZone: zone,
                      })
                    }}
                  />
                  <span className="mt-1 block font-normal opacity-70">
                    {t('publish.expiryHint')}
                  </span>
                </label>

                <p className="text-sm opacity-80">
                  {(page?.privateBlockCount ?? 0) === 0
                    ? t('publish.privateCountNone')
                    : t('publish.privateCount', { count: page?.privateBlockCount ?? 0 })}
                </p>
                <ul className="list-disc space-y-1 ps-5 text-sm opacity-80">
                  {[...(payload?.rules?.visible ?? []), ...(payload?.rules?.never ?? [])].map(
                    (key) => (
                      <li key={key}>{t(key)}</li>
                    ),
                  )}
                </ul>
              </>
            ) : null}
          </div>
        ) : null}
      </div>
    </FocusTrap>
  )
}
