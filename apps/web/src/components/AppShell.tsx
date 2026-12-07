'use client'

/**
 * Adaptive app shell — one component, every screen class:
 *
 * - phone (< md / 768px): slim top bar (with Search + Cloud Sync + Notifications)
 *   + bottom tab bar (4 primary destinations + "More" sheet).
 *   Thumb-reachable, 48px+ touch targets, safe-area aware.
 * - tablet (md – lg): compact icon rail with Search, Sync, and labels-on-hover.
 * - desktop (lg+): calm progressive sidebar with Search (⌘K), collapsible
 *   secondary groups (auto-expanding active group), and pinned Sync + Settings footer.
 *
 * All three render from src/components/nav.ts.
 */
import { Suspense, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createSyncBatcher, type SyncBatcher } from '@/lib/sync-batcher'
import Link from 'next/link'
import { RouteFocus } from './RouteFocus'
import { SkipToNavigation } from './SkipToNavigation'
import { usePathname, useRouter } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from '@/motion'
import {
  ArrowLeft,
  Cloud,
  Menu,
  RefreshCw,
  Search,
  Settings,
  SlidersHorizontal,
  X,
} from 'lucide-react'

import { isShellFreeRoute } from '@learning-hub/core/print-route/shell'
import { useStoredSetting } from '@/lib/settings-store'
import { startSettingsSync } from '@/lib/settings-sync'
import { startVimKeys } from '@/lib/vim-keys'
import {
  DEFAULT_COLLAPSED_GROUPS,
  NAV,
  isActive,
  navGroupLabel,
  type NavGroup,
  navItemLabel,
  navItemShortLabel,
} from './nav'
import { GlassPanel } from '@/components/ui/glass-panel'
import { BranchedNav } from './nav/BranchedNav'
import { useVisibleNav } from './nav/use-visible-nav'
import { PermissionNudge } from './PermissionNudge'
import { StorageFailureNotice } from './StorageFailureNotice'
import { TimerChip } from './TimerChip'
import { NotificationBell } from './NotificationBell'
import { OnDemandDialogs } from './OnDemandDialogs'
import { SettingsDrawer } from './settings/SettingsDrawer'
import { openCommandPalette } from '@/lib/on-demand-dialogs'
import { NotesCommandHost } from './notes/NotesCommandHost'
import { QuickHudModal } from './QuickHudModal'
import { NavTracker } from './NavTracker'
import { NavHistoryBar } from './NavHistoryBar'
import { OnboardingWizard } from './OnboardingWizard'
import { UpdateController } from './UpdateController'
import { apiGet, apiSend, hubStoragePersistent, onHubStoragePersistence } from '@/lib/transport'
import { isMemberSession, useAccountSettings } from '@/lib/account-settings'
import { initReminderScheduler } from '@/platform/reminders'
import { FocusTrap } from '@/ui/FocusTrap'
import { IconButton } from '@/ui/IconButton'
import { LiveAnnouncerProvider } from '@/ui/LiveAnnouncer'
import { useModalOverlay } from '@/lib/modal-overlay'
import { OfflineBanner } from '@/ui/OfflineBanner'
import { ServedFromCacheNotice } from '@/components/ui/stale-data-notice'
import { clearServedFromCache } from '@/lib/served-from-cache'
import { UpdateReadyBanner } from '@/ui/UpdateReadyBanner'
import { useToast } from '@/ui/Toast'
import { claySpring } from '@/lib/motion'
import { backTarget, canGoBack, isStandalone } from '@/lib/standalone'
import { AppearanceApplier } from './AppearanceApplier'
import { GpuAccelerationApplier } from './GpuAccelerationApplier'
import { SnoozeRunner } from './NotificationSnooze'
import { DigestRunner } from './NotificationDigest'
import { useAppTranslator } from '@/lib/use-app-translator'
import { localizedRecovery } from '@/lib/localized-failure'

// v2: the 'Practice studios' group was added to the defaults in the IA
// restructure (docs/ux-audit.md P1-2); existing saved arrays predate it, so a
// one-time key bump re-applies the calmer defaults instead of showing the new
// group expanded for everyone.

const COLLAPSED_STORAGE_KEY = 'lh-sidebar-collapsed-v2'

/** The shell's translate function, following the saved language setting. */
function useShellT() {
  const locale = useStoredSetting<string>('language.locale')
  return useAppTranslator(locale).t
}

function Brand({ compact = false }: { compact?: boolean }) {
  const t = useShellT()
  return (
    <div className="flex items-center gap-2">
      {/* The product mark: a clay tile that reads on the dark and the light header. */}
      <img
        src="/icon.svg"
        alt=""
        aria-hidden="true"
        width={32}
        height={32}
        className="h-8 w-8 shrink-0"
      />
      {!compact && (
        <div>
          <div className="text-sm font-bold leading-tight">Learning HUB</div>
          <div className="text-10 text-tertiary">{t('shell.brand.tagline')}</div>
        </div>
      )}
    </div>
  )
}

