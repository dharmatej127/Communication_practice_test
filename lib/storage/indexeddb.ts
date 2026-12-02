const DB_NAME = 'cts_comm_assessment_db';
const DB_VERSION = 1;
const AUDIO_STORE = 'audio_recordings';

export interface StoredAudioRecord {
  id: string;
  studentId: string;
  assessmentId: string;
  questionId: string;
  blob: Blob;
  mimeType: string;
  durationSec: number;
  createdAt: string;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(AUDIO_STORE)) {
        const store = db.createObjectStore(AUDIO_STORE, { keyPath: 'id' });
        store.createIndex('studentId', 'studentId', { unique: false });
        store.createIndex('assessmentId', 'assessmentId', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('Failed to open IndexedDB.'));
  });
}

export async function saveAudioRecording(
  record: StoredAudioRecord
): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(AUDIO_STORE, 'readwrite');
    const store = tx.objectStore(AUDIO_STORE);
    const req = store.put(record);
    req.onsuccess = () => resolve();
    req.onerror = () =>
      reject(req.error ?? new Error('Failed to save audio recording.'));
    tx.oncomplete = () => db.close();
  });
}

export async function getAudioRecording(
  id: string
): Promise<StoredAudioRecord | null> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(AUDIO_STORE, 'readonly');
      const store = tx.objectStore(AUDIO_STORE);
      const req = store.get(id);
      req.onsuccess = () => resolve((req.result as StoredAudioRecord) ?? null);
      req.onerror = () =>
        reject(req.error ?? new Error('Failed to retrieve audio recording.'));
      tx.oncomplete = () => db.close();
    });
  } catch {
    return null;
  }
}

export async function deleteStudentAudioRecordings(
  studentId: string
): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(AUDIO_STORE, 'readwrite');
      const store = tx.objectStore(AUDIO_STORE);
      const index = store.index('studentId');
      const req = index.openCursor(IDBKeyRange.only(studentId));

      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) {
          cursor.delete();
          cursor.continue();
        } else {
          resolve();
        }
      };
      req.onerror = () =>
        reject(req.error ?? new Error('Failed to clear student recordings.'));
      tx.oncomplete = () => db.close();
    });
  } catch {
    // Ignore if IndexedDB is unavailable
  }
}
