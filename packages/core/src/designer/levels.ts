/**
 * Progressive disclosure of advanced controls (DSG-703).
 *
 * Three levels: basic shows add, move, resize, settings and save; standard adds alignment,
 * distribute and tidy up; advanced adds per breakpoint positions and config inspection. The level is
 * remembered per device and never changes the layout. A blocking accessibility fix is always
 * reachable, whatever the level.
 */

export const DESIGNER_LEVELS = ['basic', 'standard', 'advanced'] as const
export type DesignerLevel = (typeof DESIGNER_LEVELS)[number]

export const LEVEL_CONTROLS: Record<DesignerLevel, readonly string[]> = {
  basic: ['add-widget', 'move-widget', 'resize-widget', 'widget-settings', 'save'],
  standard: [
    'add-widget',
    'move-widget',
    'resize-widget',
    'widget-settings',
    'save',
    'align',
    'distribute',
    'tidy-up',
  ],
  advanced: [
    'add-widget',
    'move-widget',
    'resize-widget',
    'widget-settings',
    'save',
    'align',
    'distribute',
    'tidy-up',
    'breakpoint-positions',
    'config-inspect',
  ],
}

/** Controls that must stay reachable even at basic, because they fix a blocking issue (rule 4). */
export const ALWAYS_REACHABLE = ['a11y-fix', 'save'] as const

export function isDesignerLevel(value: unknown): value is DesignerLevel {
  return typeof value === 'string' && (DESIGNER_LEVELS as readonly string[]).includes(value)
}

/** Which controls a level shows. */
export function controlsFor(level: DesignerLevel): readonly string[] {
  return LEVEL_CONTROLS[level]
}

export function showsControl(level: DesignerLevel, control: string): boolean {
  if ((ALWAYS_REACHABLE as readonly string[]).includes(control)) return true
  return LEVEL_CONTROLS[level].includes(control)
}

/** Using an action above the current level once offers to raise it (rule 3). */
export function levelForControl(control: string): DesignerLevel | null {
  for (const level of DESIGNER_LEVELS) {
    if (LEVEL_CONTROLS[level].includes(control)) return level
  }
  return null
}

export interface LevelOffer {
  offer: boolean
  from: DesignerLevel
  to: DesignerLevel
}

export function raiseOffer(current: DesignerLevel, control: string): LevelOffer {
  const needed = levelForControl(control)
  if (!needed) return { offer: false, from: current, to: current }
  const order = DESIGNER_LEVELS.indexOf(current)
  const target = DESIGNER_LEVELS.indexOf(needed)
  return target > order
    ? { offer: true, from: current, to: needed }
    : { offer: false, from: current, to: current }
}

/** Raising or lowering the level never edits the layout (rule 5). */
export function levelChangeKeepsLayout<T>(layout: T, next: DesignerLevel): T {
  void next
  return layout
}

/** A viewer sees the owner's level for display only; their own level applies to their own layouts (rule 7). */
export function displayLevel(input: {
  sharedWithMe: boolean
  ownerLevel: DesignerLevel
  ownLevel: DesignerLevel
}): DesignerLevel {
  return input.sharedWithMe ? input.ownerLevel : input.ownLevel
}
