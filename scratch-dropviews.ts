import Database from 'better-sqlite3'
const db = new Database('/tmp/sd/mp2.db')
for (const r of db.prepare("SELECT name FROM sqlite_master WHERE type='view'").all() as any[]) db.exec(`DROP VIEW "${r.name}"`)
console.log('views dropped')
