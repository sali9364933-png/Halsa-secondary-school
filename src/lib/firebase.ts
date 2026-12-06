import { useEffect, useState } from 'react';
import { getApps, initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  inMemoryPersistence,
  sendEmailVerification,
  setPersistence,
  signOut,
} from 'firebase/auth';
import {
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  getStorage,
  ref,
  uploadBytesResumable,
} from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);
storage.maxUploadRetryTime = 5000;
storage.maxOperationRetryTime = 5000;

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const SUPER_ADMIN_EMAIL = 'asbcompany24@gmail.com';
export const ADMIN_USERNAME_DOMAIN = 'admin.halsaschool.local';
export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const FIRESTORE_MEDIA_PREFIX = 'firestore-media://';

export function formatAdminIdentity(email?: string | null): string {
  if (!email) return '';
  const suffix = `@${ADMIN_USERNAME_DOMAIN}`;
  if (email.toLowerCase().endsWith(suffix)) {
    return email.slice(0, -suffix.length);
  }
  return email;
}

export async function createSecondaryAdminAccount(
  email: string,
  password: string,
  sendVerification = true
): Promise<{ uid: string; email: string; verificationSent: boolean }> {
  const existing = getApps().find((a) => a.name === 'AdminAccountCreator');
  const secondaryApp =
    existing ?? initializeApp(firebaseConfig, 'AdminAccountCreator');
  const secondaryAuth = getAuth(secondaryApp);
  await setPersistence(secondaryAuth, inMemoryPersistence);

  const cred = await createUserWithEmailAndPassword(
    secondaryAuth,
    email,
    password
  );
  let verificationSent = false;
  if (sendVerification) {
    try {
      await sendEmailVerification(cred.user);
      verificationSent = true;
    } catch {
      verificationSent = false;
    }
  }

  const created = {
    uid: cred.user.uid,
    email: cred.user.email || email,
    verificationSent,
  };

  try {
    await signOut(secondaryAuth);
  } catch {
    // Ignore secondary auth sign-out failure
  }

  return created;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
  rethrow = false
): FirestoreErrorInfo {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  if (rethrow) {
    throw new Error(JSON.stringify(errInfo));
  }
  return errInfo;
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    return true;
  }
}

export function generateSafeId(prefix = 'item'): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 20) || 'item';
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : Math.random().toString(36).slice(2, 12);
  return `${cleanPrefix}_${Date.now()}_${rand}`;
}

export function slugifyCategory(input: string): string {
  const slug = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return slug || `cat-${Date.now().toString(36)}`;
}

export interface UploadResult {
  downloadUrl: string;
  storagePath: string;
  fileName: string;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}

