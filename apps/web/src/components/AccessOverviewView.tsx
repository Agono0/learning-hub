'use client'

/**
 * The access overview's markup (spec 11.103, PRM-1070 to PRM-1079).
 *
 * Split from `AccessOverview` so the screen can be rendered without a browser and without a
 * network: the container fetches and holds state, this file turns a payload into rows, powers and
 * items. The render harness (`scripts/access-overview-render.mjs`) renders this component in
 * English and Arabic RTL and checks for clipping, so a layout regression is caught before a
 * screenshot review rather than during one.
 *
 * Three things this screen deliberately does not do:
 *
 * - It never offers a refresh control (PRM-1077 rule 6): a refresh on a permission is a false
 *   comfort, and the count is recomputed on the next load anyway.
 * - It never shows a count for a workspace where the person is suspended (PRM-1070 rule 5): the row
 *   says the access is paused instead, because a zero would read as "you can reach nothing".
 * - It never shows an error style for an empty overview (PRM-1074 rule 6): an empty list is a real
 *   state, with the way to ask for access again.
 */
import { useCallback } from 'react'
import { OVERVIEW_ITEM_CAP, capabilityLabel } from '@learning-hub/core/access/overview'
import { Download, FolderOpen, ShieldCheck } from 'lucide-react'
import { Badge, Button, Callout, EmptyState, PageHeader, Skeleton } from '@/ui'
import { MotionItem, MotionSurface, duration } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'
import { GlassPanel } from '@/components/ui/glass-panel'
import '@/ui/lane-catalogs/subsets/src-components--l5-access-overview'

export interface OverviewRow {
  workspaceId: string
  name: string
  kind: 'workspace' | 'page-workspace'
  state: 'active' | 'archived'
  membership: 'active' | 'invited' | 'suspended' | 'guest'
  role: 'owner' | 'admin' | 'editor' | 'commenter' | 'viewer' | null
  guest: boolean
  suspended: boolean
  archived: boolean
  reachableCount: number | null
}

export interface ItemRow {
  pageId: string
  title: string
  folderId: string | null
  role: string | null
  manageable: boolean
  linkOnly: boolean
}

export interface ItemGroup {
  folderId: string | null
  folderTitle: string | null
  items: ItemRow[]
}

export interface Powers {
  held: string[]
  missing: string[]
  ownerExclusive: string[]
  readOnly: boolean
}

export interface Detail {
  workspaceId: string
  powers: Powers
  list: {
    groups: ItemGroup[]
    matched: number
    truncated: boolean
    cap: number
    manageOnly: boolean
  }
}

export interface OverviewPayload {
  ok: boolean
  rows: OverviewRow[]
  limitKeys: string[]
  detail: Detail | null
  notice?: { adminName: string; at: string }
  exportAllowed?: boolean
}

export interface AccessOverviewViewProps {
  locale: string
  data: OverviewPayload | null
  failed: boolean
  loading?: boolean
  forMember: string | null
  selected: string | null
  manageOnly: boolean
  onSelect: (workspaceId: string | null) => void
  onToggleManage: () => void
  onRetry?: () => void
}

/** The id half of a limit key, so the call that paints it is a template the catalog generator sees. */
function limitIdOf(key: string): string {
  const prefix = 'access.overview.limit.'
  return key.startsWith(prefix) ? key.slice(prefix.length) : key
}

