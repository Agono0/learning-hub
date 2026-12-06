'use client'
import React, { useMemo, useState } from 'react'
import { Menu } from '@/ui/Menu'
import { Modal } from '@/ui/Modal'
import { Sheet } from '@/ui/Sheet'
import { FocusTrap } from '@/ui/FocusTrap'
/** Local-only fixture for rerenders and nested focus ownership. No record mutations. */
export function OverlayAccessibilityFixture() {
  const [direction, setDirection] = useState<'ltr' | 'rtl'>('ltr')
  const [modal, setModal] = useState(false),
    [sheet, setSheet] = useState(false)
  const [text, setText] = useState(''),
    [selected, setSelected] = useState('none')
  const [empty, setEmpty] = useState(false),
    [disabled, setDisabled] = useState(false)
  const [bare, setBare] = useState(false),
    [hideFirst, setHideFirst] = useState(false)
  // Menu re-runs its focus effect when `items` changes identity, so the list is rebuilt only when
  // one of the toggles that shapes it changes, never on an unrelated re-render.
  const actions = useMemo(
    () =>
      ['Alpha', 'Blocked', 'أَلْف / Arabic', 'Beta', 'Bravo'].map((label) => ({
        label,
        disabled: disabled || label === 'Blocked',
        onSelect: () => setSelected(label.includes('Arabic') ? 'Arabic' : label),
      })),
    [disabled],
  )
  return (
    <div className="mx-auto max-w-4xl space-y-5 p-4 pb-28" dir={direction}>
      <h1 className="text-2xl font-semibold">Overlay accessibility fixtures</h1>
      <p>Development only. Keyboard and rendering evidence, not screen-reader certification.</p>
      <button
        className="btn-ghost"
        onClick={() => setDirection(direction === 'ltr' ? 'rtl' : 'ltr')}
      >
        Switch direction
      </button>
      <section className="panel space-y-4" lang="en" aria-label="Menu fixture">
        <button className="btn-ghost">Before menu</button>
        <Menu label="Fixture actions" items={empty ? [] : actions}>
          Actions / إجراءات
        </Menu>
        <button className="btn-ghost">After menu</button>
        <p role="status">Selected action: {selected}</p>
        <div className="flex flex-wrap gap-2">
          <button className="btn-ghost" onClick={() => setEmpty(!empty)}>
            Toggle empty menu
          </button>
          <button className="btn-ghost" onClick={() => setDisabled(!disabled)}>
            Toggle disabled menu items
          </button>
        </div>
      </section>
      <div className="flex flex-wrap gap-2">
        <button className="btn" onClick={() => setModal(true)}>
          Open modal
        </button>
        <button className="btn-ghost" onClick={() => setSheet(true)}>
          Open sheet
        </button>
        <button className="btn-ghost" onClick={() => setBare(!bare)}>
          Toggle empty trap
        </button>
      </div>
      {bare && (
        <FocusTrap onEscape={() => setBare(false)} className="panel">
          <p>No interactive controls. Escape exits.</p>
        </FocusTrap>
      )}
      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title="Outer dialog / حوار"
        description="Focus remains while text changes."
        closeLabel="Close outer dialog"
        dir={direction}
      >
        <div className="space-y-4">
          <label className="block">
            Stable text
            <input
              className="input block"
              dir="auto"
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
          </label>
          <button className="btn-ghost" onClick={() => setSheet(true)}>
            Open nested sheet
          </button>
          <button className="btn-ghost" onClick={() => setHideFirst(!hideFirst)}>
            Toggle hidden controls
          </button>
          <button hidden={!hideFirst}>Hidden by default</button>
          <button style={{ display: 'none' }}>Display hidden</button>
          <button tabIndex={-1}>Programmatic only</button>
          <button className="btn-ghost">Outer last</button>
        </div>
      </Modal>
      <Sheet
        open={sheet}
        onClose={() => setSheet(false)}
        title={<span>Inner sheet / ورقة</span>}
        closeLabel="Close inner sheet"
        dir={direction}
        footer={
          <button className="btn" onClick={() => setSheet(false)}>
            Finish sheet
          </button>
        }
      >
        <label className="block">
          Sheet text
          <input className="input block" dir="auto" defaultValue="نص عربي Latin 42" />
        </label>
        <button hidden>Never focused</button>
      </Sheet>
    </div>
  )
}
