/**
 * The readiness line on /settings must be Arabic in an Arabic session.
 *
 * The shared component used to render `permissionSummaryLine`, which returns English prose, so an
 * Arabic reader got "0 of 2 granted · notifications, web notifications pending" under an Arabic
 * heading. This pins the Arabic line: granted/total through the catalog's placeholder, the pending
 * list through the permission titles, and the reader's own list separator.
 */
import React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

const h = vi.hoisted(() => ({ snapshot: {} as Record<string, unknown> }))

vi.mock('@/lib/use-permissions', () => ({ usePermissionSnapshot: () => h.snapshot }))
vi.mock('@/lib/use-app-translator', async () => {
  const cat = await import('@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings.ar')
  // The list separator lives with the shell's words (a16-nav, an eager lane), so the mock needs it
  // too: the readiness line joins the pending permissions with it.
  const nav = await import('@learning-hub/core/i18n/catalogs/lanes/a16-nav.ar')
  const table: Record<string, string> = { ...nav.ar, ...cat.ar }
  const fill = (text: string, params?: Record<string, string | number>) =>
    text.replace(/\{(\w+)\}/g, (_, k: string) => String(params?.[k] ?? `{${k}}`))
  return {
    useAppTranslator: () => ({
      dir: 'rtl',
      t: (key: string, params?: Record<string, string | number>) => {
        const value = table[key]
        return value === undefined ? key : fill(value, params)
      },
    }),
  }
})

import { PermissionSummaryLine } from '@/components/settings/PermissionSummaryLine'

describe('PermissionSummaryLine in Arabic', () => {
  it('renders the granted/total line and the pending titles in Arabic', () => {
    h.snapshot = {
      data: {
        notifications: 'denied',
        push: 'denied',
        exact_alarms: 'unsupported',
        battery_optimization: 'unsupported',
      },
      isError: false,
    }
    render(<PermissionSummaryLine />)
    const line = screen.getByText(/من 4/)
    // The frame is Arabic: the granted/total placeholder and the pending suffix come from the
    // catalog, and the list separator is the Arabic one.
    expect(line.textContent).toContain('مُنحت 0 من 4')
    expect(line.textContent).toContain('قيد الانتظار')
    expect(line.textContent).toContain('، ')
    // The pending list names the permissions in Arabic: every id has a title in both catalogs, so
    // usePermissionCopy.title cannot fall back to the English PERMISSION_CATALOG title.
    expect(line.textContent).toContain('الإشعارات')
    expect(line.textContent).toContain('إشعارات الويب')
    // Nothing English survives in the line - neither the old frame nor the names it listed.
    expect(line.textContent).not.toMatch(/granted|of 4|pending|notifications|web push/)
  })
})
