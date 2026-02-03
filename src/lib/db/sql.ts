// sql.js database layer - loads sql.js via script tag to avoid module issues
import {
  saveDatabaseToIndexedDB,
  loadDatabaseFromIndexedDB,
} from "./indexedDB";
import { createEmailsTable } from "./migrations";
import { loadJsonlData } from "./jsonlStore";

let SQL: any = null;
let dbInstance: any = null;
let loadPromise: Promise<any> | null = null;

/**
 * Load sql.js dynamically via script tag
 */
function loadSqlJsScript(): Promise<any> {
  return new Promise((resolve, reject) => {
    // Check if already loaded globally
    if ((window as any).initSqlJs) {
      resolve((window as any).initSqlJs);
      return;
    }

    // Create script tag - load from local public directory
    const script = document.createElement('script');
    script.src = '/sql-wasm.js';
    script.async = true;

    script.onload = () => {
      if ((window as any).initSqlJs) {
        resolve((window as any).initSqlJs);
      } else {
        reject(new Error('sql.js failed to load - initSqlJs not found on window'));
      }
    };

    script.onerror = () => {
      reject(new Error('Failed to load sql.js script'));
    };

    document.head.appendChild(script);
  });
}

/**
 * Initialize sql.js and return the SQL module
 */
export async function initSqlJs(): Promise<any> {
  if (SQL) return SQL;

  // Use the loading promise if already in progress
  if (loadPromise) {
    SQL = await loadPromise;
    return SQL;
  }

  // Start loading
  loadPromise = (async () => {
    const initFn = await loadSqlJsScript();

    console.log('initSqlJs loaded from global:', typeof initFn);

    SQL = await initFn({
      // Locate the WASM file - use local public directory
      locateFile: (file: string) => {
        return `/${file}`;
      },
    });

    return SQL;
  })();

  return loadPromise;
}

/**
 * Load or create database
 * Priority: 1) JSONL data, 2) IndexedDB binary, 3) emails.db file
 */
