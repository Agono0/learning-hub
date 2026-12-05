/**
 * Settings wiring ratchet (the defect class found three times on one night).
 *
 * A setting can be declared in the registry, have its label and description
 * written in both languages, have a test asserting that copy exists, and still
 * never appear on any screen. That happened with `audienceNote` (field, copy,
 * test, no renderer), with the reload flag (a flag whose reader was gone) and
 * with the quiet-hours switch (rules, no control). Each was found by hand,
 * hours apart, by accident.
 *
 * This test walks every registry entry and asks three questions of the source:
 *
 *   rendered - does a component mention this id (or is it read at boot)?
 *   written  - does a component that mentions it write it?
 *   read     - does production code mention it next to a settings read?
 *
 * Anything that fails a question is a finding. Findings live in
 * `scripts/settings-wiring-baseline.json` with a reason, and the baseline can
 * only shrink: a new finding fails, and an entry that stops being a finding
 * fails too, so a fixed setting has to be removed from the file rather than
 * quietly staying excused.
 *
 * What this cannot see, and the baseline reasons must not pretend otherwise: it
 * reads source text, not behaviour. A control that writes the right id into a
 * component nobody mounts passes here. It catches the "nothing renders it" and
 * "nothing writes it" shapes, which is what shipped three times.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { SETTINGS_REGISTRY } from '@learning-hub/core/settings/registry'

const here = dirname(fileURLToPath(import.meta.url))
const WEB = pathResolve(here, '..')
const REPO = pathResolve(WEB, '../..')

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === '.next' || entry === 'dist') continue
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) walk(path, out)
    else if (/\.(ts|tsx)$/.test(entry)) out.push(path)
  }
  return out
}

/** App and core source, minus tests: a test that mentions an id is not a control. */
const sources = [
  ...walk(WEB).filter((f) => !f.includes(`${join(WEB, 'tests')}`)),
  ...walk(join(REPO, 'packages/core/src')),
].map((file) => ({ file, text: readFileSync(file, 'utf8') }))

/** Files that run before paint: a setting read there is read at boot (SET-006). */
const BOOT = ['apps/web/src/lib/locale-init.ts', 'apps/web/src/lib/landing-init.ts']

type Wiring = { rendered: boolean; written: boolean; read: boolean }

const escapeRe = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * The names a file binds this id to (`export const CALM_SCREENS_ID = 'cognitive.calm-screens'`).
 *
 * A consumer that reads the setting imports the constant and never repeats the string, so a scan
 * for the literal id alone sees the declaration and misses every reader: the four `cognitive.*`
 * settings were reported as unrendered and unread while `ui/Toast.tsx`, `TagPane.tsx` and
 * `cognitive/FlowFrame.tsx` all read them by constant. The alias is still exact - it is only the
 * identifier bound to this one id - so a setting nothing reads stays a finding.
 */
function aliasesFor(id: string): string[] {
  const pattern = new RegExp(
    `\\b([A-Za-z_$][\\w$]*)\\s*(?::\\s*string\\s*)?=\\s*['"\`]${escapeRe(id)}['"\`]`,
    'g',
  )
  const names = new Set<string>()
  for (const { text } of sources) for (const match of text.matchAll(pattern)) names.add(match[1])
  return [...names]
}

/** Every source that names this setting, by its literal id or by the constant bound to it. */
function mentionsOf(id: string) {
  const literals = [`'${id}'`, `"${id}"`]
  const aliases = aliasesFor(id)
  const aliasWord = aliases.length
    ? new RegExp(`\\b(?:${aliases.map(escapeRe).join('|')})\\b`)
    : null
  return sources.filter(
    ({ text }) =>
      literals.some((q) => text.includes(q)) || (aliasWord ? aliasWord.test(text) : false),
  )
}

/**
 * A row that is handed an id, looks that entry up in the registry and writes the same id back
 * (`components/settings/RegistryRow.tsx`: `SETTINGS_REGISTRY.get(id)` then
 * `writeStoredSetting(id, next)`). It is a writer for every entry a section page hands it, which is
 * how the `cognitive.*` settings are written: `app/settings/accessibility/page.tsx:62` maps a
 * registry-derived section into `<RegistryRow id={def.id} />`.
 *
 * Deliberately narrow: the lookup and the write must both use the handed-in `id`. A file that
 * merely contains `writeStoredSetting(` writes some other setting, and counting it would answer
 * "written" for every entry in the registry and retire the question this ratchet exists to ask.
 */
