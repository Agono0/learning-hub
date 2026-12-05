import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n/index'

const KEYS = [
  'local',
  'title',
  'intro',
  'newWorkspace',
  'newPage',
  'find',
  'recent',
  'restore',
  'importLegacy',
  'emptyTitle',
  'emptyBody',
  'openNotes',
  'icon',
  'copyLink',
  'titleLabel',
  'save',
  'trash',
  'moveUnder',
  'movePage',
  'trashCount',
  'backlinks',
  'snapshot',
  'bodyError',
  'noBacklinks',
  'history',
  'hideHistory',
  'searchPh',
  'iconPh',
  'editorLabel',
  'bodyLabel',
  'createWs',
  'root',
  'untitled',
  'untitledPage',
  'copied',
  'saved',
  'moved',
  'restored',
  'restoredRoot',
  'dailyCreated',
  'dailyRestored',
  'noteCreated',
  'noteRestored',
  'failed',
  'discardTitle',
  'discard',
  'trashTitle',
  'snapTitle',
  'snapDesc',
  'snapConfirm',
  'wsName',
  'snapCreated',
].map((k) => `pagesWs.${k}`)

describe('PageWorkspace strings', () => {
  const en = createTranslator('en')
  const ar = createTranslator('ar')

  it('has an English and an Arabic string for every key', () => {
    for (const key of KEYS) {
      expect(en.has(key), key).toBe(true)
      expect(ar.has(key), key).toBe(true)
      expect(ar.t(key), key).not.toBe(en.t(key))
    }
  })

  it('fills the counts and errors', () => {
    expect(en.t('pagesWs.trashCount', { count: 3 })).toBe('Trash (3)')
    expect(ar.t('pagesWs.trashCount', { count: 3 })).toContain('3')
    expect(en.t('pagesWs.backlinks', { count: 2 })).toBe('Backlinks (2)')
    expect(en.t('pagesWs.bodyError', { error: 'Bad' })).toBe('Bad. Metadata is still available.')
  })

  it('lays Arabic out right to left', () => {
    expect(ar.dir).toBe('rtl')
    expect(en.dir).toBe('ltr')
  })
})