async function compressImageToDataUrl(
  file: File
): Promise<{ dataUrl: string; mimeType: 'image/jpeg' | 'image/png' | 'image/webp' }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Invalid image file.'));
      el.src = objectUrl;
    });

    const attempts = [
      { maxDim: 1600, quality: 0.84 },
      { maxDim: 1280, quality: 0.76 },
      { maxDim: 1024, quality: 0.65 },
      { maxDim: 800, quality: 0.55 },
    ];

    for (const attempt of attempts) {
      const scale = Math.min(1, attempt.maxDim / Math.max(img.width, img.height, 1));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas compression unavailable.');
      ctx.drawImage(img, 0, 0, w, h);

      const mimeType: 'image/jpeg' | 'image/png' | 'image/webp' =
        file.type === 'image/png' && file.size < 250_000
          ? 'image/png'
          : 'image/jpeg';
      const dataUrl = canvas.toDataURL(mimeType, attempt.quality);
      if (dataUrl.length <= 860_000) {
        return { dataUrl, mimeType };
      }
    }
    throw new Error('Compressed image still exceeds size limit.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export type SchoolUploadFolder =
  | 'notices'
  | 'activities'
  | 'events'
  | 'gallery'
  | 'branding'
  | 'routines'
  | 'results';

function tryUploadToFirebaseStorage(
  file: File,
  folder: SchoolUploadFolder,
  onProgress?: (pct: number) => void
): Promise<UploadResult> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._\-]/g, '_').slice(0, 100);
  const storagePath = `school/${folder}/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, storagePath);

  return new Promise((resolve, reject) => {
    let settled = false;
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
    });

    const timeoutId = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        try {
          task.cancel();
        } catch {
          // Ignore cancel error
        }
        reject(new Error('Storage upload timed out.'));
      }
    }, 5500);

    task.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.totalBytes > 0 && onProgress) {
          onProgress(
            Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100)
          );
        }
      },
      (error) => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timeoutId);
          reject(error);
        }
      },
      async () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeoutId);
        try {
          const downloadUrl = await getDownloadURL(task.snapshot.ref);
          resolve({ downloadUrl, storagePath, fileName: file.name });
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

const mediaUrlCache = new Map<string, string>();

export function extractFirestoreMediaId(value?: string): string | null {
  if (!value || !value.startsWith(FIRESTORE_MEDIA_PREFIX)) return null;
  const id = value.slice(FIRESTORE_MEDIA_PREFIX.length).trim();
  return /^[a-zA-Z0-9_\-]+$/.test(id) ? id : null;
}

export async function resolveMediaUrl(url?: string): Promise<string> {
  if (!url) return '';
  const mediaId = extractFirestoreMediaId(url);
  if (!mediaId) return url;
  const cached = mediaUrlCache.get(mediaId);
  if (cached) return cached;
  try {
    const snap = await getDoc(doc(db, 'media', mediaId));
    if (snap.exists()) {
      const dataUrl = String(snap.data()?.dataUrl || '');
      if (dataUrl) {
        mediaUrlCache.set(mediaId, dataUrl);
        return dataUrl;
      }
    }
  } catch (err) {
    console.warn('Could not resolve media document:', err);
  }
  return '';
}

export function useResolvedMediaUrl(url?: string): string {
  const initialId = extractFirestoreMediaId(url);
  const [resolved, setResolved] = useState<string>(() => {
    if (!url) return '';
    if (initialId) return mediaUrlCache.get(initialId) || '';
    return url;
  });

  useEffect(() => {
    if (!url) {
      setResolved('');
      return;
    }
    const mediaId = extractFirestoreMediaId(url);
    if (!mediaId) {
      setResolved(url);
      return;
    }
    const cached = mediaUrlCache.get(mediaId);
    if (cached) {
      setResolved(cached);
      return;
    }
    let active = true;
    resolveMediaUrl(url).then((result) => {
      if (active) setResolved(result);
    });
    return () => {
      active = false;
    };
  }, [url]);

  return resolved;
}

export function usePlayableMediaUrl(url?: string): string {
  const resolved = useResolvedMediaUrl(url);
  const [blobUrl, setBlobUrl] = useState<string>('');

  useEffect(() => {
    if (!resolved || !/^data:application\/pdf(?:;[^,]*)?;base64,/i.test(resolved)) {
      setBlobUrl('');
      return;
    }

    let objectUrl = '';
    try {
      const commaIdx = resolved.indexOf(',');
      if (commaIdx !== -1) {
        const b64 = resolved.slice(commaIdx + 1).replace(/\s/g, '');
        const binStr = atob(b64);
        const bytes = new Uint8Array(binStr.length);
        for (let i = 0; i < binStr.length; i++) {
          bytes[i] = binStr.charCodeAt(i);
        }
        const blob = new Blob([bytes], { type: 'application/pdf' });
        objectUrl = URL.createObjectURL(blob);
        setBlobUrl(objectUrl);
      } else {
        setBlobUrl('');
      }
    } catch {
      setBlobUrl('');
    }

    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [resolved]);

  return blobUrl || resolved;
}

export async function uploadSchoolFile(
  file: File,
  folder: SchoolUploadFolder,
  onProgress?: (pct: number) => void
): Promise<UploadResult> {
  if (!auth.currentUser) {
    throw new Error('Please sign in as an authorized administrator first.');
  }

  const maxBytes = 15 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error('File exceeds 15 MB limit.');
  }

  const isImage = file.type.startsWith('image/');
  const isPdf = file.type === 'application/pdf';
  if (!isImage && !isPdf) {
    throw new Error('Only image files and PDF documents are supported.');
  }

  if (onProgress) onProgress(10);

  // Try Firebase Storage first (5.5s timeout). If bucket is not provisioned/authorized,
  // seamlessly persist compressed media in Cloud Firestore (/media/{mediaId}).
  try {
    return await tryUploadToFirebaseStorage(file, folder, onProgress);
  } catch {
    // Fall back to Firestore media storage
  }

  if (onProgress) onProgress(45);

  let dataUrl = '';
  let mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif' | 'application/pdf' =
    'image/jpeg';

  if (isImage) {
    const compressed = await compressImageToDataUrl(file);
    dataUrl = compressed.dataUrl;
    mimeType = compressed.mimeType;
  } else {
    dataUrl = await readFileAsDataUrl(file);
    mimeType = 'application/pdf';
    if (dataUrl.length > 940_000) {
      throw new Error(
        'PDF file is larger than 680 KB and Firebase Storage is not enabled. Please upload a PDF under 680 KB or paste a PDF URL.'
      );
    }
  }

  if (onProgress) onProgress(80);

  const mediaId = generateSafeId('med');
  await setDoc(doc(db, 'media', mediaId), {
    dataUrl,
    mimeType,
    fileName: file.name.slice(0, 255) || 'upload',
    folder,
    authorId: auth.currentUser.uid,
    createdAt: serverTimestamp(),
  });

  mediaUrlCache.set(mediaId, dataUrl);
  if (onProgress) onProgress(100);

  const refUri = `${FIRESTORE_MEDIA_PREFIX}${mediaId}`;
  return {
    downloadUrl: refUri,
    storagePath: refUri,
    fileName: file.name,
  };
}

export async function deleteStorageObject(
  storagePath?: string,
  fallbackUrl?: string
): Promise<void> {
  const mediaId =
    extractFirestoreMediaId(storagePath) || extractFirestoreMediaId(fallbackUrl);
  if (mediaId) {
    mediaUrlCache.delete(mediaId);
    try {
      await deleteDoc(doc(db, 'media', mediaId));
    } catch (err) {
      console.warn('Could not delete Firestore media document:', err);
    }
    return;
  }

  if (!storagePath || !storagePath.startsWith('school/')) return;
  try {
    await deleteObject(ref(storage, storagePath));
  } catch (err) {
    console.warn('Could not delete storage object (may not exist):', err);
  }
}
