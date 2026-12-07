/**
 * The first-run permission prompt is Arabic on an Arabic page (#5913).
 *
 * The nudge is mounted by the shell above every page, so it is the first thing an Arabic reader
 * sees, and it asks them to make a permission decision. Its heading and buttons were Arabic and the
 * two sentences inside it were not: `usePermissionCopy` asks the catalog for
 * `permission.notifications.summary` and `.denied.0`, and nothing defined them, so the English
 * catalog value was painted inside an Arabic paragraph.
 *
 * The translator here is the real helper over the real Arabic lane, not a stub that echoes keys:
 * that is what makes this fail when a sentence is missing from the lane, which is the defect.
 */
import React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

const h = vi.hoisted(() => ({ snapshot: {} as Record<string, unknown> }))

vi.mock('@/lib/use-permissions', () => ({
  usePermissionSnapshot: () => h.snapshot,
  usePermissionPrefs: () => ({
    prefs: { decisions: {}, lastAskedAt: {} },
    decide: vi.fn(),
    claim: vi.fn(),
    reset: vi.fn(),
  }),
  useRequestPermission: () => vi.fn(),
}))

vi.mock('@/lib/use-app-translator', async () => {
  const cat = await import('@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings.ar')
  const fill = (text: string, params?: Record<string, string | number>) =>
    text.replace(/\{(\w+)\}/g, (_, k: string) => String(params?.[k] ?? `{${k}}`))
  return {
    useAppTranslator: () => ({
      dir: 'rtl',
      t: (key: string, params?: Record<string, string | number>) => {
        const value = (cat.ar as Record<string, string>)[key]
        return value === undefined ? key : fill(value, params)
      },
    }),
  }
})

import { PermissionNudge } from '@/components/PermissionNudge'

describe('PermissionNudge in Arabic', () => {
  it('says the summary and the denial line in Arabic, not in the English catalog sentence', () => {
    h.snapshot = {
      data: { notifications: 'undetermined' },
      isError: false,
      isLoading: false,
    }
    render(<PermissionNudge />)
    const region = screen.getByRole('region')
    const text = region.textContent ?? ''
    // The two sentences the issue quoted, in Arabic.
    expect(text).toContain('يسمح لـ Learning HUB بإظهار تذكيرات المراجعة')
    expect(text).toContain('لا تظهر تذكيرات المراجعة أبدًا وأنت بعيد عن التطبيق')
    // And the English catalog sentences are nowhere in it.
    expect(text).not.toContain('Lets Learning HUB show review reminders')
    expect(text).not.toContain('Review reminders never appear while you are away')
    // No raw key either: a missing key renders as its own dotted name.
    expect(text).not.toMatch(/permission\.notifications\./)
  })
})
