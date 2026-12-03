/**
 * The relations route is reachable at the URL the grid calls, not only from a test import.
 *
 * The api test drives the handler module directly, which is the one shape that cannot notice a
 * missing `app/api` re-export: in the app every call to `/api/databases/:id/relations` would 404
 * while the handler tests stayed green. This file imports through the app path, so the file Next
 * actually resolves is the thing under test.
 */
import { expect, it } from 'vitest'

import * as reachable from '../app/api/databases/[id]/relations/route'
import * as handler from '../src/server/handlers/databases/[id]/relations/route'

it('is exported from the app route the client calls, with every method the handler has', () => {
  expect(typeof reachable.GET).toBe('function')
  expect(typeof reachable.POST).toBe('function')
  expect(typeof reachable.PUT).toBe('function')
  // A re-export, not a copy: a copy would drift away from the handler it duplicates.
  expect(reachable.GET).toBe(handler.GET)
  expect(reachable.POST).toBe(handler.POST)
  expect(reachable.PUT).toBe(handler.PUT)
})
