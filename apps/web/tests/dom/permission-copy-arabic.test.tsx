/**
 * The nudge's copy must be Arabic on an Arabic surface (#5913).
 *
 * The shell's notification-permission prompt paints `usePermissionCopy.summary` and the first line
 * of `usePermissionCopy.denied`. Both build a key from the permission id and fall back to the
 * English `PERMISSION_CATALOG` sentence when that key is missing, so a missing key pair does not
 * show a raw key: it shows English prose inside an Arabic paragraph, above the fold, on every
 * surface, in front of a permissions decision the reader may not be able to read.
 *
 * The pair exists for `title` for every id. This pins the summary and the denial lines for
 * `notifications`, which is the id the nudge asks about first.
 */
import { describe, expect, it, vi } from 'vitest'
import { renderHook } from '@testing-library/react'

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

import { PERMISSION_CATALOG } from '@learning-hub/core/permissions'
import { usePermissionCopy } from '@/lib/permission-copy'

describe('usePermissionCopy in Arabic', () => {
  it('paints the notifications summary and denial lines from the Arabic catalog', () => {
    const { result } = renderHook(() => usePermissionCopy())
    const pc = result.current
    const english = PERMISSION_CATALOG.notifications

    const summary = pc.summary('notifications')
    expect(summary, 'the summary is not the English fallback').not.toBe(english.summary)
    expect(summary).toContain('تذكيرات المراجعة')
    expect(summary, 'nothing English survives in the summary').not.toMatch(
      /review reminders|focus-timer|streak alerts|outside the app/i,
    )

    const denied = pc.denied('notifications')
    expect(denied).toHaveLength(english.deniedImpact.length)
    for (const [i, line] of english.deniedImpact.entries()) {
      expect(denied[i], `denial line ${i} is not the English fallback`).not.toBe(line)
    }
    // The nudge paints the first one inside an Arabic frame ("من دونه: {impact}").
    expect(denied[0]).toContain('تذكيرات المراجعة')
    expect(denied[0]).not.toMatch(/review reminders|away from the app/i)
  })
})
