'use client'

/**
 * Permission Center — one calm screen that answers: "which capabilities does
 * Learning HUB have, what breaks without each, and how do I grant one?"
 *
 * Every card derives its copy from `PERMISSION_CATALOG` (single source of
 * truth), its live status from `usePermissionSnapshot`, and its actions from
 * the user's device-local decision record. Denied is a supported state, never
 * an error: manual capabilities get numbered OS-settings steps in a Sheet.
 *
 * Accessibility: status changes are announced via an aria-live region,
 * every control is ≥ 44px on coarse pointers, status is never conveyed by
 * color alone (icon + text on every badge).
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  CheckCircle2,
  CircleHelp,
  Clock,
  ExternalLink,
  ShieldCheck,
  ShieldOff,
  XCircle,
} from 'lucide-react'
import {
  PERMISSION_CATALOG,
  permissionBlockedBy,
  manualClaimAt,
  statusForPermission,
  PERMISSION_IDS,
  isActionable,
  isSettled,
  permissionReadiness,
  type PermissionId,
  type PermissionStatus,
} from '@learning-hub/core/permissions'
import { Badge, Button, Callout, ProgressBar, Sheet } from '@/ui'
import {
  useRequestPermission,
  usePermissionPrefs,
  usePermissionSnapshot,
} from '@/lib/use-permissions'
import { usePermissionCopy } from '@/lib/permission-copy'
import { currentPlatform, sendTestNotification } from '@/platform/permissions'
import '@/ui/lane-catalogs/subsets/src-components--l3-designer-settings'

/** Status → badge tone, icon and text (icon+text so color is never the only signal). Exported for the wiring-contract test. */
export const STATUS_PRESENTATION: Record<
  PermissionStatus,
  { tone: 'success' | 'danger' | 'accent' | 'neutral' | 'warning'; icon: LucideIcon; labelKey: string }
> = {
  granted: { tone: 'success', icon: CheckCircle2, labelKey: 'permission.status.granted' },
  denied: { tone: 'danger', icon: XCircle, labelKey: 'permission.status.denied' },
  undetermined: { tone: 'accent', icon: CircleHelp, labelKey: 'permission.status.undetermined' },
  manual: { tone: 'warning', icon: ShieldOff, labelKey: 'permission.status.manual' },
  unsupported: { tone: 'neutral', icon: CircleHelp, labelKey: 'permission.status.unsupported' },
}

