import Database from 'better-sqlite3'
const db = new Database(process.argv[2], { readonly: true })
const rows = db.prepare("SELECT type, name FROM sqlite_master WHERE name NOT LIKE 'sqlite_%'").all() as any[]
console.log(rows.map(r => `${r.type}\t${r.name}`).sort().join('\n'))
