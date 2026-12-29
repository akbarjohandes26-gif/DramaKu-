export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  thumbnailLink?: string;
  webViewLink?: string;
  webContentLink?: string;
  iconLink?: string;
  shared?: boolean;
  parents?: string[];
  videoMediaMetadata?: {
    width?: number;
    height?: number;
    durationMillis?: string;
  };
}

export interface DriveListResult {
  files: DriveFile[];
  nextPageToken?: string;
}

export interface DriveQuotaInfo {
  user?: {
    displayName?: string;
    emailAddress?: string;
    photoLink?: string;
  };
  storageQuota?: {
    limit?: string;
    usage?: string;
    usageInDrive?: string;
  };
}

export class DriveAuthError extends Error {
  constructor(message = 'Sesi akses Google Drive telah berakhir. Silakan hubungkan ulang akun Google Anda.') {
    super(message);
    this.name = 'DriveAuthError';
  }
}

export type DriveListFilter = 'videos' | 'dramaku_folder' | 'all';

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';
const DRAMAKU_FOLDER_NAME = 'Dramaku Videos';
const FOLDER_MIME = 'application/vnd.google-apps.folder';

function escapeDriveQuery(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

async function parseDriveError(res: Response): Promise<Error> {
  if (res.status === 401) {
    return new DriveAuthError();
  }
  let detail = `Permintaan Google Drive gagal (HTTP ${res.status}).`;
  try {
    const data = await res.json();
    const apiMessage = data?.error?.message;
    if (typeof apiMessage === 'string' && apiMessage.trim()) {
      detail = apiMessage;
    }
  } catch {
    // Keep default message
  }
  return new Error(detail);
}

export function getDriveEmbedUrl(fileId: string): string {
  return `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/preview`;
}

export function isDriveVideoFile(file: DriveFile): boolean {
  if (file.mimeType.startsWith('video/')) return true;
  return /\.(mp4|webm|mov|m4v|mkv|ogg|avi)$/i.test(file.name);
}

export async function getDriveStorageQuota(token: string): Promise<DriveQuotaInfo> {
  const res = await fetch(`${DRIVE_API_BASE}/about?fields=user(displayName,emailAddress,photoLink),storageQuota(limit,usage,usageInDrive)`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
  if (!res.ok) {
    throw await parseDriveError(res);
  }
  return res.json() as Promise<DriveQuotaInfo>;
}

export async function ensureDramakuFolder(token: string): Promise<string> {
  const q = `mimeType = '${FOLDER_MIME}' and name = '${escapeDriveQuery(DRAMAKU_FOLDER_NAME)}' and trashed = false`;
  const searchRes = await fetch(
    `${DRIVE_API_BASE}/files?q=${encodeURIComponent(q)}&fields=files(id,name)&pageSize=1&spaces=drive`,
    {
      headers: { Authorization: `Bearer ${token}` }
    }
  );

  if (!searchRes.ok) {
    throw await parseDriveError(searchRes);
  }

  const searchData = (await searchRes.json()) as { files?: Array<{ id: string }> };
  const existingId = searchData.files?.[0]?.id;
  if (existingId) {
    return existingId;
  }

  const createRes = await fetch(`${DRIVE_API_BASE}/files?fields=id,name`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      name: DRAMAKU_FOLDER_NAME,
      mimeType: FOLDER_MIME
    })
  });

  if (!createRes.ok) {
    throw await parseDriveError(createRes);
  }

  const created = (await createRes.json()) as { id: string };
  return created.id;
}

export async function findDramakuFolderId(token: string): Promise<string | null> {
  const q = `mimeType = '${FOLDER_MIME}' and name = '${escapeDriveQuery(DRAMAKU_FOLDER_NAME)}' and trashed = false`;
  const res = await fetch(
    `${DRIVE_API_BASE}/files?q=${encodeURIComponent(q)}&fields=files(id,name)&pageSize=1&spaces=drive`,
    {
      headers: { Authorization: `Bearer ${token}` }
    }
  );
  if (!res.ok) {
    throw await parseDriveError(res);
  }
  const data = (await res.json()) as { files?: Array<{ id: string }> };
  return data.files?.[0]?.id || null;
}

