'use client'

import React from 'react'

/**
 * Create a course with ANY AI, or import one (spec 51). The panels live in `new-course-parts.tsx`
 * and the rules in `@learning-hub/core/course-new-page`; this file is the shell: the tab bar, the
 * `?mode=` deep link and the staged entrance.
 */
import { Suspense, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { FileUp, Sparkles } from 'lucide-react'
import { parseNewCourseMode, type NewCourseMode } from '@learning-hub/core/course-new-page'
import { PageHeader, Skeleton } from '@/ui'
import { Tabs } from '@/ui/Tabs'
import { staggerDelay } from '@/lib/motion'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface } from '@/motion'
import { ImportPanel, PromptBuilder } from './new-course-parts'
import './new-course-lane-catalogs'

function NewCourse() {
  const params = useSearchParams()
  const { t } = useAppTranslator()
  const [mode, setMode] = useState<NewCourseMode>(parseNewCourseMode(params.get('mode')))
  return (
    <div className="space-y-4">
      {/* Entrance beats: header → step panels rise in sequence. SSR-safe —
          ClayIn renders the final state server-side and animates client-side
          only when motionOK() allows (reduced-motion / e-ink never see it). */}
      <MotionSurface id="courses.new.page">
        <PageHeader
          title={t('l51.courseNew.header.title')}
          subtitle={t('l51.courseNew.header.subtitle')}
        />
      </MotionSurface>
      <Tabs
        label={t('l51.courseNew.tabs.label')}
        value={mode}
        onChange={setMode}
        items={[
          {
            key: 'create',
            label: t('l51.courseNew.tabs.create'),
            icon: <Sparkles className="h-4 w-4" />,
          },
          {
            key: 'import',
            label: t('l51.courseNew.tabs.import'),
            icon: <FileUp className="h-4 w-4" />,
          },
        ]}
      />
      {mode === 'create' ? (
        <>
          <MotionSurface id="courses.new.page" delayS={staggerDelay(1)}>
            <PromptBuilder />
          </MotionSurface>
          <MotionSurface id="courses.new.page" delayS={staggerDelay(2)}>
            <ImportPanel step={3} />
          </MotionSurface>
        </>
      ) : (
        <MotionSurface id="courses.new.page" delayS={staggerDelay(1)}>
          <ImportPanel />
        </MotionSurface>
      )}
    </div>
  )
}

export default function NewCoursePage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4" aria-hidden>
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <NewCourse />
    </Suspense>
  )
}
