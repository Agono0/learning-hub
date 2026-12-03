'use client'

import React from 'react'

/**
 * Course certificate (?id= course): claim it once the course rules are met,
 * then print it or save it as PDF (the app chrome is hidden when printing).
 * It is a personal record of completion — not an accredited credential.
 */
import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Award, Printer } from 'lucide-react'
import { curriculumApi, curriculumKeys } from '@/lib/curriculum-api'
import { useIdParam } from '@/lib/use-id-param'
import { Button, Callout, EmptyState, PageHeader, Panel, Skeleton } from '@/ui'
import { ClayIn, staggerDelay } from '@/lib/motion'
import { PartyPopper } from 'lucide-react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { sheetFacts, type SheetSnapshot } from '@learning-hub/core/courses'
import { CertificateSheet, SheetControls } from '@/components/CertificateSheet'
import { useStoredSetting } from '@/lib/settings-store'

function displayExpiry(expiresAt: string | null): 'issued' | 'expired' {
  return expiresAt !== null && Date.parse(expiresAt) <= Date.now() ? 'expired' : 'issued'
}

function Certificate() {
  const id = useIdParam()
  const qc = useQueryClient()
  const locale = useStoredSetting<string>('language.locale')
  const t = createTranslator(locale)
  const [includeScore, setIncludeScore] = useState(false)
  const { data, isLoading, error } = useQuery({
    queryKey: curriculumKeys.certificate(id ?? 0),
    queryFn: () => curriculumApi.certificate(id!),
    enabled: id !== null,
  })
  const claim = useMutation({
    mutationFn: () => curriculumApi.issueCertificate(id!),
    onSuccess: () => qc.invalidateQueries({ queryKey: curriculumKeys.all }),
  })

  if (id === null)
    return (
      <EmptyState
        title="No course selected"
        action={
          <Link className="btn" href="/courses">
            All courses
          </Link>
        }
      />
    )
  if (isLoading)
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading certificate">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  if (error || !data) return <Callout tone="danger">{error?.message ?? 'Course not found'}</Callout>

  const issued = data.issued ?? claim.data?.issued ?? null
  const snap = (issued?.snapshot ?? {}) as SheetSnapshot
  const facts = issued
    ? sheetFacts({
        snapshot: snap,
        fallbackTitle: data.course.title,
        issuedAt: issued.reissuedAt ?? issued.issuedAt,
        code: issued.code,
        state: issued.state === 'revoked' ? 'revoked' : displayExpiry(issued.expiresAt),
        includeScore,
      })
    : null

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link
        href={`/courses/course?id=${id}`}
        className="text-sm text-tertiary hover:underline print:hidden"
      >
        ← Back to course
      </Link>
      <div className="print:hidden">
        {/* Entrance beat: header first. SSR-safe — ClayIn renders the final
            state server-side and animates client-side only when motionOK(). */}
        <ClayIn>
          <PageHeader
            title="Certificate"
            icon={<Award className="h-6 w-6 text-status-warning-text" />}
          />
        </ClayIn>
      </div>

      {!issued && !data.eligible && (
        <ClayIn delayS={staggerDelay(1)}>
          <Panel title="Almost there">
            <ul className="list-disc space-y-1 ps-5 text-sm">
              {data.missing.map((m, i) => (
                <li key={i}>{m}</li>
              ))}
            </ul>
          </Panel>
        </ClayIn>
      )}

      {!issued && data.eligible && (
        <ClayIn delayS={staggerDelay(1)}>
          <Panel>
            <p className="flex items-center gap-2 text-sm">
              <PartyPopper className="h-4 w-4 text-status-warning-text" aria-hidden />
              <span>
                You’ve met every requirement of <strong>{data.course.title}</strong>.
              </span>
            </p>
            <Button
              icon={<Award className="h-4 w-4" />}
              loading={claim.isPending}
              onClick={() => claim.mutate()}
            >
              Claim certificate
            </Button>
            {claim.error && <Callout tone="danger">{claim.error.message}</Callout>}
          </Panel>
        </ClayIn>
      )}

      {issued && (
        <>
          <ClayIn delayS={staggerDelay(1)} y={10}>
            {facts ? <CertificateSheet facts={facts} t={t} locale={locale} /> : null}
          </ClayIn>
          <SheetControls
            includeScore={includeScore}
            onIncludeScore={setIncludeScore}
            hasScore={typeof snap.examScore === 'number'}
            t={t}
          />
          <Link
            href="/courses/certificates"
            className="text-sm text-tertiary hover:underline print:hidden"
          >
            {t.t('l9.sheet.listTitle')}
          </Link>
          <Button
            className="print:hidden"
            variant="ghost"
            icon={<Printer className="h-4 w-4" />}
            onClick={() => window.print()}
          >
            {t.t('l9.sheet.print')}
          </Button>
        </>
      )}
    </div>
  )
}

export default function CertificatePage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4" aria-hidden>
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <Certificate />
    </Suspense>
  )
}
