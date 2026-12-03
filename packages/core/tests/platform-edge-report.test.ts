/**
 * The platform edge report (T5): what the screen states about a device, and that each statement is
 * the verdict of the rule module that owns it rather than a second copy of the rule.
 */
import { describe, expect, it } from 'vitest'
import {
  buildEdgeReport,
  detectFormFactor,
  detectOs,
  deviceFacts,
  inputModality,
} from '../src/platform-edge-report'

const phone = deviceFacts({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', viewportWidth: 390 })
const desktop = deviceFacts({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', viewportWidth: 1440 })

function row(report: ReturnType<typeof buildEdgeReport>, key: string) {
  for (const section of report.sections) {
    const found = section.rows.find((r) => r.key === key)
    if (found) return found
  }
  return null
}

describe('device facts', () => {
  it('names the OS family a user agent belongs to', () => {
    expect(detectOs('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe('windows')
    expect(detectOs('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)')).toBe('macos')
    expect(detectOs('Mozilla/5.0 (X11; Linux x86_64)')).toBe('linux')
    expect(detectOs('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)')).toBe('ios')
    expect(detectOs('Mozilla/5.0 (Linux; Android 15; Pixel 9)')).toBe('android')
    expect(detectOs('Mozilla/5.0 (X11; CrOS x86_64 16093)')).toBe('chromeos')
    expect(detectOs('curl/8.4.0')).toBe('unknown')
  })

  it('reads the form factor from the viewport, keeping phone user agents on phones', () => {
    expect(detectFormFactor(390, 'ios')).toBe('phone')
    expect(detectFormFactor(390, 'windows')).toBe('desktop')
    expect(detectFormFactor(820, 'android')).toBe('tablet')
    expect(detectFormFactor(1280, 'macos')).toBe('large-screen')
    expect(detectFormFactor(0, 'linux')).toBe('desktop')
  })

  it('calls a coarse pointer touch, and a keyboard without a pointer keyboard input', () => {
    expect(inputModality({ pointer: 'coarse', keyboard: false })).toBe('touch')
    expect(inputModality({ pointer: 'none', keyboard: true })).toBe('keyboard')
    expect(inputModality({ pointer: 'fine', keyboard: true })).toBe('pointer')
  })
})

describe('the report', () => {
  it('carries a row for every rule it claims to report, in twelve sections', () => {
    const report = buildEdgeReport(desktop)
    expect(report.sections).toHaveLength(12)
    expect(report.rowCount).toBe(report.sections.reduce((n, s) => n + s.rows.length, 0))
    expect(report.rowCount).toBeGreaterThan(90)
  })

  it('states the Windows install scope only on Windows', () => {
    expect(row(buildEdgeReport(desktop), 'edge.os.installScope')?.value).toBe('per-user')
    expect(row(buildEdgeReport(phone), 'edge.os.installScope')).toBeNull()
    expect(row(buildEdgeReport(phone), 'edge.os.iosGate')?.value).toBe('safari-rules')
  })

  it('mirrors the swipe edges when the surface is right to left', () => {
    const ltr = buildEdgeReport(deviceFacts({ ...phone, rtl: false }))
    const rtl = buildEdgeReport(deviceFacts({ ...phone, rtl: true }))
    expect(row(ltr, 'edge.input.leadingEdge')?.value).toBe('leading')
    expect(row(rtl, 'edge.input.leadingEdge')?.value).toBe('trailing')
    expect(rtl.direction).toBe('rtl')
  })

  it('reads tab order right to left on an RTL surface', () => {
    const ltr = buildEdgeReport(deviceFacts({ ...desktop, rtl: false }))
    const rtl = buildEdgeReport(deviceFacts({ ...desktop, rtl: true }))
    expect(row(ltr, 'edge.a11y.focusOrder')?.value).toBe('summary > actions > detail')
    expect(row(rtl, 'edge.a11y.focusOrder')?.value).toBe('actions > summary > detail')
  })

  it('reports a crash loop only once the window is full, and what happens then', () => {
    const calm = buildEdgeReport(deviceFacts({ ...desktop, crashesInWindow: 1 }))
    const looping = buildEdgeReport(deviceFacts({ ...desktop, crashesInWindow: 3 }))
    expect(row(calm, 'edge.failure.loopDetected')?.value).toBe('false')
    expect(row(looping, 'edge.failure.loopDetected')?.value).toBe('true')
    expect(row(calm, 'edge.failure.nativeAction')?.value).toBe('relaunch-once')
    expect(row(looping, 'edge.failure.nativeAction')?.value).toBe('stay-closed-show-report')
  })

  it('cleans an export name and names the platform picker', () => {
    const report = buildEdgeReport(desktop)
    expect(row(report, 'edge.files.sanitized')?.value).not.toMatch(/[/:?]/)
    expect(row(report, 'edge.files.collision')?.value).toBe('true')
  })

  it('marks developer-edge rows as internal so a reader without the build does not see them', () => {
    const report = buildEdgeReport(desktop)
    const dev = report.sections.find((s) => s.id === 'dev')
    expect(dev?.rows.length).toBeGreaterThan(0)
    expect(dev?.rows.every((r) => r.internal === true)).toBe(true)
    const others = report.sections.filter((s) => s.id !== 'dev')
    expect(others.every((s) => s.rows.every((r) => r.internal !== true))).toBe(true)
  })

  it('answers the vault question from the device it is on, not from a default', () => {
    const fresh = buildEdgeReport(deviceFacts({ ...desktop, joinedDevice: false }))
    const joined = buildEdgeReport(deviceFacts({ ...desktop, joinedDevice: true }))
    expect(row(fresh, 'edge.device.joined')?.value).toBe('false')
    expect(row(joined, 'edge.device.joined')?.value).toBe('true')
  })
})
