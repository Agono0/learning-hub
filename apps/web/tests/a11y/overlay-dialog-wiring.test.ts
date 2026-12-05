/**
 * Overlay wiring for the three dialogs the sweep found (docs/accessibility.md, spec 16.76 UIC-001).
 *
 * A dialog that renders its own `fixed inset-0` div owes the same wiring the kit's Modal and Sheet
 * give: a role and an accessible name, a trap that also handles Escape and returns focus, and a
 * background a screen reader cannot walk. A panel that is not an overlay must not claim
 * `aria-modal`, because that tells a screen reader the page behind it is gone while it is still
 * there. Source-level, in the style of the a11y contract test: the rendered behaviour belongs to the
 * DOM suites, and this pins the wiring a later edit could quietly drop.
 */
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const WEB = resolve(here, '../..')
const src = (rel: string) => readFileSync(join(WEB, rel), 'utf8')

describe('the workload balancer is a trapped, named dialog', () => {
  const s = src('src/components/WorkloadBalancerModal.tsx')

  it('names itself from its own heading and says it is modal', () => {
    expect(s).toContain('role="dialog"')
    expect(s).toContain('aria-modal="true"')
    expect(s).toContain('aria-labelledby={titleId}')
    expect(s).toContain('id={titleId}')
  })

  it('closes on Escape, traps focus and keeps the page behind it inert', () => {
    expect(s).toContain('<FocusTrap')
    expect(s).toContain('onEscape={onClose}')
    expect(s).toContain('useModalOverlay(panelRef, isOpen)')
  })

  it('announces its feedback instead of only showing it', () => {
    expect(s).toContain('role="status"')
  })
})

describe('the weakness dual-coding overlay is a trapped, named dialog', () => {
  const s = src('app/weakness/page.tsx')

  it('carries the dialog role and is named by the studio heading', () => {
    expect(s).toContain('role="dialog"')
    expect(s).toContain('aria-modal="true"')
    expect(s).toContain('aria-labelledby={dualCodingTitleId}')
    expect(s).toContain('headingId={dualCodingTitleId}')
  })

  it('traps focus, closes on Escape and inerts the page', () => {
    expect(s).toContain('<FocusTrap')
    expect(s).toContain('onEscape={() => setDualCodingTarget(null)}')
    expect(s).toContain('useModalOverlay(dualCodingOverlayRef, dualCodingTarget !== null)')
  })
})

describe('panels that are not overlays do not claim to be modal', () => {
  const panels = [
    'src/components/capture/VoiceConsentDialog.tsx',
    'src/components/capture/VoiceCapturePanel.tsx',
    'src/components/template-runtime/InstallSheet.tsx',
  ]

  for (const rel of panels)
    it(`${rel} is a labelled section, not a dialog`, () => {
      const s = src(rel)
      expect(s).not.toContain('aria-modal')
      expect(s).not.toContain('role="dialog"')
      expect(s).toContain('aria-labelledby')
    })
})