export async function loadDatabase(): Promise<any> {
  if (dbInstance) return dbInstance;

  const SQL = await initSqlJs();
  console.log('[loadDatabase] SQL module loaded');

  // STRATEGY 1: Check for imported JSONL data (bypasses sql.js export bug)
  console.log('[loadDatabase] Checking for imported JSONL data...');
  const jsonlData = await loadJsonlData();
  if (jsonlData) {
    console.log('[loadDatabase] Found JSONL data, rebuilding database...');
    dbInstance = new SQL.Database();
    createEmailsTable(dbInstance);

    // Rebuild database from JSONL
    const lines = jsonlData.split("\n").filter((line) => line.trim());
    console.log('[loadDatabase] Rebuilding from', lines.length, 'JSONL lines');

    let imported = 0;
    const stmt = dbInstance.prepare(`
      INSERT INTO emails (
        email_id, nature, economics_related, economics_category,
        rationale, confidence, classification_method, date,
        parsed_date, email_content, headers
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const line of lines) {
      try {
        const record = JSON.parse(line);
        stmt.run([
          record.emailId || record.email_id || "",
          record.nature || "",
          (record.isEconomicsRelated ?? record.economics_related) ? 1 : 0,
          JSON.stringify(record.jelCodes || record.economics_category || []),
          JSON.stringify(record.rationale || {}),
          record.confidence ?? 0.0,
          record.classificationMethod || record.classification_method || "",
          record.date || "",
          record.date || "",  // Use raw date, will be parsed by query
          record.body || record.email_content || "",
          JSON.stringify({
            from: record.from || "",
            to: record.to || [],
            subject: record.subject || "",
            filePath: record.filePath || "",
            fileName: record.fileName || "",
          }),
        ]);
        imported++;
      } catch (e) {
        console.error('[loadDatabase] Error parsing line:', e);
      }
    }

    stmt.free();
    console.log('[loadDatabase] ✓ Rebuilt database with', imported, 'emails from JSONL');
    return dbInstance;
  }

  // STRATEGY 2: Try loading from IndexedDB binary
  console.log('[loadDatabase] Loading database from IndexedDB binary...');
  const indexedDBData = await loadDatabaseFromIndexedDB();
  if (indexedDBData) {
    console.log('[loadDatabase] Loading database from IndexedDB, size:', indexedDBData.byteLength);
    dbInstance = new SQL.Database(indexedDBData);

    // Verify the data is actually there
    try {
      const tables = dbInstance.exec("SELECT name FROM sqlite_master WHERE type='table' AND name='emails'");
      if (tables.length === 0 || tables[0].values.length === 0) {
        console.warn('[loadDatabase] No emails table found in loaded database, creating it...');
        createEmailsTable(dbInstance);
      }

      const countResult = dbInstance.exec("SELECT COUNT(*) FROM emails");
      const count = countResult[0]?.values[0]?.[0] ?? 0;
      console.log('[loadDatabase] Emails table has', count, 'rows after loading from IndexedDB');

      if (count > 0) {
        console.log('[loadDatabase] ✓ Database loaded successfully with', count, 'emails');
        return dbInstance;
      } else {
        console.warn('[loadDatabase] IndexedDB database is empty, falling back to emails.db');
      }
    } catch (e) {
      console.error('[loadDatabase] Error verifying data after load:', e);
    }
  }

  // STRATEGY 3: First load - fetch from public/emails.db
  console.log('[loadDatabase] Fetching emails.db from server...');
  const response = await fetch("/emails.db");
  if (!response.ok) {
    throw new Error(`Failed to load database: ${response.statusText}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  console.log('[loadDatabase] Database file size:', arrayBuffer.byteLength, 'bytes');
  const uint8Array = new Uint8Array(arrayBuffer);

  dbInstance = new SQL.Database(uint8Array);
  console.log('[loadDatabase] Database instance created from emails.db');

  // Ensure the emails table exists
  createEmailsTable(dbInstance);

  // Verify and save
  const countResult = dbInstance.exec("SELECT COUNT(*) FROM emails");
  const count = countResult[0]?.values[0]?.[0] ?? 0;
  console.log('[loadDatabase] Emails in database:', count);

  // Export and save
  const exportData = dbInstance.export();
  console.log('[loadDatabase] Exporting database to IndexedDB, size:', exportData.byteLength);
  await saveDatabaseToIndexedDB(exportData.buffer);
  console.log('[loadDatabase] Database saved to IndexedDB successfully');

  return dbInstance;
}

/**
 * Get the current database instance
 */
export function getDatabase(): any {
  return dbInstance;
}

/**
 * Get database statistics for debugging
 */
export function getDatabaseStats(): { emailCount: number; tableName: string | null } {
  if (!dbInstance) {
    return { emailCount: 0, tableName: null };
  }

  try {
    const countResult = dbInstance.exec("SELECT COUNT(*) FROM emails");
    const count = countResult[0]?.values[0]?.[0] ?? 0;

    const tableResult = dbInstance.exec(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='emails'"
    );
    const tableName = tableResult.length > 0 && tableResult[0].values.length > 0
      ? tableResult[0].values[0][0]
      : null;

    return { emailCount: count, tableName };
  } catch (e) {
    console.error('Error getting database stats:', e);
    return { emailCount: 0, tableName: null };
  }
}

/**
 * Save the current database state to IndexedDB
 * Call this after any write operations (insert, update, delete)
 * Returns the number of emails in the database after saving
 */
export async function persistDatabase(): Promise<number> {
  if (!dbInstance) {
    throw new Error("Cannot persist: database not initialized");
  }

  // Verify we have data before saving
  console.log('[Persist] Checking database state before export...');
  const countResult = dbInstance.exec("SELECT COUNT(*) FROM emails");
  const count = countResult[0]?.values[0]?.[0] ?? 0;
  console.log('[Persist] ✓ Database has', count, 'emails');

  if (count === 0) {
    throw new Error("Cannot persist: database has 0 emails");
  }

  // Try running a query to flush any pending changes
  console.log('[Persist] Running flush query...');
  dbInstance.exec("SELECT 1");

  // Export the database
  console.log('[Persist] Exporting database to binary...');
  const data = dbInstance.export();
  console.log('[Persist] Export size:', data.byteLength, 'bytes');

  // Verify the export contains data
  if (data.byteLength === 0) {
    throw new Error("Database export failed - exported data is empty");
  }

  // CRITICAL: Verify the exported data actually contains the emails
  // by loading it into a temporary database
  console.log('[Persist] Loading exported data into temp DB to verify...');
  const tempDb = new SQL.Database(data);

  // Check if table exists in exported data
  const tables = tempDb.exec("SELECT name FROM sqlite_master WHERE type='table' AND name='emails'");
  console.log('[Persist] Tables in exported DB:', tables);

  const verifyResult = tempDb.exec("SELECT COUNT(*) FROM emails");
  const verifiedCount = verifyResult[0]?.values[0]?.[0] ?? 0;
  console.log('[Persist] ✓ Exported database contains', verifiedCount, 'emails');
  tempDb.close();

  if (verifiedCount !== count) {
    throw new Error(
      `Export verification failed: original has ${count} emails, exported has ${verifiedCount}`
    );
  }

  console.log('[Persist] Saving to IndexedDB...');
  await saveDatabaseToIndexedDB(data.buffer);
  console.log('[Persist] ✓ Saved to IndexedDB successfully');

  return count;
}

/**
 * Close the database
 */
export function closeDatabase(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

/**
 * Reset and reload database from public/emails.db
 */
export async function resetDatabase(): Promise<any> {
  closeDatabase();
  await clearDatabaseFromIndexedDB();
  return loadDatabase();
}

async function clearDatabaseFromIndexedDB(): Promise<void> {
  const { clearDatabaseFromIndexedDB: clear } = await import("./indexedDB");
  await clear();
}
