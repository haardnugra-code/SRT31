import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  User
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  exportFullDatabaseJSON,
  importFullDatabaseJSON,
  FullDatabaseBackup
} from './storage';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

export const SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.metadata.readonly'
];

const provider = new GoogleAuthProvider();
SCOPES.forEach((scope) => provider.addScope(scope));

// In-memory token cache (never stored in localStorage or sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;

export const DRIVE_MASTER_JSON_FILENAME = 'Database_Sekolah_Rakyat_Master.json';

export interface DriveJsonFileMeta {
  id: string;
  name: string;
  modifiedTime?: string;
  size?: string;
  webViewLink?: string;
}

export const initGoogleDriveAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const googleDriveSignIn = async (): Promise<{
  user: User;
  accessToken: string;
} | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Gagal mendapatkan akses token Google Drive.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error) {
    console.error('Google Drive sign-in error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const getDriveAccessToken = (): string | null => {
  return cachedAccessToken;
};

export const getCurrentGoogleUser = (): User | null => {
  return auth.currentUser;
};

export const googleDriveLogout = async (): Promise<void> => {
  await auth.signOut();
  cachedAccessToken = null;
};

// --- GOOGLE DRIVE REST API v3 HELPERS ---

export async function listDriveDatabaseJsonFiles(): Promise<DriveJsonFileMeta[]> {
  const token = getDriveAccessToken();
  if (!token) {
    throw new Error('NO_ACCESS_TOKEN');
  }

  const query = encodeURIComponent(
    "mimeType='application/json' and trashed=false"
  );
  const fields = encodeURIComponent(
    'files(id,name,modifiedTime,size,webViewLink)'
  );
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&orderBy=modifiedTime desc&pageSize=20&fields=${fields}`,
    {
      headers: { Authorization: `Bearer ${token}` }
    }
  );

  if (res.status === 401 || res.status === 403) {
    cachedAccessToken = null;
    throw new Error('NO_ACCESS_TOKEN');
  }

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gagal memuat daftar file Drive: ${errText}`);
  }

  const data = await res.json();
  return Array.isArray(data.files) ? data.files : [];
}

export async function saveFullDatabaseToGoogleDrive(options?: {
  existingFileId?: string;
  customFileName?: string;
}): Promise<DriveJsonFileMeta> {
  const token = getDriveAccessToken();
  if (!token) {
    throw new Error('NO_ACCESS_TOKEN');
  }

  const fullBackup: FullDatabaseBackup = exportFullDatabaseJSON();
  const jsonContent = JSON.stringify(fullBackup, null, 2);
  const fileName = options?.customFileName || DRIVE_MASTER_JSON_FILENAME;

  let targetFileId = options?.existingFileId;
  if (!targetFileId && !options?.customFileName) {
    // Look up existing master file created by this app
    try {
      const existingFiles = await listDriveDatabaseJsonFiles();
      const master = existingFiles.find(
        (f) => f.name === DRIVE_MASTER_JSON_FILENAME
      );
      if (master) {
        targetFileId = master.id;
      }
    } catch {
      // Proceed to create a new file
    }
  }

  const metadata = {
    name: fileName,
    mimeType: 'application/json',
    description: `Database JSON Seluruh Data Sekolah Rakyat (${fullBackup.students.length} siswa)`
  };

  const boundary = '-------314159265358979323846';
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  const multipartRequestBody =
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(metadata) +
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    jsonContent +
    closeDelimiter;

  const url = targetFileId
    ? `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(
        targetFileId
      )}?uploadType=multipart&fields=id,name,modifiedTime,size,webViewLink`
    : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime,size,webViewLink';

  const method = targetFileId ? 'PATCH' : 'POST';

  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': `multipart/related; boundary="${boundary}"`
    },
    body: multipartRequestBody
  });

  if (res.status === 401 || res.status === 403) {
    cachedAccessToken = null;
    throw new Error('NO_ACCESS_TOKEN');
  }

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gagal menyimpan JSON ke Google Drive: ${errText}`);
  }

  const savedFile: DriveJsonFileMeta = await res.json();
  return savedFile;
}

export async function downloadAndRestoreFromGoogleDrive(
  fileId: string
): Promise<{ success: boolean; message: string; count: number; rawJson: string }> {
  const token = getDriveAccessToken();
  if (!token) {
    throw new Error('NO_ACCESS_TOKEN');
  }

  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
      fileId
    )}?alt=media`,
    {
      headers: { Authorization: `Bearer ${token}` }
    }
  );

  if (res.status === 401 || res.status === 403) {
    cachedAccessToken = null;
    throw new Error('NO_ACCESS_TOKEN');
  }

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gagal mengunduh file JSON dari Google Drive: ${errText}`);
  }

  const rawJson = await res.text();
  const result = importFullDatabaseJSON(rawJson);
  return { ...result, rawJson };
}

export async function deleteDriveJsonFile(fileId: string): Promise<void> {
  const token = getDriveAccessToken();
  if (!token) {
    throw new Error('NO_ACCESS_TOKEN');
  }

  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    }
  );

  if (res.status === 401 || res.status === 403) {
    cachedAccessToken = null;
    throw new Error('NO_ACCESS_TOKEN');
  }

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gagal menghapus file dari Google Drive: ${errText}`);
  }
}

