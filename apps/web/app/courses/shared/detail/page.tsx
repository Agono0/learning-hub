'use client'

/**
 * Route: /courses/shared/detail?token=<token>&lang=ar|en. The token is a query parameter, not a
 * [token] segment, because the native apps ship a STATIC export that cannot pre-render a value
 * created at runtime (src/lib/use-id-param.ts); next.config.ts redirects the old /courses/shared/<token>.
 *
 * A shared course link (?lang=): reads the token and shows the course with one action. The token is the
 * only thing in the URL that identifies the share; the page never learns who is reading it beyond the
 * account flag the link itself carries, so an open link opens for anyone.
 *
 * A withdrawn link is the withdrawn line rather than an error: the enrolments made through it stand, and
 * saying so is the point of the line.
 */
import React, { Suspense, useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'

import {
  SharedCoursePanel,
  type SharedCourseAccess,
  type SharedCoursePreview,
} from '@/components/community/SharedCoursePanel'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../../courses-lane-catalogs'

function SharedCourse() {
  const search = useSearchParams()
  const lang = search.get('lang') === 'ar' ? 'ar' : 'en'
  const t = useAppTranslator(lang)
  const token = search.get('token') ?? ''

  const [preview, setPreview] = useState<SharedCoursePreview | null>(null)
  const [access, setAccess] = useState<SharedCourseAccess | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'withdrawn' | 'invite'>('loading')
  const [enrolled, setEnrolled] = useState(false)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const body = await apiGet<{ preview: SharedCoursePreview; access: SharedCourseAccess }>(
        `/api/courses/shared/${token}`,
      )
      setPreview(body.preview)
      setAccess(body.access)
      setState('ready')
    } catch (error) {
      const code = (error as { code?: string }).code
      setState(code === 'invite_required' ? 'invite' : 'withdrawn')
    }
  }, [token])

  useEffect(() => {
    void load()
  }, [load])

  const enrol = async () => {
    setBusy(true)
    try {
      await apiSend(`/api/courses/shared/${token}/enrol`, 'POST', {})
      setEnrolled(true)
    } catch {
      setState('withdrawn')
    }
    setBusy(false)
  }

  if (state === 'loading') return <p className="p-6">{t.t('l9.shared.loading')}</p>
  if (state === 'invite') return <p className="p-6">{t.t('l9.shared.needsInvite')}</p>
  if (state === 'withdrawn' || !preview || !access)
    return <p className="p-6">{t.t('l9.shared.withdrawn')}</p>

  return (
    <SharedCoursePanel
      preview={preview}
      access={access}
      busy={busy}
      enrolled={enrolled}
      onEnrol={() => void enrol()}
      t={t}
    />
  )
}

export default function SharedCoursePage() {
  return (
    <Suspense fallback={null}>
      <SharedCourse />
    </Suspense>
  )
}
