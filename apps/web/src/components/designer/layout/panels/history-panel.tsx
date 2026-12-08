'use client'

/**
 * The history and saving panel (DSG-402, DSG-607): the last saved settings change with undo and redo,
 * and what happened to the save itself — saved, saved on this device and waiting, saving, or failed
 * and still here. When the connection is gone the panel says what the queue holds, which layout save
 * or delete is waiting, and what the designer can still do offline.
 *
 * A queued delete is reversible until it is sent, so the panel says so rather than making the widget
 * look gone for good.
 */
import React, { useMemo } from 'react'
import {
  offlineCapability,
  queuedDelete,
  saveState,
  sendOrder,
  type QueueEntry,
} from '@learning-hub/core/designer/offline-queue'
import { useStoredSetting } from '@/lib/settings-store'
import { SettingsHistoryBar } from '../../SettingsHistoryBar'
import type { Announcement } from '../../use-designer-history'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../../designer-lane-catalogs'
import type { MessageParams } from '@learning-hub/core/i18n/index'
import { GlassPanel } from '@/components/ui/glass-panel'

const STATE_KEY: Record<ReturnType<typeof saveState>, string> = {
  saved: 'designerPanels.history.saved',
  'saved-on-device': 'designerPanels.history.savedOnDevice',
  saving: 'designerPanels.history.saving',
  failed: 'designerPanels.history.failed',
}

export function HistoryPanel({
  history,
  online,
  queue,
  sending,
  failed,
  targetId,
  onUndoQueuedDelete,
}: {
  history: {
    label: { key: string; params: MessageParams } | null
    canUndo: boolean
    canRedo: boolean
    announcement: Announcement | null
    onUndo: () => void
    onRedo: () => void
  }
  online: boolean
  queue: readonly QueueEntry[]
  sending: boolean
  failed: boolean
  targetId: string
  onUndoQueuedDelete: () => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)

  const state = saveState({ online, pending: queue.length, sending, failed })
  const order = useMemo(() => sendOrder(queue), [queue])
  const deleted = useMemo(() => queuedDelete(queue, targetId), [queue, targetId])
  const capability = offlineCapability(online)

  return (
    <div dir={dir} className="flex flex-col gap-4">
      <GlassPanel as="section" radius={16} className="p-4">
        <h3 className="text-sm font-medium text-body">{t('designerPanels.history.title')}</h3>
        <div className="mt-2">
          <SettingsHistoryBar
            label={history.label}
            canUndo={history.canUndo}
            canRedo={history.canRedo}
            announcement={history.announcement}
            onUndo={history.onUndo}
            onRedo={history.onRedo}
          />
        </div>
        {!history.label && (
          <p className="mt-1 text-xs text-tertiary">{t('designerPanels.history.none')}</p>
        )}
        <p className="mt-2 text-xs text-secondary">{t(STATE_KEY[state])}</p>
        <p className="mt-1 text-xs text-tertiary">
          {t('designerPanels.history.queue', { count: order.length })}
        </p>
      </GlassPanel>

      {/* The queue card is drawn only when it has something to say. Empty, it was a blank
          pane: a rim, the field behind it and no content, which reads as a broken card. */}
      {(order.length > 0 || deleted.hidden || !online) && (
        <GlassPanel as="section" radius={16} className="p-4">
          <ul className="flex flex-col gap-1">
            {order.map((entry) => (
              <li key={entry.id} className="text-xs text-secondary">
                #{entry.seq} {entry.kind} {entry.targetId}
              </li>
            ))}
          </ul>
          {deleted.hidden && (
            <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-secondary">
              {deleted.reversible ? 'delete queued, reversible' : 'delete sent'}
              {deleted.reversible && (
                <button
                  type="button"
                  onClick={onUndoQueuedDelete}
                  className="rounded-xl px-2 py-0.5 text-xs text-secondary hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5"
                >
                  {t('designerPanels.history.savedOnDevice')}
                </button>
              )}
            </p>
          )}
          {!online && (
            <p className="mt-2 text-xs text-tertiary">
              {t('designerPanels.history.offline', {
                reason: capability.reasonKey ?? 'offline',
              })}
            </p>
          )}
        </GlassPanel>
      )}
    </div>
  )
}
