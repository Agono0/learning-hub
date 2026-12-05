'use client'

import type { ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { settingsColumnClass } from './settings-column-width'

/** The shared column. Left-aligned at the shell's gutter, so every page starts at the same edge. */
export function SettingsColumn({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  return <div className={settingsColumnClass(pathname)}>{children}</div>
}
