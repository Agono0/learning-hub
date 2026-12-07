'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Eye, LayoutTemplate, Plus, Trash2 } from 'lucide-react'
import {
  STARTERS,
  createStarter,
  loadDrafts,
  serializeDrafts,
  upsertDraft,
  addRelease,
  replaceRelease,
  type StoredRelease,
  type DraftsStatus,
  type StarterId,
  type StoredDraft,
} from '@learning-hub/core/template-editor'
import type { TemplateDocument } from '@learning-hub/core/template-doc'
import { getWidget, sampleSource } from '@learning-hub/core/template-runtime'
import {
  Button,
  Callout,
  EmptyState,
  IconButton,
  PageHeader,
  Panel,
  Scroller,
  Skeleton,
} from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { TemplateEditor } from './TemplateEditor'
import { InstalledPanel } from './InstalledPanel'
import { InstallSheet, type InstallSheetStatus } from '@/components/template-runtime/InstallSheet'
import type { DeckOption } from '@/components/template-runtime/NeedsMapping'
import { TemplateRender } from '@/components/template-runtime/TemplateRender'
import { HubApiError, apiGet } from '@/lib/transport'
import {
  installFromRelease,
  loadInstalls,
  serializeInstalls,
  upsertInstall,
  withUpdate,
  type RecipientChoice,
  type StoredInstall,
  computeNeeds,
  pruneMapping,
  type ContentMapping,
} from '@learning-hub/core/template-package'
import {
  applyServerUpdate,
  deleteServerDraft,
  removeServerInstall,
  saveServerDraft,
  saveServerInstall,
  saveServerRelease,
  confirmServerReleaseRights,
  mergeSyncedDrafts,
  syncTemplateStoreFromServer,
} from '@/lib/templates-api'
import { useAppTranslator } from '@/lib/use-app-translator'
import './template-studio-lane-catalogs'

/** Browser-only drafts, per device. Versioned envelope; see core template-editor/storage. */
export const TEMPLATE_DRAFTS_KEY = 'learning-hub.template-drafts.v1'
/** Installed copies, kept apart from drafts so an update only touches creator-owned data. */
export const TEMPLATE_INSTALLS_KEY = 'learning-hub.template-installs.v1'

/**
 * The width the install sheet draws a template at: a phone, the size most of these templates are read
 * at, and the width that picks the narrow breakpoint. A preview at desktop width would show a reader
 * a layout they will not see.
 */
const INSTALL_PREVIEW_WIDTH = 390

export function StarterPicker({
  t,
  onPick,
}: {
  t: (key: string, values?: Record<string, string | number>) => string
  onPick: (id: StarterId) => void
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2" data-testid="starter-picker">
      {STARTERS.map((s) => (
        <button
          key={s.id}
          type="button"
          onClick={() => onPick(s.id)}
          className="panel-inset space-y-1 p-4 text-start transition-transform duration-150 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
        >
          <div className="font-medium">{t(s.titleKey)}</div>
          <div className="text-sm text-tertiary">{t(s.descKey)}</div>
          <div dir="auto" className="text-xs text-tertiary">
            {s.uses.length === 0
              ? t('template.starter.noWidgets')
              : t('template.starter.uses', {
                  list: s.uses.map((k) => t(getWidget(k)?.labelKey ?? k)).join(', '),
                })}
          </div>
        </button>
      ))}
    </div>
  )
}

