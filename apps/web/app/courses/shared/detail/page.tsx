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
 * saying so is the point of the line. The server answers `not_found` for a withdrawn link and for a link
 * that never existed alike, so the page says the link does not open and leaves the reason open rather
 * than claiming it was withdrawn.
 *
 * No token means no request: the page used to fetch `/api/courses/shared/` with an empty path segment,
 * which is a request against the collection and not an answer about the link.
 */
import React, { Suspense, useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'

import {
  type SharedCourseAccess,
  type SharedCoursePreview,
} from '@/components/community/SharedCoursePanel'
import { SharedCourseScreen } from '@/components/community/SharedCourseScreen'
import {
  initialState,
  stateForReadError,
  type SharedCourseState,
} from '@/components/community/shared-course-screen'
import { HubApiError, apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { Skeleton } from '@/ui'
import '../../courses-lane-catalogs'

function SharedCourse() {
  const search = useSearchParams()
  const lang = search.get('lang') === 'ar' ? 'ar' : 'en'
  const t = useAppTranslator(lang)
  const token = search.get('token') ?? ''

  const [state, setState] = useState<SharedCourseState>(() => initialState(token))
  const [preview, setPreview] = useState<SharedCoursePreview | null>(null)
  const [access, setAccess] = useState<SharedCourseAccess | null>(null)
  const [enrolled, setEnrolled] = useState(false)
  const [requested, setRequested] = useState(false)
  const [busy, setBusy] = useState(false)
  const [enrolFailed, setEnrolFailed] = useState(false)

  const load = useCallback(async () => {
    if (!token) {
      setState('incomplete')
      return
    }
    setState('loading')
    try {
      const body = await apiGet<{ preview: SharedCoursePreview; access: SharedCourseAccess }>(
        `/api/courses/shared/${token}`,
      )
      setPreview(body.preview)
      setAccess(body.access)
      setState('ready')
    } catch (error) {
      setState(stateForReadError(error))
    }
  }, [token])

  useEffect(() => {
    void load()
  }, [load])

  const enrol = async () => {
    setBusy(true)
    setEnrolFailed(false)
    try {
      const body = (await apiSend(`/api/courses/shared/${token}/enrol`, 'POST', {})) as
        { state?: 'active' | 'requested' } | undefined
      // A course by approval answers `requested`: the row exists and waits, so the screen says the
      // request is in rather than showing an enrolment that is not there yet.
      setEnrolled(body?.state === 'active')
      setRequested(body?.state === 'requested')
    } catch (error) {
      // A refusal that says the row is already there is not a failure. The preview was read before
      // that row existed - the link opened in another tab, or the person came back to it - so the
      // answer is the state they are actually in. The failure line is for a refusal that changed
      // nothing, and it says so; showing it here would tell someone who is enrolled that the course
      // did not start.
      const code = error instanceof HubApiError ? error.code : null
      if (code === 'already_enrolled') setEnrolled(true)
      else if (code === 'already_requested') setRequested(true)
      else {
        // A refused enrolment is not a withdrawn link. Replacing the course with "this link was
        // withdrawn" told the reader their link had died when the course was still open in front of them.
        setEnrolFailed(true)
      }
    }
    setBusy(false)
  }

  return (
    <SharedCourseScreen
      state={state}
      preview={preview}
      access={access}
      busy={busy}
      enrolled={enrolled}
      requested={requested}
      enrolFailed={enrolFailed}
      onEnrol={() => void enrol()}
      onRetry={() => void load()}
      t={t}
    />
  )
}

/** The first paint while the client component mounts: the same shape as the loading state, not blank. */
function SharedCourseFallback() {
  return (
    <div className="mx-auto max-w-2xl space-y-3 p-6">
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-24 w-full" />
    </div>
  )
}

export default function SharedCoursePage() {
  return (
    <Suspense fallback={<SharedCourseFallback />}>
      <SharedCourse />
    </Suspense>
  )
}
