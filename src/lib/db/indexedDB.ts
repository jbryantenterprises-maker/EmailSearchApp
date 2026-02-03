/**
 * IndexedDB persistence layer for sql.js database
 */

const DB_NAME = "JackSearchAppDB";
const STORE_NAME = "databases";
const DB_KEY = "emails";

/**
 * Open IndexedDB with version 2 (matches jsonlStore version)
 */
async function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 2);  // Version 2 to match jsonlStore

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      // Create databases store if it doesn't exist
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
      // Create jsonl_store if it doesn't exist
      if (!db.objectStoreNames.contains("jsonl_store")) {
        db.createObjectStore("jsonl_store");
      }
    };
  });
}

/**
 * Save database to IndexedDB
 */
export async function saveDatabaseToIndexedDB(
  arrayBuffer: ArrayBuffer
): Promise<void> {
  const db = await openDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.put(arrayBuffer, DB_KEY);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      db.close();
      resolve();
    };
  });
}

/**
 * Load database from IndexedDB
 */
export async function loadDatabaseFromIndexedDB(): Promise<
  ArrayBuffer | null
> {
  const db = await openDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], "readonly");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(DB_KEY);

    request.onerror = () => {
      db.close();
      reject(request.error);
    };
    request.onsuccess = () => {
      db.close();
      resolve(request.result as ArrayBuffer | null);
    };
  });
}

/**
 * Clear database from IndexedDB
 */
export async function clearDatabaseFromIndexedDB(): Promise<void> {
  const db = await openDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.delete(DB_KEY);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      db.close();
      resolve();
    };
  });
}
