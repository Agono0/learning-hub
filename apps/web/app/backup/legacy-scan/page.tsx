'use client'

/**
 * /backup/legacy-scan: check an older backup file and see what to assume about the cloud copy.
 * Read-only. Talks only through `@/lib/transport`. Follows the interface language.
 */
import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import type { CloudCopyState, LegacyScanResult } from '@learning-hub/core/backup-legacy-scan/index'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { LegacyScanPanel } from '@/components/backup/LegacyScanPanel'
import type { LegacyScanLocale } from '@/components/backup/legacy-scan-strings'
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

export default function BackupLegacyScanPage() {
  const raw = useStoredSetting<string>('language.locale')
  const locale: LegacyScanLocale = raw === 'ar' ? 'ar' : 'en'
  const [file, setFile] = useState<LegacyScanResult | null>(null)
  const cloud = useQuery({
    queryKey: ['backup', 'legacy-scan'],
    queryFn: () =>
      apiGet<{ cloud: { state: CloudCopyState; lastSyncedAt: string | null } }>(
        '/api/backup/legacy-scan',
      ),
  })
  const check = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.legacyScan'),
    mutationFn: async (f: File) => {
      const body: unknown = JSON.parse(await f.text())
      return apiSend<{ scan: LegacyScanResult }>('/api/backup/legacy-scan', 'POST', body)
    },
    onSuccess: (r) => setFile(r.scan),
    onMutate: () => setFile(null),
  })
  return (
    <MotionSurface id="backup.legacy-scan.page" as="div" className="space-y-5 pb-8">
      <LegacyScanPanel
        locale={locale}
        cloud={cloud.data?.cloud ?? null}
        cloudError={cloud.isError}
        file={file}
        fileError={check.isError}
        busy={check.isPending}
        onPick={(f) => check.mutate(f)}
      />
    </MotionSurface>
  )
}
