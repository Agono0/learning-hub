'use client'

/**
 * The sites workspace (spec 14.4 SIT-001 to SIT-008): the owner's list, the publish sheet with the
 * page ticks, the access mode, the indexing switch, the link actions and the wiki markers.
 *
 * The sheet never claims more than the server did: a page that is not ticked is listed as not
 * published, and the count of pages added since the last publish is the server's own number.
 */
import React, { useCallback, useEffect, useState } from 'react'
import type { Translator } from '@learning-hub/core/i18n/index'
import { switchingToViewWarns } from '@learning-hub/core/sites'
import { Badge, Button, Callout, EmptyState, SelectField, Sheet, TextField, Toggle } from '@/ui'
import { ConfirmDialog } from '@/ui/ConfirmDialog'
import { SiteNavPanel } from './SiteNavPanel'
import { SiteReviewQueue } from './SiteReviewQueue'
import {
  sitesApi,
  type SiteDatabaseSheetView,
  type SiteSummaryView,
  type SiteView,
} from '@/lib/sites-api'
import { MotionSurface } from '@/motion'
import { SiteLanguagesPanel } from './SiteLanguagesPanel'
import { HubApiError, apiGet } from '@/lib/transport'
import './sites-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

/** A page that still needs approval before its site can publish (spec 09 COL-038 rule 5). */
export interface WaitingPage {
  pageId: string
  title: string
  required: number
  approved: number
}

/** The pages a refused publish names, or null when the refusal was for another reason. */
export function waitingPages(err: unknown): WaitingPage[] | null {
  if (!(err instanceof HubApiError) || err.status !== 409) return null
  const detail = err.detail as { messageId?: string; pages?: WaitingPage[] } | undefined
  if (detail?.messageId !== 'approvals.publish.blocked' || !Array.isArray(detail.pages)) return null
  return detail.pages
}

