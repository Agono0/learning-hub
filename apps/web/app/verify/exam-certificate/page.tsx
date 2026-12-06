'use client'

/**
 * /verify/exam-certificate?code=... - the public check of a certificate (spec 24.63 ARE-487, ARE-489).
 *
 * No account and no workspace: a code in, one of three states out. `valid` shows the attestation the
 * issuer froze, `revoked` shows the date and the reason class, and anything else is `not_valid` with
 * the same short copy, so a mistyped code is never a suggestion engine. The limits statement is on
 * every answer: the check reads the issuer's own record, and an image of a certificate proves nothing
 * without it.
 */
import React, { Suspense, useState } from 'react'
import { tKnown } from '@/lib/t-known'
import { CERTIFICATE_REASON_KEYS, CERTIFICATE_RULE_KEYS } from '@/components/diagnostic-copy-keys'
import { useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import type { VerificationAnswer } from '@learning-hub/core/exam-profiles'
import { apiGet } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, Callout, PageHeader, Panel, Skeleton, TextField } from '@/ui'
import '../verify-lane-catalogs'

function VerificationFromParams() {
  const params = useSearchParams()
  const [code, setCode] = useState(params.get('code') ?? '')
  const [submitted, setSubmitted] = useState(params.get('code') ?? '')
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  const q = useQuery({
    queryKey: ['exam-certificate-check', submitted],
    queryFn: () =>
      apiGet<VerificationAnswer & { message?: string }>('/api/verify/exam-certificate', {
        code: submitted,
      }),
    enabled: submitted !== '',
    refetchOnWindowFocus: false,
  })

  return (
    <div className="mx-auto w-full max-w-xl space-y-4 p-4 sm:p-6">
      <PageHeader title={t('exam.verify.title')} subtitle={t('exam.verify.subtitle')} />
      <Panel className="space-y-3 p-5">
        <TextField
          label={t('exam.verify.codeLabel')}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          dir="ltr"
          autoComplete="off"
        />
        <Button onClick={() => setSubmitted(code.trim())} disabled={code.trim() === ''}>
          {t('exam.verify.check')}
        </Button>
      </Panel>

      {q.isLoading && <Skeleton className="h-24" />}
      {q.isError && <Callout tone="warning">{t('exam.verify.failed')}</Callout>}
      {q.data && <Answer answer={q.data} t={t} locale={locale} />}
    </div>
  )
}

function Answer({
  answer,
  t,
  locale,
}: {
  answer: VerificationAnswer & { message?: string }
  t: (key: string, vars?: Record<string, string | number>) => string
  locale: string
}) {
  if (answer.state === 'revoked') {
    const date = new Intl.DateTimeFormat(locale === 'ar' ? 'ar' : 'en', {
      dateStyle: 'medium',
    }).format(new Date(answer.revokedAtMs))
    return (
      <Panel className="space-y-2 p-5" data-testid="exam-verify-revoked">
        <p className="text-sm font-semibold">{t('exam.verify.revoked')}</p>
        <p className="text-xs text-secondary">
          {t('exam.verify.revokedOn', {
            date,
            reason: tKnown(
              t,
              CERTIFICATE_REASON_KEYS,
              answer.revocationClass,
              'exam.verify.revoked',
            ),
          })}
        </p>
        <p className="text-xs text-tertiary">{t('exam.verify.limits')}</p>
      </Panel>
    )
  }
  // Only an explicit `valid` answer with an attestation shows the valid panel. Anything else,
  // including an unknown state or a missing attestation, shows the same short not-valid copy.
  const a = answer.state === 'valid' ? answer.attestation : null
  if (answer.state !== 'valid' || !a) {
    return (
      <Panel className="space-y-2 p-5" data-testid="exam-verify-not-valid">
        <p className="text-sm font-semibold">{t('exam.verify.notValid')}</p>
        <p className="text-xs text-tertiary">{t('exam.verify.limits')}</p>
      </Panel>
    )
  }
  const date = new Intl.DateTimeFormat(locale === 'ar' ? 'ar' : 'en', {
    dateStyle: 'medium',
  }).format(new Date(a.issuedAtMs))
  return (
    <Panel className="space-y-2 p-5" data-testid="exam-verify-valid">
      <p className="text-sm font-semibold">{t('exam.verify.valid')}</p>
      <dl className="space-y-1 text-sm">
        <Row
          label={t('exam.verify.attested.exam')}
          value={locale === 'ar' ? a.examNameAr : a.examNameEn}
        />
        <Row label={t('exam.verify.attested.issuer')} value={a.issuerName} />
        <Row
          label={t('exam.verify.attested.score')}
          value={t('exam.result.scoreLine', { points: a.points, max: a.maxPoints })}
        />
        <Row
          label={t('exam.verify.attested.rule')}
          value={tKnown(t, CERTIFICATE_RULE_KEYS, a.rule, 'exam.verify.attested.rule')}
        />
        <Row label={t('exam.verify.attested.date')} value={date} />
      </dl>
      <p className="text-xs text-tertiary">{t('exam.verify.limits')}</p>
    </Panel>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-wrap justify-between gap-2">
      <dt className="text-xs text-tertiary">{label}</dt>
      <dd className="text-sm">{value}</dd>
    </div>
  )
}

export default function ExamCertificateVerifyPage() {
  return (
    <Suspense fallback={<Skeleton className="m-4 h-40" />}>
      <VerificationFromParams />
    </Suspense>
  )
}