export async function listDriveFiles(
  token: string,
  options: {
    searchQuery?: string;
    filter?: DriveListFilter;
    folderId?: string | null;
    pageToken?: string;
    pageSize?: number;
  } = {}
): Promise<DriveListResult> {
  const { searchQuery = '', filter = 'videos', folderId, pageToken, pageSize = 24 } = options;
  const clauses: string[] = ['trashed = false'];

  if (filter === 'videos') {
    clauses.push(`mimeType contains 'video/'`);
  } else if (filter === 'dramaku_folder') {
    if (!folderId) {
      return { files: [] };
    }
    clauses.push(`'${escapeDriveQuery(folderId)}' in parents`);
  }

  const trimmedSearch = searchQuery.trim();
  if (trimmedSearch) {
    clauses.push(`name contains '${escapeDriveQuery(trimmedSearch)}'`);
  }

  const params = new URLSearchParams({
    q: clauses.join(' and '),
    pageSize: String(pageSize),
    orderBy: 'modifiedTime desc',
    fields:
      'nextPageToken,files(id,name,mimeType,size,modifiedTime,thumbnailLink,webViewLink,webContentLink,iconLink,shared,parents,videoMediaMetadata(width,height,durationMillis))'
  });

  if (pageToken) {
    params.set('pageToken', pageToken);
  }

  const res = await fetch(`${DRIVE_API_BASE}/files?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  if (!res.ok) {
    throw await parseDriveError(res);
  }

  const data = (await res.json()) as DriveListResult;
  return {
    files: Array.isArray(data.files) ? data.files : [],
    nextPageToken: data.nextPageToken
  };
}

export async function setFilePublicReader(token: string, fileId: string): Promise<void> {
  const res = await fetch(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}/permissions`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        role: 'reader',
        type: 'anyone'
      })
    }
  );
  if (!res.ok) {
    throw await parseDriveError(res);
  }
}

export async function renameDriveFile(
  token: string,
  fileId: string,
  newName: string
): Promise<DriveFile> {
  const cleaned = newName.trim();
  if (!cleaned) {
    throw new Error('Nama file tidak boleh kosong.');
  }
  const res = await fetch(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType,size,modifiedTime,thumbnailLink,webViewLink,shared,videoMediaMetadata(width,height,durationMillis)`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ name: cleaned })
    }
  );
  if (!res.ok) {
    throw await parseDriveError(res);
  }
  return res.json() as Promise<DriveFile>;
}

export async function trashDriveFile(token: string, fileId: string): Promise<void> {
  const res = await fetch(`${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ trashed: true })
  });
  if (!res.ok) {
    throw await parseDriveError(res);
  }
}

export async function uploadVideoToDriveResumable(
  token: string,
  file: File,
  options: {
    folderId?: string;
    makePublic?: boolean;
    onProgress?: (percent: number) => void;
  } = {}
): Promise<DriveFile> {
  const { folderId, makePublic = false, onProgress } = options;
  const contentType = file.type || 'video/mp4';

  const metadata: { name: string; mimeType: string; parents?: string[] } = {
    name: file.name,
    mimeType: contentType
  };
  if (folderId) {
    metadata.parents = [folderId];
  }

  // Step 1: Initiate resumable upload session
  const initRes = await fetch(
    `${DRIVE_UPLOAD_BASE}/files?uploadType=resumable&fields=id,name,mimeType,size,modifiedTime,thumbnailLink,webViewLink,shared,videoMediaMetadata(width,height,durationMillis)`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Type': contentType,
        'X-Upload-Content-Length': String(file.size)
      },
      body: JSON.stringify(metadata)
    }
  );

  if (!initRes.ok) {
    throw await parseDriveError(initRes);
  }

  const uploadUrl = initRes.headers.get('Location');
  if (!uploadUrl) {
    throw new Error('Google Drive tidak mengembalikan sesi upload yang valid.');
  }

  // Step 2: Upload binary file via XHR for real progress tracking
  const uploadedFile = await new Promise<DriveFile>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl, true);
    xhr.setRequestHeader('Content-Type', contentType);

    xhr.upload.onprogress = event => {
      if (event.lengthComputable && onProgress) {
        const pct = Math.min(96, Math.round((event.loaded / event.total) * 96));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      if (xhr.status === 401) {
        reject(new DriveAuthError());
        return;
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const parsed = JSON.parse(xhr.responseText) as DriveFile;
          resolve(parsed);
        } catch {
          reject(new Error('Respons upload Google Drive tidak dapat dibaca.'));
        }
      } else {
        let msg = `Upload ke Google Drive gagal (HTTP ${xhr.status}).`;
        try {
          const errData = JSON.parse(xhr.responseText);
          if (typeof errData?.error?.message === 'string') {
            msg = errData.error.message;
          }
        } catch {
          // Keep default error
        }
        reject(new Error(msg));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Koneksi terputus saat mengunggah video ke Google Drive.'));
    };

    xhr.send(file);
  });

  if (makePublic) {
    await setFilePublicReader(token, uploadedFile.id);
    uploadedFile.shared = true;
  }

  if (onProgress) onProgress(100);
  return uploadedFile;
}