export function SitesWorkspace({ t, workspaceId }: { t: Translator['t']; workspaceId: string }) {
  const [list, setList] = useState<SiteSummaryView[] | null>(null)
  const [error, setError] = useState(false)
  const [open, setOpen] = useState<SiteView | null>(null)
  const [waiting, setWaiting] = useState<WaitingPage[] | null>(null)
  const [creating, setCreating] = useState(false)
  const [rootPageId, setRootPageId] = useState('')
  const [title, setTitle] = useState('')
  const [pages, setPages] = useState<{ id: string; title: string }[] | null>(null)
  const [pagesFailed, setPagesFailed] = useState(false)
  // The create sheet picks the root page from the workspace tree. Nothing on this page lists page
  // ids, so a typed id left the page's one action impossible to complete from the page (#2272).
  const loadPages = useCallback(() => {
    setPagesFailed(false)
    apiGet<{ pages: { id: string; title?: string }[] }>(
      `/api/pages?workspaceId=${encodeURIComponent(workspaceId)}`,
    ).then(
      (r) =>
        setPages(r.pages.map((page) => ({ id: page.id, title: page.title?.trim() || page.id }))),
      () => setPagesFailed(true),
    )
  }, [workspaceId])
  useEffect(() => {
    if (creating) loadPages()
  }, [creating, loadPages])
  // One confirmation surface for the sheet's irreversible actions (#2314): the copy already
  // shipped for each one, so the dialog only has to show it.
  // `run` returns its request so the dialog can stay open until the answer lands (#2794): closing
  // on the click made a refused delete look exactly like a done one, and the rejection went nowhere.
  const [confirm, setConfirm] = useState<{
    title: string
    description: string
    label: string
    fail: string
    run: () => Promise<unknown>
  } | null>(null)
  const [confirmPending, setConfirmPending] = useState(false)
  const [confirmError, setConfirmError] = useState<string | null>(null)
  // Every ask starts from the question, never from the previous action's failure.
  const askConfirm = (next: NonNullable<typeof confirm>) => {
    setConfirmError(null)
    setConfirm(next)
  }
  // Failures raised inside the publish sheet are drawn in the sheet. The list-level banner sits on
  // the page behind an inert, open sheet, so nobody ever read it (#2794).
  const [sheetError, setSheetError] = useState<string | null>(null)
  const [createError, setCreateError] = useState<string | null>(null)
  // A switch from edit to view waits for the owner's confirmation (SIT-002 rule 5).
  const [pendingView, setPendingView] = useState(false)
  /**
   * The action whose request is in flight. A second tap while one is running sends a second
   * request, and on this page that is not cosmetic: a second rotate replaces the public id the
   * first one had just made valid. Every async control is disabled until the request settles
   * (#6027).
   */
  const [pending, setPending] = useState<string | null>(null)
  /**
   * Which action failed and why. One boolean for fourteen failures said "something did not land"
   * and left the reader to guess which of a dozen controls to retry (#6028); the label names the
   * action and `writeFailureText` says what happened to it.
   */
  const [failure, setFailure] = useState<{ label: string; err: unknown } | null>(null)
  const fail = useCallback((label: string, err: unknown) => setFailure({ label, err }), [])
  const busy = pending !== null
  const run = useCallback(
    async (id: string, action: () => Promise<unknown>) => {
      if (pending !== null) return
      setFailure(null)
      setPending(id)
      try {
        await action()
      } finally {
        setPending(null)
      }
    },
    [pending],
  )
  const [editorsText, setEditorsText] = useState('')
  const [copied, setCopied] = useState(false)

  const load = useCallback(() => {
    setError(false)
    sitesApi.list(workspaceId).then(setList, () => setError(true))
  }, [workspaceId])
  useEffect(load, [load])

  const refresh = (site: SiteView) => {
    setOpen(site)
    setPendingView(false)
    setEditorsText(site.editors.join(', '))
    load()
  }

  const create = async () => {
    setCreateError(null)
    try {
      const site = await sitesApi.create({ workspaceId, rootPageId: rootPageId.trim(), title })
      setCreating(false)
      setRootPageId('')
      setTitle('')
      refresh(site)
    } catch {
      // The sheet keeps the fields the reader typed, and says the create did not run.
      setCreateError(t('l7.sites.create.failed'))
    }
  }

  // With no sites, the empty state carries the one action that adds the first site (#2268), so the
  // top-right button is not repeated above it. Loading and failed reads keep the top-right button.
  const isEmpty = list !== null && list.length === 0
  return (
    <div className="space-y-4" data-empty-page={isEmpty ? '' : undefined}>
      {!isEmpty && (
        <div className="flex justify-end">
          <Button
            onClick={() => {
              setCreateError(null)
              setCreating(true)
            }}
          >
            {t('l7.sites.new')}
          </Button>
        </div>
      )}
      {error && (
        <Callout tone="danger" title={t('l7.sites.list.failed')}>
          <div className="mt-2">
            <Button onClick={load}>{t('l7.sites.retry')}</Button>
          </div>
        </Callout>
      )}
      {failure && (
        <Callout tone="danger" title={t(failure.label)}>
          <p className="mt-1 text-sm">{writeFailureText(failure.err, 'failure.what.change')}</p>
        </Callout>
      )}
      {list === null && !error && <p className="text-sm text-tertiary">{t('l7.common.loading')}</p>}
      {isEmpty && (
        <EmptyState
          title={t('l7.sites.empty.title')}
          // With the background scatter gone the page is only this panel, so the panel takes a
          // share of the viewport and centres its content instead of leaving the rest of the
          // screen blank under a thin band.
          className="min-h-[min(58vh,460px)] justify-center"
          action={<Button onClick={() => setCreating(true)}>{t('l7.sites.empty.add')}</Button>}
        >
          {t('l7.sites.empty.body')}
        </EmptyState>
      )}
      <ul className="space-y-2">
        {(list ?? []).map((site) => (
          <li key={site.id}>
            <button
              type="button"
              className="flex w-full items-center justify-between rounded-xl border border-subtle p-3 text-start"
              onClick={() =>
                sitesApi.detail(site.id).then(refresh, (err) => fail('l7.sites.list.failed', err))
              }
            >
              <span className="space-y-1">
                <span dir="auto" className="block font-medium">
                  {site.title}
                </span>
                <span className="block text-xs text-tertiary">
                  {site.publicId ? `/s/${site.publicId}` : t('l7.sites.notPublished')} ·{' '}
                  {t('l7.sites.pages.count', { count: site.pageCount ?? 0 })}
                </span>
              </span>
              <Badge>{t(`l7.sites.mode.${site.mode}`)}</Badge>
            </button>
          </li>
        ))}
      </ul>

      <Sheet
        open={creating}
        onClose={() => setCreating(false)}
        title={t('l7.sites.new')}
        footer={
          <Button
            onClick={() => void create()}
            disabled={rootPageId.trim().length === 0 || title.trim().length === 0}
          >
            {t('l7.common.create')}
          </Button>
        }
      >
        <div className="space-y-3">
          {createError && (
            <Callout tone="danger" title={t('l7.sites.sheet.failed')}>
              {createError}
            </Callout>
          )}
          <TextField
            label={t('l7.sites.title.label')}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          {pagesFailed ? (
            <Callout tone="danger" title={t('l7.sites.root.failed')}>
              <div className="mt-2">
                <Button onClick={loadPages}>{t('l7.sites.retry')}</Button>
              </div>
            </Callout>
          ) : (
            <SelectField
              label={t('l7.sites.root.label')}
              hint={t('l7.sites.root.hint')}
              value={rootPageId}
              onChange={(e) => setRootPageId(e.target.value)}
            >
              <option value="">{t('l7.sites.root.choose')}</option>
              {(pages ?? []).map((page) => (
                <option key={page.id} value={page.id}>
                  {page.title}
                </option>
              ))}
            </SelectField>
          )}
        </div>
      </Sheet>

      <Sheet
        open={open !== null}
        onClose={() => {
          setOpen(null)
          setWaiting(null)
          setSheetError(null)
        }}
        title={open?.title ?? ''}
        footer={
          open ? (
            <div className="flex flex-wrap gap-2">
              {open.publicId === null ? (
                <Button
                  disabled={busy}
                  onClick={() => {
                    setWaiting(null)
                    void run('publish', () =>
                      sitesApi.publish(open.id).then(
                        (r) => refresh(r.site),
                        (err: unknown) => {
                          const pages = waitingPages(err)
                          if (pages) setWaiting(pages)
                          else {
                            fail('l7.sites.publish', err)
                            setSheetError(t('l7.sites.action.failed'))
                          }
                        },
                      ),
                    )
                  }}
                >
                  {t('l7.sites.publish')}
                </Button>
              ) : (
                <>
                  <Button
                    onClick={() => {
                      // #2794: this copied `/s/<id>`, a path, so a reader who pasted it into a
                      // message sent something that resolves nowhere for the recipient, and nothing
                      // said the copy happened. Copy the absolute address and say so.
                      const written = navigator.clipboard?.writeText(
                        `${window.location.origin}/s/${open.publicId}`,
                      )
                      if (!written) return
                      void written.then(() => {
                        setCopied(true)
                        window.setTimeout(() => setCopied(false), 2000)
                      })
                    }}
                  >
                    {t(copied ? 'l7.common.copied' : 'l7.sites.link.copy')}
                  </Button>
                  <Button
                    onClick={() =>
                      askConfirm({
                        title: t('l7.sites.rotate'),
                        description: t('l7.sites.rotate.warn'),
                        label: t('l7.sites.rotate'),
                        fail: t('l7.sites.rotate.failed'),
                        run: () =>
                          run('rotate', () =>
                            sitesApi.rotate(open.id).then((r) => refresh(r.site)),
                          ),
                      })
                    }
                  >
                    {t('l7.sites.rotate')}
                  </Button>
                  <Button
                    onClick={() =>
                      askConfirm({
                        title: t('l7.sites.unpublish'),
                        description: t('l7.sites.unpublish.confirm'),
                        label: t('l7.sites.unpublish'),
                        fail: t('l7.sites.unpublish.failed'),
                        run: () =>
                          run('unpublish', () => sitesApi.unpublish(open.id).then(refresh)),
                      })
                    }
                  >
                    {t('l7.sites.unpublish')}
                  </Button>
                </>
              )}
            </div>
          ) : null
        }
      >
        {open && (
          <MotionSurface id="sites.publish-sheet" className="space-y-4">
            {sheetError && (
              <Callout tone="danger" title={t('l7.sites.sheet.failed')}>
                {sheetError}
              </Callout>
            )}
            {open.publicId && <p className="text-xs text-tertiary">/s/{open.publicId}</p>}
            {waiting && waiting.length > 0 && (
              <Callout tone="warning" title={t('l7.sites.waiting.title')}>
                <p>{t('l7.sites.waiting.body')}</p>
                <ul className="mt-1 list-disc ps-5">
                  {waiting.map((page) => (
                    <li key={page.pageId}>
                      {t('l7.sites.waiting.page', {
                        title: page.title,
                        have: page.approved ?? 0,
                        need: page.required ?? 0,
                      })}
                    </li>
                  ))}
                </ul>
              </Callout>
            )}
            <SelectField
              label={t('l7.sites.mode.label')}
              value={open.mode}
              onChange={(e) => {
                const next = e.target.value as SiteView['mode']
                if (switchingToViewWarns(open.mode, next)) {
                  setPendingView(true)
                  return
                }
                setPendingView(false)
                void run('mode', () =>
                  sitesApi.update(open.id, { mode: next }).then(refresh, (err) => {
                    fail('l7.sites.mode.label', err)
                    setSheetError(t('l7.sites.action.failed'))
                  }),
                )
              }}
            >
              <option value="view">{t('l7.sites.mode.view')}</option>
              <option value="play">{t('l7.sites.mode.play')}</option>
              <option value="edit">{t('l7.sites.mode.edit')}</option>
            </SelectField>
            {pendingView && (
              <Callout tone="warning">
                <p>{t('l7.sites.mode.switch.warn')}</p>
                <div className="mt-2 flex gap-2">
                  <Button
                    disabled={busy}
                    onClick={() =>
                      void run('mode', () =>
                        sitesApi
                          .update(open.id, { mode: 'view', confirmSwitchToView: true })
                          .then(refresh, (err) => {
                            fail('l7.sites.mode.label', err)
                            setSheetError(t('l7.sites.action.failed'))
                          }),
                      )
                    }
                  >
                    {t('l7.sites.mode.switch.confirm')}
                  </Button>
                  <Button variant="ghost" onClick={() => setPendingView(false)}>
                    {t('l7.sites.mode.switch.cancel')}
                  </Button>
                </div>
              </Callout>
            )}
            <section className="space-y-2">
              <TextField
                label={t('l7.sites.editors.label')}
                value={editorsText}
                onChange={(e) => setEditorsText(e.target.value)}
              />
              <p className="text-xs text-tertiary">
                {t('l7.sites.editors.hint')} {t('l7.sites.editors.format')}
              </p>
              <p className="text-xs text-secondary">
                {t('l7.sites.editors.current')}: {open.editors.join(', ') || '—'}
              </p>
              <Button
                disabled={busy}
                onClick={() =>
                  void run('editors', () =>
                    sitesApi
                      .update(open.id, {
                        editors: editorsText
                          .split(',')
                          .map((id) => id.trim())
                          .filter((id) => id.length > 0),
                      })
                      .then(refresh, (err) => {
                        fail('l7.sites.editors.save', err)
                        setSheetError(t('l7.sites.action.failed'))
                      }),
                  )
                }
              >
                {t('l7.sites.editors.save')}
              </Button>
            </section>
            <Toggle
              label={t('l7.sites.index.label')}
              description={t(open.indexable ? 'l7.sites.index.on.warn' : 'l7.sites.index.off.note')}
              checked={open.indexable}
              onChange={(next) =>
                sitesApi
                  .update(open.id, { indexable: next })
                  .then(refresh, () => setSheetError(t('l7.sites.action.failed')))
              }
            />
            <section className="space-y-2">
              <h3 className="text-sm font-medium">{t('l7.sites.pages.label')}</h3>
              <p className="text-xs text-tertiary">{t('l7.sites.pages.hint')}</p>
              {open.newPages > 0 && (
                <p className="text-xs text-secondary">
                  {t('l7.sites.pages.newCount', { count: open.newPages ?? 0 })}
                </p>
              )}
              <p className="text-xs text-tertiary">{t('l7.sites.tree.hint')}</p>
              {open.broken.length > 0 && (
                <Callout tone="warning">
                  {t('l7.sites.broken.body')}{' '}
                  {open.broken.map((page) => page.title || page.pageId).join(', ')}
                </Callout>
              )}
              <ul className="space-y-1">
                {open.tree.map((row) => {
                  const isRoot = row.pageId === open.rootPageId
                  return (
                    <li
                      key={row.pageId}
                      className="space-y-1"
                      style={{ paddingInlineStart: row.depth * 16 }}
                    >
                      <Toggle
                        label={row.title}
                        description={
                          isRoot
                            ? t('l7.sites.tree.root')
                            : row.coveredByAncestor
                              ? t('l7.sites.tree.covered')
                              : undefined
                        }
                        checked={row.included}
                        disabled={busy || isRoot || row.coveredByAncestor}
                        onChange={(next) =>
                          sitesApi
                            .setPages(
                              open.id,
                              ticksWith(open, row.pageId, next, row.includeChildren),
                            )
                            .then(refresh, (err) => {
                              fail('l7.sites.tree.subpages', err)
                              setSheetError(t('l7.sites.action.failed'))
                            })
                        }
                      />
                      {row.included && !isRoot && !row.coveredByAncestor && (
                        <Button
                          variant="ghost"
                          disabled={busy}
                          onClick={() =>
                            void run('subpages', () =>
                              sitesApi
                                .setPages(
                                  open.id,
                                  ticksWith(open, row.pageId, true, !row.includeChildren),
                                )
                                .then(refresh, (err) => {
                                  fail('l7.sites.tree.subpages', err)
                                  setSheetError(t('l7.sites.action.failed'))
                                }),
                            )
                          }
                        >
                          {t(
                            row.includeChildren
                              ? 'l7.sites.tree.subpages.on'
                              : 'l7.sites.tree.subpages',
                          )}
                        </Button>
                      )}
                      {row.included && (
                        <Button
                          variant="ghost"
                          disabled={busy}
                          onClick={() =>
                            void run('verify', () =>
                              sitesApi
                                .verify(open.id, row.pageId)
                                .then(() => sitesApi.detail(open.id).then(refresh))
                                .catch((err) => {
                                  fail('l7.sites.verify', err)
                                  setSheetError(t('l7.sites.action.failed'))
                                }),
                            )
                          }
                        >
                          {t('l7.sites.verify')}
                        </Button>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
            <SiteReviewQueue
              rows={open.review ?? []}
              t={t}
              onVerify={(pageId) =>
                sitesApi
                  .verify(open.id, pageId)
                  .then(() => sitesApi.detail(open.id).then(refresh))
                  .catch((err) => {
                    fail('l7.sites.verify', err)
                    setSheetError(t('l7.sites.action.failed'))
                  })
              }
              onSetInterval={(pageId, days) =>
                sitesApi
                  .setReviewInterval(open.id, pageId, days)
                  .then(() => sitesApi.detail(open.id).then(refresh))
                  .catch((err) => {
                    fail('l7.sites.verify', err)
                    setSheetError(t('l7.sites.action.failed'))
                  })
              }
            />
            <SiteLanguagesPanel t={t} siteId={open.id} />
            <DatabasesSection
              t={t}
              site={open}
              onSaved={refresh}
              onError={() => {
                fail('l7.sites.list.failed', undefined)
                setSheetError(t('l7.sites.action.failed'))
              }}
            />
            <ThirdPartySection
              t={t}
              site={open}
              onSaved={refresh}
              onError={() => {
                fail('l7.sites.list.failed', undefined)
                setSheetError(t('l7.sites.action.failed'))
              }}
            />
            <AssetsSection
              t={t}
              site={open}
              onSaved={refresh}
              onError={() => {
                fail('l7.sites.list.failed', undefined)
                setSheetError(t('l7.sites.action.failed'))
              }}
            />
            <Button
              variant="danger"
              onClick={() =>
                askConfirm({
                  title: t('l7.sites.delete.title'),
                  description: t('l7.sites.delete.body'),
                  label: t('l7.common.delete'),
                  fail: t('l7.sites.delete.failed'),
                  run: () =>
                    run('delete', () =>
                      sitesApi.remove(open.id).then(() => {
                        setOpen(null)
                        load()
                      }),
                    ),
                })
              }
            >
              {t('l7.common.delete')}
            </Button>
            <SiteNavPanel t={t} site={open} />
          </MotionSurface>
        )}
      </Sheet>

      <ConfirmDialog
        open={confirm !== null}
        title={confirm?.title ?? ''}
        // A failure replaces the question with what happened, in the dialog the reader is on.
        description={confirmError ?? confirm?.description ?? ''}
        confirmLabel={confirm?.label ?? ''}
        cancelLabel={t('l7.common.cancel')}
        destructive
        pending={confirmPending}
        onConfirm={() => {
          const current = confirm
          if (!current) return
          setConfirmPending(true)
          setConfirmError(null)
          current.run().then(
            () => {
              setConfirmPending(false)
              setConfirm(null)
            },
            () => {
              // The dialog stays open on the failure, so the sentence lands where the reader is
              // looking and the sheet behind it keeps the site it was acting on.
              setConfirmPending(false)
              setConfirmError(current.fail)
            },
          )
        }}
        onCancel={() => {
          if (confirmPending) return
          setConfirm(null)
          setConfirmError(null)
        }}
      />
    </div>
  )
}

/**
 * The include list after one change: every ticked page keeps its subtree flag, the root is always
 * in, and the row that changed takes its new state. The server recomputes order and depth.
 */
function ticksWith(
  site: SiteView,
  pageId: string,
  included: boolean,
  includeChildren: boolean,
): { pageId: string; includeChildren: boolean }[] {
  return site.tree
    .filter((row) => row.pageId !== site.rootPageId)
    .map((row) =>
      row.pageId === pageId
        ? { pageId, included, includeChildren: included && includeChildren }
        : {
            pageId: row.pageId,
            included: row.included,
            includeChildren: row.included && row.includeChildren,
          },
    )
    .filter((tick) => tick.included)
    .map((tick) => ({ pageId: tick.pageId, includeChildren: tick.includeChildren }))
}

interface SiteSectionProps {
  t: Translator['t']
  site: SiteView
  onSaved: (site: SiteView) => void
  onError: () => void
}

/** SIT-003: every included database page gets a publish card: one view, ticked columns, warnings. */
function DatabasesSection({ t, site, onSaved, onError }: SiteSectionProps) {
  if (site.databases.length === 0) return null
  return (
    <section className="space-y-3">
      <h3 className="text-sm font-medium">{t('l7.sites.databases.label')}</h3>
      <p className="text-xs text-tertiary">{t('l7.sites.databases.hint')}</p>
      {site.databases.map((sheet) => (
        <DatabaseSheetEditor
          key={sheet.databaseId}
          t={t}
          siteId={site.id}
          sheet={sheet}
          onSaved={onSaved}
          onError={onError}
        />
      ))}
    </section>
  )
}

function DatabaseSheetEditor({
  t,
  siteId,
  sheet,
  onSaved,
  onError,
}: {
  t: Translator['t']
  siteId: string
  sheet: SiteDatabaseSheetView
  onSaved: (site: SiteView) => void
  onError: () => void
}) {
  const [viewId, setViewId] = useState(sheet.published?.viewId ?? sheet.views[0]?.id ?? '')
  const [columns, setColumns] = useState<string[]>(
    sheet.published?.columns ?? sheet.columns.map((c) => c.id),
  )
  const [confirmRemove, setConfirmRemove] = useState(false)
  useEffect(() => {
    setViewId(sheet.published?.viewId ?? sheet.views[0]?.id ?? '')
    setColumns(sheet.published?.columns ?? sheet.columns.map((c) => c.id))
  }, [sheet])
  return (
    <div className="space-y-2 rounded-md border border-default p-3">
      <p dir="auto" className="text-sm font-medium">
        {sheet.title}
      </p>
      <SelectField
        label={t('l7.sites.databases.view')}
        value={viewId}
        onChange={(e) => setViewId(e.target.value)}
      >
        {sheet.views.map((view) => (
          <option key={view.id} value={view.id}>
            {view.name}
          </option>
        ))}
      </SelectField>
      <div className="space-y-1">
        {sheet.columns.map((column) => (
          <Toggle
            key={column.id}
            label={column.name}
            checked={columns.includes(column.id)}
            onChange={(next) =>
              setColumns((current) =>
                next ? [...current, column.id] : current.filter((id) => id !== column.id),
              )
            }
          />
        ))}
      </div>
      {sheet.warnings.map((warning, index) => (
        <Callout key={index} tone="warning">
          {t(`l7.sites.databases.warning.${warning.code}`)}
        </Callout>
      ))}
      <div className="flex gap-2">
        <Button
          disabled={viewId === ''}
          onClick={() =>
            sitesApi
              .setDatabase(siteId, sheet.databaseId, { viewId, columns })
              .then(onSaved, onError)
          }
        >
          {sheet.published ? t('l7.sites.databases.update') : t('l7.sites.databases.publish')}
        </Button>
        {sheet.published && (
          <Button variant="ghost" onClick={() => setConfirmRemove(true)}>
            {t('l7.sites.databases.unpublish')}
          </Button>
        )}
      </div>
      <ConfirmDialog
        open={confirmRemove}
        title={t('l7.sites.databases.unpublish')}
        description={t('l7.sites.databases.remove.confirm')}
        confirmLabel={t('l7.sites.databases.unpublish')}
        cancelLabel={t('l7.common.cancel')}
        destructive
        onConfirm={() => {
          setConfirmRemove(false)
          void sitesApi.removeDatabase(siteId, sheet.databaseId).then(onSaved, onError)
        }}
        onCancel={() => setConfirmRemove(false)}
      />
    </div>
  )
}

/** SIT-004 rule 5: every third-party domain the pages would contact, with the owner's opt-in. */
function ThirdPartySection({ t, site, onSaved, onError }: SiteSectionProps) {
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-medium">{t('l7.sites.thirdparty.label')}</h3>
      <p className="text-xs text-tertiary">{t('l7.sites.thirdparty.hint')}</p>
      {site.thirdParty.length === 0 ? (
        <p className="text-xs text-secondary">{t('l7.sites.thirdparty.none')}</p>
      ) : (
        <div className="space-y-1">
          {site.thirdParty.map((entry) => (
            <Toggle
              key={entry.domain}
              label={entry.domain}
              checked={entry.allowed}
              onChange={(next) =>
                sitesApi
                  .update(site.id, {
                    embedDomains: next
                      ? [...site.embedDomains.filter((d) => d !== entry.domain), entry.domain]
                      : site.embedDomains.filter((d) => d !== entry.domain),
                  })
                  .then(onSaved, onError)
              }
            />
          ))}
        </div>
      )}
    </section>
  )
}

/** SIT-004: the site's own assets. A file upload takes an optional licence, mandatory for fonts. */
function AssetsSection({ t, site, onSaved, onError }: SiteSectionProps) {
  const [file, setFile] = useState<File | null>(null)
  const [licence, setLicence] = useState('')
  const [refusal, setRefusal] = useState<string | null>(null)
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null)
  const reload = () => sitesApi.detail(site.id).then(onSaved, onError)
  const fail = (err: unknown) => setRefusal(writeFailureText(err, 'failure.what.change'))
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-medium">{t('l7.sites.assets.label')}</h3>
      <p className="text-xs text-tertiary">{t('l7.sites.assets.hint')}</p>
      {site.assets.length === 0 ? (
        <p className="text-xs text-secondary">{t('l7.sites.assets.empty')}</p>
      ) : (
        <ul className="space-y-1">
          {site.assets.map((asset) => (
            <li key={asset.assetId} className="flex items-center justify-between gap-2 text-sm">
              <span className="text-secondary">
                {asset.filename} · {asset.kind} · {Math.ceil(asset.bytes / 1024)} KB
                {asset.licence ? ` · ${asset.licence}` : ''}
              </span>
              <Button
                variant="ghost"
                onClick={() => {
                  setRefusal(null)
                  setConfirmRemove(asset.assetId)
                }}
              >
                {t('l7.common.delete')}
              </Button>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={confirmRemove !== null}
        title={t('l7.common.delete')}
        description={t('l7.sites.assets.remove.confirm')}
        confirmLabel={t('l7.common.delete')}
        cancelLabel={t('l7.common.cancel')}
        destructive
        onConfirm={() => {
          const assetId = confirmRemove
          setConfirmRemove(null)
          if (assetId) void sitesApi.removeAsset(site.id, assetId).then(reload, fail)
        }}
        onCancel={() => setConfirmRemove(null)}
      />
      {/* #2794: the file input had no label, so a screen reader announced an unnamed control. */}
      <label className="text-xs text-secondary">
        {t('l7.sites.assets.add')}
        <input
          type="file"
          className="mt-1 block text-xs text-secondary"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      </label>
      <TextField
        label={t('l7.sites.assets.licence')}
        hint={t('l7.sites.assets.licence.hint')}
        value={licence}
        onChange={(e) => setLicence(e.target.value)}
      />
      {file && (
        <Button
          onClick={() => {
            setRefusal(null)
            const chosen = file
            sitesApi
              .uploadAsset(site.id, chosen, licence.trim() ? licence.trim() : undefined)
              .then(() => {
                setFile(null)
                setLicence('')
              })
              .then(reload, fail)
          }}
        >
          {t('l7.sites.assets.add')}
        </Button>
      )}
      {refusal && <Callout tone="danger">{refusal}</Callout>}
    </section>
  )
}
