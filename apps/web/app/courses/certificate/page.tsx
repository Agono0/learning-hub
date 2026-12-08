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
import { Award } from 'lucide-react'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { curriculumApi, curriculumKeys } from '@/lib/curriculum-api'
import { useIdParam } from '@/lib/use-id-param'
import { Button, Callout, EmptyState, PageHeader, Panel, Skeleton } from '@/ui'
import { LoadFailure } from '@/ui/LoadFailure'
import { staggerDelay } from '@/lib/motion'
import { PartyPopper } from 'lucide-react'
import { reportWriteFailure } from '@/lib/write-failure'
import { sheetFacts, type SheetSnapshot } from '@learning-hub/core/courses'
import { CertificateSheet, SheetControls } from '@/components/CertificateSheet'
import { CertificatePrintControls } from '@/components/CertificatePrintControls'
import { planCertificateExport, printSetFromDesignsRoute } from '@/lib/certificate-export'
import { apiGet } from '@/lib/transport'
import { appOrigin } from '@/lib/share-links'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface } from '@/motion'
import '../courses-lane-catalogs'

function displayExpiry(expiresAt: string | null): 'issued' | 'expired' {
  return expiresAt !== null && Date.parse(expiresAt) <= Date.now() ? 'expired' : 'issued'
}

export function Certificate() {
  const id = useIdParam()
  const qc = useQueryClient()
  const locale = useStoredSetting<string>('language.locale')
  const t = useAppTranslator(locale)
  // #2753: the printed sheet carried a code and no address to check it at.
  const origin = appOrigin()
  const [includeScore, setIncludeScore] = useState(false)
  // Rule 7 of the print check: the acknowledgement belongs to this copy, so it is
  // component state and never a stored setting.
  const [acknowledged, setAcknowledged] = useState(false)
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: curriculumKeys.certificate(id ?? 0),
    queryFn: () => curriculumApi.certificate(id!),
    enabled: id !== null,
  })
  const claim = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.certificate'),
    mutationFn: () => curriculumApi.issueCertificate(id!),
    onSuccess: () => qc.invalidateQueries({ queryKey: curriculumKeys.all }),
  })
  // The print set the sheet is judged against comes from the applied design, not from a
  // constant here: a theme stores its own six roles when it is installed, and reading them
  // is what lets the check below fail on a theme whose text is too light for paper.
  const appliedPrint = useQuery({
    queryKey: ['designs', 'applied-print-set'],
    queryFn: () => apiGet<unknown>('/api/designs'),
    staleTime: 60_000,
  })

  if (id === null)
    return (
      <EmptyState
        title={t.t('cls.exam.noCourse')}
        action={
          <Link className="btn" href="/courses">
            {t.t('cls.exam.allCourses')}
          </Link>
        }
      />
    )
  if (isLoading)
    return (
      <div className="space-y-4" aria-busy="true" aria-label={t.t('l9.cert.loading')}>
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  if (error)
    return (
      <LoadFailure error={error} what="failure.what.currentCourse" onRetry={() => void refetch()} />
    )
  if (!data) return <Callout tone="danger">{t.t('cls.course.notFound')}</Callout>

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
  // The plan judges the print set the applied design stores. With no design applied, the
  // route says the neutral set is standing in, and the sheet says so rather than passing
  // itself off as checked against a theme.
  const applied = printSetFromDesignsRoute(appliedPrint.data)
  const plan = facts
    ? planCertificateExport({
        title: facts.title,
        issuedAt: facts.issuedAt,
        acknowledged,
        print: applied.print ?? undefined,
        printInherited: applied.inherited,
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
        <MotionSurface id="courses.certificate.page">
          <PageHeader
            title="Certificate"
            icon={<Award className="h-6 w-6 text-status-warning-text" />}
          />
        </MotionSurface>
      </div>

      {!issued && !data.eligible && (
        <MotionSurface id="courses.certificate.page" delayS={staggerDelay(1)}>
          <Panel title="Almost there">
            <ul className="list-disc space-y-1 ps-5 text-sm">
              {data.missing.map((m, i) => (
                <li key={i}>{m}</li>
              ))}
            </ul>
          </Panel>
        </MotionSurface>
      )}

      {!issued && data.eligible && (
        <MotionSurface id="courses.certificate.page" delayS={staggerDelay(1)}>
          <Panel>
            <p className="flex items-center gap-2 text-sm">
              <PartyPopper className="h-4 w-4 text-status-warning-text" aria-hidden />
              <span>
                You’ve met every requirement of <bdi dir="auto">{data.course.title}</bdi>.
              </span>
            </p>
            <p className="text-xs text-tertiary">{t.t('l9.certificate.claimNote')}</p>
            <Button
              icon={<Award className="h-4 w-4" />}
              loading={claim.isPending}
              onClick={() => claim.mutate()}
            >
              Claim certificate
            </Button>
          </Panel>
        </MotionSurface>
      )}

      {issued && (
        <>
          <MotionSurface id="courses.certificate.page" delayS={staggerDelay(1)} y={10}>
            {facts ? (
              <CertificateSheet
                facts={facts}
                t={t}
                locale={locale}
                verifyUrl={
                  origin ? `${origin}/verify?code=${encodeURIComponent(facts.code)}` : null
                }
              />
            ) : null}
          </MotionSurface>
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
          {appliedPrint.isError ? (
            <LocalizedLoadFailure
              error={appliedPrint.error}
              what={t.t('failure.what.printSet')}
              onRetry={() => void appliedPrint.refetch()}
            />
          ) : plan ? (
            <CertificatePrintControls
              plan={plan}
              acknowledged={acknowledged}
              onAcknowledge={setAcknowledged}
              label={t.t('l9.sheet.print')}
            />
          ) : null}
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
