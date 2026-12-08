import { describe, expect, it } from 'vitest'
import {
  describeTelemetry,
  parseDsn,
  parseTelemetryConfig,
  telemetryEnabled,
} from '../src/telemetry/config'

describe('parseDsn', () => {
  it('splits a DSN into the store endpoint and its parts', () => {
    const dsn = parseDsn('https://abc123@glitch.example.com/42')
    expect(dsn).toEqual({
      storeUrl: 'https://glitch.example.com/api/42/store/',
      publicKey: 'abc123',
      projectId: '42',
    })
  })

  it('keeps a path prefix in front of /api', () => {
    const dsn = parseDsn('https://key@example.com/sentry/7')
    expect(dsn?.storeUrl).toBe('https://example.com/sentry/api/7/store/')
  })

  it('refuses anything that is not a DSN', () => {
    expect(parseDsn(undefined)).toBeNull()
    expect(parseDsn('')).toBeNull()
    expect(parseDsn('not a url')).toBeNull()
    expect(parseDsn('https://example.com/42')).toBeNull()
    expect(parseDsn('https://key@example.com/')).toBeNull()
    expect(parseDsn('ftp://key@example.com/1')).toBeNull()
    expect(parseDsn('https://key@example.com/not-a-project')).toBeNull()
  })
})

describe('parseTelemetryConfig', () => {
  const WEBSITE = '94db1cb1-74f4-4a40-ad6c-962362670409'

  it('is inert and silent with no variables at all', () => {
    const config = parseTelemetryConfig({}, '0.1.0')
    expect(config.off).toBe(false)
    expect(config.glitchTip).toBeNull()
    expect(config.umami).toBeNull()
    expect(config.problems).toEqual([])
    expect(telemetryEnabled(config)).toBe(false)
  })

  it('reads the GlitchTip half and defaults what is missing', () => {
    const config = parseTelemetryConfig(
      { GLITCHTIP_DSN: 'https://k@h.example.com/3', GLITCHTIP_TRACES_SAMPLE_RATE: '0.01' },
      '0.1.0',
    )
    expect(config.glitchTip?.environment).toBe('production')
    expect(config.glitchTip?.release).toBe('0.1.0')
    expect(config.glitchTip?.tracesSampleRate).toBe(0.01)
  })

  it('clamps the sample rate and treats nonsense as zero', () => {
    const high = parseTelemetryConfig({
      GLITCHTIP_DSN: 'https://k@h.example.com/3',
      GLITCHTIP_TRACES_SAMPLE_RATE: '9',
    })
    expect(high.glitchTip?.tracesSampleRate).toBe(1)
    const junk = parseTelemetryConfig({
      GLITCHTIP_DSN: 'https://k@h.example.com/3',
      GLITCHTIP_TRACES_SAMPLE_RATE: 'half',
    })
    expect(junk.glitchTip?.tracesSampleRate).toBe(0)
  })

  it('reads the Umami half only when both parts are usable', () => {
    const good = parseTelemetryConfig({
      UMAMI_HOST: 'https://stats.example.com/',
      UMAMI_WEBSITE_ID: WEBSITE,
    })
    expect(good.umami).toEqual({ host: 'https://stats.example.com', websiteId: WEBSITE })

    const badHost = parseTelemetryConfig({ UMAMI_HOST: 'stats', UMAMI_WEBSITE_ID: WEBSITE })
    expect(badHost.umami).toBeNull()
    expect(badHost.problems[0]).toContain('UMAMI_HOST')

    const badId = parseTelemetryConfig({
      UMAMI_HOST: 'https://stats.example.com',
      UMAMI_WEBSITE_ID: 'x',
    })
    expect(badId.umami).toBeNull()
    expect(badId.problems[0]).toContain('UMAMI_WEBSITE_ID')
  })

  it('a malformed DSN is a problem line, not a crash and not a send', () => {
    const config = parseTelemetryConfig({ GLITCHTIP_DSN: 'https://nope' })
    expect(config.glitchTip).toBeNull()
    expect(config.problems).toHaveLength(1)
  })

  it('TELEMETRY_OFF wins over a full configuration', () => {
    const config = parseTelemetryConfig({
      TELEMETRY_OFF: '1',
      GLITCHTIP_DSN: 'https://k@h.example.com/3',
      UMAMI_HOST: 'https://stats.example.com',
      UMAMI_WEBSITE_ID: WEBSITE,
    })
    expect(telemetryEnabled(config)).toBe(false)
    expect(describeTelemetry(config)).toBe('telemetry: off (TELEMETRY_OFF)')
  })

  it('describes what is on without printing a value', () => {
    const line = describeTelemetry(
      parseTelemetryConfig({ GLITCHTIP_DSN: 'https://secretkey@h.example.com/3' }),
    )
    expect(line).toBe('telemetry: errors on (production), analytics off')
    expect(line).not.toContain('secretkey')
  })
})
