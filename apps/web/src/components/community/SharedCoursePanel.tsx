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

import { languageName } from '@learning-hub/core/i18n'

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
  /** The course enrols by approval and this person's request is in, so there is nothing to press. */
  requested: boolean
  onEnrol: () => void
  /** The app translator. `locale` is what turns a stored language code into its name. */
  t: { t: (key: string, vars?: Record<string, string | number>) => string; locale: string }
}

export function SharedCoursePanel({
  preview,
  access,
  busy,
  enrolled,
  requested,
  onEnrol,
  t,
}: SharedCoursePanelProps) {
  return (
    <div className="mx-auto max-w-2xl p-6">
      {/* The title, the subtitle and the description are content, not chrome: their direction is the
          direction of their own first letter (`dir="auto"`), so English course text reads left to
          right inside an Arabic page and its full stop lands at the end of its own sentence. */}
      <h1 className="text-2xl font-semibold" dir="auto">
        {preview.title}
      </h1>
      {preview.subtitle ? (
        <p className="mt-1 opacity-80" dir="auto">
          {preview.subtitle}
        </p>
      ) : null}
      <p className="mt-2 text-sm opacity-70">
        {[
          preview.level ? t.t(`l9.shared.level.${preview.level}`) : null,
          // A stored code is a data value; a reader gets the language's name in their own language.
          preview.language ? languageName(preview.language, t.locale) : null,
          preview.estHours !== null ? t.t('l9.shared.hours', { n: preview.estHours }) : null,
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>
      {preview.description ? (
        <p className="mt-4" dir="auto">
          {preview.description}
        </p>
      ) : null}

      <section className="mt-6" aria-label={t.t('l9.shared.contents')}>
        <h2 className="font-medium">{t.t('l9.shared.contents')}</h2>
        <ul className="mt-2 list-disc ps-5">
          {preview.units.map((unit) => (
            <li key={unit.title}>
              <span dir="auto">{unit.title}</span>
              {/* The separator belongs to the count it introduces, so the two are one unbreakable
                  run: a narrow phone then wraps before the separator instead of stranding it at
                  the end of the line with its count on the next one. */}
              <span className="whitespace-nowrap">
                {' · '}
                {t.t('l9.shared.lessons', { n: unit.lessonCount })}
              </span>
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
      ) : access.canEnrol && !requested ? (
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
