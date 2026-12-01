export const DATABASE_LIMITS = {
  properties: 100,
  rows: 200000,
  views: 50,
  options: 1000,
  textBytes: 100000,
  filterDepth: 8,
  filterConditions: 100,
  queryLimit: 1000,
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
] as const
export type PropertyType = (typeof PROPERTY_TYPES)[number]
export interface SelectOption {
  id: string
  label: string
  color: string
}
export interface PropertyConfig {
  options?: SelectOption[]
  format?: 'plain' | 'percent' | 'currency'
  decimals?: number
  currency?: string
  /** Formula text for a formula property (DBS-060). Evaluated on read, never stored per row. */
  formula?: string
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
}
export type FilterOperator =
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
export interface FilterCondition {
  propertyId: string
  operator: FilterOperator
  value?: CellValue
}
export interface FilterGroup {
  op: 'and' | 'or'
  items: Filter[]
}
export type Filter = FilterCondition | FilterGroup
export interface Sort {
  propertyId: string
  direction: 'asc' | 'desc'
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
export interface ViewConfig {
  version: 1
  visiblePropertyIds: string[]
  filter: FilterGroup
  sorts: Sort[]
  groupBy: string | null
  showNewProperties: boolean
  table?: TablePresentation
  list?: ListPresentation
  chart?: ChartSettings
  timeline?: {
    datePropertyId: string | null
    zoom: 'day' | 'week' | 'month' | 'quarter'
    showToday: boolean
  }
  calendar?: { datePropertyId: string | null; mode: 'month' | 'agenda' }
}
export interface DatabaseView {
  id: string
  name: string
  layout: 'table' | 'board' | 'calendar' | 'timeline' | 'chart' | 'list'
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
  ) {
    super(message)
    this.name = 'DatabaseError'
  }
}
