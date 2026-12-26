// The foreign keys between public tables, with their delete actions, as the whole
// migration sequence leaves them. Read from the SQL text; no database is involved.

const uncomment = (sql) => sql.replace(/--.*$/gm, '')
const ACTION = '(?: on delete (cascade|set null))?'

export function effectiveForeignKeys(migrations) {
  const keys = new Map()
  const set = (table, column, parent, action) => keys.set(`${table}.${column}`, { table, column, parent, action: action ?? 'no action' })

  for (const m of migrations) {
    for (const [, table, body] of uncomment(m.sql).matchAll(/(?:create table(?: if not exists)?|alter table) public\.(\w+)([\s\S]*?);/gi)) {
      for (const [, column, parent, action] of body.matchAll(
        new RegExp(`^\\s*(?:add column if not exists\\s+)?(\\w+)\\s+uuid\\b[^,]*?references public\\.(\\w+) \\(id\\)${ACTION}`, 'gim')
      )) {
        set(table, column, parent, action)
      }
      // A later `add constraint` replaces the action an earlier file gave.
      for (const [, column, parent, action] of body.matchAll(
        new RegExp(`foreign key \\((\\w+)\\)\\s+references public\\.(\\w+) \\(id\\)${ACTION}`, 'gi')
      )) {
        set(table, column, parent, action)
      }
    }
  }
  return [...keys.values()]
}
