import { describe, expect, it } from 'vitest'
import {
  concatenateGroups,
  containsInlineSql,
  helpOrderMatchesConcatenation,
  mergePluginCommands,
} from '../src/platform-cli-dispatch'

describe('PLAT-1018 CLI dispatch architecture', () => {
  it('acceptance 1: concatenation preserves the historical order exactly', () => {
    expect(concatenateGroups([['review', 'cards'], ['goals'], ['focus']])).toEqual([
      'review',
      'cards',
      'goals',
      'focus',
    ])
    expect(concatenateGroups([])).toEqual([])
  })

  it('acceptance 2: a plugin command is appended with no edit to the entry', () => {
    expect(mergePluginCommands(['review'], ['plugin_cmd'])).toEqual(['review', 'plugin_cmd'])
  })

  it('acceptance 3: inline SQL is detectable and the rule says there is none', () => {
    expect(containsInlineSql('const rows = db.select().from(tasks)')).toBe(true)
    expect(containsInlineSql('const rows = drizzle.insert(x)')).toBe(true)
    expect(containsInlineSql('const rows = repo.listTasks()')).toBe(false)
  })

  it('rule 2: help order is the concatenation order', () => {
    expect(helpOrderMatchesConcatenation()).toBe(true)
  })
})
