'use client'

import type { ReactNode } from 'react'
import { SettingsColumn } from './settings-column'

/**
 * One frame for every /settings/* route. Before this file each page chose its own container
 * (`mx-auto max-w-2xl`, `max-w-3xl p-6`, `max-w-4xl p-4`, none at all), so the content column
 * changed width and left edge from one settings page to the next. The pages no longer set a
 * container; they fill this one.
 */
export default function SettingsLayout({ children }: { children: ReactNode }) {
  return <SettingsColumn>{children}</SettingsColumn>
}
