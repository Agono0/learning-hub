import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  isPureReExport,
  mayHoldHandlerLogic,
  PUBLIC_ROUTE_EXPORTS,
} from '../src/platform-server-routes'

const routesSource = readFileSync(
  new URL('../../../apps/server/src/routes.ts', import.meta.url),
  'utf8',
)

describe('PLAT-1025 routes composition root', () => {
  it('acceptance 1: the shipped routes.ts is re-exports only', () => {
    expect(isPureReExport(routesSource)).toBe(true)
  })

  it('acceptance 3: handler logic in the file is detectable', () => {
    expect(isPureReExport('export function dispatch() { return 1 }')).toBe(false)
    expect(isPureReExport('export const routes = [{ path: "/x" }]')).toBe(true)
    expect(mayHoldHandlerLogic()).toBe(false)
  })

  it('rule 2: the public surface is stable', () => {
    for (const name of PUBLIC_ROUTE_EXPORTS) expect(routesSource).toContain(name)
    expect(routesSource).toContain("from './routes/index'")
  })
})
