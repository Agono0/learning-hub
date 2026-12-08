'use client'

/**
 * The kept cleaned source, on the inbox (SNAP-1, spec 17.09 CNV-008).
 *
 * The decision this panel implements: keeping the cleaned source of a captured page is opt-in per
 * workspace and off by default, the row explains what is stored and for how long, the countdown is
 * visible in days, and the person can delete it earlier from the same screen.
 *
 * It sits on the inbox because that is where a capture's conversion is reported, so the switch is
 * beside the items it applies to rather than three screens away. Every number on it comes from
 * `/api/snapshots`, which reads the stored expiry; nothing is recomputed here, so the countdown and
 * the purge cannot disagree.
 */
import { formatAppSize } from '@/lib/format'
import { useMutation, useQuery } from '@tanstack/react-query'
import { reportWriteFailure } from '@/lib/write-failure'
import { HardDrive } from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { Button, Callout, Panel, Skeleton, Toggle } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'

interface KeptSnapshotView {
  captureId: number
  snapshotBytes: number
  keptAt: string
  expiresAt: string
  daysLeft: number
}

interface SnapshotsView {
  workspaceId: string
  setting: { keepSource: boolean; updatedAt: string; updatedBy: string | null }
  defaultKeepSource: boolean
  explainerKey: string
  retentionDays: number
  items: KeptSnapshotView[]
  totalBytes: number
}

/** Bytes as a short readable size: the screen says what is stored without a six-digit number. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  return formatAppSize(bytes)
}

/** A body the server did not describe is not a retention view: the panel reads `setting` and
 * `items` on every row, so an unshaped one reads as the failed read it is. */
function isSnapshotsView(value: SnapshotsView | undefined): value is SnapshotsView {
  return Boolean(
    value &&
      value.setting &&
      typeof value.setting.keepSource === 'boolean' &&
      typeof value.explainerKey === 'string' &&
      Array.isArray(value.items),
  )
}

export function SnapshotRetentionPanel({ workspaceId }: { workspaceId?: string }) {
  const t = useAppTranslator()

  const query = useQuery({
    queryKey: ['capture-snapshots', workspaceId ?? 'default'],
    queryFn: () => apiGet<SnapshotsView>('/api/snapshots', { workspaceId }),
  })

  const setKeep = useMutation({
    mutationFn: (keepSource: boolean) =>
      apiSend('/api/snapshots', 'POST', { action: 'set-keep', keepSource }),
    onSuccess: () => void query.refetch(),
    onError: (err) => reportWriteFailure(err, 'failure.what.retentionSetting'),
  })

  const remove = useMutation({
    mutationFn: (captureId: number) =>
      apiSend('/api/snapshots', 'POST', { action: 'delete', captureId }),
    onSuccess: () => void query.refetch(),
    onError: (err) => reportWriteFailure(err, 'failure.what.captureDelete'),
  })

  if (query.isLoading) return <Skeleton className="h-20 w-full" />
  if (query.isError || !isSnapshotsView(query.data)) {
    return (
      <Callout tone="danger" title={t.t('s6l.snapshot.deleteFailed')}>
        <Button variant="secondary" onClick={() => void query.refetch()}>
          {t.t('semantic.retry')}
        </Button>
      </Callout>
    )
  }

  const view = query.data

  return (
    <Panel
      title={t.t('s6l.snapshot.settingTitle')}
      icon={<HardDrive className="h-4 w-4" />}
      description={t.t(view.explainerKey)}
    >
      <Toggle
        checked={view.setting.keepSource}
        onChange={(next) => setKeep.mutate(next)}
        label={t.t('s6l.snapshot.settingTitle')}
        description={t.t('s6l.snapshot.retentionLine')}
        disabled={setKeep.isPending}
      />
      {/* The sentence is too long for the switch's own state column, so it is announced, not drawn there. */}
      <p className="sr-only" role="status" data-testid="snapshot-switch-state">
        {t.t(view.setting.keepSource ? 's6l.snapshot.switchOn' : 's6l.snapshot.switchOff')}
      </p>

      <p className="text-xs text-tertiary" data-testid="snapshot-count">
        {t.t('s6l.snapshot.count', { count: view.items.length })}
        {view.items.length > 0
          ? ` · ${t.t('s6l.snapshot.totalBytes', { size: formatBytes(view.totalBytes) })}`
          : ''}
      </p>

      {view.items.length === 0 ? (
        <p className="text-sm text-secondary">{t.t('s6l.snapshot.none')}</p>
      ) : (
        <ul className="space-y-2">
          {view.items.map((item) => (
            <li
              key={item.captureId}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-neutral-200 p-2 text-xs dark:border-neutral-700"
              data-testid={`snapshot-${item.captureId}`}
            >
              <span dir="auto">
                {t.t('s6l.snapshot.daysLeft', { count: item.daysLeft })} ·{' '}
                {formatBytes(item.snapshotBytes)}
              </span>
              <Button
                variant="ghost"
                disabled={remove.isPending}
                onClick={() => remove.mutate(item.captureId)}
              >
                {t.t('s6l.snapshot.deleteNow')}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
