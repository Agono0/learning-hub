'use client'

/**
 * A shared course link's panel (spec 20 LMS-147). Pure props, so the markup is checked in a test.
 *
 * It shows the same preview the catalogue preview page would, and then exactly one of: an enrol button
 * when the visitor can enrol, a line saying an account is needed, or a line saying the link needs an
 * invite. A withdrawn link is not a panel at all: it is the not-found line, because the link opens
 * nothing while the enrolments made through it stand.
 */
import React from 'react'
import Link from 'next/link'

import { Button } from '@/ui'
import './community-lane-catalogs'

export interface SharedCoursePreview {
  title: string
  subtitle: string | null
  description: string | null
  level: string | null
  language: string | null
  estHours: number | null
  units: { title: string; lessonCount: number }[]
}

export interface SharedCourseAccess {
  canReadPreview: boolean
  canEnrol: boolean
  needsInvite: boolean
  needsAccount: boolean
}

export interface SharedCoursePanelProps {
  preview: SharedCoursePreview
  access: SharedCourseAccess
  busy: boolean
  enrolled: boolean
  onEnrol: () => void
  t: { t: (key: string, vars?: Record<string, string>) => string }
}

export function SharedCoursePanel({
  preview,
  access,
  busy,
  enrolled,
  onEnrol,
  t,
}: SharedCoursePanelProps) {
  return (
    <div className="mx-auto max-w-2xl p-6">
      <h1 className="text-2xl font-semibold">{preview.title}</h1>
      {preview.subtitle ? <p className="mt-1 opacity-80">{preview.subtitle}</p> : null}
      <p className="mt-2 text-sm opacity-70">
        {[
          preview.level ? t.t(`l9.shared.level.${preview.level}`) : null,
          preview.language ? preview.language.toUpperCase() : null,
          preview.estHours !== null
            ? t.t('l9.shared.hours', { n: String(preview.estHours) })
            : null,
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>
      {preview.description ? <p className="mt-4">{preview.description}</p> : null}

      <section className="mt-6" aria-label={t.t('l9.shared.contents')}>
        <h2 className="font-medium">{t.t('l9.shared.contents')}</h2>
        <ul className="mt-2 list-disc ps-5">
          {preview.units.map((unit) => (
            <li key={unit.title}>
              {unit.title} · {t.t('l9.shared.lessons', { n: String(unit.lessonCount) })}
            </li>
          ))}
        </ul>
      </section>

      {enrolled ? (
        <div className="mt-6" role="status">
          <p>{t.t('l9.shared.enrolled')}</p>
          {/* The link is the point: enrolling from a shared link used to leave the person with a
              sentence and no way to the course it was talking about. */}
          <Link className="mt-2 inline-block underline" href="/courses">
            {t.t('l9.shared.browse')}
          </Link>
        </div>
      ) : access.canEnrol ? (
        <Button className="mt-6" variant="primary" loading={busy} onClick={onEnrol} disabled={busy}>
          {t.t('l9.shared.enrol')}
        </Button>
      ) : (
        <p className="mt-6 text-sm opacity-70">
          {access.needsInvite ? t.t('l9.shared.needsInvite') : t.t('l9.shared.needsAccount')}
        </p>
      )}
    </div>
  )
}
