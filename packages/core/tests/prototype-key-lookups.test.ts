/**
 * @file packages/core/tests/prototype-key-lookups.test.ts
 * @description Membership checks where the key comes from outside the code.
 *
 * Each of these gates decides whether a caller-supplied name is part of a plain object. `in` also
 * finds inherited names, so `constructor` and friends read as members and the gate lets them
 * through. The cases below pin the verdict for those names at every site where the key is not the
 * code's own.
 */

import { describe, expect, it } from 'vitest'
import { assertValidAction } from '../src/automations/actions'
import { checkSourceCall } from '../src/template-runtime/data-sources'
import { coverageReport } from '../src/quality-suites'
import { indexRemoveSource } from '../src/private-vault/links'
import { serializeJsonCanvas } from '../src/vault/jsoncanvas'

const NAMES = ['constructor', 'toString', 'hasOwnProperty', '__proto__']

describe('a caller-supplied name is a member only when it is an own key', () => {
  it('refuses an automation parameter named after a prototype member', () => {
    for (const name of NAMES) {
      expect(() => assertValidAction({ type: 'add_tag', params: { [name]: 1 } } as never)).toThrow(
        `no parameter ${name}`,
      )
    }
  })

  it('refuses a data-source argument named after a prototype member', () => {
    for (const name of NAMES) {
      expect(checkSourceCall('streak.current', { [name]: 1 })).toBe(
        `streak.current has no argument "${name}"`,
      )
    }
  })

  it('counts a catalog key named after a prototype member as missing', () => {
    const report = coverageReport('en', { constructor: 'hi' }, {})
    expect(report.missing).toContain('constructor')
  })

  it('leaves the link index alone for a source that is not in it', () => {
    const index = { bySource: {} } as unknown as Parameters<typeof indexRemoveSource>[0]
    for (const name of NAMES) expect(indexRemoveSource(index, name)).toBe(index)
  })

  it('keeps an own canvas key named after a prototype member', () => {
    const canvas = {
      nodes: [{ id: 'n1', type: 'text', x: 0, y: 0, width: 1, height: 1, constructor: 'kept' }],
      edges: [],
    } as unknown as Parameters<typeof serializeJsonCanvas>[0]
    expect(serializeJsonCanvas(canvas)).toContain('"constructor": "kept"')
  })
})
