'use client'

/**
 * One-line notice on the search page (spec 33.05 JRA-503): journal entries are no longer searched unless the
 * person turns that on. It shows until they dismiss it, or until they turn journal search on, and then never
 * again. Dismissing is written to the server, so it stays dismissed on reload.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { Callout } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { JOURNAL_PRIVACY_KEY } from './JournalPrivacyPanel'
import { useAppTranslator } from '@/lib/use-app-translator'
import { reportWriteFailure } from '@/lib/write-failure'
import '@/ui/lane-catalogs/subsets/src-components--a11-metacognition'

interface JournalPrivacyState {
  searchEnabled: boolean
  noticeSeen: boolean
}

export function JournalSearchNotice({ locale }: { locale?: string }) {
  const { t, dir } = useAppTranslator(locale)
  const client = useQueryClient()
  const query = useQuery<JournalPrivacyState>({
    queryKey: JOURNAL_PRIVACY_KEY,
    queryFn: () => apiGet<JournalPrivacyState>('/api/journal/privacy'),
  })
  const dismiss = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.journalSearch'),
    mutationFn: () =>
      apiSend<JournalPrivacyState>('/api/journal/privacy', 'POST', { noticeSeen: true }),
    onSuccess: (state) => client.setQueryData(JOURNAL_PRIVACY_KEY, state),
  })

  const state = query.data
  // Show nothing while loading, on a failed read, once seen, or when journal search is already on.
  if (!state || state.noticeSeen || state.searchEnabled) return null

  return (
    <div dir={dir} data-testid="journal-search-notice">
      <Callout tone="neutral">
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>{t('journalPrivacy.notice.text')}</span>
          <Link href="/settings/privacy" className="underline">
            {t('journalPrivacy.notice.link')}
          </Link>
          <button
            type="button"
            className="ms-auto min-h-11 px-2 underline"
            disabled={dismiss.isPending}
            onClick={() => dismiss.mutate()}
          >
            {t('journalPrivacy.notice.dismiss')}
          </button>
        </span>
      </Callout>
    </div>
  )
}
