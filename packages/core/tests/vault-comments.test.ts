/** Obsidian %%comments%% are removed on import, but never inside code or when unpaired. */
import { describe, expect, it } from 'vitest'
import { stripObsidianComments } from '../src/vault/comments'

describe('stripObsidianComments', () => {
  it('removes an inline comment', () => {
    expect(stripObsidianComments('a %%secret%% b')).toBe('a  b')
  })
  it('removes a multi-line comment and its own lines', () => {
    expect(stripObsidianComments('one\n%%\nhidden\nlines\n%%\ntwo')).toBe('one\ntwo')
  })
  it('keeps text that has no comment untouched', () => {
    expect(stripObsidianComments('50% off, 100%')).toBe('50% off, 100%')
  })
  it('keeps an unpaired marker as text', () => {
    expect(stripObsidianComments('a %% b')).toBe('a %% b')
  })
  it('leaves comments in inline and fenced code alone', () => {
    const t = 'use `%%x%%` here\n\n```\n%%y%%\n```\n'
    expect(stripObsidianComments(t)).toBe(t)
  })
  it('handles several comments in one line', () => {
    expect(stripObsidianComments('%%a%%x%%b%%y')).toBe('xy')
  })
  it('does not hide a wikilink that follows a comment', () => {
    expect(stripObsidianComments('%%note%% [[Page]]')).toBe(' [[Page]]')
  })
})

describe('import drops comments', () => {
  it('removes %%comments%% from the imported page body', async () => {
    const { strToU8, zipSync } = await import('fflate')
    const { planVaultImport } = await import('../src/vault/index')
    const plan = planVaultImport(
      zipSync({ 'A.md': strToU8('Visible %%private%% text\n\n%%\nwhole block\n%%\n\nEnd\n') }),
    )
    const json = JSON.stringify(plan.pages[0])
    expect(json).toContain('Visible')
    expect(json).toContain('End')
    expect(json).not.toContain('private')
    expect(json).not.toContain('whole block')
  })
})
