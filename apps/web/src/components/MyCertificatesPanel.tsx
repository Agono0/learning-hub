'use client'

/**
 * Your certificates across courses (spec LMS-229, LMS-233). Only your own, newest first, each with
 * its state and a link to the printable page. There is no ranking and no listing of anyone else's.
 */
import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Badge, EmptyState, Panel } from '@/ui'
import { apiGet } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import './shared-lane-catalogs'

export interface MyCertRow {
  courseId: number
  courseTitle: string
  code: string
  state: 'issued' | 'revoked' | 'expired'
  issuedAt: string
  expiresAt: string | null
}

export function MyCertificatesList({
  rows,
  t,
  locale,
}: {
  rows: MyCertRow[]
  t: Translator
  locale?: string
}) {
  if (rows.length === 0) {
    return <EmptyState title={t.t('l9.sheet.listEmpty')} />
  }
  return (
    <ul className="space-y-3" data-testid="my-certificates">
      {rows.map((r) => (
        <li key={r.courseId}>
          <Link
            prefetch={false}
            href={`/courses/certificate?id=${r.courseId}`}
            className="flex min-h-11 flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 p-3 text-sm"
          >
            <span dir="auto" className="font-semibold">
              {r.courseTitle}
            </span>
            <span className="flex items-center gap-3 text-xs text-faint">
              <bdi dir="ltr">{r.code}</bdi>
              <span>
                {new Date(r.issuedAt).toLocaleDateString(locale ?? t.locale, { timeZone: 'UTC' })}
              </span>
              <Badge>{t.t(`l9.sheet.badge.${r.state}`)}</Badge>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

export function MyCertificatesPanel({ locale }: { locale?: string }) {
  const t = useAppTranslator(locale)
  const [rows, setRows] = useState<MyCertRow[] | null>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    apiGet<{ certificates: MyCertRow[] }>('/api/curriculum/my-certificates')
      .then((r) => setRows(r.certificates))
      .catch(() => setError(true))
  }, [])
  return (
    <Panel className="space-y-3 rounded-3xl" dir={t.dir} data-testid="my-certificates-panel">
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.sheet.listTitle')}</h2>
        <p className="text-xs text-faint">{t.t('l9.sheet.listIntro')}</p>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.sheet.listError')}
        </p>
      ) : rows === null ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.sheet.listLoading')}
        </p>
      ) : (
        <MyCertificatesList rows={rows} t={t} locale={locale} />
      )}
    </Panel>
  )
}
