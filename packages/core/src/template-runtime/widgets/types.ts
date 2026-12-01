/**
 * Widget registry types (VTB-300). A widget kind declares its props as data, so the inspector,
 * the validator and the renderer all read one declaration and no code ships inside a template.
 */
export type PropDef =
  | { type: 'text'; max: number; multiline?: boolean; default: string }
  | { type: 'number'; min: number; max: number; step?: number; default: number }
  | { type: 'choice'; options: readonly string[]; default: string }
  | { type: 'boolean'; default: boolean }

export type WidgetGroup = 'layout' | 'content' | 'study' | 'progress' | 'input'

export interface WidgetProp {
  /** i18n key for the control label. */
  labelKey: string
  def: PropDef
}

export interface WidgetEntry {
  kind: string
  group: WidgetGroup
  /** i18n key for the palette and navigator name. */
  labelKey: string
  acceptsChildren: boolean
  props: Readonly<Record<string, WidgetProp>>
  /** Study widgets read learner data and show an empty state when there is none (VTB-310 rule 7). */
  learnerData?: boolean
  /** The learner types or taps a value here; it is learner owned state (VTB-310 rule 5, VTB-510). */
  learnerInput?: boolean
  /** i18n key for a plain-words description (VTB-300 rule 1, used by the starter chooser). */
  descKey?: string
  /** True when the widget writes study activity, so a page that has none is notes-only (VTB-260 rule 4). */
  recordsActivity?: boolean
}
