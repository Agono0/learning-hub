/**
 * Command registry: the single list of things the app can do by name.
 *
 * Definitions are pure data (id, title key, group, default hotkey, optional
 * `when` context). Handlers are attached at runtime by whichever surface owns
 * the behaviour (`CommandRegistry.register`). A command with no handler is
 * "unavailable": the palette hides it and its hotkey does nothing, so lanes
 * can land in any order without dead entries.
 */

/** Which part of the UI a command makes sense in. */
export type CommandContext = 'global' | 'note' | 'daily' | 'graph' | 'editor'

/** Palette section a command is listed under. */
export type CommandGroup = 'notes' | 'daily' | 'links' | 'view' | 'panes' | 'navigate' | 'tools'

/** Static description of a command. Titles are i18n catalog keys. */
export interface CommandDefinition {
  /** Stable dotted id, e.g. `notes.daily.open`. Never renamed once shipped. */
  id: string
  /** i18n key for the visible title. */
  titleKey: string
  /** Extra search words (already localised by the caller if needed). */
  keywords?: readonly string[]
  group: CommandGroup
  /** Default hotkey in canonical grammar, or undefined for none. */
  hotkey?: string
  /** Where the command applies. Defaults to `global`. */
  context?: CommandContext
  /** Hide from the palette (hotkey-only commands such as cursor movement). */
  hidden?: boolean
}

/** What a handler receives when it runs. */
export interface CommandInvocation {
  /** Free-form arguments, e.g. a note id when invoked from the switcher. */
  args?: Readonly<Record<string, unknown>>
  /** `palette`, `hotkey` or `switcher`, for telemetry-free behaviour tweaks. */
  source: 'palette' | 'hotkey' | 'switcher' | 'api'
}

/** A runtime handler. May be async; may report it was not applicable by returning false. */
export type CommandHandler = (
  invocation: CommandInvocation,
) => void | boolean | Promise<void | boolean>

export type RegistryListener = () => void

/** Why running a command did nothing. */
export type RunResult = 'ran' | 'unknown' | 'unavailable' | 'declined'

const ID_PATTERN = /^[a-z][a-z0-9-]*(\.[a-z][a-z0-9-]*)+$/

/** Reject malformed ids and duplicates when building a catalog. */
export function validateDefinitions(defs: readonly CommandDefinition[]): string[] {
  const problems: string[] = []
  const seen = new Set<string>()
  for (const d of defs) {
    if (!ID_PATTERN.test(d.id)) problems.push(`bad id: ${d.id}`)
    if (seen.has(d.id)) problems.push(`duplicate id: ${d.id}`)
    seen.add(d.id)
    if (!d.titleKey) problems.push(`missing titleKey: ${d.id}`)
  }
  return problems
}

export class CommandRegistry {
  private readonly defs = new Map<string, CommandDefinition>()
  private readonly handlers = new Map<string, CommandHandler>()
  private readonly listeners = new Set<RegistryListener>()
  private version = 0

  constructor(definitions: readonly CommandDefinition[] = []) {
    this.define(definitions)
  }

  /** Add definitions. Re-defining an id replaces it (hot reload friendly). */
  define(definitions: readonly CommandDefinition[]): void {
    for (const d of definitions) this.defs.set(d.id, d)
    this.bump()
  }

  /** Attach a handler. Returns an unregister function that only removes this handler. */
  register(id: string, handler: CommandHandler): () => void {
    this.handlers.set(id, handler)
    this.bump()
    return () => {
      if (this.handlers.get(id) === handler) {
        this.handlers.delete(id)
        this.bump()
      }
    }
  }

  /** Monotonic counter for useSyncExternalStore-style snapshots. */
  snapshot(): number {
    return this.version
  }

  subscribe(listener: RegistryListener): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  get(id: string): CommandDefinition | undefined {
    return this.defs.get(id)
  }

  has(id: string): boolean {
    return this.defs.has(id)
  }

  isAvailable(id: string): boolean {
    return this.defs.has(id) && this.handlers.has(id)
  }

  /** All definitions in insertion order. */
  all(): CommandDefinition[] {
    return [...this.defs.values()]
  }

  /** Definitions that currently have a handler. */
  available(): CommandDefinition[] {
    return this.all().filter((d) => this.handlers.has(d.id))
  }

  /** Run a command. Handler errors propagate to the caller. */
  async run(id: string, invocation: CommandInvocation = { source: 'api' }): Promise<RunResult> {
    if (!this.defs.has(id)) return 'unknown'
    const handler = this.handlers.get(id)
    if (!handler) return 'unavailable'
    const out = await handler(invocation)
    return out === false ? 'declined' : 'ran'
  }

  private bump(): void {
    this.version++
    for (const l of [...this.listeners]) l()
  }
}
