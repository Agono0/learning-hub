import Database from 'better-sqlite3'
const db = new Database('/tmp/sd/migrated.db', { readonly: true })
const vt = db.prepare("SELECT name, sql FROM sqlite_master WHERE type='table' AND sql LIKE 'CREATE VIRTUAL TABLE%' ORDER BY name").all() as any[]
console.log('virtual tables', vt.length)
console.log(vt[0].sql)
console.log('views', JSON.stringify(db.prepare("SELECT sql FROM sqlite_master WHERE type='view'").all()))