const GENERIC_WRITERS = sources.filter(
  ({ file, text }) =>
    file.endsWith('.tsx') &&
    /SETTINGS_REGISTRY\.get\(id\)/.test(text) &&
    /writeStoredSetting\(id,/.test(text),
)

function wiringFor(id: string): Wiring {
  const quoted = [`'${id}'`, `"${id}"`]
  const mentions = mentionsOf(id)
  const bootMention = BOOT.some((rel) => {
    const abs = join(REPO, rel)
    return sources.some(({ file, text }) => file === abs && quoted.some((q) => text.includes(q)))
  })
  return {
    rendered: bootMention || mentions.some(({ file }) => file.endsWith('.tsx')),
    written:
      GENERIC_WRITERS.length > 0 ||
      mentions.some(
        ({ file, text }) =>
          text.includes(`writeStoredSetting('${id}'`) ||
          (file.endsWith('.tsx') && text.includes('writeStoredSetting(')),
      ),
    read: mentions.some(
      ({ text }) => text.includes('useStoredSetting<') || text.includes('readStoredSetting('),
    ),
  }
}

const findings: Record<string, Wiring> = {}
for (const def of SETTINGS_REGISTRY.values()) {
  // A server-backed entry declares a setting whose control is hand-written on
  // the page and whose value is a server column. There is no registry renderer
  // or writer to find, so demanding one would be a false finding.
  if (def.serverBacked) continue
  const wiring = wiringFor(def.id)
  if (!wiring.rendered || !wiring.written || !wiring.read) findings[def.id] = wiring
}

const baseline: Record<string, string> = JSON.parse(
  readFileSync(join(REPO, 'scripts/settings-wiring-baseline.json'), 'utf8'),
)

function describeFinding(w: Wiring): string {
  const missing = [
    w.rendered ? null : 'no component renders it',
    w.written ? null : 'nothing writes it',
    w.read ? null : 'nothing reads it',
  ].filter(Boolean)
  return missing.join('; ')
}

describe('settings wiring', () => {
  it('has no finding that is not already in the baseline', () => {
    const unexcused = Object.keys(findings)
      .filter((id) => !(id in baseline))
      .map((id) => `${id}: ${describeFinding(findings[id])}`)
    expect(unexcused).toEqual([])
  })

  it('resolves the constant an id is bound to, and names the files that use it', () => {
    expect(aliasesFor('cognitive.calm-screens')).toContain('CALM_SCREENS_ID')
    expect(mentionsOf('cognitive.calm-screens').map(({ file }) => file.split('/').pop())).toEqual(
      expect.arrayContaining(['Toast.tsx']),
    )
  })

  it('still reports an entry nothing wires, generic row in the tree or not', () => {
    // The probe: an id no file binds, renders, reads or writes. The generic row must not launder
    // it - `written` may be answered by that row, `rendered` and `read` cannot be.
    const probe = wiringFor('probe.nothing-wires-this')
    expect(probe.rendered).toBe(false)
    expect(probe.read).toBe(false)
    expect(describeFinding(probe)).toContain('no component renders it')
    expect(describeFinding(probe)).toContain('nothing reads it')
  })

  it('keeps no baseline entry that is no longer a finding', () => {
    // Shrink-only: a fixed setting must leave the file, or the file becomes a
    // place where old defects are remembered as acceptable.
    const stale = Object.keys(baseline).filter((id) => !(id in findings))
    expect(stale).toEqual([])
  })

  it('mounts every settings control component somewhere', () => {
    // The blind spot this closes: a control that writes the right id but is
    // imported by nothing passes every check above. Static import reachability
    // is not proof it renders, but it is the difference between "wired" and
    // "wired into a file nobody imports".
    const controls = readdirSync(join(WEB, 'src/components/settings'))
      .filter((f) => f.endsWith('.tsx'))
      .map((f) => ({ name: f.replace('.tsx', '') }))
    const importers = sources.filter(
      ({ file }) => !file.includes(join(WEB, 'src/components/settings')),
    )
    const unmounted = controls
      .filter(
        ({ name }) =>
          !importers.some(({ text }) => new RegExp(`from ['"][^'"]*${name}['"]`).test(text)),
      )
      .map(({ name }) => name)
    const excused: Record<string, string> = JSON.parse(
      readFileSync(join(REPO, 'scripts/settings-mount-baseline.json'), 'utf8'),
    )
    expect(unmounted.filter((name) => !(name in excused))).toEqual([])
    expect(Object.keys(excused).filter((name) => !unmounted.includes(name))).toEqual([])
  })

  it('imports every settings section from the settings page', () => {
    // A section component that nothing imports is a whole screen of controls a
    // learner cannot reach, which is one step worse than a single unmounted
    // control. Reachable means imported by the page, directly or through
    // another section that is itself reachable: CalendarSection renders the
    // pause and feed panels, and those are just as reachable as it is.
    const sectionsDir = join(WEB, 'app/settings/sections')
    const sections = readdirSync(sectionsDir).filter((f) => f.endsWith('.tsx'))
    const names = new Set(sections.map((f) => f.replace('.tsx', '')))
    const reachable = new Set<string>()
    const queue = [readFileSync(join(WEB, 'app/settings/page.tsx'), 'utf8')]
    while (queue.length > 0) {
      const source = queue.shift() as string
      for (const name of names) {
        if (reachable.has(name)) continue
        if (new RegExp(`from ['"][^'"]*/${name}['"]`).test(source)) {
          reachable.add(name)
          queue.push(readFileSync(join(sectionsDir, `${name}.tsx`), 'utf8'))
        }
      }
    }
    const unreachable = sections
      .map((f) => f.replace('.tsx', ''))
      .filter((name) => !reachable.has(name))
    expect(unreachable).toEqual([])
  })

  it('records a reason for every excused finding', () => {
    for (const [id, reason] of Object.entries(baseline)) {
      expect(reason.trim().length, id).toBeGreaterThan(10)
    }
  })
})
