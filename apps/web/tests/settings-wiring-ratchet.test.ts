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

type Carriers = { tokens: string[]; arrays: string[] }

function arrayLiteralAt(text: string, openBracket: number): string {
  let depth = 0
  for (let i = openBracket; i < text.length; i += 1) {
    if (text[i] === '[') depth += 1
    else if (text[i] === ']') {
      depth -= 1
      if (depth === 0) return text.slice(openBracket, i + 1)
    }
  }
  return text.slice(openBracket)
}

/**
 * The names a setting travels under. A registry id is rarely spelled out where
 * its control lives, and this test used to look only for the quoted literal:
 *
 *   - an exported constant, `export const CALM_SCREENS_ID = 'cognitive.calm-screens'`,
 *     imported by the component that renders it;
 *   - an array of defs, `COGNITIVE_PREFERENCE_DEFS: readonly SettingDef[] = [{ id:
 *     CALM_SCREENS_ID, ... }]`, mapped by a section that renders one row per def and
 *     writes through the row's own `id` prop.
 *
 * Both were invisible, and because rendered, written and read all hang off the same
 * `mentions` set, one miss reported as three: the four cognitive settings were
 * reported as "no component renders it; nothing writes it; nothing reads it" while a
 * mounted settings section rendered and wrote all four.
 */
/**
 * `NAME` -> the literal it is assigned, for every `const NAME = 'value'` in the tree.
 * Built once: the alternative is a regex per setting per file, which is minutes of
 * work for 300 settings.
 */
const constValues = new Map<string, string>()
const constAssignment = /(?:const|let|var)\s+([A-Za-z0-9_$]+)\s*(?::[^=]+)?=\s*['"]([^'"]+)['"]/g
for (const { text } of sources) {
  for (const match of text.matchAll(constAssignment)) {
    if (!constValues.has(match[1])) constValues.set(match[1], match[2])
  }
}

/** Arrays of SettingDef and the ids each one carries, resolved through the constants. */
const defArrays: { name: string; ids: string[] }[] = []
const defArrayDeclaration =
  /(?:const|let|var)\s+([A-Za-z0-9_$]+)\s*:\s*(?:readonly\s+)?SettingDef\[\]\s*=\s*\[/g
const idEntry = /id:\s*([A-Za-z0-9_$]+|'[^']+'|"[^"]+")/g
for (const { text } of sources) {
  for (const match of text.matchAll(defArrayDeclaration)) {
    const literal = arrayLiteralAt(text, (match.index as number) + match[0].length - 1)
    const ids = new Set<string>()
    for (const entry of literal.matchAll(idEntry)) {
      const raw = entry[1]
      if (raw.startsWith("'") || raw.startsWith('"')) ids.add(raw.slice(1, -1))
      else {
        const value = constValues.get(raw)
        if (value) ids.add(value)
      }
    }
    defArrays.push({ name: match[1], ids: [...ids] })
  }
}

function carriersFor(id: string): Carriers {
  const tokens = [`'${id}'`, `"${id}"`]
  const arrays: string[] = []
  for (const [name, value] of constValues) if (value === id) tokens.push(name)
  for (const array of defArrays) {
    if (array.ids.includes(id)) {
      arrays.push(array.name)
      tokens.push(array.name)
    }
  }
  return { tokens, arrays }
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

/** The names `carriersFor` resolved for this id, without the quoted literals. */
const aliasesFor = (id: string): string[] =>
  carriersFor(id).tokens.filter((token) => !token.startsWith("'") && !token.startsWith('"'))

/** Every source that names this setting, by its literal id, the constant bound to it, or its def array. */
const mentionsOf = (id: string) => {
  const { tokens } = carriersFor(id)
  return sources.filter(({ text }) => tokens.some((token) => text.includes(token)))
}

function wiringFor(id: string): Wiring {
  const { tokens } = carriersFor(id)
  const mentions = mentionsOf(id)
  const bootMention = BOOT.some((rel) => {
    const abs = join(REPO, rel)
    return sources.some(({ file, text }) => file === abs && tokens.some((t) => text.includes(t)))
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
    // A reader may name its type argument (`readStoredSetting<string>('id')`), which is the idiomatic
    // form, so the pattern has to accept the generic as well as the bare call. Missing it reported
    // three settings as unread that the app reads every time it renders.
    read: mentions.some(
      ({ text }) =>
        text.includes('useStoredSetting<') ||
        text.includes('readStoredSetting(') ||
        text.includes('readStoredSetting<'),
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
