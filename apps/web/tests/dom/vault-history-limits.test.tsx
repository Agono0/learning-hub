/**
 * The two vault history limits reach the screen at the point of refusal.
 *
 * Both sentences already lived in the catalog - `vaultitems.history.pinLimit` and
 * `vaultitems.history.limitRange` - and nothing painted either of them, so a person who pinned an
 * eleventh version, or asked for five hundred versions and got two hundred, was refused in silence.
 * The panel is where both limits are applied, so these renders are the guard: the sentence appears
 * where the control was pressed, it carries the number the refusal used, and the store is never
 * asked to write a pin the rules refused.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import {
  MAX_VERSIONS_PER_ITEM,
  MIN_VERSIONS_PER_ITEM,
  PINNED_VERSIONS_LIMIT,
  type VersionRecord,
} from '@learning-hub/core/private-vault/versions'
import { ensureCatalog } from '@learning-hub/core/i18n/index'
import { VaultHistoryPanel } from '../../src/components/VaultHistoryPanel'

function record(version: number, pinned = false): VersionRecord {
  return {
    itemId: 'item-1',
    version,
    savedAt: 1_780_000_000_000 + version * 60_000,
    author: null,
    authorUnverified: false,
    pinned,
    restoredFrom: null,
    fingerprint: `fp-${version}`,
    bytes: 512,
    sealed: {
      v: 1,
      iv: 'iv',
      ciphertext: 'ciphertext',
      wrappedKey: { iv: 'wrap-iv', wrapped: 'wrapped' },
    },
  }
}

/** An item at its pin limit: every version pinned, so the next pin is the one the rules refuse. */
function atThePinLimit(): VersionRecord[] {
  return Array.from({ length: PINNED_VERSIONS_LIMIT + 1 }, (_, i) =>
    record(PINNED_VERSIONS_LIMIT + 1 - i, i < PINNED_VERSIONS_LIMIT),
  )
}

function panel(props: Partial<ComponentProps<typeof VaultHistoryPanel>> = {}) {
  return render(
    <VaultHistoryPanel
      itemId="item-1"
      versions={atThePinLimit()}
      limit={MAX_VERSIONS_PER_ITEM}
      canWrite
      formatSavedAt={(savedAt) => new Date(savedAt).toISOString()}
      formatSize={(bytes) => `${bytes} B`}
      onPin={() => {}}
      onRestore={() => {}}
      {...props}
    />,
  )
}

beforeEach(async () => {
  cleanup()
  await ensureCatalog('en')
})

afterEach(() => {
  cleanup()
})

describe('pinning past the pin limit', () => {
  it('says which limit refused it and what the limit is', () => {
    const onPin = vi.fn()
    panel({ onPin })
    // One version is unpinned, so exactly one pin control is offered.
    const pin = screen.getByTestId('vault-history-pin')
    expect(screen.queryByText(/You can pin up to/)).toBeNull()
    fireEvent.click(pin)
    expect(screen.getByText(`You can pin up to ${PINNED_VERSIONS_LIMIT} versions`)).toBeTruthy()
    // The refusal never reaches the store: a refused pin writes nothing.
    expect(onPin).not.toHaveBeenCalled()
  })

  it('pins when there is room, and explains nothing', () => {
    const onPin = vi.fn()
    panel({ versions: [record(2), record(1, true)], onPin })
    fireEvent.click(screen.getByTestId('vault-history-pin'))
    expect(onPin).toHaveBeenCalledWith(2)
    expect(screen.queryByText(/You can pin up to/)).toBeNull()
  })

  it('labels the control with what pressing it does, not with the state it produces', () => {
    // The control wore the pinned sentence, so an unpinned row read as a pinned one and, once the
    // row was wider than the column, the sentence sat alone under the list like a summary of nothing.
    panel()
    expect(screen.getByTestId('vault-history-pin').textContent).toBe('Pin this version')
  })
})

describe('a count outside the range the rules allow', () => {
  it('keeps the count in force and states the range', () => {
    panel({ limit: 500 })
    expect(screen.getByText(`Keeping the last ${MAX_VERSIONS_PER_ITEM} versions`)).toBeTruthy()
    expect(
      screen.getByText(
        `Choose between ${MIN_VERSIONS_PER_ITEM} and ${MAX_VERSIONS_PER_ITEM} versions`,
      ),
    ).toBeTruthy()
  })

  it('says nothing when the count was taken as it came', () => {
    panel({ limit: 40 })
    expect(screen.getByText('Keeping the last 40 versions')).toBeTruthy()
    expect(screen.queryByText(/Choose between/)).toBeNull()
  })

  it('says nothing when no count was ever set, and keeps the default', () => {
    panel({ limit: null })
    expect(screen.getByText(`Keeping the last ${MAX_VERSIONS_PER_ITEM} versions`)).toBeTruthy()
    expect(screen.queryByText(/Choose between/)).toBeNull()
  })
})

describe('a person who cannot write', () => {
  it('is told why restore is not theirs, without pressing a disabled control', () => {
    panel({ canWrite: false })
    expect(
      screen.getByText(
        'You can read this item but not change it, so a version cannot be restored',
      ),
    ).toBeTruthy()
  })
})
