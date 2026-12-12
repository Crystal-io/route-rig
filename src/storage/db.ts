import * as SQLite from 'expo-sqlite';
import { DagstaatForm } from '../types';

let db: SQLite.SQLiteDatabase | null = null;

export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!db) {
    const opened = await SQLite.openDatabaseAsync('dagstaat.db');
    try {
      await opened.execAsync(`
        CREATE TABLE IF NOT EXISTS dagstaten (
          id TEXT PRIMARY KEY,
          data TEXT NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
      `);
      db = opened;
    } catch (e) {
      // Don't cache a broken db instance
      throw e;
    }
  }
  return db;
}

export async function saveDagstaat(form: DagstaatForm): Promise<void> {
  const database = await getDb();
  const data = JSON.stringify(form);
  await database.runAsync(
    `INSERT OR REPLACE INTO dagstaten (id, data, created_at, updated_at) VALUES (?, ?, ?, ?)`,
    [form.id, data, form.createdAt, form.updatedAt]
  );
}

export async function getAllDagstaten(): Promise<DagstaatForm[]> {
  const database = await getDb();
  const rows = await database.getAllAsync<{ data: string }>(
    `SELECT data FROM dagstaten ORDER BY created_at DESC`
  );
  const result: DagstaatForm[] = [];
  for (const r of rows) {
    try {
      const parsed = JSON.parse(r.data);
      if (parsed && typeof parsed.id === 'string') result.push(parsed);
    } catch {
      // Skip corrupted rows
    }
  }
  return result;
}

export async function deleteDagstaat(id: string): Promise<void> {
  const database = await getDb();
  await database.runAsync(`DELETE FROM dagstaten WHERE id = ?`, [id]);
}