// --- GOOGLE PICKER WIDGET HELPER (NO DEVELOPER KEY) ---

declare global {
  interface Window {
    gapi?: any;
    google?: any;
  }
}

let pickerApiLoaded = false;

export function ensureGooglePickerLoaded(): Promise<void> {
  if (pickerApiLoaded && window.google?.picker) {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const loadModule = () => {
      if (!window.gapi) {
        reject(new Error('Google API script tidak tersedia.'));
        return;
      }
      window.gapi.load('picker', {
        callback: () => {
          pickerApiLoaded = true;
          resolve();
        },
        onerror: () => reject(new Error('Gagal memuat modul Google Picker.'))
      });
    };

    if (window.gapi) {
      loadModule();
      return;
    }

    const existingScript = document.querySelector(
      'script[src="https://apis.google.com/js/api.js"]'
    ) as HTMLScriptElement | null;

    if (existingScript) {
      existingScript.addEventListener('load', loadModule);
      existingScript.addEventListener('error', () =>
        reject(new Error('Gagal memuat script Google API.'))
      );
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://apis.google.com/js/api.js';
    script.async = true;
    script.defer = true;
    script.onload = loadModule;
    script.onerror = () => reject(new Error('Gagal memuat script Google API.'));
    document.head.appendChild(script);
  });
}

export async function openGoogleDriveJsonPicker(
  onPicked: (file: { id: string; name: string; url?: string }) => void
): Promise<void> {
  const accessToken = getDriveAccessToken();
  if (!accessToken) {
    throw new Error('NO_ACCESS_TOKEN');
  }

  await ensureGooglePickerLoaded();

  const pickerOrigin =
    window.location.ancestorOrigins &&
    window.location.ancestorOrigins.length > 0
      ? window.location.ancestorOrigins[
          window.location.ancestorOrigins.length - 1
        ]
      : window.location.origin;

  const docsView = new window.google.picker.DocsView(
    window.google.picker.ViewId.DOCS
  ).setMimeTypes('application/json');

  const picker = new window.google.picker.PickerBuilder()
    .addView(docsView)
    .addView(window.google.picker.ViewId.DOCS)
    .setOAuthToken(accessToken)
    .setOrigin(pickerOrigin)
    .setCallback((data: any) => {
      if (data.action === window.google.picker.Action.PICKED && data.docs?.[0]) {
        const doc = data.docs[0];
        onPicked({
          id: doc.id,
          name: doc.name || 'Database.json',
          url: doc.url
        });
      }
    })
    .build();

  picker.setVisible(true);
}
