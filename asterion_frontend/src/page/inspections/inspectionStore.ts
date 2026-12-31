export type InspectionFinding = {
  id: string;
  description: string;
  outcome: "PASS" | "FAIL" | "OBSERVATION" | "NOT_APPLICABLE";
  notes: string;
};

export type InspectionEvidenceDraft = {
  clientUuid: string;
  file: File;
  uploaded: boolean;
};

export type InspectionConflict = {
  id: number;
  message: string;
  submitted: Record<string, unknown>;
  server: Record<string, unknown> | null;
  resolution?: "KEEP_SIGNED_ORIGINAL" | "LINK_CORRECTION";
};

export type InspectionDraft = {
  clientUuid: string;
  projectId: number;
  remoteId: number | null;
  remoteStatus: "DRAFT" | "SIGNED" | null;
  baseRevision: number;
  title: string;
  inspectionDate: string;
  siteLocation: string;
  notes: string;
  findings: InspectionFinding[];
  evidence: InspectionEvidenceDraft[];
  clientName: string;
  clientOrganisation: string;
  signature: Blob | null;
  conflict: InspectionConflict | null;
  updatedAt: string;
};

export type CachedProject = {
  id: number;
  code: string;
  name: string;
};

const DATABASE_NAME = "asterion-inspection-offline";
const DATABASE_VERSION = 1;
const DRAFT_STORE = "drafts";
const PROJECT_STORE = "projects";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(DRAFT_STORE)) {
        database.createObjectStore(DRAFT_STORE, { keyPath: "clientUuid" });
      }
      if (!database.objectStoreNames.contains(PROJECT_STORE)) {
        database.createObjectStore(PROJECT_STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open offline inspection storage."));
  });
}

async function storeRequest<T>(
  storeName: string,
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(storeName, mode);
    const request = action(transaction.objectStore(storeName));
    let result: T;
    request.onsuccess = () => {
      result = request.result;
    };
    request.onerror = () => reject(request.error ?? new Error("Offline storage request failed."));
    transaction.onabort = () => {
      database.close();
      reject(transaction.error ?? new Error("Offline storage transaction was aborted."));
    };
    transaction.oncomplete = () => {
      database.close();
      resolve(result);
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error ?? new Error("Offline storage transaction failed."));
    };
  });
}

export async function loadInspectionDrafts(): Promise<InspectionDraft[]> {
  const drafts = await storeRequest<InspectionDraft[]>(DRAFT_STORE, "readonly", (store) => store.getAll());
  return drafts.sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

export function saveInspectionDraft(draft: InspectionDraft): Promise<IDBValidKey> {
  return storeRequest(DRAFT_STORE, "readwrite", (store) => store.put(draft));
}

export function saveCachedProjects(projects: CachedProject[]): Promise<void> {
  return new Promise((resolve, reject) => {
    void openDatabase().then((database) => {
      const transaction = database.transaction(PROJECT_STORE, "readwrite");
      const store = transaction.objectStore(PROJECT_STORE);
      store.clear();
      projects.forEach((project) => store.put(project));
      transaction.oncomplete = () => {
        database.close();
        resolve();
      };
      transaction.onerror = () => {
        database.close();
        reject(transaction.error ?? new Error("Could not cache project access."));
      };
      transaction.onabort = () => {
        database.close();
        reject(transaction.error ?? new Error("Project cache transaction was aborted."));
      };
    }).catch(reject);
  });
}

export function loadCachedProjects(): Promise<CachedProject[]> {
  return storeRequest<CachedProject[]>(PROJECT_STORE, "readonly", (store) => store.getAll());
}
