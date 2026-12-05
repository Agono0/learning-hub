'use client'

import React from 'react'
import { ListFilter } from 'lucide-react'
import { PageHeader } from '@/ui'
import { StudySessionStudio } from '@/components/study-session/StudySessionStudio'
import { StudyTogetherPanel } from '@/components/rooms/StudyTogetherPanel'
import { MAX_SESSION_CARDS } from '@/components/study-session/types'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './study-session-lane-catalogs'

export default function StudySessionPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6" dir={dir}>
      <PageHeader
        title={t('l7.study.title')}
        subtitle={t('l7.study.subtitle')}
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-bold text-ac-text dark:text-indigo-300">
            <ListFilter className="h-3.5 w-3.5" />
            <span>{t('l7.study.upTo', { max: MAX_SESSION_CARDS })}</span>
          </span>
        }
      />
      <StudySessionStudio />
      {/* A live room is a study session with other people in it (spec SOC-1301): the code field,
          the room's seats and the host tools live here, on the page a person is already on. */}
      <StudyTogetherPanel />
    </div>
  )
}
