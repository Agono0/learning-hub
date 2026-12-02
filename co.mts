import { MIGRATIONS } from './packages/db/src/migrations/index.ts'
const ids = MIGRATIONS.map((m: { id: number }) => m.id)
let bad: string | null = null
for (let i = 1; i < ids.length; i++) if (ids[i]! <= ids[i - 1]!) bad = `position ${i}: ${ids[i - 1]} then ${ids[i]}`
const dup = ids.filter((v: number, i: number) => ids.indexOf(v) !== i)
console.log(`count=${ids.length} first=${ids[0]} last=${ids[ids.length - 1]}`)
console.log(bad ? `NOT INCREASING: ${bad}` : 'strictly increasing')
console.log(dup.length ? `DUPLICATES: ${[...new Set(dup)].join(',')}` : 'no duplicates')
console.log('tail ids:', ids.slice(-8).join(','))