export function PermissionCenter() {
  const snapshot = usePermissionSnapshot()
  const { prefs, decide, claim, reset } = usePermissionPrefs()
  const requestPermission = useRequestPermission()
  const pc = usePermissionCopy()
  const { t } = pc

  const [pendingId, setPendingId] = useState<PermissionId | null>(null)
  const [stepsFor, setStepsFor] = useState<PermissionId | null>(null)
  const [announce, setAnnounce] = useState('')
  const [testing, setTesting] = useState(false)
  /** Permissions whose status changed since the last render — drives the live region. */
  const prevStatuses = useRef<Partial<Record<PermissionId, PermissionStatus>>>({})

  const platform = useMemo(() => currentPlatform(), [])
  const readiness = useMemo(
    () => (snapshot.data ? permissionReadiness(snapshot.data) : null),
    [snapshot.data],
  )

  const summaryLine = useMemo(() => {
    if (!readiness) return ''
    if (readiness.applicableCount === 0) return t('permission.center.readiness.none')
    if (readiness.grantedCount === readiness.applicableCount)
      return t('permission.center.readiness.all')
    const params = { granted: readiness.grantedCount, total: readiness.applicableCount }
    if (readiness.actionable.length === 0) return t('permission.center.readiness.partial', params)
    return t('permission.center.readiness.pending', {
      ...params,
      // The list joins with the reader's own punctuation, not with a Latin comma: the Arabic
      // sentence was reading "الإشعارات, إشعارات الويب". The separator is a catalog key
      // (message.ts, LIST_SEPARATOR_KEY), so it is the reader's and not a guess about `dir`.
      pending: readiness.actionable
        .map((id) => pc.title(id).toLowerCase())
        .join(t('common.list.separator')),
    })
  }, [readiness, t])
  const limitedFeatures = readiness
    ? PERMISSION_IDS.filter(
        (id) => snapshot.data?.[id] !== 'unsupported' && snapshot.data?.[id] !== 'granted',
      )
        .flatMap((id) => pc.enables(id))
        .join(t('common.list.separator'))
    : ''

  // Announce status transitions politely (e.g. after returning from OS settings).
  useEffect(() => {
    if (!snapshot.data) return
    for (const id of PERMISSION_IDS) {
      const next = snapshot.data[id]
      const prev = prevStatuses.current[id]
      if (next && prev && prev !== next) {
        const name = pc.title(id)
        setAnnounce(
          next === 'granted'
            ? t('permission.center.announce.granted', { name })
            : t('permission.center.announce.now', {
                name,
                status: pc.status(next, t(STATUS_PRESENTATION[next].labelKey)).toLowerCase(),
              }),
        )
      }
      prevStatuses.current[id] = next
    }
  }, [snapshot.data])

  const grant = async (id: PermissionId) => {
    setPendingId(id)
    try {
      decide(id, 'ask_now')
      const status = await requestPermission(id)
      const name = pc.title(id)
      setAnnounce(
        status === 'granted'
          ? t('permission.center.announce.granted', { name })
          : status === 'denied'
            ? t('permission.center.announce.notGranted', { name })
            : t('permission.center.announce.needsGrant', { name }),
      )
    } finally {
      setPendingId(null)
    }
  }

  const runTestNotification = async () => {
    setTesting(true)
    try {
      const ok = await sendTestNotification()
      setAnnounce(
        ok ? t('permission.center.announce.testSent') : t('permission.center.announce.testFailed'),
      )
    } finally {
      setTesting(false)
    }
  }

  if (snapshot.isError) {
    return (
      <div className="space-y-2" data-testid="permission-center-load-error">
        <Callout tone="danger" title={t('permission.center.loadError.title')}>
          {t('permission.center.loadError.body')}
        </Callout>
        <Button variant="secondary" size="sm" onClick={() => void snapshot.refetch()}>
          {t('permission.center.loadError.retry')}
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Screen-reader announcements for status transitions / action results. */}
      <p aria-live="polite" role="status" className="sr-only">
        {announce}
      </p>

      {/* Readiness summary */}
      <div className="panel">
        {readiness ? (
          <>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold">{t('permission.center.readiness.title')}</h2>
                <p className="mt-0.5 text-xs text-tertiary" suppressHydrationWarning>
                  {summaryLine}
                </p>
              </div>
              <ShieldCheck
                className={`h-6 w-6 shrink-0 ${readiness.grantedCount === readiness.applicableCount ? 'text-emerald-600' : 'text-tertiary'}`}
                aria-hidden
              />
            </div>
            <ProgressBar
              value={
                readiness.applicableCount > 0
                  ? readiness.grantedCount / readiness.applicableCount
                  : 1
              }
              className="mt-3"
              label={t('permission.center.readiness.progress', {
                granted: readiness.grantedCount,
                total: readiness.applicableCount,
              })}
            />
            {readiness.blockedFeatures.length > 0 && (
              <p className="mt-2 text-xs text-tertiary">
                {t('permission.center.readiness.limited', { features: limitedFeatures })}
              </p>
            )}
          </>
        ) : (
          <div aria-hidden className="animate-pulse space-y-2">
            <div className="h-4 w-32 rounded bg-neutral-200/80 dark:bg-(--hub-panel-2)" />
            <div className="h-2 w-full rounded bg-neutral-200/80 dark:bg-(--hub-panel-2)" />
          </div>
        )}
      </div>

      {/* One card per catalog permission */}
      {PERMISSION_IDS.map((id) => {
        const def = PERMISSION_CATALOG[id]
        // PRM-061 rule 2: a capability that cannot be queried reads as manual, never a fake granted.
        const status = statusForPermission(id, snapshot.data?.[id])
        // PRM-063 rule 1: a dependent capability says what it needs instead of offering a prompt.
        const blockedBy = permissionBlockedBy(id, snapshot.data ?? {})
        const presentation = STATUS_PRESENTATION[status]
        const busy = pendingId === id
        const decision = prefs.decisions[id]

        return (
          <section key={id} className="panel" aria-labelledby={`perm-${id}-title`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <h3
                  id={`perm-${id}-title`}
                  className="flex items-center gap-2 text-sm font-semibold"
                >
                  {pc.title(id)}
                  <Badge
                    tone={presentation.tone}
                    icon={<presentation.icon className="h-3.5 w-3.5" aria-hidden />}
                  >
                    {pc.status(status, t(presentation.labelKey))}
                  </Badge>
                  {blockedBy && (
                    <Badge tone="warning">
                      {t('permission.center.needs', {
                        name: pc.title(blockedBy).toLowerCase(),
                      })}
                    </Badge>
                  )}
                </h3>
                <p className="mt-1 text-sm text-body">{pc.summary(id)}</p>
              </div>
            </div>

            <div className="panel-inset mt-3 px-3 py-2 text-xs text-secondary dark:text-secondary">
              <span className="font-medium">{t('permission.center.without')}</span>{' '}
              {pc.denied(id).join(' · ')}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              {status === 'undetermined' && def.canRequest && !blockedBy && (
                <Button variant="primary" loading={busy} onClick={() => void grant(id)}>
                  {t('permission.center.grant')}
                </Button>
              )}
              {status === 'granted' && id === 'notifications' && (
                <Button
                  variant="secondary"
                  loading={testing}
                  onClick={() => void runTestNotification()}
                >
                  {t('permission.center.sendTest')}
                </Button>
              )}
              {isActionable(id, status) && (
                <Button
                  variant="secondary"
                  onClick={() => setStepsFor(id)}
                  icon={<ExternalLink aria-hidden />}
                >
                  {t('permission.center.howTo')}
                </Button>
              )}
              {status === 'undetermined' && def.canRequest && !decision && (
                <Button
                  variant="ghost"
                  onClick={() => decide(id, 'later')}
                  icon={<Clock aria-hidden />}
                >
                  {t('permission.center.askLater')}
                </Button>
              )}
              {status === 'manual' && (
                <Button
                  variant="secondary"
                  onClick={() => {
                    claim(id)
                    setAnnounce(t('permission.center.announce.claimed', { name: pc.title(id) }))
                  }}
                  icon={<CheckCircle2 aria-hidden />}
                >
                  {manualClaimAt(prefs, id)
                    ? t('permission.center.claimed')
                    : t('permission.center.turnedOn')}
                </Button>
              )}
              {status === 'undetermined' && !def.canRequest && (
                <Button
                  variant="secondary"
                  onClick={() => setStepsFor(id)}
                  icon={<ExternalLink aria-hidden />}
                >
                  {t('permission.center.openOs')}
                </Button>
              )}
              {status === 'unsupported' && (
                <span className="text-xs text-tertiary">
                  {t('permission.center.notAvailable', { platform: pc.platform(platform) })}
                </span>
              )}
            </div>

            {decision === 'never' && isActionable(id, status) && (
              <p className="mt-2 text-xs text-tertiary">{t('permission.center.never')}</p>
            )}
          </section>
        )
      })}

      {/* Reset guidance (visible only when any decision exists) */}
      {PERMISSION_IDS.some((id) => prefs.decisions[id]) && (
        <Button variant="ghost" onClick={reset}>
          {t('permission.center.reset')}
        </Button>
      )}

      {/* Manual grant steps */}
      <Sheet
        open={stepsFor !== null}
        onClose={() => setStepsFor(null)}
        title={stepsFor ? t('permission.center.sheet.title', { name: pc.title(stepsFor) }) : ''}
        footer={
          <Button variant="primary" onClick={() => setStepsFor(null)}>
            {t('permission.center.sheet.done')}
          </Button>
        }
      >
        {stepsFor && (
          <div className="space-y-3">
            <Callout tone="accent">
              {t('permission.center.sheet.callout')}{' '}
              {isSettled(snapshot.data?.[stepsFor] ?? 'undetermined')
                ? ''
                : t('permission.center.sheet.refresh')}
            </Callout>
            <ol className="space-y-2">
              {pc.steps(stepsFor, platform).map((step, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <span
                    aria-hidden
                    className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-11 font-semibold text-white"
                  >
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </Sheet>
    </div>
  )
}
