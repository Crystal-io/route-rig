import * as SQLite from 'expo-sqlite';
import { DagstaatForm } from '../types';
import { findDuplicateDays, mergeDagstaten } from '../utils/dayForm';
import { clearDraft, loadDraft, saveDraft } from './draft';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

function getDb(): Promise<SQLite.SQLiteDatabase> {
  // Don't cache a broken db instance
  dbPromise ??= openDb().catch(e => { dbPromise = null; throw e; });
  return dbPromise;
}

async function openDb(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('dagstaat.db');
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS dagstaten (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS dagstaten_backup (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);
  try {
    await collapseDuplicateDays(db);
  } catch (e) {
    // Nothing is lost (the transaction is rolled back) and the next start tries again
    console.warn('Merging dagstaten of the same day failed', e);
  }
  return db;
}

// One operation at a time, in the order they were asked for: a read never misses
// a save that is still running, and nothing slips into an open transaction
let queue: Promise<unknown> = Promise.resolve();
function enqueue<T>(job: (db: SQLite.SQLiteDatabase) => Promise<T>): Promise<T> {
  const run = queue.then(getDb).then(job);
  queue = run.catch(() => {});
  return run;
}

async function readAll(db: SQLite.SQLiteDatabase): Promise<DagstaatForm[]> {
  const rows = await db.getAllAsync<{ data: string }>(`SELECT data FROM dagstaten`);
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

async function write(db: SQLite.SQLiteDatabase, form: DagstaatForm): Promise<void> {
  await db.runAsync(
    `INSERT OR REPLACE INTO dagstaten (id, data, created_at, updated_at) VALUES (?, ?, ?, ?)`,
    [form.id, JSON.stringify(form), form.createdAt, form.updatedAt]
  );
}

/** Puts `merged` in place of the dagstaten it was made of. The originals stay in dagstaten_backup. */
async function replaceWithMerged(
  db: SQLite.SQLiteDatabase, merged: DagstaatForm, parts: DagstaatForm[],
): Promise<void> {
  const goneIds = parts.map(p => p.id).filter(id => id !== merged.id);
  await db.withTransactionAsync(async () => {
    for (const p of parts) {
      await db.runAsync(
        `INSERT OR IGNORE INTO dagstaten_backup (id, data, created_at, updated_at)
         SELECT id, data, created_at, updated_at FROM dagstaten WHERE id = ?`,
        [p.id]
      );
    }
    await write(db, merged);
    for (const id of goneIds) await db.runAsync(`DELETE FROM dagstaten WHERE id = ?`, [id]);
  });
  // The form must go on with the merged day, not with a dagstaat that no longer exists
  const draft = await loadDraft();
  if (draft && goneIds.includes(draft.id)) await saveDraft(merged);
}

/** Older versions could save one day as several dagstaten */
async function collapseDuplicateDays(db: SQLite.SQLiteDatabase): Promise<void> {
  const days = findDuplicateDays(await readAll(db));
  if (days.length === 0) return;
  const draft = await loadDraft();
  for (const day of days) {
    const latest = day.map(f =>
      draft && draft.id === f.id && draft.datum === f.datum && draft.updatedAt > f.updatedAt ? draft : f);
    await replaceWithMerged(db, mergeDagstaten(latest[0], ...latest.slice(1)), latest);
  }
}

export function saveDagstaat(form: DagstaatForm): Promise<void> {
  return enqueue(db => write(db, form));
}

/** All saved days, newest first. There is never more than one dagstaat per day. */
export function getAllDagstaten(): Promise<DagstaatForm[]> {
  return enqueue(async db => {
    const all = await readAll(db);
    return all.sort((a, b) =>
      (b.datum ?? '').localeCompare(a.datum ?? '') || (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
  });
}

/** Adds `form` to the saved dagstaat `day` and returns the result */
export function joinDagstaten(day: DagstaatForm, form: DagstaatForm): Promise<DagstaatForm> {
  return enqueue(async db => {
    const merged = mergeDagstaten(day, form);
    await replaceWithMerged(db, merged, [day, form]);
    return merged;
  });
}

export function deleteDagstaat(id: string): Promise<void> {
  return enqueue(async db => {
    await db.runAsync(`DELETE FROM dagstaten WHERE id = ?`, [id]);
    // Otherwise the form would save the deleted day again
    const draft = await loadDraft();
    if (draft?.id === id) await clearDraft();
  });
}
