import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const SRC = join(process.cwd(), 'src')

function walk(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) out.push(...walk(path))
    else if (path.endsWith('.ts')) out.push(path)
  }
  return out
}

describe('vault modules never import the secrets module', () => {
  it('has no import of src/secrets from src/vault or src/private-vault', () => {
    const roots = [join(SRC, 'vault'), join(SRC, 'private-vault')]
    const offenders: string[] = []
    for (const root of roots) {
      for (const file of walk(root)) {
        const text = readFileSync(file, 'utf8')
        if (/from\s+['"][^'"]*\/secrets(\/|['"])/.test(text)) offenders.push(file)
      }
    }
    expect(offenders).toEqual([])
  })
})
