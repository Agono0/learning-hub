/**
 * Value model for databases (spec 03-databases, DBS-001 to DBS-003).
 *
 * One row per database entity, one property registry, one view config. View configs are data:
 * they store operator ids, property ids and option ids, never resolved values, so a saved view
 * survives renames and keeps working when the same view is opened by another viewer.
 */
export const DATABASE_LIMITS = {
  properties: 100,
  rows: 200000,
  views: 50,
  options: 1000,
  textBytes: 100000,
  filterDepth: 8,
  filterConditions: 100,
  queryLimit: 1000,
  /** Sort clauses per view (DBS-130 rule 2). */
  sorts: 8,
  /** Aggregate chips a grouped view may show per group (DBS-147 rule 5). */
  groupAggregates: 6,
  /** Relations a row may point at through one property. */
  relations: 1000,
  /** Validation rules one property may carry (DBS-466). */
  rulesPerProperty: 10,
  /** Longest accepted rule pattern; longer patterns are refused, not run (DBS-466 rule 2). */
  rulePatternChars: 200,
  /** Longest input a rule is run against; longer values are refused, not scanned. */
  ruleInputChars: 10000,
} as const
export const PROPERTY_TYPES = [
  'title',
  'text',
  'number',
  'select',
  'multi_select',
  'date',
  'checkbox',
  'created_time',
  'edited_time',
  'formula',
  'relation',
  'files',
  'rollup',
  'unique_id',
  'auto_number',
  'button',
  'url',
  'email',
] as const
export type PropertyType = (typeof PROPERTY_TYPES)[number]
/** What a button property does when a reader presses it (DBS-190 rule 1). */
export const BUTTON_ACTIONS = ['open_url', 'run_automation', 'create_row'] as const
export type ButtonAction = (typeof BUTTON_ACTIONS)[number]
export interface SelectOption {
  id: string
  label: string
  color: string
}
/** Aggregations a rollup or a column footer can apply (DBS-021, DBS-050, DBS-150 to DBS-160). */
export const ROLLUP_AGGREGATIONS = [
  'count_all',
  'count_values',
  'count_unique',
  'count_empty',
  'count_not_empty',
  'percent_empty',
  'percent_not_empty',
  'sum',
  'mean',
  'median',
  'min',
  'max',
  'earliest',
  'latest',
  'range',
  'percent_checked',
  'show_values',
] as const
export type RollupAggregation = (typeof ROLLUP_AGGREGATIONS)[number]
/** Rule kinds v1 supports, per property type (DBS-466 rule 1). */
export const VALIDATION_RULE_KINDS = [
  'min_length',
  'max_length',
  'pattern',
  'min',
  'max',
  'earliest',
  'latest',
  'domain',
] as const
export type ValidationRuleKind = (typeof VALIDATION_RULE_KINDS)[number]
export interface ValidationRule {
  kind: ValidationRuleKind
  /** Length, bound or pattern text; a date bound is an ISO day, a domain is a bare host. */
  value: string | number
  /** Author message per locale, English as the fallback (DBS-466 rule 3). */
  messages?: Record<string, string>
}
export interface PropertyConfig {
  options?: SelectOption[]
  format?: 'plain' | 'percent' | 'currency'
  decimals?: number
  currency?: string
  /** Formula text for a formula property (DBS-060). Evaluated on read, never stored per row. */
  formula?: string
  /** Target database id for a relation property (DBS-020). */
  relationId?: string
  /** A relation holds one row or many (DBS-020). */
  cardinality?: 'one' | 'many'
  /** Property read from each related row by a rollup (DBS-021). */
  targetPropertyId?: string
  /** Aggregation a rollup applies (DBS-021, DBS-150). */
  aggregation?: RollupAggregation
  /** Soft in the grid, hard in forms and the API (DBS-464). */
  required?: boolean
  /** Per-property validation rules (DBS-466). */
  rules?: ValidationRule[]
  /** Values must be distinct across the database, hard at commit (DBS-465). */
  unique?: boolean
  /** Display prefix for an id property, up to ten characters (DBS-191 rule 1). */
  prefix?: string
  /** Zero-padding width of an id property, 3 to 8 (DBS-191 rule 1). */
  digits?: number
  /** Button label (DBS-190 rule 1). Falls back to the property name when empty. */
  label?: string
  /** What pressing the button does (DBS-190 rule 1). */
  action?: ButtonAction
  /** `open_url` target; `{Name}` and `{Type:Name}` tokens interpolate from the row (rule 2). */
  urlTemplate?: string
  /** `run_automation` target (DBS-073 owns automations). */
  automationId?: string
  /** `create_row` target template (DBS-073 owns templates). */
  templateId?: string
  /** Confirmation text that gates the action when set (DBS-190 rule 3). */
  confirm?: string
}
export interface DatabaseProperty {
  id: string
  name: string
  type: PropertyType
  config: PropertyConfig
  position: string
  deletedAt: number | null
}
export interface DateValue {
  start: string
  end?: string
  hasTime: boolean
  tz?: string
}
export type CellValue = string | number | boolean | string[] | DateValue | null
export interface DatabaseRow {
  id: string
  pageId: string
  title: string
  values: Record<string, CellValue>
  position: string
  createdAt: number
  updatedAt: number
  deletedAt: number | null
  /** The form this row was submitted through, when it came in through one (DBS-298 rule 1). */
  viaForm?: string | null
}
/**
 * Filter operator ids are a storage contract: saved views and API payloads hold them, so an id
 * never changes. The first block is the namespaced registry (DBS-100 to DBS-123); the second
 * block is the legacy short ids still accepted from older saved views and canonicalized on read.
 */
