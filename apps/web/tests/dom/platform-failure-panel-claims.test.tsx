/**
 * The platform panel makes no support claim it has not been given the facts for.
 *
 * The panel opened on `defaultFailureCase()`, which filled in Android at its floor - so a person who
 * had chosen nothing was shown "Supported. The floor is Android API level 29." about a platform they
 * never named, on a screen whose whole purpose is to say what the rules decide. The default is now
 * nulls, the select has "Not set", and the version input starts empty.
 *
 * The panel stores and sends nothing, so "submits" here means the case it hands to `failureFacts`:
 * the version group's label is the one that function builds, and it says "Platform and version" only
 * when the platform is null.
 */
import React from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'

import { PlatformFailurePanel } from '@/components/PlatformFailurePanel'

const CLAIM = /Supported\. The floor is/

describe('the platform failure panel', () => {
  it('opens on no support claim, because no platform has been chosen', () => {
    render(<PlatformFailurePanel />)

    expect(screen.getByText(/No platform set, so no support claim is made/)).toBeTruthy()
    expect(document.body.textContent ?? '').not.toMatch(CLAIM)
    expect(screen.getByText('Platform and version')).toBeTruthy()
  })

  it('drops the claim again when the platform is set back to Not set', () => {
    render(<PlatformFailurePanel />)
    const platform = screen.getByLabelText('Platform')
    const version = screen.getByLabelText('Version')

    // The control: with a platform and a version the claim is made, so its absence below is the
    // panel's answer and not a sentence that never renders.
    fireEvent.change(platform, { target: { value: 'android' } })
    fireEvent.change(version, { target: { value: '29' } })
    expect(screen.getByText('Supported. The floor is Android API level 29.')).toBeTruthy()

    fireEvent.change(platform, { target: { value: '' } })

    expect((platform as HTMLSelectElement).value).toBe('')
    expect(screen.getByText(/No platform set, so no support claim is made/)).toBeTruthy()
    expect(document.body.textContent ?? '').not.toMatch(CLAIM)
    // The null case reached the rules: this label is the one `failureFacts` builds for a null
    // platform, and it cannot appear while a platform is set.
    expect(screen.getByText('Platform and version')).toBeTruthy()
  })
})