export function TemplateStudio() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [drafts, setDrafts] = useState<StoredDraft[] | null>(null)
  const [status, setStatus] = useState<DraftsStatus>('empty')
  const [dropped, setDropped] = useState(0)
  const [localSaveFailed, setLocalSaveFailed] = useState(false)
  const [serverFailure, setServerFailure] = useState<'save' | 'delete' | null>(null)
  const [installs, setInstalls] = useState<StoredInstall[]>([])
  const [installsUnreadable, setInstallsUnreadable] = useState(false)
  /** The release the install sheet is asking about, with its state (VTB-440). */
  const [pendingInstall, setPendingInstall] = useState<{
    release: StoredRelease
    status: InstallSheetStatus
    existingId: string | null
  } | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  /**
   * Whether the draft about to open opens in preview mode. A reader can look at a draft the way it
   * renders before touching it, which is the difference between opening the editor's most powerful
   * surface cold and opening it having seen the result (#2584).
   */
  const [openInPreview, setOpenInPreview] = useState(false)
  /** The learner's choice per deck or plan the pending release names (VTB-420). */
  const [mapping, setMapping] = useState<ContentMapping>({})
  const [deckOptions, setDeckOptions] = useState<DeckOption[]>([])
  // The sheet offers the learner's decks. A failed read used to arrive as no decks, and the sheet
  // then said the copy would start empty. It keeps the failure and the sheet names it.
  const [decksError, setDecksError] = useState<unknown>(null)
  const [picking, setPicking] = useState(false)
  /** The device store routes answered once; from then on every change is mirrored there. */
  const serverOk = useRef(false)
  const unreadable =
    status === 'corrupt' || status === 'unsupported-version' || status === 'too-large'
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const latest = useRef<StoredDraft[]>([])

  useEffect(() => {
    let raw: string | null = null
    try {
      raw = window.localStorage.getItem(TEMPLATE_DRAFTS_KEY)
    } catch {
      raw = null
    }
    const r = loadDrafts(raw)
    setDrafts(r.drafts)
    latest.current = r.drafts
    setStatus(r.status)
    setDropped(r.dropped)
    let localInstalls: StoredInstall[] = []
    try {
      const ir = loadInstalls(window.localStorage.getItem(TEMPLATE_INSTALLS_KEY))
      localInstalls = ir.installs
      setInstalls(ir.installs)
      setInstallsUnreadable(ir.unreadable)
    } catch {
      setInstalls([])
    }
    const wanted = new URLSearchParams(window.location.search).get('open')
    if (wanted && r.drafts.some((d) => d.id === wanted)) setOpenId(wanted)
    // The device store is the source of truth when it answers; local data migrates once.
    let live = true
    void (async () => {
      try {
        const synced = await syncTemplateStoreFromServer({
          drafts: r.drafts,
          installs: localInstalls,
        })
        if (!live) return
        serverOk.current = true
        // The learner may have created or edited a draft while this was loading: keep that work
        // and push it, instead of replacing the list (which closed the open editor).
        const merged = mergeSyncedDrafts(synced.drafts, r.drafts, latest.current)
        for (const d of merged.toUpload) {
          void saveServerDraft(d.doc).catch(() => setServerFailure('save'))
          for (const rel of d.releases ?? [])
            void saveServerRelease(rel).catch(() => setServerFailure('save'))
        }
        latest.current = merged.drafts
        setDrafts(merged.drafts)
        setStatus(merged.drafts.length > 0 ? 'loaded' : 'empty')
        setDropped(0)
        setInstalls(synced.installs)
        setInstallsUnreadable(false)
        try {
          window.localStorage.setItem(TEMPLATE_DRAFTS_KEY, serializeDrafts(merged.drafts))
          window.localStorage.setItem(TEMPLATE_INSTALLS_KEY, serializeInstalls(synced.installs))
        } catch {
          // the mirror is best-effort; the server holds the data
        }
      } catch {
        // offline or a runtime without the routes: stay on the local store
      }
    })()
    return () => {
      live = false
    }
  }, [])

  const flush = useCallback(() => {
    if (unreadable) return
    try {
      window.localStorage.setItem(TEMPLATE_DRAFTS_KEY, serializeDrafts(latest.current))
      setLocalSaveFailed(false)
    } catch {
      setLocalSaveFailed(true)
    }
  }, [unreadable])

  const commit = useCallback(
    (next: StoredDraft[], immediate = false) => {
      const prev = latest.current
      latest.current = next
      setDrafts(next)
      if (serverOk.current) {
        for (const d of next)
          if (prev.find((p) => p.id === d.id) !== d)
            void saveServerDraft(d.doc).catch(() => setServerFailure('save'))
        for (const p of prev)
          if (!next.some((n) => n.id === p.id))
            void deleteServerDraft(p.id).catch(() => setServerFailure('delete'))
      }
      if (timer.current) clearTimeout(timer.current)
      if (immediate) flush()
      else timer.current = setTimeout(flush, 400)
    },
    [flush],
  )
  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current)
        flush()
      }
    },
    [flush],
  )

  const saveInstalls = useCallback(
    (next: StoredInstall[], opts?: { localOnly?: string }) => {
      const prev = installs
      setInstalls(next)
      if (serverOk.current) {
        // `localOnly` is the copy the install sheet just saved on the server itself (with its
        // recipient), so it is not sent again without one.
        for (const s of next)
          if (s.id !== opts?.localOnly && prev.find((p) => p.id === s.id) !== s)
            void saveServerInstall(s.id, s.install).catch(() => setServerFailure('save'))
        for (const p of prev)
          if (!next.some((n) => n.id === p.id))
            void removeServerInstall(p.id).catch(() => setServerFailure('delete'))
      }
      if (installsUnreadable) return
      try {
        window.localStorage.setItem(TEMPLATE_INSTALLS_KEY, serializeInstalls(next))
        setLocalSaveFailed(false)
      } catch {
        setLocalSaveFailed(true)
      }
    },
    [installs, installsUnreadable],
  )
  /** Installing a release opens the sheet first; nothing is saved until the recipient confirms. */
  const loadDecks = useCallback(() => {
    setDecksError(null)
    // The deck list is read when the sheet opens, so a deck made a minute ago is offered.
    return apiGet<{ decks?: { id: number | string; name: string }[] }>('/api/decks')
      .then((r) => setDeckOptions((r.decks ?? []).map((d) => ({ id: String(d.id), name: d.name }))))
      .catch((err) => {
        setDeckOptions([])
        setDecksError(err)
      })
  }, [])

  const onInstall = useCallback(
    (release: StoredRelease) => {
      setMapping({})
      setPendingInstall({ release, status: 'idle', existingId: null })
      void loadDecks()
    },
    [loadDecks],
  )

  const confirmInstall = useCallback(() => {
    if (!pendingInstall) return
    const { release } = pendingInstall
    const id = `${release.doc.templateId}`
    const install = installFromRelease(
      release.doc,
      release.version,
      pruneMapping(computeNeeds(release.doc).needs, mapping),
    )
    const twin = installs.find((x) => x.install.templateId === install.templateId)
    if (twin) {
      setPendingInstall({ ...pendingInstall, status: 'duplicate', existingId: twin.id })
      return
    }
    const saveLocal = () => {
      saveInstalls(upsertInstall(installs, { id, installedAt: Date.now(), install, updates: [] }), {
        localOnly: id,
      })
      setPendingInstall(null)
    }
    if (!serverOk.current) {
      saveLocal()
      return
    }
    setPendingInstall({ ...pendingInstall, status: 'saving' })
    const recipient: RecipientChoice = { level: 'install', licence: null }
    saveServerInstall(id, install, recipient).then(saveLocal, (err: unknown) => {
      const detail = err instanceof HubApiError ? err.detail : undefined
      const existingId =
        detail && typeof detail === 'object' && 'existingId' in detail
          ? String((detail as { existingId: unknown }).existingId)
          : null
      if (err instanceof HubApiError && err.code === 'duplicate')
        setPendingInstall({ ...pendingInstall, status: 'duplicate', existingId })
      else setPendingInstall({ ...pendingInstall, status: 'error' })
    })
  }, [pendingInstall, installs, saveInstalls, mapping])

  /**
   * What installing will do, drawn before the Install button (#2584). The sheet already says what
   * installing creates; this is the part no sentence carries, because a template decides the look of
   * every page in the workspace. It renders the release's own document through the same renderer the
   * editor's canvas uses, with sample data, so nothing here is a second implementation of the look.
   */
  const installPreview = pendingInstall ? (
    <Panel title={t('template.canvas.title')}>
      <Scroller className="rounded-2xl bg-neutral-50 p-3 dark:bg-(--hub-sunken)">
        <div className="mx-auto" style={{ width: INSTALL_PREVIEW_WIDTH, maxWidth: '100%' }}>
          <TemplateRender
            doc={pendingInstall.release.doc}
            width={INSTALL_PREVIEW_WIDTH}
            t={t}
            // A learner with cards due, not the empty fixture: an empty sample shows a reader
            // nothing about what the template does.
            data={{ source: sampleSource('new') }}
          />
        </div>
      </Scroller>
    </Panel>
  ) : null

  const installSheet = pendingInstall && (
    <InstallSheet
      title={pendingInstall.release.doc.title}
      preview={installPreview}
      level="install"
      licence={null}
      status={pendingInstall.status}
      existingId={pendingInstall.existingId}
      needs={computeNeeds(pendingInstall.release.doc).needs}
      decks={deckOptions}
      decksError={decksError}
      onRetryDecks={() => void loadDecks()}
      mapping={mapping}
      onMappingChange={setMapping}
      onConfirm={confirmInstall}
      onCancel={() => setPendingInstall(null)}
      onOpenExisting={() => {
        setPendingInstall(null)
        setOpenId(null)
      }}
      t={t}
    />
  )

  const create = (id: StarterId) => {
    const title = t('template.starter.defaultTitle')
    const doc = createStarter(id, title)
    const draft = { id: doc.templateId, updatedAt: Date.now(), doc }
    commit(upsertDraft(latest.current, draft), true)
    setPicking(false)
    setOpenId(draft.id)
  }

  const onChange = useCallback(
    (doc: TemplateDocument) => {
      const existing = latest.current.find((d) => d.id === doc.templateId)
      commit(
        upsertDraft(latest.current, {
          ...existing,
          id: doc.templateId,
          updatedAt: Date.now(),
          doc,
        }),
      )
    },
    [commit],
  )
  const onRelease = useCallback(
    (release: StoredRelease) => {
      const existing = latest.current.find((d) => d.id === release.doc.templateId)
      if (existing) commit(upsertDraft(latest.current, addRelease(existing, release)), true)
      if (serverOk.current) void saveServerRelease(release).catch(() => setServerFailure('save'))
    },
    [commit],
  )

  /** A publish adds its rights confirmation to the release it published. Nothing else changes. */
  const onReleaseUpdate = useCallback(
    (release: StoredRelease) => {
      const existing = latest.current.find((d) => d.id === release.doc.templateId)
      if (existing) commit(upsertDraft(latest.current, replaceRelease(existing, release)), true)
      // The server keeps the same confirmation, set once. A release the server already has answers
      // 409 on save, which is fine: the confirmation is the part that matters here.
      if (serverOk.current && release.rightsConfirmedAt !== undefined) {
        const at = release.rightsConfirmedAt
        void saveServerRelease(release)
          .catch(() => undefined)
          .then(() => confirmServerReleaseRights(release, at))
          .catch(() => setServerFailure('save'))
      }
    },
    [commit],
  )

  /** Applies the update in the device store so its history is recorded there too. */
  const applyUpdate = useCallback(async (s: StoredInstall, release: StoredRelease) => {
    try {
      const r = await applyServerUpdate(s.id, release.version)
      return withUpdate(s, r.install, {
        from: s.install.version,
        to: release.version,
        at: Date.now(),
        conflicts: r.conflicts,
      })
    } catch {
      return null
    }
  }, [])

  const open = drafts?.find((d) => d.id === openId)

  /**
   * The failure lines belong to the studio, not to the list: a release the server refused, or a
   * device store that could not write, is at least as likely while a draft is open as on the list,
   * and the open-draft branch returns below. Drawn on both branches so a refused save is never
   * dropped in silence.
   */
  const notices = (
    <>
      {installsUnreadable && <Callout tone="danger">{t('template.install.unreadable')}</Callout>}
      {unreadable && <Callout tone="danger">{t('template.studio.unreadable')}</Callout>}
      {dropped > 0 && (
        <Callout tone="warning">{t('template.studio.dropped', { count: dropped })}</Callout>
      )}
      {localSaveFailed && <Callout tone="warning">{t('template.studio.saveFailed')}</Callout>}
      {serverFailure && (
        <Callout tone="warning">
          {t(
            serverFailure === 'delete'
              ? 'template.studio.serverDeleteFailed'
              : 'template.studio.serverSaveFailed',
          )}
        </Callout>
      )}
    </>
  )

  if (open)
    return (
      <div className="space-y-4">
        {notices}
        {installSheet}
        <TemplateEditor
          key={`${open.id}:${openInPreview ? 'preview' : 'edit'}`}
          doc={open.doc}
          initialPreview={openInPreview}
          releases={open.releases}
          onRelease={onRelease}
          onReleaseUpdate={onReleaseUpdate}
          onInstall={onInstall}
          locale={locale}
          t={t}
          onChange={onChange}
          onBack={() => {
            if (timer.current) clearTimeout(timer.current)
            flush()
            setOpenId(null)
          }}
        />
      </div>
    )

  const fmt = (ms: number) =>
    new Intl.DateTimeFormat(locale || 'en', { dateStyle: 'medium', timeStyle: 'short' }).format(ms)

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('template.studio.title')}
        subtitle={t('template.studio.subtitle')}
        icon={<LayoutTemplate className="h-6 w-6" aria-hidden />}
        actions={
          <Button
            icon={<Plus className="h-4 w-4" />}
            onClick={() => setPicking((v) => !v)}
            aria-expanded={picking}
          >
            {t('template.studio.new')}
          </Button>
        }
      />
      {notices}
      {installSheet}
      {picking && (
        <Panel title={t('template.studio.new')}>
          <StarterPicker t={t} onPick={create} />
        </Panel>
      )}
      {drafts === null ? (
        <div className="space-y-2" role="status" aria-label={t('template.studio.loading')}>
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      ) : drafts.length === 0 ? (
        !picking && (
          <EmptyState
            icon={<LayoutTemplate className="h-8 w-8" aria-hidden />}
            title={t('template.studio.empty.title')}
            action={<Button onClick={() => setPicking(true)}>{t('template.studio.new')}</Button>}
          >
            {t('template.studio.empty.body')}
          </EmptyState>
        )
      ) : (
        <Panel title={t('template.studio.drafts')}>
          <ul className="space-y-2" data-testid="template-drafts">
            {drafts.map((d) => (
              <li key={d.id} className="panel-inset flex items-center gap-3 p-3">
                <button
                  type="button"
                  className="min-w-0 flex-1 text-start"
                  onClick={() => {
                    setOpenInPreview(false)
                    setOpenId(d.id)
                  }}
                >
                  <div dir="auto" className="truncate font-medium">
                    {d.doc.title}
                  </div>
                  <div className="text-xs text-tertiary">
                    {t('template.studio.updated', { when: fmt(d.updatedAt) })}
                  </div>
                </button>
                <IconButton
                  label={t('template.canvas.previewToggle')}
                  onClick={() => {
                    setOpenInPreview(true)
                    setOpenId(d.id)
                  }}
                >
                  <Eye className="h-4 w-4" />
                </IconButton>
                <IconButton
                  label={t('template.studio.delete')}
                  onClick={() =>
                    commit(
                      latest.current.filter((x) => x.id !== d.id),
                      true,
                    )
                  }
                >
                  <Trash2 className="h-4 w-4" />
                </IconButton>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      {drafts !== null && (
        <InstalledPanel
          installs={installs}
          drafts={drafts}
          onChange={saveInstalls}
          onApply={serverOk.current ? applyUpdate : undefined}
          t={t}
        />
      )}
    </div>
  )
}