export type FilterOperator =
  | 'text.is'
  | 'text.is_not'
  | 'text.contains'
  | 'text.does_not_contain'
  | 'text.starts_with'
  | 'text.ends_with'
  | 'text.is_empty'
  | 'text.is_not_empty'
  | 'contact.is'
  | 'contact.is_not'
  | 'contact.contains'
  | 'contact.does_not_contain'
  | 'contact.starts_with'
  | 'contact.ends_with'
  | 'contact.is_empty'
  | 'contact.is_not_empty'
  | 'number.eq'
  | 'number.neq'
  | 'number.lt'
  | 'number.lte'
  | 'number.gt'
  | 'number.gte'
  | 'number.between'
  | 'number.not_between'
  | 'number.is_empty'
  | 'number.is_not_empty'
  | 'select.is'
  | 'select.is_not'
  | 'select.is_any_of'
  | 'select.is_none_of'
  | 'select.is_empty'
  | 'select.is_not_empty'
  | 'multi_select.contains'
  | 'multi_select.does_not_contain'
  | 'multi_select.contains_all'
  | 'multi_select.contains_any'
  | 'multi_select.is_empty'
  | 'multi_select.is_not_empty'
  | 'date.is'
  | 'date.before'
  | 'date.after'
  | 'date.on_or_before'
  | 'date.on_or_after'
  | 'date.today'
  | 'date.within_past'
  | 'date.within_next'
  | 'date.this_week'
  | 'date.this_month'
  | 'date.this_year'
  | 'date.overlaps'
  | 'date.is_empty'
  | 'date.is_not_empty'
  | 'checkbox.is'
  | 'relation.contains'
  | 'relation.does_not_contain'
  | 'relation.count_eq'
  | 'relation.count_lt'
  | 'relation.count_gt'
  | 'relation.is_empty'
  | 'relation.is_not_empty'
  | 'files.has_any'
  | 'files.is_empty'
  | 'files.count_eq'
  | 'files.count_lt'
  | 'files.count_gt'
  | 'formula.has_error'
  | 'formula.is_empty'
  | 'formula.is_not_empty'
  | 'eq'
  | 'neq'
  | 'contains'
  | 'not_contains'
  | 'starts_with'
  | 'ends_with'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'any'
  | 'all'
  | 'empty'
  | 'not_empty'

/**
 * How a row's own date range relates to the operand window (DBS-115 rule 1). `overlaps` is the
 * default, so a clause written before the modes existed matches exactly as it did.
 */
export type DateRangeMode = 'overlaps' | 'starts_within' | 'ends_within' | 'contains'

