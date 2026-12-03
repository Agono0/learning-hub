import React, { type ReactNode } from 'react'
import { SettingsStorageNotice } from '@/components/SettingsStorageNotice'

/**
 * Settings shell. It carries one thing: the storage disclosure, so a device that cannot store a
 * setting says so on whichever settings screen the person is on (spec 25, T4). Everything else
 * about a settings page is unchanged; this layout adds no wrapper element around `children`.
 */
export default function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SettingsStorageNotice />
      {children}
    </>
  )
}
