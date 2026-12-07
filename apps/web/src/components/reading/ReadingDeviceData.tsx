'use client'

/**
 * The one line that says where the reading surface keeps its state, and the way to clear it
 * (slice S15, READ-5).
 *
 * Nine keys on the device decide what the shelf, the lists, the tabs and the studio remember, and
 * before this line there was no way to see that they existed, no way to take them to another device
 * and no way to start over. The reset removes exactly the keys `reading-device-keys.ts` names, behind a
 * confirm, and then reloads: every panel reads the device on mount, so a reload is the honest way to
 * show a reader the state they asked for rather than half of it still in memory.
 */
import { useEffect, useState } from 'react'
import { Button } from '@/ui'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import { READING_DEVICE_KEYS } from './reading-device-keys'
import './reading-lane-catalogs'

/** Whether this browser will keep a device key at all: private mode throws on the first write. */
function storageWorks(): boolean {
  try {
    const probe = 'reading.probe'
    window.localStorage.setItem(probe, '1')
    window.localStorage.removeItem(probe)
    return true
  } catch {
    return false
  }
}

export function ReadingDeviceData({ className }: { className?: string }) {
  const { t } = useReadingTranslator()
  const [kept, setKept] = useState<boolean | null>(null)
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    setKept(storageWorks())
  }, [])

  const reset = () => {
    for (const key of READING_DEVICE_KEYS) {
      try {
        window.localStorage.removeItem(key)
      } catch {
        // A blocked store has nothing to remove; the reload below still shows the empty state.
      }
    }
    setConfirming(false)
    window.location.reload()
  }

  return (
    <section
      className={`rounded-xl border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) px-3 py-2 text-xs ${className ?? ''}`}
      data-testid="reading-device-data"
    >
      <p className="font-medium text-secondary">{t('l6.device.title')}</p>
      <p className="text-tertiary">
        {kept === false ? t('l6.device.storageNone') : t('l6.device.storageLocal')}
      </p>
      {kept === false ? null : confirming ? (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <p role="status" className="text-status-warning-text">
            {t('l6.device.confirm')}
          </p>
          <Button size="sm" onClick={reset}>
            {t('l6.device.confirmAction')}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>
            {t('l6.device.cancel')}
          </Button>
        </div>
      ) : (
        <Button size="sm" variant="ghost" className="mt-2" onClick={() => setConfirming(true)}>
          {t('l6.device.reset')}
        </Button>
      )}
    </section>
  )
}
