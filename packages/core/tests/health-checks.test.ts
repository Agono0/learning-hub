/**
 * Health checks (spec 22/25 REL-2608, REL-2610, REL-2611, REL-2612).
 */
import { describe, expect, it } from 'vitest'
import {
  DEV_VERSION,
  HEALTH_FORBIDDEN_KEYS,
  findHealthLeaks,
  livenessPayload,
  readinessHttpStatus,
  readinessMessageKey,
  resolveBuildInfo,
  runReadiness,
  type BuildInfo,
  type ReadinessCheck,
} from '../src/health'

const info: BuildInfo = { version: '1.4.2', build: 412, channel: 'prod' }

describe('the version follows the build (REL-2608)', () => {
  it('reads the version, build and channel the build injected', () => {
    expect(
      resolveBuildInfo({ APP_VERSION: '1.4.2', APP_BUILD: '412', APP_CHANNEL: 'beta' }),
    ).toEqual({
      version: '1.4.2',
      build: 412,
      channel: 'beta',
    })
  })

  it('reports a dev build when nothing was injected instead of guessing', () => {
    expect(resolveBuildInfo({}).version).toBe(DEV_VERSION)
    expect(resolveBuildInfo({ APP_BUILD: 'not-a-number' }).build).toBe(0)
    expect(resolveBuildInfo({ APP_CHANNEL: '  ' }).channel).toBe('dev')
  })
})

describe('liveness (REL-2610)', () => {
  it('says only that the process is alive', () => {
    expect(livenessPayload(info, 91.4)).toEqual({
      status: 'ok',
      version: '1.4.2',
      build: 412,
      channel: 'prod',
      uptimeSeconds: 91,
    })
  })

  it('carries no path, environment key or credential', () => {
    expect(findHealthLeaks(livenessPayload(info, 1))).toEqual([])
  })
})

describe('readiness is a different question (REL-2610)', () => {
  const ok = (name: string, required = true): ReadinessCheck => ({
    name,
    required,
    run: () => true,
  })

  it('is ready when every check passes', async () => {
    const payload = await runReadiness([ok('database'), ok('storage')], info)
    expect(payload.status).toBe('ready')
    expect(payload.checks.map((c) => c.name)).toEqual(['database', 'storage'])
    expect(readinessHttpStatus(payload.status)).toBe(200)
  })

  it('is not ready when a required check fails', async () => {
    const payload = await runReadiness(
      [ok('database'), { name: 'storage', required: true, run: () => false }],
      info,
    )
    expect(payload.status).toBe('not-ready')
    expect(readinessHttpStatus(payload.status)).toBe(503)
  })

  it('is degraded when only an optional check fails', async () => {
    const payload = await runReadiness(
      [ok('database'), { name: 'search', required: false, run: () => false }],
      info,
    )
    expect(payload.status).toBe('degraded')
    expect(readinessHttpStatus(payload.status)).toBe(200)
  })

  it('treats a throwing check as a failure and keeps going', async () => {
    const payload = await runReadiness(
      [
        {
          name: 'database',
          required: true,
          run: () => {
            throw new Error('disk gone')
          },
        },
        ok('storage'),
      ],
      info,
    )
    expect(payload.checks[0]).toMatchObject({ name: 'database', ok: false, failure: 'threw' })
    expect(payload.checks[1]?.ok).toBe(true)
    expect(payload.status).toBe('not-ready')
  })

  it('fails a check that runs past its budget instead of hanging the probe', async () => {
    const payload = await runReadiness(
      [
        {
          name: 'slow',
          required: true,
          timeoutMs: 5,
          run: () => new Promise<boolean>((resolve) => setTimeout(() => resolve(true), 100)),
        },
      ],
      info,
    )
    expect(payload.checks[0]).toMatchObject({ ok: false, failure: 'timeout' })
    expect(payload.status).toBe('not-ready')
  })

  it('is ready with no checks, and says nothing it cannot check', async () => {
    const payload = await runReadiness([], info)
    expect(payload.status).toBe('ready')
    expect(payload.checks).toEqual([])
  })

  it('has a message key per state for the UI', () => {
    expect(readinessMessageKey('ready')).toBe('health.ready')
    expect(readinessMessageKey('not-ready')).toBe('health.not-ready')
  })
})

describe('what health must never expose (REL-2612)', () => {
  it('finds a path, an environment key or a connection string anywhere in the payload', () => {
    const leaks = findHealthLeaks({
      status: 'ready',
      dbPath: '/home/ada/learning-hub.db',
      nested: { environment: 'prod', token: 'x' },
      checks: [{ name: 'database', ok: true }],
    })
    expect(leaks).toContain('$.dbPath')
    expect(leaks).toContain('$.nested.environment')
    expect(leaks).toContain('$.nested.token')
  })

  it('allows a check to be named after what it checks', () => {
    expect(findHealthLeaks({ checks: [{ name: 'database', ok: true }] })).toEqual([])
    expect(HEALTH_FORBIDDEN_KEYS).toContain('dbpath')
  })
})
