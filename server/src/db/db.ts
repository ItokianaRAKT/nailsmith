import { DatabaseSync } from 'node:sqlite'
import { inventorySchema, type Inventory } from '../../../src/schemas/nailsmith.schema'

// One local user, and the frontend always replaces the whole inventory: one JSON document in one row.
const SCHEMA = `
  CREATE TABLE IF NOT EXISTS inventory (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    data TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`

export type Db = ReturnType<typeof openDb>

export function openDb(path: string) {
  const sql = new DatabaseSync(path)
  sql.exec(SCHEMA)

  return {
    /** Null until the first save. */
    getInventory(): Inventory | null {
      const row = sql.prepare('SELECT data FROM inventory WHERE id = 1').get()
      return row ? inventorySchema.parse(JSON.parse(String(row.data))) : null
    },

    saveInventory(inventory: Inventory): void {
      sql
        .prepare(
          `INSERT INTO inventory (id, data, updated_at) VALUES (1, ?, ?)
           ON CONFLICT (id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
        )
        .run(JSON.stringify(inventory), new Date().toISOString())
    },
  }
}
