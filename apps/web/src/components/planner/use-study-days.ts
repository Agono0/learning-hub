'use client'

/**
 * Shared read and write of the study day ledger (GET and POST /api/study-days, migration 186). Both planner
 * cards use it, so they show the same days and share one cached query. The zone is the L3 setting
 * `calendar.timezone` (this browser's zone when unset) and the boundary is `calendar.day-start-hour`. The zone
 * is resolved in an effect, never during render, so server and first client render match.
 */
import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CloseOutRecord, DaySnapshot } from '@learning-hub/core/planner/close-out'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'

export interface StudyDayLedger {
  zone: string
  dayStartHour: number
  today: string
  trackingSince: string
  snapshots: DaySnapshot[]
  records: CloseOutRecord[]
}

export interface CloseInput {
  day: string
  status: 'closed' | 'skipped'
  promptId: string
  answer?: string
}

export function useStudyDays() {
  const zoneSetting = useStoredSetting<string>('calendar.timezone')
  const dayStartSetting = useStoredSetting<number>('calendar.day-start-hour')
  const dayStartHour = typeof dayStartSetting === 'number' ? dayStartSetting : 0
  const [zone, setZone] = useState<string | null>(null)
  useEffect(() => {
    setZone(
      zoneSetting && zoneSetting.length > 0
        ? zoneSetting
        : Intl.DateTimeFormat().resolvedOptions().timeZone,
    )
  }, [zoneSetting])

  const qc = useQueryClient()
  const key = ['study-days', zone, dayStartHour]
  const ledger = useQuery<StudyDayLedger>({
    queryKey: key,
    enabled: zone !== null,
    queryFn: () =>
      apiGet<StudyDayLedger>(
        `/api/study-days?zone=${encodeURIComponent(zone ?? 'UTC')}&dayStartHour=${dayStartHour}`,
      ),
  })

  // Persist the day's numbers once per day per load so the server has the row to sync.
  const today = ledger.data?.today
  useEffect(() => {
    if (!zone || !today) return
    void apiSend('/api/study-days', 'POST', { zone, dayStartHour, day: today }).catch(() => {
      // The row is also derived on read, so a failed snapshot only delays syncing it.
    })
  }, [zone, dayStartHour, today])

  const close = useMutation({
    mutationFn: (input: CloseInput) =>
      apiSend('/api/study-days', 'POST', { zone, dayStartHour, ...input }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['study-days'] }),
  })

  return { ledger, close }
}