export interface FilterCondition {
  propertyId: string
  operator: FilterOperator
  /** Single operand, or the set operand for `is_any_of` and `contains_*` (DBS-109, DBS-112). */
  value?: CellValue
  /** Lower bound of a `between` range (DBS-106). */
  min?: number
  /** Upper bound of a `between` range (DBS-106). */
  max?: number
  /** Window size in days for `date.within_past` and `date.within_next` (DBS-114). */
  days?: number
  /**
   * Last day of the operand window for `date.overlaps` (DBS-115). Omitted means the window is the
   * single day in `value`, which is why a one-day overlap clause stays a one-field clause.
   */
  value2?: CellValue
  /**
   * How a row's own range relates to the window for `date.overlaps` (DBS-115 rule 1). Omitted means
   * `overlaps`, which is why adding the modes changed no saved filter.
   */
  mode?: DateRangeMode
  /** Per-clause matching option; off means folded and case-insensitive (DBS-125). */
  caseSensitive?: boolean
  /** Per-clause Arabic folding option (DBS-125). */
  arabicLoose?: boolean
}
export interface FilterGroup {
  op: 'and' | 'or'
  items: Filter[]
}
export type Filter = FilterCondition | FilterGroup
export interface Sort {
  propertyId: string
  direction: 'asc' | 'desc'
  /** Collation override for a view that mixes languages (DBS-131 rule 2). */
  locale?: string
}
/** Chart settings are leaf definitions shared by layouts. */
export type ChartType = 'bar' | 'line' | 'donut' | 'number'
export type ChartAggregation = 'count' | 'sum' | 'average' | 'min' | 'max'
export interface ChartSettings {
  chartType: ChartType
  groupPropertyId: string | null
  metricPropertyId: string | null
  aggregation: ChartAggregation
  dateGranularity: 'day' | 'week' | 'month' | 'year'
}
export interface TablePresentation {
  columnWidths: Record<string, number>
  pinnedPropertyIds: string[]
  rowHeight: 'compact' | 'default' | 'tall'
  wrapCells: boolean
}
export interface ListPresentation {
  showPropertyIds: string[]
  density: 'compact' | 'default'
}
export interface GalleryPresentation {
  /** Property whose first file becomes the cover; null uses the first image on the row page. */
  coverPropertyId: string | null
  fit: 'cover' | 'contain'
  size: 'small' | 'medium' | 'large'
  showPropertyIds: string[]
}
export interface FeedPresentation {
  /** Date property that orders the feed; null orders by last edit, newest first. */
  datePropertyId: string | null
  showPropertyIds: string[]
  /** Newest first by default; oldest first is a per-view choice. */
  order: 'newest' | 'oldest'
}
export interface FormPresentation {
  /** Properties the form asks for, in order (DBS-048). */
  fieldPropertyIds: string[]
  requiredPropertyIds: string[]
  labels: Record<string, string>
  thankYou: string
  /** Off by default: a public link is a publishing decision, not a view default. */
  publicLink: boolean
}
export type DateGroupMode = 'day' | 'week' | 'month' | 'quarter' | 'year' | 'relative'

export const DATE_GROUP_MODES: readonly DateGroupMode[] = [
  'day',
  'week',
  'month',
  'quarter',
  'year',
  'relative',
]
export interface ViewConfig {
  version: 1
  visiblePropertyIds: string[]
  filter: FilterGroup
  sorts: Sort[]
  groupBy: string | null
  /** Bucket granularity when the group property is a date (DBS-142). Defaults to day. */
  groupDateMode?: DateGroupMode
  /** Per-property aggregations shown in group headers, capped at 6 (DBS-147 rule 5). */
  groupAggregates?: { propertyId: string; aggregation: RollupAggregation }[]
  /** Group keys the reader has collapsed, by `groupId()` (DBS-148). */
  collapsedGroups?: string[]
  showNewProperties: boolean
  /** Place empty cells first instead of last in every sort (DBS-138 rule 4). */
  emptiesFirst?: boolean
  table?: TablePresentation
  list?: ListPresentation
  gallery?: GalleryPresentation
  feed?: FeedPresentation
  form?: FormPresentation
  chart?: ChartSettings
  timeline?: {
    datePropertyId: string | null
    zoom: 'day' | 'week' | 'month' | 'quarter'
    showToday: boolean
  }
  calendar?: { datePropertyId: string | null; mode: 'month' | 'agenda' }
}
export const VIEW_LAYOUTS = [
  'table',
  'board',
  'list',
  'gallery',
  'calendar',
  'timeline',
  'chart',
  'feed',
  'form',
] as const
export type ViewLayout = (typeof VIEW_LAYOUTS)[number]
export interface DatabaseView {
  id: string
  name: string
  layout: ViewLayout
  position: string
  config: ViewConfig
}
export interface DatabaseState {
  id: string
  workspaceId: string
  pageId: string
  title: string
  defaultViewId: string
  properties: DatabaseProperty[]
  rows: DatabaseRow[]
  views: DatabaseView[]
}
export interface QueryResult {
  rows: DatabaseRow[]
  groups: { key: string | null; label: string; rowIds: string[] }[]
  total: number
  nextOffset: number | null
}
export class DatabaseError extends Error {
  constructor(
    readonly code: string,
    message: string,
    /**
     * The catalog key for the sentence, when the message is written for the person reading it and
     * not only for whoever is debugging the call. A view translates this key before it shows the
     * message (#3391); a log line and an API body keep the message, which stays English.
     */
    readonly messageKey?: string,
  ) {
    super(message)
    this.name = 'DatabaseError'
  }
}
