/**
 * Saved mixes on the ambient mixer (AMB-205, AMB-206, section 6 slice N): save the current mix,
 * apply it over the channels without touching the master volume, name a sound this device lacks,
 * and delete only after the one confirmation that says it cannot be recovered.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createMixerState, type MixerState } from '@learning-hub/core/audio/mixer'
import { CATALOGS } from '@learning-hub/core/i18n/catalogs/registry'
import { LAYERING_STATEMENT } from '@learning-hub/core/audio/layering/layering-statement'
import { en as enMix } from '@learning-hub/core/i18n/catalogs/lanes/l6-mix-layering-S6-N'
import { SavedMixes } from '../../src/components/ambient/SavedMixes'
import { useAppTranslator } from '../../src/lib/use-app-translator'

// The lane is merged into English by the shared lane list; the test merges it itself so it
// does not depend on that registration.
Object.assign(CATALOGS.en!, enMix)

function mixer(): MixerState {
  return {
    ...createMixerState(),
    masterVolume: 0.4,
    channels: [{ sound: 'brown_noise', volume: 0.3, on: true, seed: 1 }],
  }
}

function Host({ state, onApply }: { state: MixerState; onApply: (s: MixerState) => void }) {
  const { t } = useAppTranslator('en')
  return <SavedMixes mixer={state} onApply={onApply} t={t} locale="en" />
}

beforeEach(() => window.localStorage.clear())
afterEach(() => cleanup())

describe('saved mixes', () => {
  it('refuses an empty name, saves a mix, applies it and keeps the master volume', () => {
    const onApply = vi.fn()
    render(<Host state={mixer()} onApply={onApply} />)
    fireEvent.click(screen.getByText('Save current mix'))
    expect(screen.getByRole('status').textContent).toBe('Give the mix a name first.')
    fireEvent.change(screen.getByLabelText('Mix name'), { target: { value: 'Focus' } })
    fireEvent.click(screen.getByText('Save current mix'))
    expect(screen.getByRole('status').textContent).toBe('Saved "Focus".')
    expect(window.localStorage.getItem('ambient.mixes.v1')).toContain('Focus')
    fireEvent.click(screen.getByLabelText('Apply the mix Focus'))
    const applied = onApply.mock.calls[0]![0] as MixerState
    expect(applied.channels.map((c) => c.sound)).toEqual(['brown_noise'])
    expect(applied.masterVolume).toBe(0.4)
  })

  it('names a sound this device does not have and skips it', () => {
    window.localStorage.setItem(
      'ambient.mixes.v1',
      JSON.stringify([{ name: 'Old', layers: [{ kind: 'gone_sound', gain: 0.2, on: true }] }]),
    )
    const onApply = vi.fn()
    render(<Host state={mixer()} onApply={onApply} />)
    fireEvent.click(screen.getByLabelText('Apply the mix Old'))
    expect(screen.getByRole('status').textContent).toContain('gone_sound is not available here')
    expect((onApply.mock.calls[0]![0] as MixerState).channels).toEqual([])
  })

  it('asks once before deleting and says it cannot be recovered', () => {
    window.localStorage.setItem(
      'ambient.mixes.v1',
      JSON.stringify([{ name: 'Keep', layers: [{ kind: 'brown_noise', gain: 0.2, on: true }] }]),
    )
    render(<Host state={mixer()} onApply={vi.fn()} />)
    fireEvent.click(screen.getByLabelText('Delete the mix Keep'))
    expect(screen.getByText('Delete "Keep"? It cannot be recovered.')).toBeTruthy()
    fireEvent.click(screen.getByText('Keep it'))
    expect(window.localStorage.getItem('ambient.mixes.v1')).toContain('Keep')
    fireEvent.click(screen.getByLabelText('Delete the mix Keep'))
    fireEvent.click(screen.getByText('Delete it'))
    expect(window.localStorage.getItem('ambient.mixes.v1')).toBe('[]')
  })

  it('says what layering does not promise', () => {
    render(<Host state={mixer()} onApply={vi.fn()} />)
    expect(screen.getByText(LAYERING_STATEMENT)).toBeTruthy()
  })
})