export function AccessOverviewView({
  locale,
  data,
  failed,
  loading = false,
  forMember,
  selected,
  manageOnly,
  onSelect,
  onToggleManage,
  onRetry,
}: AccessOverviewViewProps) {
  const translator = useAppTranslator(locale)
  const { t } = translator
  const powerLabel = useCallback(
    (id: string) => {
      const key = `access.overview.power.${id}`
      // The family is written out inside the call as well as into `key`: the surface's subset is
      // generated from the templates written straight into `t()`, so a key built into a variable
      // first drops the whole family and every power falls back to core's English (#6012).
      return translator.has(key) ? t(`access.overview.power.${id}`) : capabilityLabel(id as never)
    },
    [t, translator],
  )

  // The lists are joined with the locale's own separator. A hardcoded Arabic comma showed up in
  // English too, and a hardcoded cap would lie the day the server's cap changed.
  const joinPowers = useCallback(
    (ids: string[]) => {
      const labels = ids.map((id) => powerLabel(id))
      try {
        return new Intl.ListFormat(locale, { style: 'long', type: 'unit' }).format(labels)
      } catch {
        return labels.join(', ')
      }
    },
    [locale, powerLabel],
  )

  const rows = data?.rows ?? []
  const detail = data?.detail ?? null
  // The ring follows the detail that is actually rendered, not the row that was just pressed: while
  // a switch is in flight the two differ, and a ring on the new row would claim a panel it is not
  // showing.
  const shownWorkspaceId = detail?.workspaceId ?? selected
  const empty = data !== null && rows.length === 0

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-8 sm:px-8 sm:py-10">
      {/* The blur reveal: the heading arrives out of focus, as one gesture, at the page's own
          opening duration. The pane behind it is decoration and takes no box. */}
      <MotionSurface id="access.header" blur={8} durationMs={duration.reveal}>
        <div className="relative isolate mb-6 rounded-3xl p-5 sm:p-6">
          {/* The pane bounds the padded block exactly, so the heading sits the same distance inside
              its card as a workspace name sits inside its row. */}
          <LiquidGlassPane feather className="absolute inset-0 -z-10 rounded-3xl" />
          <PageHeader
            title={forMember ? t('access.overview.admin.heading') : t('access.overview.title')}
            subtitle={t('access.overview.subtitle')}
          />
        </div>
      </MotionSurface>

      {failed && (
        <div
          className="mt-4 flex flex-wrap items-center gap-2"
          data-testid="access-overview-failed"
        >
          <Callout tone="danger">{t('access.overview.error.load')}</Callout>
          {onRetry && (
            <Button variant="secondary" onClick={onRetry}>
              {t('access.overview.retry')}
            </Button>
          )}
        </div>
      )}

      {forMember && (
        <Callout tone="info">{t('access.overview.admin.banner', { person: forMember })}</Callout>
      )}

      {!data && !failed && (
        <div className="mt-4 space-y-3" aria-busy="true">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      )}

      {empty && (
        <EmptyState
          title={t('access.overview.empty.title')}
          action={
            <a
              className="underline"
              href={t('access.overview.empty.requestPath', undefined, { isolate: false })}
            >
              {t('access.overview.empty.request')}
            </a>
          }
        >
          {t('access.overview.empty.body')}
        </EmptyState>
      )}

      {rows.length > 0 && (
        <section className="mt-8 space-y-4" aria-label={t('access.overview.rows.label')}>
          <MotionSurface id="access.overview" blur={6} durationMs={duration.reveal}>
            {rows.map((row, index) => {
              const roleKey = row.role
              const active = row.workspaceId === shownWorkspaceId
              return (
                <MotionItem key={row.workspaceId} index={index}>
                  <GlassPanel
                    as="article"
                    radius={24}
                    className={`p-4 sm:p-5 ${active ? 'ring-2 ring-[var(--color-hub-accent)]' : ''}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="truncate text-base font-medium">{row.name}</h2>
                        <p className="mt-1 text-sm text-faint">
                          {row.suspended
                            ? t('access.overview.row.items.hidden')
                            : t('access.overview.row.items', {
                                count: row.reachableCount ?? 0,
                              })}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {roleKey && <Badge>{t(`access.overview.role.${roleKey}`)}</Badge>}
                        {row.guest && <Badge>{t('access.overview.badge.guest')}</Badge>}
                        {row.suspended && <Badge>{t('access.overview.badge.suspended')}</Badge>}
                        {row.archived && <Badge>{t('access.overview.badge.archived')}</Badge>}
                        <Button
                          variant="ghost"
                          aria-pressed={active}
                          onClick={() => onSelect(active ? null : row.workspaceId)}
                        >
                          {active ? t('access.overview.row.close') : t('access.overview.row.open')}
                        </Button>
                      </div>
                    </div>
                  </GlassPanel>
                </MotionItem>
              )
            })}
          </MotionSurface>
        </section>
      )}

      {loading && data && (
        <p className="mt-6 text-sm text-faint" role="status" data-testid="access-overview-busy">
          {t('access.overview.loading')}
        </p>
      )}

      {detail && (
        <section
          className="mt-10 space-y-6"
          aria-busy={loading}
          aria-label={t('access.overview.powers.heading')}
        >
          <MotionSurface
            id="access.powers"
            when="view"
            blur={8}
            durationMs={duration.reveal}
            className="space-y-6"
          >
            <GlassPanel radius={24} className="p-4 sm:p-5">
              <h2 className="flex items-center gap-2 text-base font-medium">
                <ShieldCheck aria-hidden className="h-4 w-4" />
                {t('access.overview.powers.heading')}
              </h2>
              <ul className="mt-2 space-y-1 text-sm">
                {detail.powers.held.map((id) => (
                  <li key={id}>{powerLabel(id)}</li>
                ))}
              </ul>
              {detail.powers.readOnly && (
                <p className="mt-2 text-sm text-faint">{t('access.overview.powers.readonly')}</p>
              )}
              <p className="mt-2 text-sm text-faint" data-testid="access-powers-cannot">
                {t('access.overview.powers.cannot', {
                  list: joinPowers(detail.powers.missing.slice(0, 3)),
                })}
              </p>
              <p className="mt-1 text-sm text-faint" data-testid="access-powers-owner">
                {t('access.overview.powers.owner', {
                  list: joinPowers(detail.powers.ownerExclusive),
                })}
              </p>
            </GlassPanel>

            <GlassPanel radius={24} className="p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-base font-medium">
                  <FolderOpen aria-hidden className="h-4 w-4" />
                  {t('access.overview.items.heading')}
                </h2>
                <Button variant="ghost" aria-pressed={manageOnly} onClick={onToggleManage}>
                  {t('access.overview.items.manageOnly')}
                </Button>
              </div>

              {detail.list.matched === 0 && (
                <p className="mt-3 text-sm text-faint">{t('access.overview.items.empty')}</p>
              )}

              <div className="mt-3 space-y-4">
                {detail.list.groups.map((group) => (
                  <div key={group.folderId ?? 'root'}>
                    <h3 className="text-xs uppercase tracking-wide text-faint">
                      {group.folderTitle ?? t('access.overview.items.root')}
                    </h3>
                    <ul className="mt-1 space-y-1 text-sm">
                      {group.items.map((item) => (
                        <li key={item.pageId} className="flex flex-wrap items-center gap-2">
                          <span className="min-w-0 truncate">{item.title}</span>
                          {item.role && <Badge>{t(`access.overview.role.${item.role}`)}</Badge>}
                          {item.manageable && <Badge>{t('access.overview.items.manage')}</Badge>}
                          {item.linkOnly && <Badge>{t('access.overview.items.link')}</Badge>}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              {detail.list.truncated && (
                <p className="mt-3 text-sm text-faint">
                  {t('access.overview.items.truncated', {
                    shown: detail.list.cap,
                    total: detail.list.matched,
                  })}
                </p>
              )}
            </GlassPanel>
          </MotionSurface>
        </section>
      )}

      {data && !forMember && (
        <div className="mt-10 flex flex-wrap items-center gap-3">
          <a
            className="inline-flex items-center gap-2 rounded-2xl border border-[var(--color-hub-border)] px-3 py-2 text-sm [@media(pointer:coarse)]:min-h-11"
            href="/api/access/overview?format=csv"
            download
          >
            <Download aria-hidden className="h-4 w-4" />
            {t('access.overview.export.action')}
          </a>
          <p className="text-sm text-faint" data-testid="access-export-warning">
            {t('access.overview.export.warning', { cap: String(OVERVIEW_ITEM_CAP) })}
          </p>
        </div>
      )}

      {forMember && data && (
        <p className="mt-6 text-sm text-faint">{t('access.overview.admin.noExport')}</p>
      )}

      {data && (
        <details className="mt-6 rounded-3xl border border-[var(--color-hub-border)] p-4">
          <summary className="cursor-pointer text-sm font-medium">
            {t('access.overview.limits.heading')}
          </summary>
          <ul className="mt-2 space-y-1 text-sm text-faint">
            {data.limitKeys.map((key) => (
              // The family is written into the call as well as into the payload. This surface's
              // subset is generated from the templates written straight into `t()`, so a key that
              // arrives in a variable painted its own dotted name - in English as well as Arabic,
              // because the fallback chain ends at the key. That is what this screen did until now:
              // none of the seven were in its subset (#6012, the shape the powers hit).
              <li key={key}>{t(`access.overview.limit.${limitIdOf(key)}`)}</li>
            ))}
          </ul>
        </details>
      )}

      {data?.notice && (
        <p className="mt-6 text-sm text-faint" role="status">
          {t('access.overview.admin.notice', {
            admin: data.notice.adminName,
            time: data.notice.at,
          })}
        </p>
      )}
    </div>
  )
}

/**
 * `LiquidGlassPane` - a refractive pane that sits *behind* content and moves nothing.
 *
 * Local to this screen: it is the backdrop the heading rises over, not a surface anyone else
 * renders. The recipe is the app's own glass tokens plus two things glass alone does not do: the
 * pane saturates and blurs what is behind it, and one soft specular sheen crosses it once as the
 * page opens. That sheen is the only thing that moves, it moves over the pane and never over the
 * words, and under reduced motion it is simply already at rest.
 *
 * Deliberately not an SVG displacement map: a displacement pass over a full-width pane is a
 * per-frame raster cost on the very page that has to stay calm, and it would bend the text sitting
 * on it. This pane is decoration; it never takes a box, never takes a click, and never carries text.
 *
 * (It is not `components/ui/liquid-glass.tsx`: that file is Aceternity's vendored component and
 * stays byte-identical to the registry.)
 */
function LiquidGlassPane({
  className,
  feather = false,
}: {
  className?: string
  /** Fade the pane out along its bottom edge, so it reads as light behind the heading and not as
   *  a card that ends. A hard edge under a line of text looks like a mistake in light mode. */
  feather?: boolean
}) {
  return (
    <div
      aria-hidden
      className={`liquid-glass pointer-events-none ${feather ? 'liquid-glass--feather' : ''} ${className ?? ''}`}
      data-liquid-glass=""
    />
  )
}