interface SyncSummary {
  provider: 'none' | 'dropbox' | 'github' | 'gdrive' | 'webdav'
  lastSyncedAt: string | null
  lastSyncRevision: string | null
}

/**
 * Exported so a test can hold the state the sync control is drawn from without mounting the whole
 * shell (the shell's own provider loop cannot be mounted in a render harness).
 */
export function useQuickCloudSync() {
  const t = useShellT()
  const router = useRouter()
  const qc = useQueryClient()
  const { toast } = useToast()

  const {
    data,
    isError: syncReadFailed,
    refetch: refetchSyncConfig,
  } = useQuery<{ ok: boolean; sync: SyncSummary }>({
    queryKey: ['sync-config'],
    queryFn: () => apiGet('/api/sync'),
    staleTime: 30_000,
  })

  // Spec 27.17, ENC-162: a sync request goes through the batcher, so a burst of triggers becomes one
  // request no more often than the interval, with jitter. The mutation waits for the send it caused.
  const batcher = useRef<SyncBatcher | null>(null)
  if (batcher.current === null) {
    batcher.current = createSyncBatcher({
      send: () => {
        const waiting = waiters.current
        waiters.current = []
        return Promise.resolve(
          apiSend<{ ok: boolean; error?: string; provider?: string }>('/api/sync', 'POST', {
            action: 'sync',
          }),
        )
          .then((res) => {
            for (const resolve of waiting) resolve(res)
            return res
          })
          .catch((err: Error) => {
            for (const reject of rejecters.current) reject(err)
            rejecters.current = []
            throw err
          })
      },
    })
  }
  const waiters = useRef<((res: { ok: boolean; error?: string; provider?: string }) => void)[]>([])
  const rejecters = useRef<((err: Error) => void)[]>([])

  const syncNow = useMutation({
    mutationFn: () =>
      new Promise<{ ok: boolean; error?: string; provider?: string }>((resolve, reject) => {
        waiters.current.push(resolve)
        rejecters.current.push(reject)
        batcher.current?.request()
      }),
    onSuccess: (res) => {
      if (!res.ok) {
        toast({ title: t('shell.sync.failed'), tone: 'danger' })
        return
      }
      void qc.invalidateQueries()
      toast({
        title: t('shell.sync.complete'),
        description: res.provider ? t('shell.sync.merged', { provider: res.provider }) : undefined,
        tone: 'success',
      })
    },
    onError: (e: Error) => {
      toast({
        title: t('shell.sync.failed'),
        description: localizedRecovery(e, t),
        tone: 'danger',
      })
    },
  })

  const configured = Boolean(data?.sync && data.sync.provider !== 'none')
  const trigger = () => {
    // A read that never answered is not "no provider set up": sending the person to /backup to set
    // up sync they may already have is an act built from nothing. Read it again instead.
    if (syncReadFailed) {
      void refetchSyncConfig()
      return
    }
    if (!configured) {
      router.push('/backup')
      return
    }
    syncNow.mutate()
  }

  return {
    configured,
    readFailed: syncReadFailed,
    provider: data?.sync?.provider ?? 'none',
    isPending: syncNow.isPending,
    trigger,
  }
}

