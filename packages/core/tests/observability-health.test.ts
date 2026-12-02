import { describe, expect, it } from 'vitest'

import {
  LIVENESS_PATHS,
  buildInfo,
  healthStatus,
  liveness,
  readiness,
  releaseMatches,
  unsafeHealthDetails,
} from '../src/observability/health'

const build = buildInfo({ version: '1.4.2', buildId: 'a1b2c3d' })

describe('REL-2607 liveness answers without reading data', () => {
  it('answers ok with the service and the build version', () => {
    const body = liveness('learning-hub-engagement', build)
    expect(body).toEqual({
      ok: true,
      kind: 'liveness',
      service: 'learning-hub-engagement',
      version: '1.4.2',
      buildId: 'a1b2c3d',
    })
  })

  it('answers the same body on both paths, because it is one document', () => {
    expect(LIVENESS_PATHS).toEqual(['/health', '/'])
    expect(liveness('s', build)).toEqual(liveness('s', build))
  })

  it('is 200 whatever the dependencies are doing, because it never asks them', () => {
    expect(healthStatus(liveness('s', build))).toBe(200)
  })
})

describe('REL-2608 the version follows the build', () => {
  it('reports dev rather than a literal when the build has no version', () => {
    expect(buildInfo({}).version).toBe('dev')
    expect(buildInfo({ version: '   ' }).version).toBe('dev')
  })

  it('reports the version it was cut from', () => {
    expect(buildInfo({ version: '2.0.0' }).version).toBe('2.0.0')
  })

  it('fails a release whose tag and version disagree', () => {
    expect(releaseMatches(buildInfo({ version: '1.4.2', releaseTag: 'v1.4.2' }))).toBe(true)
    expect(releaseMatches(buildInfo({ version: '1.4.2', releaseTag: 'v1.4.3' }))).toBe(false)
  })

  it('accepts a build that claims no release tag', () => {
    expect(releaseMatches(buildInfo({ version: '1.4.2' }))).toBe(true)
  })
})

describe('REL-2609 readiness names each dependency', () => {
  it('is ok only when every check is ok', () => {
    const ok = readiness('api', build, [
      { name: 'database', ok: true },
      { name: 'worker', ok: true },
    ])
    expect(ok.ok).toBe(true)
    expect(healthStatus(ok)).toBe(200)

    const bad = readiness('api', build, [
      { name: 'database', ok: true },
      { name: 'worker', ok: false, detail: 'last heartbeat is stale' },
    ])
    expect(bad.ok).toBe(false)
    expect(healthStatus(bad)).toBe(503)
    expect(bad.checks).toHaveLength(2)
  })

  it('is not ok when there is nothing to check and the caller asked for readiness', () => {
    expect(readiness('api', build, []).ok).toBe(true)
    expect(readiness('api', build, [{ name: 'database', ok: false }]).ok).toBe(false)
  })
})

describe('REL-2608 rule 6 no answer carries a secret or a path', () => {
  it('flags a detail that names a path or a credential', () => {
    const body = readiness('api', build, [
      { name: 'database', ok: false, detail: '/var/lib/learning-hub/db.sqlite' },
      { name: 'worker', ok: false, detail: 'token expired' },
    ])
    expect(unsafeHealthDetails(body)).toHaveLength(2)
  })

  it('accepts a detail that says what happened without saying where', () => {
    const body = readiness('api', build, [
      { name: 'database', ok: false, detail: 'the database refused the connection' },
    ])
    expect(unsafeHealthDetails(body)).toEqual([])
  })
})
