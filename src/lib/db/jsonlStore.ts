/**
 * Direct JSONL storage layer - bypasses sql.js export bug
 * Stores imported JSONL data directly and rebuilds database on load
 */

const JSONL_KEY = "imported_emails";

/**
 * Get or create IndexedDB with the jsonl_store object store
 */
function getDBWithStore(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("JackSearchAppDB", 2);  // Version 2 to trigger upgrade

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      // Create jsonl_store if it doesn't exist
      if (!db.objectStoreNames.contains("jsonl_store")) {
        db.createObjectStore("jsonl_store");
      }

      // Ensure the old store still exists for backward compatibility
      if (!db.objectStoreNames.contains("databases")) {
        db.createObjectStore("databases");
      }
    };
  });
}

/**
 * Save raw JSONL data to IndexedDB
 */
export async function saveJsonlData(jsonlContent: string): Promise<void> {
  const db = await getDBWithStore();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(["jsonl_store"], "readwrite");
    const store = transaction.objectStore("jsonl_store");
    const saveRequest = store.put(jsonlContent, JSONL_KEY);

    saveRequest.onerror = () => {
      db.close();
      reject(saveRequest.error);
    };
    saveRequest.onsuccess = () => {
      db.close();
      resolve();
    };
  });
}

/**
 * Load raw JSONL data from IndexedDB
 */
export async function loadJsonlData(): Promise<string | null> {
  try {
    const db = await getDBWithStore();

    return new Promise((resolve) => {
      const transaction = db.transaction(["jsonl_store"], "readonly");
      const store = transaction.objectStore("jsonl_store");
      const getRequest = store.get(JSONL_KEY);

      getRequest.onerror = () => {
        db.close();
        resolve(null);  // Return null if not found (not an error)
      };
      getRequest.onsuccess = () => {
        db.close();
        resolve(getRequest.result as string | null);
      };
    });
  } catch (e) {
    // If database doesn't exist or version is wrong, return null
    return null;
  }
}

/**
 * Clear JSONL data from IndexedDB
 */
export async function clearJsonlData(): Promise<void> {
  const db = await getDBWithStore();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(["jsonl_store"], "readwrite");
    const store = transaction.objectStore("jsonl_store");
    const deleteRequest = store.delete(JSONL_KEY);

    deleteRequest.onerror = () => {
      db.close();
      reject(deleteRequest.error);
    };
    deleteRequest.onsuccess = () => {
      db.close();
      resolve();
    };
  });
}