/** Desktop sidebar (lg+) with progressive collapsible groups. */
function Sidebar({
  pathname,
  sections = NAV,
}: {
  pathname: string | null
  /** Decided once, in {@link AppShell}: the whole list unless an entry needs the console. */
  sections?: NavGroup[]
}) {
  const t = useShellT()
  const sync = useQuickCloudSync()
  // A member session gets 403 `capability_missing` from /api/settings, which the shared query reads
  // as "no account settings": the stored or default groups below stand, and no write is attempted.
  const { data: settingsData } = useAccountSettings()
  const member = isMemberSession(settingsData)

  // Hydration-safe: initialize to the server-matching constant, then load the
  // persisted groups AFTER hydration (an initializer reading localStorage here
  // was the source of an aria-expanded/chevron hydration mismatch).
  const [collapsed, setCollapsed] = useState<string[]>(DEFAULT_COLLAPSED_GROUPS)

  // Account and workspace scope settings follow the person across devices (SET-2).
  useEffect(() => startSettingsSync(), [])
  // Optional Vim keys, off until the editor preference turns them on (KLM-004).
  useEffect(() => startVimKeys(), [])

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(COLLAPSED_STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as unknown
        if (Array.isArray(parsed) && parsed.every((x) => typeof x === 'string')) {
          setCollapsed(parsed)
        }
      }
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    const remote = settingsData?.settings?.sidebarCollapsedGroups
    if (Array.isArray(remote)) {
      setCollapsed(remote)
      try {
        window.localStorage.setItem(COLLAPSED_STORAGE_KEY, JSON.stringify(remote))
      } catch {
        // ignore
      }
    }
  }, [settingsData?.settings?.sidebarCollapsedGroups])

  // No effect edits `collapsed` on a route change. A group that holds the active route is shown open
  // by deriving that from the pathname where `collapsed` is read, so the persisted list stays what the
  // person chose and the group closes again when they leave it.

  const toggleGroup = (group: string) => {
    setCollapsed((prev) => {
      const next = prev.includes(group) ? prev.filter((g) => g !== group) : [...prev, group]
      try {
        window.localStorage.setItem(COLLAPSED_STORAGE_KEY, JSON.stringify(next))
      } catch {
        // ignore
      }
      // A member has no account row to write: the choice stays on this device, where the groups
      // are already stored.
      if (!member) {
        void apiSend('/api/settings', 'PUT', {
          sidebarCollapsedGroups: next,
        }).catch(() => undefined)
      }
      return next
    })
  }

  return (
    <GlassPanel
      as="aside"
      radius={0}
      positioned
      className="fixed inset-y-0 start-0 z-20 hidden w-60 print:hidden flex-col border-e border-neutral-200 lg:flex dark:border-(--hub-border)"
    >
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <Brand />
        <span className="flex items-center gap-1">
          <TimerChip />
          <NotificationBell align="start" />
        </span>
      </div>

      <div className="px-3 pb-2">
        <button
          type="button"
          onClick={openCommandPalette}
          aria-keyshortcuts="Control+K Meta+K"
          className="flex w-full items-center justify-between rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-xs text-tertiary transition-colors hover:border-neutral-300 hover:text-neutral-800 dark:border-(--hub-border) dark:bg-(--hub-panel-2) dark:hover:border-neutral-700 dark:hover:text-neutral-200"
        >
          <span className="flex items-center gap-1.5">
            <Search className="h-3.5 w-3.5" />
            {t('shell.search.placeholder')}
          </span>
          <kbd className="rounded bg-neutral-200/80 px-1.5 py-0.5 text-10 font-medium text-neutral-600 dark:bg-(--hub-border) dark:text-faint">
            ⌘K
          </kbd>
        </button>
      </div>

      <nav aria-label={t('shell.aria.main')} className="flex-1 overflow-y-auto px-2 pb-4">
        <BranchedNav
          sections={sections}
          pathname={pathname}
          collapsed={collapsed}
          onToggleGroup={toggleGroup}
          t={t}
          className="space-y-2"
        />
      </nav>

      <div className="flex items-center justify-between gap-1 border-t border-neutral-200 px-2.5 py-2.5 dark:border-(--hub-border)">
        <button
          type="button"
          onClick={sync.trigger}
          disabled={sync.isPending}
          title={
            sync.readFailed
              ? t('shell.sync.unknown')
              : sync.configured
                ? `Sync now (${sync.provider})`
                : 'Set up free Cloud Sync'
          }
          className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-neutral-600 transition-colors hover:bg-neutral-100 dark:text-faint dark:hover:bg-(--hub-panel-2)"
        >
          {sync.isPending ? (
            <RefreshCw className="h-3.5 w-3.5 shrink-0 animate-spin text-ac-text" />
          ) : (
            <span className="relative">
              <Cloud className="h-3.5 w-3.5 shrink-0" />
              {sync.configured && (
                <span className="absolute -top-0.5 -end-0.5 h-1.5 w-1.5 rounded-full bg-emerald-500" />
              )}
            </span>
          )}
          <span className="truncate">
            {sync.isPending
              ? t('shell.sync.syncing')
              : sync.readFailed
                ? t('shell.sync.unknown')
                : sync.configured
                  ? t('shell.sync.now')
                  : t('shell.sync.cloud')}
          </span>
        </button>

        <Link
          href="/settings"
          title={t('shell.settings')}
          aria-label={t('shell.settings')}
          className={`grid h-8 w-8 shrink-0 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 place-items-center rounded-lg transition-colors ${
            isActive(pathname, '/settings')
              ? 'bg-indigo-600/15 text-ac-text dark:text-indigo-300'
              : 'text-tertiary hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)'
          }`}
        >
          <Settings className="h-4 w-4" />
        </Link>
      </div>
    </GlassPanel>
  )
}

/**
 * Rail-only persistence for the collapsed groups. Deliberately NOT the
 * sidebar's `lh-sidebar-collapsed-v2` key (nor the synced
 * `sidebarCollapsedGroups` settings field): those describe the desktop
 * sidebar's state, and sharing them would make the two surfaces overwrite
 * each other. Defaults still come from the shared DEFAULT_COLLAPSED_GROUPS.
 */
