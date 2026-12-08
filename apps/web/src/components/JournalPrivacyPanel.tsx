'use client'

/**
 * Settings > Privacy > Journal (spec 33.05 JRA-503). One switch: may journal text appear in search.
 * It is off until turned on, and the sentence under the heading says what that covers. Layout uses logical
 * properties only, so it mirrors in Arabic.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Callout, Skeleton, Toggle } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { reportWriteFailure } from '@/lib/write-failure'
import '@/ui/lane-catalogs/subsets/src-components--a11-metacognition'

interface JournalPrivacyState {
  searchEnabled: boolean
  noticeSeen: boolean
}

export const JOURNAL_PRIVACY_KEY = ['journal-privacy'] as const

export function JournalPrivacyPanel({ locale }: { locale?: string }) {
  const { t, dir } = useAppTranslator(locale)
  const client = useQueryClient()
  const query = useQuery<JournalPrivacyState>({
    queryKey: JOURNAL_PRIVACY_KEY,
    queryFn: () => apiGet<JournalPrivacyState>('/api/journal/privacy'),
  })
  const save = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.privacySetting'),
    mutationFn: (searchEnabled: boolean) =>
      apiSend<JournalPrivacyState>('/api/journal/privacy', 'POST', { searchEnabled }),
    onSuccess: (state) => client.setQueryData(JOURNAL_PRIVACY_KEY, state),
  })

  return (
    <section
      className="space-y-3"
      dir={dir}
      aria-labelledby="journal-privacy-h"
      data-testid="journal-privacy"
    >
      <div>
        <h2 id="journal-privacy-h" className="text-lg font-semibold text-strong">
          {t('journalPrivacy.heading')}
        </h2>
        <p className="mt-1 text-sm text-secondary">{t('journalPrivacy.intro')}</p>
      </div>
      {query.isLoading ? (
        <div role="status" aria-label={t('journalPrivacy.loading')}>
          <Skeleton className="h-12 w-full" />
        </div>
      ) : query.isError ? (
        <Callout tone="danger">{t('journalPrivacy.error')}</Callout>
      ) : (
        <Toggle
          checked={query.data?.searchEnabled ?? false}
          disabled={save.isPending}
          onChange={(next) => save.mutate(next)}
          label={t('journalPrivacy.toggle.label')}
          description={t('journalPrivacy.toggle.description')}
        />
      )}
      {save.isError ? <Callout tone="danger">{t('journalPrivacy.error')}</Callout> : null}
    </section>
  )
}
