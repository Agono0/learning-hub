'use client'

/**
 * /inbox/digest — the capture digest (spec 17.55, DGS-001, DGS-002, DGS-004, DGS-005, DGS-007 and
 * DGS-008). The daily or weekly digest of captures, grouped by course with source counts and top
 * tags, searchable in place (Arabic-aware folding), and copyable as Markdown for export. The day
 * moves with the Previous/Next buttons; "today" is computed with the client's own timezone offset
 * so the boundary is the user's midnight, not the server's. Reads through
 * /api/capture/organize/digest.
 */
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, Callout, EmptyState, PageHeader, TextField, useToast } from '@/ui'
import { PlatformDigestPanel } from '@/components/PlatformDigestPanel'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../inbox-lane-catalogs'

interface DigestGroup {
  course: string
  count: number
  items: { id: number; preview: string; createdAt: string; source: string }[]
}
interface Digest {
  from: string
  to: string
  total: number
  groups: DigestGroup[]
  bySource: { source: string; count: number }[]
  topTags: { tag: string; count: number }[]
  empty: boolean
}
interface DigestMatch {
  id: number
  text: string
  createdAt: string
  course: string | null
  tags: string[]
  source: string
  state: string
  seen: boolean
  filed: boolean
}

const GLASS =
  'rounded-2xl border border-neutral-200/60 dark:border-(--hub-border)/60 bg-white/40 dark:bg-(--hub-panel)/40 backdrop-blur-md'

const DAY_MS = 24 * 60 * 60 * 1000

const dayString = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export default function InboxDigestPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const { toast } = useToast()

  const [period, setPeriod] = useState<'daily' | 'weekly'>('daily')
  const [day, setDay] = useState(() => dayString(new Date()))
  const [q, setQ] = useState('')
  const tz = -new Date().getTimezoneOffset()

  const move = (dirSign: 1 | -1) => {
    const d = new Date(`${day}T12:00:00`)
    d.setTime(d.getTime() + dirSign * (period === 'weekly' ? 7 : 1) * DAY_MS)
    setDay(dayString(d))
  }

  const digestQuery = useQuery({
    queryKey: ['capture-digest', period, day, q],
    queryFn: () =>
      apiGet<{ digest: Digest; matches?: DigestMatch[]; count?: number }>(
        '/api/capture/organize/digest',
        { period, day, tz, ...(q.trim() ? { q: q.trim() } : {}) },
      ),
  })
  const digest = digestQuery.data?.digest

  const copyMarkdown = async () => {
    const r = await apiGet<{ markdown: string }>('/api/capture/organize/digest', {
      period,
      day,
      tz,
      format: 'markdown',
    })
    try {
      await navigator.clipboard.writeText(r.markdown)
      toast({ title: t('capdg.copied') })
    } catch {
      // Clipboard can be blocked; show the text so it is still selectable.
      toast({ title: r.markdown.slice(0, 200) })
    }
  }

  return (
    <div dir={dir} className="mx-auto max-w-2xl space-y-4 p-4">
      <PageHeader title={t('capdg.title')} subtitle={t('capdg.subtitle')} />

      <div className={`flex flex-wrap items-center gap-2 p-3 ${GLASS}`}>
        <Button
          variant={period === 'daily' ? 'primary' : 'ghost'}
          type="button"
          onClick={() => setPeriod('daily')}
        >
          {t('capdg.daily')}
        </Button>
        <Button
          variant={period === 'weekly' ? 'primary' : 'ghost'}
          type="button"
          onClick={() => setPeriod('weekly')}
        >
          {t('capdg.weekly')}
        </Button>
        <span className="flex-1" />
        <Button variant="ghost" type="button" onClick={() => move(-1)}>
          {t('capdg.prev')}
        </Button>
        <span className="text-sm" dir="ltr">
          {digest
            ? digest.from === digest.to
              ? digest.from
              : `${digest.from} → ${digest.to}`
            : day}
        </span>
        <Button variant="ghost" type="button" onClick={() => move(1)}>
          {t('capdg.next')}
        </Button>
      </div>

      {digestQuery.isLoading ? (
        <p role="status" className="text-sm text-tertiary">
          {t('caporg.loading')}
        </p>
      ) : digestQuery.isError ? (
        <Callout tone="danger">
          <span>{t('capdg.loadError')}</span>{' '}
          <Button variant="ghost" type="button" onClick={() => void digestQuery.refetch()}>
            {t('capdg.retry')}
          </Button>
        </Callout>
      ) : !digest || digest.empty ? (
        <EmptyState title={t('capdg.empty')} />
      ) : (
        <>
          <p className="text-sm text-tertiary">{t('capdg.total', { n: digest.total })}</p>

          <div className={`space-y-1 p-3 text-xs ${GLASS}`}>
            {digest.topTags.length > 0 && (
              <p>
                {t('capdg.topTags')}:{' '}
                {digest.topTags.map((x) => `#${x.tag} (${x.count})`).join(' ')}
              </p>
            )}
            {digest.bySource.length > 0 && (
              <p>
                {t('capdg.bySource')}:{' '}
                {digest.bySource.map((x) => `${x.source} (${x.count})`).join(' · ')}
              </p>
            )}
          </div>

          <div className={`space-y-2 p-3 ${GLASS}`}>
            <div className="flex flex-wrap items-end gap-2">
              <TextField
                label={t('capdg.search')}
                dir="auto"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
              <Button variant="ghost" type="button" onClick={() => void copyMarkdown()}>
                {t('capdg.export')}
              </Button>
            </div>
            {digestQuery.data?.matches && (
              <p className="text-xs text-tertiary">
                {t('capdg.matches', { n: digestQuery.data.count ?? 0 })}
              </p>
            )}
            {digestQuery.data?.matches?.map((m) => (
              <p key={m.id} className="truncate text-sm" dir="auto">
                #{m.id} · {m.text}
              </p>
            ))}
          </div>

          {!digestQuery.data?.matches &&
            digest.groups.map((g) => (
              <section key={g.course} className={`space-y-1 p-3 ${GLASS}`}>
                <h2 className="text-sm font-medium">
                  {g.course} ({g.count})
                </h2>
                <ul className="m-0 list-none space-y-1 p-0">
                  {g.items.map((item) => (
                    <li key={item.id} className="truncate text-sm" dir="auto">
                      #{item.id} · {item.preview}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
        </>
      )}

      {/* The other half of a digest: what the weekly summary says and where it goes (unit C6). */}
      <PlatformDigestPanel />
    </div>
  )
}