const RAIL_COLLAPSED_STORAGE_KEY = 'lh-rail-collapsed-v2'

/** Tablet icon rail (md – lg) with collapsible per-group sections (mirrors the sidebar). */
function Rail({ pathname, sections = NAV }: { pathname: string | null; sections?: NavGroup[] }) {
  const t = useShellT()
  const sync = useQuickCloudSync()

  // Hydration-safe: initialize to the server-matching constant, then load the
  // persisted rail groups AFTER hydration (same pattern as the sidebar — an
  // initializer reading localStorage there caused aria-expanded mismatches).
  const [collapsed, setCollapsed] = useState<string[]>(DEFAULT_COLLAPSED_GROUPS)

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(RAIL_COLLAPSED_STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as unknown
        if (Array.isArray(parsed) && parsed.every((x) => typeof x === 'string')) {
          setCollapsed(parsed)
        }
      }
    } catch {
      // ignore
    }
  }, [])

  const toggleGroup = (group: string) => {
    setCollapsed((prev) => {
      const next = prev.includes(group) ? prev.filter((g) => g !== group) : [...prev, group]
      try {
        window.localStorage.setItem(RAIL_COLLAPSED_STORAGE_KEY, JSON.stringify(next))
      } catch {
        // ignore
      }
      return next
    })
  }

  return (
    <GlassPanel
      as="aside"
      radius={0}
      positioned
      className="fixed inset-y-0 start-0 z-20 hidden w-16 print:hidden flex-col items-center border-e border-neutral-200 pt-[max(1rem,env(safe-area-inset-top))] md:flex lg:hidden dark:border-(--hub-border)"
    >
      <Brand compact />
      <div className="mt-2 flex flex-col items-center gap-1">
        <IconButton
          label={t('shell.search.label')}
          title={t('shell.search.title')}
          onClick={openCommandPalette}
          className="rounded-xl"
        >
          <Search className="h-5 w-5" />
        </IconButton>
        <IconButton
          label={t('shell.sync.cloud')}
          title={
            sync.configured
              ? t('shell.sync.titleOn', { provider: sync.provider })
              : t('shell.sync.cloud')
          }
          onClick={sync.trigger}
          loading={sync.isPending}
          className="relative rounded-xl"
        >
          <Cloud className="h-5 w-5" />
          {sync.configured && (
            <span className="absolute top-2 end-2 h-1.5 w-1.5 rounded-full bg-emerald-500" />
          )}
        </IconButton>
        <NotificationBell align="start" />
      </div>
      <nav
        aria-label={t('shell.aria.main')}
        className="mt-2 flex w-full flex-1 flex-col items-center gap-1 overflow-y-auto pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        {sections.map((section, i) => {
          const hasActiveItem = section.items.some((item) => isActive(pathname, item.href))
          // Same auto-expand-the-active-group rule as the sidebar, so the
          // active page (with its aria-current) is always visible.
          const isGroupCollapsed = collapsed.includes(section.group) && !hasActiveItem
          const GroupIcon = section.icon
          return (
            <div key={section.group} className="flex w-full flex-col items-center gap-1">
              {i > 0 && <div className="my-1 h-px w-8 bg-neutral-200 dark:bg-(--hub-border)" />}
              <button
                type="button"
                onClick={() => toggleGroup(section.group)}
                aria-expanded={!isGroupCollapsed}
                aria-label={navGroupLabel(section.group, t)}
                title={navGroupLabel(section.group, t)}
                className="[@media(pointer:coarse)]:min-h-11 grid min-h-11 w-11 place-items-center rounded-xl transition-colors text-faint hover:bg-neutral-100 hover:text-neutral-600 dark:hover:bg-(--hub-panel-2) dark:hover:text-secondary"
              >
                {GroupIcon && <GroupIcon className="h-5 w-5" />}
              </button>
              {!isGroupCollapsed &&
                section.items.map((item) => {
                  const active = isActive(pathname, item.href)
                  const Icon = item.icon
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={navItemLabel(item, t)}
                      aria-label={navItemLabel(item, t)}
                      aria-current={active ? 'page' : undefined}
                      className={`grid h-11 w-11 place-items-center rounded-xl transition-colors ${
                        active
                          ? 'bg-indigo-600/15 text-ac-text dark:text-indigo-300'
                          : 'text-tertiary hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </Link>
                  )
                })}
            </div>
          )
        })}
      </nav>
    </GlassPanel>
  )
}

/**
 * Phone: everything, grouped, in a bottom sheet.
 *
 * This is a real modal dialog, not a panel that looks like one: `<FocusTrap>` keeps Tab and
 * Shift+Tab inside it and returns focus to the "More" tab on close, `lockOverlayScroll` takes
 * body scroll through the shared reference-counted lock (so closing this cannot unlock a dialog
 * it was opened over), and `inertBackground` keeps a screen reader's virtual cursor out of the
 * page behind it - the same three things `<Modal>` does, which the phone sheet used to skip.
 * The backdrop is `aria-hidden` decoration rather than a full-screen `<button>`: as a button it
 * was the first tab stop of the dialog and read as an unlabeled "Close" target covering the page.
 */
export function MoreSheet({
  id,
  pathname,
  onClose,
  sections = NAV,
}: {
  /** DOM id the "More" tab names in `aria-controls`. */
  id: string
  pathname: string | null
  onClose: () => void
  sections?: NavGroup[]
}) {
  const t = useShellT()
  const titleId = useId()
  const rootRef = useRef<HTMLDivElement | null>(null)

  // Scroll lock plus background inertness, through the shared modal primitive. This component only
  // renders while the sheet is open, so the overlay is active for its whole life.
  useModalOverlay(rootRef, true)

  return (
    <div
      ref={rootRef}
      id={id}
      className="fixed inset-0 z-50 md:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        aria-hidden="true"
        className="sheet-backdrop absolute inset-0 bg-black/50"
        onClick={onClose}
      />
      <FocusTrap
        active
        onEscape={onClose}
        className="sheet-panel absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-2xl border-t border-neutral-200 bg-white pb-[max(1rem,env(safe-area-inset-bottom))] dark:border-(--hub-border) dark:bg-(--hub-sunken)"
      >
        {/* The visible header is a drag handle, so the dialog's name is its visually hidden
            heading: one name for the dialog and the navigation landmark inside it. */}
        <h2 id={titleId} className="sr-only">
          {t('shell.aria.allSections')}
        </h2>
        {/* Three columns so the close button keeps its own space: absolutely positioning it
            over the header made it overlap the search field below on a 390px screen. */}
        <div className="sticky top-0 z-10 grid grid-cols-[1fr_auto_1fr] items-center bg-inherit px-4 pb-2 pt-3">
          <span aria-hidden />
          <div
            className="h-1 w-10 justify-self-center rounded-full bg-neutral-300 dark:bg-neutral-700"
            aria-hidden
          />
          <IconButton
            label={t('shell.close')}
            size="lg"
            onClick={onClose}
            className="justify-self-end rounded-full"
          >
            <X className="h-5 w-5" />
          </IconButton>
        </div>
        <div className="px-4 pb-3">
          <button
            type="button"
            onClick={() => {
              onClose()
              openCommandPalette()
            }}
            className="flex min-h-11 w-full items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-3 text-sm text-tertiary dark:border-(--hub-border) dark:bg-(--hub-panel-2) h-6 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
          >
            <Search className="h-4 w-4" />
            Search notes, cards, lessons…
          </button>
        </div>
        <nav aria-label={t('shell.aria.allSections')} className="px-4 pb-2">
          <BranchedNav
            sections={sections}
            variant="sheet"
            pathname={pathname}
            onNavigate={onClose}
            t={t}
            className="space-y-1"
          />
        </nav>
      </FocusTrap>
    </div>
  )
}

/**
 * Sliding active-tab pill for the phone bottom bar: one element shared across
 * all five tabs via framer's `layoutId`, so it morphs (transform/opacity-only
 * layout animation) from the previous tab to the newly active one on the clay
 * spring.
 *
 * Render-choice (deliberate): the pill is ALWAYS rendered on the active tab —
 * never conditionally behind `motionOK()`, which is synchronously `false` on
 * the server, so gating the render would mismatch hydration. The pill also
 * carries no SSR-visible styles beyond an opacity fill, so SSR and the first
 * client render agree. Reduced-motion users therefore get an INSTANT pill
 * move instead of a slide — instant = no motion, which is acceptable; the
 * morph itself is transform-only (motion law) and runs on {@link claySpring}.
 * The negative z-index keeps it behind the tab icon + label within the bar's
 * stacking context (backdrop-blur creates one on the nav).
 */
function TabPill() {
  return (
    <motion.span
      layoutId="tab-pill"
      transition={claySpring}
      aria-hidden
      className="absolute inset-x-2 top-2 bottom-2 -z-10 rounded-full bg-hub-accent/10"
    />
  )
}

/**
 * The phone sheet's open state, with a navigation closing it in the render that first sees the new
 * route.
 *
 * The render that first sees a new route already knows the sheet belonged to the old one, so it
 * closes there instead of in an effect that watches `pathname`: an effect would leave the old
 * route's sheet on screen for a frame, and `pathname` is a change signal here, not a value the close
 * reads. Extracted so the behaviour has a render test of its own: the shell is not mountable without
 * the router, the query client and the sync hooks, and a test that mocks all of those proves less
 * than one that mounts this.
 */
export function useSheetClosedOnNavigation(pathname: string | null) {
  const [sheet, setSheet] = useState<{ open: boolean; at: string | null }>({
    open: false,
    at: pathname,
  })
  if (sheet.open && sheet.at !== pathname) setSheet({ open: false, at: pathname })
  return {
    open: sheet.open,
    setOpen: (open: boolean) => setSheet({ open, at: pathname }),
  }
}

/** Phone top bar + bottom tab bar (< md). */
function PhoneChrome({
  pathname,
  sections = NAV,
  onOpenSettings,
}: {
  pathname: string | null
  sections?: NavGroup[]
  /** Opens the settings drawer over the current page instead of navigating to `/settings`. */
  onOpenSettings?: () => void
}) {
  const t = useShellT()
  const primaryItems = sections.flatMap((group) => group.items).filter((item) => item.primary)
  const router = useRouter()
  // A navigation closes the sheet (back button included); the rule lives in the hook so it has a
  // render test of its own.
  const moreSheet = useSheetClosedOnNavigation(pathname)
  const moreOpen = moreSheet.open
  const setMoreOpen = moreSheet.setOpen
  // Names the sheet for `aria-controls` on the trigger. The sheet only exists while it is open, so
  // the attribute is emitted with it (an `aria-controls` pointing at nothing is invalid).
  const moreSheetId = useId()
  const sync = useQuickCloudSync()
  const onPrimary = primaryItems.some((i) => isActive(pathname, i.href))

  // An installed app has no browser back button and iOS has no system one, so
  // the bar carries its own. Re-checked on every navigation: whether there is
  // somewhere to go back to changes with the route. `pathname` is in the list as
  // the re-check trigger, not as a read: the body asks the browser, and it cannot
  // run during render because there is no `window` on the server.
  const [standalone, setStandalone] = useState(false)
  const [hasHistory, setHasHistory] = useState(false)
  useEffect(() => {
    setStandalone(isStandalone(window))
    setHasHistory(canGoBack(window))
  }, [pathname])
  const back = backTarget({ pathname, standalone, canGoBack: hasHistory })

  return (
    <>
      {/* Padding is max(design, inset) on every edge: in landscape the notch sits
          on the left or right edge, so the bar's controls need the side insets
          too, not only the top one. */}
      <header
        data-shell-chrome="header"
        className="sticky top-0 z-30 flex print:hidden items-center gap-2.5 border-b border-neutral-200 bg-white/85 pb-2 ps-[max(1rem,env(safe-area-inset-left))] pe-[max(1rem,env(safe-area-inset-right))] pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur md:hidden dark:border-(--hub-border) dark:bg-(--hub-sunken)/85"
      >
        {back && (
          <IconButton
            label={t('shell.back')}
            onClick={() => (back === 'history' ? router.back() : router.push('/'))}
            className="-ms-1 rounded-lg"
          >
            <ArrowLeft className="h-4 w-4 rtl:-scale-x-100" />
          </IconButton>
        )}
        <Brand compact />
        <span className="text-sm font-semibold tracking-tight">Learning HUB</span>
        <span className="ms-auto flex items-center gap-1">
          {onOpenSettings && (
            <IconButton label={t('shell.settings')} onClick={onOpenSettings} className="rounded-lg">
              <SlidersHorizontal className="h-4 w-4" />
            </IconButton>
          )}
          <IconButton
            label={t('shell.search.label')}
            onClick={openCommandPalette}
            className="rounded-lg"
          >
            <Search className="h-4 w-4" />
          </IconButton>
          <IconButton
            label={t('shell.sync.cloud')}
            title={
              sync.configured
                ? t('shell.sync.titleOn', { provider: sync.provider })
                : t('shell.sync.cloud')
            }
            onClick={sync.trigger}
            loading={sync.isPending}
            className="relative rounded-lg"
          >
            <Cloud className="h-4 w-4" />
            {sync.configured && (
              <span className="absolute top-1.5 end-1.5 h-1.5 w-1.5 rounded-full bg-emerald-500" />
            )}
          </IconButton>
          <TimerChip />
          <NotificationBell />
        </span>
      </header>

      <nav
        aria-label={t('shell.aria.primary')}
        data-shell-chrome="tabbar"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 print:hidden border-t border-neutral-200 bg-white pb-[env(safe-area-inset-bottom)] ps-[env(safe-area-inset-left)] pe-[env(safe-area-inset-right)] md:hidden dark:border-(--hub-border) dark:bg-(--hub-sunken)"
      >
        {primaryItems.map((item) => {
          const active = isActive(pathname, item.href)
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-11 transition-colors ${
                active ? 'font-medium text-ac-text dark:text-indigo-300' : 'text-tertiary'
              }`}
            >
              {active && <TabPill />}
              <Icon className="h-5 w-5" />
              <span className="max-w-full truncate px-1">{navItemShortLabel(item, t)}</span>
            </Link>
          )
        })}
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={moreOpen}
          aria-controls={moreOpen ? moreSheetId : undefined}
          className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-11 transition-colors ${
            !onPrimary ? 'font-medium text-ac-text dark:text-indigo-300' : 'text-tertiary'
          }`}
        >
          {!onPrimary && <TabPill />}
          <Menu className="h-5 w-5" />
          {t('shell.more')}
        </button>
      </nav>

      {moreOpen && (
        <MoreSheet
          id={moreSheetId}
          sections={sections}
          pathname={pathname}
          onClose={() => setMoreOpen(false)}
        />
      )}
    </>
  )
}

/**
 * Honest warning when the native app could not open persistent storage (no
 * OPFS in this webview): everything still works, but nothing survives a
 * restart — the user should export a backup before closing.
 */
function StorageWarning() {
  const t = useShellT()
  const [persistent, setPersistent] = useState<boolean | null>(() => hubStoragePersistent())
  useEffect(() => onHubStoragePersistence(setPersistent), [])
  if (persistent !== false) return null
  return (
    <div
      role="status"
      className="mb-4 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-800 dark:text-amber-200"
    >
      {t('shell.storage.before')}{' '}
      <Link href="/backup" className="underline">
        {t('shell.nav.backup')}
      </Link>{' '}
      {t('shell.storage.after')}
    </div>
  )
}

/**
 * The two fixed pieces of phone chrome, measured and published as CSS variables.
 *
 * A page has to keep its content clear of the header at the top and the tab bar at the bottom, and
 * until now each surface that needed one of those heights wrote the number down: `main` below
 * assumed 4.5rem for the tab bar, and the settings page's jump index assumed 3.5rem plus the top
 * safe area for the header. A constant is right for the default type scale and wrong the moment the
 * header grows (a wrapped title, a back button, a taller safe area) or the tab bar grows (a coarse
 * pointer gives every tab the 44px touch target), and when it is wrong the result is the same
 * symptom either way: a card title clipped under the header, or a last row that cannot be scrolled
 * clear of the bar.
 *
 * So the shell measures both and writes `--shell-header-h` and `--shell-tabbar-h` on the document
 * element; every consumer reads the variable with its old constant as the fallback, so a document
 * that never runs this (server render, a printed sheet, a harness without the shell) lays out
 * exactly as it did before. A ResizeObserver, not a single read: the safe area changes on rotate,
 * the header changes when its title wraps, and neither re-renders this component.
 *
 * A hidden surface measures 0, which is the right answer: the header and the tab bar are
 * `md:hidden`, and at those widths nothing overlaps the content, so nothing has to clear it.
 */
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

function ShellChromeMetrics() {
  useIsomorphicLayoutEffect(() => {
    const root = document.documentElement
    const header = document.querySelector<HTMLElement>('[data-shell-chrome="header"]')
    const tabbar = document.querySelector<HTMLElement>('[data-shell-chrome="tabbar"]')
    const write = () => {
      root.style.setProperty('--shell-header-h', `${header?.offsetHeight ?? 0}px`)
      root.style.setProperty('--shell-tabbar-h', `${tabbar?.offsetHeight ?? 0}px`)
    }
    write()
    const observer = new ResizeObserver(write)
    if (header) observer.observe(header)
    if (tabbar) observer.observe(tabbar)
    return () => {
      observer.disconnect()
      // The properties belong to this document, and a shell that unmounts (a public form, a sheet
      // on paper) leaves no measurement behind for the next one to inherit.
      root.style.removeProperty('--shell-header-h')
      root.style.removeProperty('--shell-tabbar-h')
    }
  }, [])
  return null
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const t = useShellT()
  const pathname = usePathname()
  // A saved copy belongs to the route that showed it. Cleared before the next screen paints, so no
  // route opens under the previous route's notice; a route that reads from the cache publishes its
  // own fact right after.
  useLayoutEffect(() => {
    clearServedFromCache()
  }, [pathname])
  // One decision for every navigation surface: the shell asks the console's own workspace lookup,
  // and a viewer it cannot serve never sees the entry that opens it.
  const sections = useVisibleNav()

  // The settings drawer: one open flag for the whole shell, opened from either chrome (the phone
  // header and the desktop sidebar footer). Navigation closes it, so a row inside it cannot leave
  // it open over the screen it just opened, and a route change from anywhere else is handled the
  // same way.
  const [settingsSheet, setSettingsSheet] = useState<{ open: boolean; at: string | null }>({
    open: false,
    at: pathname,
  })
  // Same as the phone's more-sheet: the route change closes the drawer during the render that first
  // sees it, so nothing is left open over the screen it just opened.
  if (settingsSheet.open && settingsSheet.at !== pathname)
    setSettingsSheet({ open: false, at: pathname })
  const settingsOpen = settingsSheet.open
  const setSettingsOpen = (open: boolean) => setSettingsSheet({ open, at: pathname })

  // A published form (`/f`) is a public page for people with no account: no
  // sidebar, no onboarding, no owner tools around it (FRS-009 rule 1).
  const isPublicForm = pathname === '/f' || pathname?.startsWith('/f/') === true

  // A printed document is not a screen: `/print` draws its sheet alone, with no sidebar, rail or
  // phone bar beside it and no skip link to content that has no navigation to skip (PRK-001 rule 1,
  // DEF-2). Hiding the chrome with `print:hidden` made paper right and the page wrong - the
  // navigation landmark was still in the DOM and the chrome was still on screen next to the sheet.
  // The list of such routes is read from core, so the route, the shell and the specs that prove
  // either answer agree instead of each spelling the path out.
  const isPaper = isShellFreeRoute(pathname)

  useEffect(() => {
    // Neither a published form nor a sheet on paper runs the app's background runners: both are
    // documents, and a reminder landing on one of them would be a toast on a sheet of paper.
    if (isPublicForm || isPaper) return
    const teardown = initReminderScheduler()
    return teardown
  }, [isPublicForm, isPaper])

  if (isPublicForm || isPaper) {
    // The WebView's GPU preference is a device setting, not shell chrome: a public form or a
    // sheet on paper opened on its own still gets the stored choice. Renders nothing.
    return (
      <>
        <GpuAccelerationApplier />
        {children}
      </>
    )
  }

  return (
    <LiveAnnouncerProvider>
      <div className="flex min-h-dvh flex-col overflow-x-clip md:flex-row">
        {/* First focusable element: keyboard users jump straight past the
            navigation chrome to the page content (docs/accessibility.md). */}
        <a
          href="#main-content"
          className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:start-4 focus-visible:top-4 focus-visible:z-50 focus-visible:rounded-lg focus-visible:bg-indigo-600 focus-visible:px-3 focus-visible:py-2.5 focus-visible:text-sm focus-visible:font-medium focus-visible:text-white focus-visible:shadow-lg focus-visible:ring-2 focus-visible:ring-(--ac-strong) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg)"
        >
          {t('shell.skip')}
        </a>
        <SkipToNavigation label={t('shell.skipNav')} />
        <RouteFocus />
        <Sidebar pathname={pathname} sections={sections} />
        <Rail pathname={pathname} sections={sections} />
        <PhoneChrome
          pathname={pathname}
          sections={sections}
          onOpenSettings={() => setSettingsOpen(true)}
        />
        <OnDemandDialogs />
        <NotesCommandHost />
        <AppearanceApplier />
        <ShellChromeMetrics />
        <SettingsDrawer open={settingsOpen} onClose={() => setSettingsOpen(false)} />
        {/* The Android WebView's GPU preference (Settings → Appearance): applied at boot and on
            every change, so the choice survives a restart. Renders nothing. */}
        <GpuAccelerationApplier />
        <SnoozeRunner />
        <DigestRunner />
        <QuickHudModal />
        <OnboardingWizard />
        <Suspense fallback={null}>
          <NavTracker />
        </Suspense>
        <main
          id="main-content"
          tabIndex={-1}
          className="min-w-0 flex-1 pb-[calc(var(--shell-tabbar-h,4.5rem)+0.75rem)] md:pb-0 md:ps-16 lg:ps-60 print:p-0"
        >
          <div className="mx-auto max-w-6xl py-4 ps-[max(1rem,env(safe-area-inset-left))] pe-[max(1rem,env(safe-area-inset-right))] sm:py-6 sm:ps-[max(1.5rem,env(safe-area-inset-left))] sm:pe-[max(1.5rem,env(safe-area-inset-right))]">
            <OfflineBanner />
            {/* A saved copy is not the current answer: the line says so on every route, because the
                route that shows one is whichever the reader opened offline. */}
            <ServedFromCacheNotice />
            <UpdateReadyBanner />
            <UpdateController />
            <StorageWarning />
            <StorageFailureNotice />
            <PermissionNudge />
            <NavHistoryBar />
            {children}
          </div>
        </main>
      </div>
    </LiveAnnouncerProvider>
  )
}
