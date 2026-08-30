// Resilient Storage Layer: IndexedDB with Safe LocalStorage fallback
// Prevents QuotaExceededError when storing high-resolution photos or large student/teacher datasets

const DB_NAME = 'rfid_card_database';
const STORE_NAME = 'keyval';
const DB_VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;

function getDB(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      if (typeof window === 'undefined' || !window.indexedDB) {
        reject(new Error('IndexedDB not supported'));
        return;
      }

      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        reject(request.error);
      };
    });
  }
  return dbPromise;
}

export async function idbGet<T>(key: string): Promise<T | null> {
  try {
    const db = await getDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        resolve(req.result !== undefined ? (req.result as T) : null);
      };
      req.onerror = () => {
        resolve(null);
      };
    });
  } catch (err) {
    console.warn(`[IndexedDB] Get error for key ${key}:`, err);
    return null;
  }
}

export async function idbSet<T>(key: string, value: T): Promise<void> {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(value, key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn(`[IndexedDB] Set error for key ${key}:`, err);
  }
}

export async function idbDelete(key: string): Promise<void> {
  try {
    const db = await getDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(key);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
    });
  } catch (err) {
    console.warn(`[IndexedDB] Delete error for key ${key}:`, err);
  }
}

/**
 * Safely saves data to both IndexedDB (large capacity) and localStorage (fast sync read on initial load)
 * Never throws QuotaExceededError to caller
 */
export function safeSaveData<T>(key: string, value: T): void {
  // 1. Asynchronously save to IndexedDB (virtually unlimited quota)
  idbSet(key, value).catch(() => {});

  // 2. Safely attempt to write to localStorage for immediate sync bootstrap
  try {
    const serialized = JSON.stringify(value);
    localStorage.setItem(key, serialized);
  } catch (err) {
    // If quota is exceeded, localStorage fails safely without crashing the UI
    console.warn(`[Storage] localStorage.setItem for "${key}" exceeded quota or failed. Falling back strictly to IndexedDB/Cloud.`, err);
    
    // Optional: If value is an array with large base64 data, try storing lightweight version without huge photos in localStorage
    try {
      if (Array.isArray(value)) {
        const lightweight = value.map((item: any) => {
          if (item && item.photo && item.photo.length > 500) {
            return { ...item, photo: '' }; // Strip bulky base64 photo for localStorage only; IndexedDB has the full version
          }
          return item;
        });
        localStorage.setItem(key, JSON.stringify(lightweight));
      }
    } catch {
      // If even lightweight fails, do nothing; IndexedDB will keep the source of truth
    }
  }
}

/**
 * Safely reads from localStorage for synchronous bootstrap
 */
export function safeLoadData<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    if (saved) {
      return JSON.parse(saved) as T;
    }
  } catch (err) {
    console.warn(`[Storage] Error reading "${key}" from localStorage:`, err);
  }
  return fallback;
}
