'use client'

/**
 * /backup/safety: the copies a Full Replace restore leaves behind, and the way to put one back.
 * Talks only through `@/lib/transport`. Follows the interface language.
 */
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { SafetySnapshot } from '@learning-hub/core/backup-safety/index'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { SafetyCopiesPanel } from '@/components/backup/SafetyCopiesPanel'
import { SAFETY_STRINGS, type SafetyLocale } from '@/components/backup/safety-strings'
import { reportWriteFailure } from '@/lib/write-failure'
import dynamic from 'next/dynamic'

/**
 * The entrance is loaded when the page is, not bundled into it. `MotionSurface` brings framer-motion
 * (about 15 KB on this route); a backup page does not need the animation library to read. It still
 * server-renders, and the entrance starts at opacity 0, so the one frame before the chunk arrives
 * looks the same as the first frame of the entrance. Measured by scripts/check-route-bytes.mjs, which
 * does not count a dynamic import as first-load.
 */
const MotionSurface = dynamic(() => import('@/motion/MotionSurface').then((m) => m.MotionSurface))

export default function BackupSafetyPage() {
  const raw = useStoredSetting<string>('language.locale')
  const locale: SafetyLocale = raw === 'ar' ? 'ar' : 'en'
  const s = SAFETY_STRINGS[locale]
  const qc = useQueryClient()
  const [done, setDone] = useState<string | null>(null)
  const list = useQuery({
    queryKey: ['backup', 'safety'],
    queryFn: () => apiGet<{ snapshots: SafetySnapshot[] }>('/api/backup/safety'),
  })
  const restore = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.backupSetting'),
    mutationFn: (v: { id: string; confirm: string }) => apiSend('/api/backup/safety', 'POST', v),
    onSuccess: () => {
      setDone(s.done)
      void qc.invalidateQueries()
    },
  })
  return (
    <MotionSurface id="backup.safety.page" as="div" className="space-y-5 pb-8">
      {list.isPending || list.isError ? (
        <h1 dir={locale === 'ar' ? 'rtl' : 'ltr'} className="text-xl font-semibold">
          {s.title}
        </h1>
      ) : null}
      {list.isPending ? (
        <p dir={locale === 'ar' ? 'rtl' : 'ltr'} className="text-sm">
          {s.loading}
        </p>
      ) : list.isError ? (
        <p dir={locale === 'ar' ? 'rtl' : 'ltr'} role="alert" className="text-sm">
          {s.failed}
        </p>
      ) : (
        <SafetyCopiesPanel
          locale={locale}
          snapshots={list.data.snapshots}
          now={new Date()}
          busy={restore.isPending}
          doneMessage={
            restore.isError
              ? restore.error instanceof Error
                ? restore.error.message
                : s.failed
              : done
          }
          onRestore={(id, confirm) => restore.mutate({ id, confirm })}
        />
      )}
    </MotionSurface>
  )
}
