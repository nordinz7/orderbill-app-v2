import { Database as BunDatabase } from 'bun:sqlite';

import { migrate, type Database } from '../src/db/schema';

/** Runs the app's real SQL on an in-memory SQLite, behind the same calls as expo-sqlite. */
export async function openTestDatabase(): Promise<Database> {
  const sqlite = new BunDatabase(':memory:');
  const db: Database = {
    execAsync: async (sql) => void sqlite.exec(sql),
    runAsync: async (sql, params) => {
      const result = sqlite.query(sql).run(...params);
      return { lastInsertRowId: Number(result.lastInsertRowid), changes: result.changes };
    },
    getFirstAsync: async <T>(sql: string, params: any[]) =>
      (sqlite.query(sql).get(...params) as T) ?? null,
    getAllAsync: async <T>(sql: string, params: any[]) => sqlite.query(sql).all(...params) as T[],
    withTransactionAsync: async (task) => {
      sqlite.exec('BEGIN');
      try {
        await task();
        sqlite.exec('COMMIT');
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
  };
  await migrate(db);
  return db;
}
