/**
 * The notification channel details panel, mounted the way the notifications route mounts it.
 *
 * One question: on an Arabic screen, does a channel row name its channel in Arabic, or does it fall
 * back to the core English literal? The row name is the only thing that says which channel a row is
 * about, so English here is the whole row being unreadable in the reader's language.
 *
 * `ChannelDetails` takes its prefs as a prop and asks nothing of the server, so the fixture is the
 * default prefs and every request the providers make is answered with a bare ok.
 */
import React from 'react'
import { defaultNotificationPrefs } from '@learning-hub/core/notification-center'
import { ChannelDetails } from '../../../src/components/NotificationExtras'
import { frameJson, frameLocale, frameMount, frameRequests, frameUrl } from './frame-mount'

const requests = frameRequests()

window.fetch = (async (input: RequestInfo | URL) => {
  requests.push(frameUrl(input))
  return frameJson({ ok: true })
}) as typeof window.fetch

frameLocale()

frameMount(
  <div className="mx-auto w-full max-w-3xl px-4 py-6">
    <ChannelDetails prefs={defaultNotificationPrefs()} onHours={() => {}} />
  </div>,
)
