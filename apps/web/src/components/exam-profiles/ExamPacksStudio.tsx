'use client'

/**
 * /exam-sim/packs — offline exam packs on this device (spec 24/07 ARE-086,
 * ARE-088 to ARE-090).
 *
 * Each row is one downloaded pack: its paper's name, its size, its start-by
 * day, its state, and a stale flag when the profile has a newer format. The
 * screen says plainly what an offline run is: self-reported practice, not a
 * verified sitting (ARE-089 rule 2 and rule 3, in words rather than badges).
 *
 * Loading the list sweeps expired packs that never started (ARE-088 rule 2);
 * the server logs the sweep, nobody gets prompted.
 */
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { Download, Trash2 } from 'lucide-react'
import type { ExamPackState, ExamPackSummary } from '@learning-hub/core/exam-packs'
import type { ExamProfile } from '@learning-hub/core/exam-profiles'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { formatNumber } from '@learning-hub/core/i18n/format-options'
import { formatMoment } from '@/lib/app-locale'
import { reportWriteFailure } from '@/lib/write-failure'
import { Button } from '@/ui/Button'
import { Callout, EmptyState, Skeleton } from '@/ui/Feedback'
import { IconButton } from '@/ui/IconButton'
import { PageHeader } from '@/ui/PageHeader'
import { Panel } from '@/ui/Panel'
import { Sheet } from '@/ui/Sheet'
import { LoadFailure } from '@/ui/LoadFailure'
import { useAppTranslator } from '@/lib/use-app-translator'
import './exam-profiles-lane-catalogs'

interface PacksResponse {
  packs: ExamPackSummary[]
  totalBytes: number
}

const STATE_TONES: Record<ExamPackState, string> = {
  downloaded:
    'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-status-success-text',
  started: 'bg-indigo-50 text-ac-text dark:bg-indigo-950/60 dark:text-indigo-300',
  synced: 'bg-neutral-100 text-faint dark:bg-neutral-800',
  expired: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-status-warning-text',
}

function kb(sizeBytes: number): number {
  return Math.max(1, Math.round(sizeBytes / 1024))
}

export function ExamPacksStudio() {
  const qc = useQueryClient()
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const numerals = useStoredSetting<string>('language.numerals')
  const arabicUi = locale.startsWith('ar')
  // The size and the date sit on the same line, so both follow the learner's numeral setting;
  // the size used to render as Latin digits beside an Arabic-Indic date.
  const kbText = (bytes: number) => formatNumber(kb(bytes), locale, undefined, numerals)

  const [deleting, setDeleting] = useState<ExamPackSummary | null>(null)

  const packsQ = useQuery({
    queryKey: ['exam-packs'],
    queryFn: () => apiGet<PacksResponse>('/api/exam-packs'),
  })
  const profilesQ = useQuery({
    queryKey: ['exam-profiles'],
    queryFn: () => apiGet<{ profiles: ExamProfile[] }>('/api/exam-profiles'),
  })

  const deletePack = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.examPacks'),
    mutationFn: (id: number) => apiSend(`/api/exam-packs/${id}`, 'DELETE'),
    onSuccess: () => {
      setDeleting(null)
      void qc.invalidateQueries({ queryKey: ['exam-packs'] })
    },
  })

  const profileName = (id: number) => {
    const profile = profilesQ.data?.profiles.find((p) => p.id === id)
    if (!profile) return `#${id}`
    return (arabicUi ? profile.nameAr : profile.nameEn) || profile.nameEn || profile.nameAr
  }

  if (packsQ.isLoading) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-4 p-4 pb-24" aria-busy="true">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    )
  }

  const packs = packsQ.data?.packs ?? []

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 p-4 pb-24" data-testid="exam-packs-studio">
      <PageHeader
        title={t('exam.packs.title')}
        subtitle={t('exam.packs.subtitle')}
        actions={
          <Link href="/exam-sim/profiles">
            <Button variant="secondary">
              <Download className="me-1 size-4" aria-hidden /> {t('exam.packs.download')}
            </Button>
          </Link>
        }
      />

      <Callout tone="accent">{t('exam.packs.offlineNote')}</Callout>

      {packsQ.isError ? (
        <LoadFailure
          error={packsQ.error}
          what="failure.what.examPacks"
          onRetry={() => void packsQ.refetch()}
        />
      ) : packs.length === 0 ? (
        <EmptyState title={t('exam.packs.empty.title')}>{t('exam.packs.empty.body')}</EmptyState>
      ) : (
        <>
          <p className="text-xs text-faint">
            {t('exam.packs.total', {
              count: packs.length,
              kb: kbText(packsQ.data?.totalBytes ?? 0),
            })}
          </p>
          <ul className="space-y-3">
            {packs.map((pack) => (
              <li key={pack.id}>
                <Panel className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="font-medium text-strong">{profileName(pack.profileId)}</p>
                    <p className="text-sm text-tertiary">
                      {t('exam.packs.size', { kb: kbText(pack.sizeBytes) })} ·{' '}
                      {t('exam.packs.expires', {
                        date:
                          formatMoment(pack.expiresAt, locale, 'date', {
                            numerals,
                            format: { year: 'numeric', month: 'short', day: 'numeric' },
                          }) ?? '',
                      })}
                    </p>
                    {pack.stale && (
                      <p className="text-xs font-medium text-status-warning-text">
                        {t('exam.packs.stale')}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATE_TONES[pack.state]}`}
                    >
                      {t(`exam.packs.state.${pack.state}`)}
                    </span>
                    <IconButton label={t('exam.packs.delete')} onClick={() => setDeleting(pack)}>
                      <Trash2 className="size-4" aria-hidden />
                    </IconButton>
                  </div>
                </Panel>
              </li>
            ))}
          </ul>
        </>
      )}

      <Sheet
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={t('exam.packs.delete')}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(null)}>
              {t('exam.dates.cancel')}
            </Button>
            <Button
              loading={deletePack.isPending}
              onClick={() => deleting && deletePack.mutate(deleting.id)}
            >
              {t('exam.packs.delete')}
            </Button>
          </>
        }
      >
        <p className="text-sm text-secondary">{t('exam.packs.deleteConfirm')}</p>
      </Sheet>
    </div>
  )
}
