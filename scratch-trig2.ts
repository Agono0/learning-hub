import Database from 'better-sqlite3'
const db = new Database('/tmp/sd/migrated.db', { readonly: true })
const rows = db.prepare("SELECT name, tbl_name, sql FROM sqlite_master WHERE type='trigger' ORDER BY name").all() as any[]
const nonFts = rows.filter(r => !/^fts_/.test(r.name))
console.log('total triggers', rows.length, 'non-fts', nonFts.length)
for (const r of nonFts) console.log(`${r.name}  on ${r.tbl_name}  ::  ${String(r.sql).replace(/\s+/g,' ').slice(0,120)}`)
