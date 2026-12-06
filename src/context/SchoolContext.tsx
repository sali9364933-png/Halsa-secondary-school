import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  User,
  getRedirectResult,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_ACTIVITIES,
  DEFAULT_CATEGORIES,
  DEFAULT_EVENTS,
  DEFAULT_EXAM_RESULTS,
  DEFAULT_EXAM_ROUTINES,
  DEFAULT_GALLERY,
  DEFAULT_NOTICES,
  DEFAULT_SCHOOL_INFO,
  SCHOOL_PHOTOS,
  replaceLegacyImageUrl,
} from '../data/defaultSchoolData';
import {
  ADMIN_USERNAME_DOMAIN,
  FIREBASE_PROJECT_ID,
  OperationType,
  SUPER_ADMIN_EMAIL,
  auth,
  createSecondaryAdminAccount,
  db,
  googleProvider,
  handleFirestoreError,
  testConnection,
} from '../lib/firebase';
import {
  ActivityRecord,
  AdminUserRecord,
  AdmissionApplicationRecord,
  CategoryRecord,
  ContactMessageRecord,
  EventRecord,
  ExamResultRecord,
  ExamRoutineRecord,
  GalleryItemRecord,
  Language,
  NoticeRecord,
  SchoolInfo,
  getNormalizedImageKey,
} from '../types/school';

interface SchoolContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;

  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  authError: string | null;
  authNotice: string | null;
  clearAuthFeedback: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithPassword: (identifier: string, password: string) => Promise<boolean>;
  createAdminAccount: (
    email: string,
    password: string,
    displayName?: string
  ) => Promise<{ ok: boolean; message: string }>;
  resendVerificationEmail: () => Promise<boolean>;
  refreshAuthSession: () => Promise<void>;
  signOutAdmin: () => Promise<void>;

  loadingData: boolean;
  schoolInfoExistsInDb: boolean;
  schoolInfo: SchoolInfo;
  categories: CategoryRecord[];
  notices: NoticeRecord[];
  examRoutines: ExamRoutineRecord[];
  examResults: ExamResultRecord[];
  activities: ActivityRecord[];
  events: EventRecord[];
  gallery: GalleryItemRecord[];
  contactMessages: ContactMessageRecord[];
  admissionApplications: AdmissionApplicationRecord[];
  admins: AdminUserRecord[];

  seedDefaultDataToFirestore: (excludeIds?: Set<string>) => Promise<void>;
  ensureSeeded: (excludeId?: string) => Promise<void>;
  dismissDefaultId: (id: string) => void;
}

const SchoolContext = createContext<SchoolContextValue | null>(null);

export const SchoolProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('halsa_lang');
      return saved === 'bn' ? 'bn' : 'en';
    } catch {
      return 'en';
    }
  });

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      localStorage.setItem('halsa_lang', next);
    } catch {
      // Ignore storage failure
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'en' ? 'bn' : 'en');
  }, [lang, setLang]);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [schoolInfoExistsInDb, setSchoolInfoExistsInDb] = useState(false);
  const [dbSchoolInfo, setDbSchoolInfo] = useState<SchoolInfo | null>(null);
  const [dbCategories, setDbCategories] = useState<CategoryRecord[] | null>(null);
  const [dbNotices, setDbNotices] = useState<NoticeRecord[] | null>(null);
  const [dbExamRoutines, setDbExamRoutines] = useState<ExamRoutineRecord[] | null>(null);
  const [dbExamResults, setDbExamResults] = useState<ExamResultRecord[] | null>(null);
  const [dbActivities, setDbActivities] = useState<ActivityRecord[] | null>(null);
  const [dbEvents, setDbEvents] = useState<EventRecord[] | null>(null);
  const [dbGallery, setDbGallery] = useState<GalleryItemRecord[] | null>(null);
  const [contactMessages, setContactMessages] = useState<ContactMessageRecord[]>([]);
  const [admissionApplications, setAdmissionApplications] = useState<AdmissionApplicationRecord[]>([]);
  const [admins, setAdmins] = useState<AdminUserRecord[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [dismissedDefaultIds, setDismissedDefaultIds] = useState<Set<string>>(
    () => new Set()
  );

  const dismissedIdsRef = useRef<Set<string>>(new Set());
  const existingDocIdsRef = useRef<Set<string>>(new Set());
  const autoSeedAttemptedRef = useRef(false);
  const photoPackSyncAttemptedRef = useRef(false);
  const seedPromiseRef = useRef<Promise<void> | null>(null);

  useEffect(() => {
    void testConnection();
    void getRedirectResult(auth).catch((err) => {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        setAuthError(
          `ডোমেইন (${host}) অনুমোদিত নয়। Firebase Console (${FIREBASE_PROJECT_ID}) → Authentication → Settings → Authorized domains-এ "${host}" যোগ করুন।`
        );
      } else if (err instanceof Error && err.message) {
        setAuthError(err.message);
      }
    });
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);
      if (!nextUser) {
        setIsAdmin(false);
        setIsSuperAdmin(false);
        setAuthReady(true);
        return;
      }

      const emailVerified = nextUser.emailVerified === true;
      const superAdminMatch =
        emailVerified &&
        (nextUser.email || '').toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();

      if (superAdminMatch) {
        setIsSuperAdmin(true);
        setIsAdmin(true);
        setAuthReady(true);
        return;
      }

      setIsSuperAdmin(false);
      try {
        const adminDoc = await getDoc(doc(db, 'admins', nextUser.uid));
        setIsAdmin(adminDoc.exists());
      } catch {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });

    return () => unsub();
  }, []);

  // Subscribe to public schoolInfo & categories immediately
  useEffect(() => {
    const unsubInfo = onSnapshot(
      doc(db, 'settings', 'schoolInfo'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<SchoolInfo>;
          setSchoolInfoExistsInDb(true);
          setDbSchoolInfo({
            ...DEFAULT_SCHOOL_INFO,
            ...data,
            logoUrl: data.logoUrl?.trim()
              ? data.logoUrl
              : DEFAULT_SCHOOL_INFO.logoUrl,
            heroImageUrl: data.heroImageUrl
              ? replaceLegacyImageUrl(data.heroImageUrl)
              : DEFAULT_SCHOOL_INFO.heroImageUrl,
            headteacherPhotoUrl:
              data.headteacherPhotoUrl &&
              data.headteacherPhotoUrl !== SCHOOL_PHOTOS.prizeCeremony
                ? replaceLegacyImageUrl(data.headteacherPhotoUrl)
                : DEFAULT_SCHOOL_INFO.headteacherPhotoUrl,
          });
        } else {
          setSchoolInfoExistsInDb(false);
          setDbSchoolInfo(null);
        }
        setLoadingData(false);
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, 'settings/schoolInfo');
        setLoadingData(false);
      }
    );

    const unsubCategories = onSnapshot(
      query(
        collection(db, 'categories'),
        where('scope', 'in', ['notice', 'activity', 'gallery'])
      ),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CategoryRecord, 'id'>),
        }));
        setDbCategories(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'categories');
      }
    );

    return () => {
      unsubInfo();
      unsubCategories();
    };
  }, []);

  // Subscribe to Notices, Activities, Events, Gallery (admin gets all if isAdmin, public gets published only)
  useEffect(() => {
    if (!authReady) return;

    const noticesRef = isAdmin
      ? collection(db, 'notices')
      : query(collection(db, 'notices'), where('isPublished', '==', true));

    const activitiesRef = isAdmin
      ? collection(db, 'activities')
      : query(collection(db, 'activities'), where('isPublished', '==', true));

    const eventsRef = isAdmin
      ? collection(db, 'events')
      : query(collection(db, 'events'), where('isPublished', '==', true));

    const galleryRef = isAdmin
      ? collection(db, 'gallery')
      : query(collection(db, 'gallery'), where('isPublished', '==', true));

    const routinesRef = isAdmin
      ? collection(db, 'examRoutines')
      : query(collection(db, 'examRoutines'), where('isPublished', '==', true));

    const resultsRef = isAdmin
      ? collection(db, 'examResults')
      : query(collection(db, 'examResults'), where('isPublished', '==', true));

    const unsubNotices = onSnapshot(
      noticesRef,
      (snap) => {
        const items = snap.docs
          .map((d) => {
            const raw = d.data() as Omit<NoticeRecord, 'id'>;
            return {
              id: d.id,
              ...raw,
              attachmentUrl: replaceLegacyImageUrl(raw.attachmentUrl),
            };
          })
          .sort((a, b) => {
            if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
            const dateCmp = (b.publishedDate || '').localeCompare(a.publishedDate || '');
            if (dateCmp !== 0) return dateCmp;
            return (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0);
          });
        setDbNotices(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'notices')
    );

    const unsubRoutines = onSnapshot(
      routinesRef,
      (snap) => {
        const items = snap.docs
          .map((d) => {
            const raw = d.data() as Omit<ExamRoutineRecord, 'id'>;
            return {
              id: d.id,
              ...raw,
              scheduleRows: Array.isArray(raw.scheduleRows) ? raw.scheduleRows : [],
              attachmentUrl: replaceLegacyImageUrl(raw.attachmentUrl),
            };
          })
          .sort((a, b) => {
            const dateCmp = (b.publishedDate || '').localeCompare(a.publishedDate || '');
            if (dateCmp !== 0) return dateCmp;
            return (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0);
          });
        setDbExamRoutines(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'examRoutines')
    );

    const unsubResults = onSnapshot(
      resultsRef,
      (snap) => {
        const items = snap.docs
          .map((d) => {
            const raw = d.data() as Omit<ExamResultRecord, 'id'>;
            return {
              id: d.id,
              ...raw,
              studentRows: Array.isArray(raw.studentRows) ? raw.studentRows : [],
              attachmentUrl: replaceLegacyImageUrl(raw.attachmentUrl),
            };
          })
          .sort((a, b) => {
            const dateCmp = (b.publishedDate || '').localeCompare(a.publishedDate || '');
            if (dateCmp !== 0) return dateCmp;
            return (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0);
          });
        setDbExamResults(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'examResults')
    );

    const unsubActivities = onSnapshot(
      activitiesRef,
      (snap) => {
        const items = snap.docs
          .map((d) => {
            const raw = d.data() as Omit<ActivityRecord, 'id'>;
            return {
              id: d.id,
              ...raw,
              imageUrl: replaceLegacyImageUrl(raw.imageUrl),
            };
          })
          .sort((a, b) => {
            const dateCmp = (b.activityDate || '').localeCompare(a.activityDate || '');
            if (dateCmp !== 0) return dateCmp;
            return (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0);
          });
        setDbActivities(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'activities')
    );

    const unsubEvents = onSnapshot(
      eventsRef,
      (snap) => {
        const items = snap.docs
          .map((d) => {
            const raw = d.data() as Omit<EventRecord, 'id'>;
            return {
              id: d.id,
              ...raw,
              imageUrl: replaceLegacyImageUrl(raw.imageUrl),
            };
          })
          .sort((a, b) => {
            const dateCmp = (b.eventDate || '').localeCompare(a.eventDate || '');
            if (dateCmp !== 0) return dateCmp;
            return (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0);
          });
        setDbEvents(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'events')
    );

    const unsubGallery = onSnapshot(
      galleryRef,
      (snap) => {
        const items = snap.docs
          .map((d) => {
            const raw = d.data() as Omit<GalleryItemRecord, 'id'>;
            return {
              id: d.id,
              ...raw,
              imageUrl: replaceLegacyImageUrl(raw.imageUrl),
            };
          })
          .sort((a, b) => {
            const dateCmp = (b.eventDate || '').localeCompare(a.eventDate || '');
            if (dateCmp !== 0) return dateCmp;
            return (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0);
          });
        setDbGallery(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'gallery')
    );

    return () => {
      unsubNotices();
      unsubRoutines();
      unsubResults();
      unsubActivities();
      unsubEvents();
      unsubGallery();
    };
  }, [authReady, isAdmin]);

  // Admin-only subscriptions (Contact Inbox, Admission Applications & Admin Registry)
  useEffect(() => {
    if (!authReady || !isSuperAdmin) {
      setContactMessages([]);
      setAdmissionApplications([]);
      setAdmins([]);
      return;
    }

    const unsubMessages = onSnapshot(
      collection(db, 'contactMessages'),
      (snap) => {
        const items = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ContactMessageRecord, 'id'>),
          }))
          .sort((a, b) => {
            const ta = a.createdAt?.toMillis?.() ?? 0;
            const tb = b.createdAt?.toMillis?.() ?? 0;
            return tb - ta;
          });
        setContactMessages(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'contactMessages')
    );

    const unsubAdmissions = onSnapshot(
      collection(db, 'admissionApplications'),
      (snap) => {
        const items = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<AdmissionApplicationRecord, 'id'>),
          }))
          .sort((a, b) => {
            const ta = a.createdAt?.toMillis?.() ?? 0;
            const tb = b.createdAt?.toMillis?.() ?? 0;
            return tb - ta;
          });
        setAdmissionApplications(items);
      },
      (err) =>
        handleFirestoreError(err, OperationType.LIST, 'admissionApplications')
    );

    const unsubAdmins = onSnapshot(
      collection(db, 'admins'),
      (snap) => {
        const items = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AdminUserRecord, 'id'>),
        }));
        setAdmins(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'admins')
    );

    return () => {
      unsubMessages();
      unsubAdmissions();
      unsubAdmins();
    };
  }, [authReady, isSuperAdmin]);

  const clearAuthFeedback = useCallback(() => {
    setAuthError(null);
    setAuthNotice(null);
  }, []);

  const resolveAdminEmail = (identifier: string): string => {
    const trimmed = identifier.trim();
    if (!trimmed) return '';
    const superLocalPart = SUPER_ADMIN_EMAIL.split('@')[0].toLowerCase();
    if (!trimmed.includes('@')) {
      const lower = trimmed.toLowerCase();
      if (lower === superLocalPart) {
        return SUPER_ADMIN_EMAIL;
      }
      if (/^[a-z0-9._\-]{3,40}$/.test(lower)) {
        return `${lower}@${ADMIN_USERNAME_DOMAIN}`;
      }
      return '';
    }
    return trimmed;
  };

  const formatPasswordAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation') {
      return `Firebase Console (${FIREBASE_PROJECT_ID}) → Authentication → Sign-in method-এ গিয়ে আগে Email/Password অপশনটি Enable করুন।`;
    }
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found'
    ) {
      return 'ইউজারনেম/ইমেইল বা পাসওয়ার্ড সঠিক নয়।';
    }
    if (code === 'auth/invalid-email') {
      return 'অনুগ্রহ করে সঠিক ইমেইল বা ইউজারনেম লিখুন।';
    }
    if (code === 'auth/email-already-in-use') {
      return 'এই ইমেইলটি আগে থেকেই রেজিস্টার্ড রয়েছে।';
    }
    if (code === 'auth/weak-password') {
      return 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।';
    }
    if (code === 'auth/too-many-requests') {
      return 'অনেকবার চেষ্টা করা হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।';
    }
    return err instanceof Error ? err.message : 'Sign in failed';
  };

  const evaluateUserAuthorization = useCallback(async (targetUser: User | null) => {
    if (!targetUser) {
      setIsAdmin(false);
      setIsSuperAdmin(false);
      return;
    }
    const emailVerified = targetUser.emailVerified === true;
    const superAdminMatch =
      emailVerified &&
      (targetUser.email || '').toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();

    if (superAdminMatch) {
      setIsSuperAdmin(true);
      setIsAdmin(true);
      return;
    }

    setIsSuperAdmin(false);
    try {
      const adminDoc = await getDoc(doc(db, 'admins', targetUser.uid));
      setIsAdmin(adminDoc.exists());
    } catch {
      setIsAdmin(false);
    }
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setAuthNotice(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-blocked') {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          const rMsg =
            redirectErr instanceof Error ? redirectErr.message : 'Sign in failed';
          setAuthError(rMsg);
          return;
        }
      }
      if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        setAuthError(
          `ডোমেইন (${host}) অনুমোদিত নয়। Firebase Console (${FIREBASE_PROJECT_ID}) → Authentication → Settings → Authorized domains-এ "${host}" যোগ করুন অথবা Email/Password দিয়ে লগইন করুন।`
        );
        return;
      }
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('লগইন পপ-আপ বন্ধ করা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
        return;
      }
      const msg = err instanceof Error ? err.message : 'Sign in failed';
      setAuthError(msg);
    }
  }, []);

  const signInWithPassword = useCallback(
    async (identifier: string, password: string): Promise<boolean> => {
      setAuthError(null);
      setAuthNotice(null);
      const email = resolveAdminEmail(identifier);
      if (!email || !email.includes('@')) {
        setAuthError('অনুগ্রহ করে সঠিক ইমেইল বা ইউজারনেম দিন।');
        return false;
      }
      if (!password || password.length < 6) {
        setAuthError('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
        return false;
      }
      try {
        await signInWithEmailAndPassword(auth, email, password);
        return true;
      } catch (err) {
        setAuthError(formatPasswordAuthError(err));
        return false;
      }
    },
    []
  );

  const createAdminAccount = useCallback(
    async (
      rawIdentifier: string,
      password: string,
      displayName?: string
    ): Promise<{ ok: boolean; message: string }> => {
      if (!auth.currentUser || !isSuperAdmin) {
        return {
          ok: false,
          message: 'শুধুমাত্র সুপার অ্যাডমিন নতুন অ্যাডমিন যুক্ত করতে পারবেন।',
        };
      }
      const trimmed = rawIdentifier.trim();
      if (!trimmed) {
        return {
          ok: false,
          message: 'অনুগ্রহ করে একটি ইউজারনেম বা ইমেইল ঠিকানা দিন।',
        };
      }

      const superLocalPart = SUPER_ADMIN_EMAIL.split('@')[0].toLowerCase();
      let username = '';
      let authEmail = trimmed;
      let isUsernameOnly = false;

      if (!trimmed.includes('@')) {
        const lower = trimmed.toLowerCase();
        if (lower === superLocalPart) {
          return {
            ok: false,
            message: 'এই ইউজারনেমটি সুপার অ্যাডমিনের জন্য সংরক্ষিত। অন্য একটি ইউজারনেম দিন।',
          };
        }
        if (!/^[a-z0-9._\-]{3,40}$/.test(lower)) {
          return {
            ok: false,
            message: 'ইউজারনেম কমপক্ষে ৩ অক্ষরের হতে হবে এবং শুধুমাত্র ইংরেজি অক্ষর, সংখ্যা, ডট (.), _ বা - ব্যবহার করা যাবে।',
          };
        }
        username = lower;
        authEmail = `${lower}@${ADMIN_USERNAME_DOMAIN}`;
        isUsernameOnly = true;
      } else if (trimmed.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()) {
        return {
          ok: false,
          message: 'সুপার অ্যাডমিন ইমেইল আগে থেকেই অনুমোদিত।',
        };
      }

      if (!password || password.length < 6) {
        return {
          ok: false,
          message: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।',
        };
      }
      try {
        const created = await createSecondaryAdminAccount(
          authEmail,
          password,
          !isUsernameOnly
        );
        await setDoc(doc(db, 'admins', created.uid), {
          uid: created.uid,
          email: created.email,
          ...(username ? { username } : {}),
          displayName: (displayName || '').trim().slice(0, 120),
          addedBy: auth.currentUser.uid,
          createdAt: serverTimestamp(),
        });
        return {
          ok: true,
          message: isUsernameOnly
            ? `নতুন অ্যাডমিন যুক্ত হয়েছে! ইউজারনেম: "${username}" — এখন এই ইউজারনেম ও পাসওয়ার্ড দিয়ে সরাসরি সাইন ইন করা যাবে।`
            : `নতুন অ্যাডমিন (${created.email}) যুক্ত হয়েছে এবং এই ইমেইল ও পাসওয়ার্ড দিয়ে সাইন ইন করা যাবে।`,
        };
      } catch (err) {
        return {
          ok: false,
          message: formatPasswordAuthError(err),
        };
      }
    },
    [isSuperAdmin]
  );

  const resendVerificationEmail = useCallback(async (): Promise<boolean> => {
    setAuthError(null);
    setAuthNotice(null);
    if (!auth.currentUser) return false;
    try {
      await sendEmailVerification(auth.currentUser);
      setAuthNotice(
        `${auth.currentUser.email} ঠিকানায় ভেরিফিকেশন লিংক পাঠানো হয়েছে। লিংকে ক্লিক করার পর নিচের "ভেরিফাই সম্পন্ন হয়েছে" বাটনে চাপ দিন।`
      );
      return true;
    } catch (err) {
      setAuthError(formatPasswordAuthError(err));
      return false;
    }
  }, []);

  const refreshAuthSession = useCallback(async () => {
    setAuthError(null);
    if (!auth.currentUser) return;
    try {
      await reload(auth.currentUser);
      await auth.currentUser.getIdToken(true);
      const refreshed = auth.currentUser;
      setUser(refreshed);
      await evaluateUserAuthorization(refreshed);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Could not refresh session.'
      );
    }
  }, [evaluateUserAuthorization]);

  const signOutAdmin = useCallback(async () => {
    setAuthError(null);
    setAuthNotice(null);
    await signOut(auth);
  }, []);

  const dismissDefaultId = useCallback((id: string) => {
    if (!id) return;
    dismissedIdsRef.current.add(id);
    setDismissedDefaultIds(new Set(dismissedIdsRef.current));
  }, []);

  const seedDefaultDataToFirestore = useCallback(
    async (excludeIds?: Set<string>) => {
      if (!auth.currentUser || !isAdmin) {
        throw new Error('Authorized administrator authentication required.');
      }
      if (seedPromiseRef.current) {
        return seedPromiseRef.current;
      }

      const run = async () => {
        const uid = auth.currentUser!.uid;
        const skipped = new Set<string>(dismissedIdsRef.current);
        existingDocIdsRef.current.forEach((id) => skipped.add(id));
        if (excludeIds) {
          excludeIds.forEach((id) => skipped.add(id));
        }

        const batch = writeBatch(db);

        if (!schoolInfoExistsInDb) {
          const { updatedAt: _u, ...infoPayload } = DEFAULT_SCHOOL_INFO;
          batch.set(doc(db, 'settings', 'schoolInfo'), {
            ...infoPayload,
            updatedAt: serverTimestamp(),
          });
        }

        for (const cat of DEFAULT_CATEGORIES) {
          if (skipped.has(cat.id)) continue;
          batch.set(doc(db, 'categories', cat.id), {
            nameEn: cat.nameEn,
            nameBn: cat.nameBn,
            slug: cat.slug,
            scope: cat.scope,
            createdBy: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        for (const notice of DEFAULT_NOTICES) {
          if (skipped.has(notice.id)) continue;
          batch.set(doc(db, 'notices', notice.id), {
            titleEn: notice.titleEn,
            titleBn: notice.titleBn || '',
            summaryEn: notice.summaryEn || '',
            summaryBn: notice.summaryBn || '',
            contentEn: notice.contentEn || '',
            contentBn: notice.contentBn || '',
            category: notice.category,
            publishedDate: notice.publishedDate,
            attachmentUrl: notice.attachmentUrl || '',
            attachmentName: notice.attachmentName || '',
            attachmentStoragePath: '',
            attachmentType: notice.attachmentType,
            isPinned: notice.isPinned,
            isPublished: notice.isPublished,
            authorId: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        for (const act of DEFAULT_ACTIVITIES) {
          if (skipped.has(act.id)) continue;
          batch.set(doc(db, 'activities', act.id), {
            section: act.section,
            category: act.category,
            titleEn: act.titleEn,
            titleBn: act.titleBn || '',
            descriptionEn: act.descriptionEn,
            descriptionBn: act.descriptionBn || '',
            activityDate: act.activityDate || '',
            timeSlot: act.timeSlot || '',
            imageUrl: act.imageUrl || '',
            imageStoragePath: '',
            videoUrl: act.videoUrl || '',
            badgeTextEn: act.badgeTextEn || '',
            badgeTextBn: act.badgeTextBn || '',
            isPublished: act.isPublished,
            authorId: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        for (const evt of DEFAULT_EVENTS) {
          if (skipped.has(evt.id)) continue;
          batch.set(doc(db, 'events', evt.id), {
            titleEn: evt.titleEn,
            titleBn: evt.titleBn || '',
            descriptionEn: evt.descriptionEn,
            descriptionBn: evt.descriptionBn || '',
            eventDate: evt.eventDate,
            eventTime: evt.eventTime || '',
            venueEn: evt.venueEn || '',
            venueBn: evt.venueBn || '',
            category: evt.category,
            imageUrl: evt.imageUrl || '',
            imageStoragePath: '',
            videoUrl: evt.videoUrl || '',
            isFeatured: evt.isFeatured,
            isPublished: evt.isPublished,
            authorId: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        for (const item of DEFAULT_GALLERY) {
          if (skipped.has(item.id)) continue;
          batch.set(doc(db, 'gallery', item.id), {
            titleEn: item.titleEn,
            titleBn: item.titleBn || '',
            descriptionEn: item.descriptionEn || '',
            descriptionBn: item.descriptionBn || '',
            category: item.category,
            eventDate: item.eventDate,
            imageUrl: item.imageUrl,
            storagePath: '',
            videoUrl: item.videoUrl || '',
            isPublished: item.isPublished,
            authorId: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        for (const routine of DEFAULT_EXAM_ROUTINES) {
          if (skipped.has(routine.id)) continue;
          batch.set(doc(db, 'examRoutines', routine.id), {
            titleEn: routine.titleEn,
            titleBn: routine.titleBn || '',
            examName: routine.examName,
            classLevel: routine.classLevel,
            academicYear: routine.academicYear,
            publishedDate: routine.publishedDate,
            instructionsEn: routine.instructionsEn || '',
            instructionsBn: routine.instructionsBn || '',
            scheduleRows: routine.scheduleRows || [],
            attachmentUrl: routine.attachmentUrl || '',
            attachmentName: routine.attachmentName || '',
            attachmentStoragePath: '',
            attachmentType: routine.attachmentType,
            isPublished: routine.isPublished,
            authorId: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        for (const res of DEFAULT_EXAM_RESULTS) {
          if (skipped.has(res.id)) continue;
          batch.set(doc(db, 'examResults', res.id), {
            titleEn: res.titleEn,
            titleBn: res.titleBn || '',
            examName: res.examName,
            classLevel: res.classLevel,
            academicYear: res.academicYear,
            publishedDate: res.publishedDate,
            passRate: res.passRate || '',
            summaryEn: res.summaryEn || '',
            summaryBn: res.summaryBn || '',
            studentRows: res.studentRows || [],
            attachmentUrl: res.attachmentUrl || '',
            attachmentName: res.attachmentName || '',
            attachmentStoragePath: '',
            attachmentType: res.attachmentType,
            isPublished: res.isPublished,
            authorId: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        try {
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, 'batch_seed', true);
        }
      };

      seedPromiseRef.current = run().finally(() => {
        seedPromiseRef.current = null;
      });
      return seedPromiseRef.current;
    },
    [isAdmin, schoolInfoExistsInDb]
  );

  const ensureSeeded = useCallback(
    async (excludeId?: string) => {
      if (excludeId) {
        dismissDefaultId(excludeId);
      }
      if (seedPromiseRef.current) {
        await seedPromiseRef.current;
        return;
      }
      if (!schoolInfoExistsInDb && auth.currentUser && isAdmin) {
        const excludeSet = excludeId ? new Set([excludeId]) : undefined;
        await seedDefaultDataToFirestore(excludeSet);
      }
    },
    [dismissDefaultId, isAdmin, schoolInfoExistsInDb, seedDefaultDataToFirestore]
  );

  // Automatically initialize an empty Firestore database once an authorized admin signs in
  // so every record in the Admin Panel corresponds to a real, editable/deletable Firestore document.
  useEffect(() => {
    if (!authReady || !isAdmin || loadingData || autoSeedAttemptedRef.current) {
      return;
    }
    if (
      !schoolInfoExistsInDb &&
      dbNotices !== null &&
      dbNotices.length === 0 &&
      dbActivities !== null &&
      dbActivities.length === 0 &&
      dbEvents !== null &&
      dbEvents.length === 0 &&
      dbGallery !== null &&
      dbGallery.length === 0 &&
      dbCategories !== null &&
      dbCategories.length === 0
    ) {
      autoSeedAttemptedRef.current = true;
      void seedDefaultDataToFirestore().catch(() => {
        // Admin can still manually trigger seeding from the dashboard if needed
      });
    }
  }, [
    authReady,
    isAdmin,
    loadingData,
    schoolInfoExistsInDb,
    dbNotices,
    dbActivities,
    dbEvents,
    dbGallery,
    dbCategories,
    seedDefaultDataToFirestore,
  ]);

  // One-time admin sync: add any missing photos from the 5-photo batch into gallery (without
  // duplicating existing image keys) and clear cross-section duplicate default photos in
  // notices, activities, and events so the same photo is never reused across multiple sections.
  useEffect(() => {
    const hasLiveDb =
      schoolInfoExistsInDb ||
      (dbCategories !== null && dbCategories.length > 0) ||
      (dbNotices !== null && dbNotices.length > 0) ||
      (dbActivities !== null && dbActivities.length > 0) ||
      (dbEvents !== null && dbEvents.length > 0) ||
      (dbGallery !== null && dbGallery.length > 0);

    if (
      !authReady ||
      !isAdmin ||
      loadingData ||
      !hasLiveDb ||
      dbGallery === null ||
      dbActivities === null ||
      dbEvents === null ||
      dbNotices === null ||
      photoPackSyncAttemptedRef.current
    ) {
      return;
    }

    const syncFlagKey = 'halsa_unique_photos_20261206_v2';
    try {
      if (typeof window !== 'undefined' && window.localStorage.getItem(syncFlagKey) === 'done') {
        photoPackSyncAttemptedRef.current = true;
        return;
      }
    } catch {
      // ignore storage access issues
    }

    const targetGalleryIds = new Set([
      'gal_discussion_assembly',
      'gal_cricket_team',
      'gal_cricket_match',
      'gal_morning_assembly',
      'gal_meritorious_honors',
    ]);

    const existingGalleryIds = new Set(dbGallery.map((g) => g.id));
    const existingGalleryKeys = new Set(
      dbGallery.map((g) => getNormalizedImageKey(g.imageUrl)).filter(Boolean)
    );
    const defaultGalleryKeys = new Set(
      DEFAULT_GALLERY.map((g) => getNormalizedImageKey(g.imageUrl)).filter(Boolean)
    );

    const missingGallery = DEFAULT_GALLERY.filter((g) => {
      if (!targetGalleryIds.has(g.id)) return false;
      if (existingGalleryIds.has(g.id) || dismissedIdsRef.current.has(g.id)) return false;
      const key = getNormalizedImageKey(g.imageUrl);
      if (key && existingGalleryKeys.has(key)) return false;
      return true;
    });

    const duplicateActivities = dbActivities.filter((a) => {
      if (!a.id.startsWith('act_') || !a.imageUrl) return false;
      const key = getNormalizedImageKey(a.imageUrl);
      return Boolean(key && (existingGalleryKeys.has(key) || defaultGalleryKeys.has(key)));
    });

    const duplicateEvents = dbEvents.filter((evt) => {
      if (!evt.id.startsWith('evt_') || !evt.imageUrl) return false;
      const key = getNormalizedImageKey(evt.imageUrl);
      return Boolean(key && (existingGalleryKeys.has(key) || defaultGalleryKeys.has(key)));
    });

    const duplicateNotices = dbNotices.filter((ntc) => {
      if (ntc.id !== 'notice_victory_day_2026' || ntc.attachmentType !== 'image' || !ntc.attachmentUrl) {
        return false;
      }
      const key = getNormalizedImageKey(ntc.attachmentUrl);
      return Boolean(key && (existingGalleryKeys.has(key) || defaultGalleryKeys.has(key)));
    });

    photoPackSyncAttemptedRef.current = true;
    if (
      missingGallery.length === 0 &&
      duplicateActivities.length === 0 &&
      duplicateEvents.length === 0 &&
      duplicateNotices.length === 0
    ) {
      try {
        window.localStorage.setItem(syncFlagKey, 'done');
      } catch {
        // ignore
      }
      return;
    }

    const uid = auth.currentUser?.uid;
    if (!uid) return;

    const batch = writeBatch(db);
    for (const item of missingGallery) {
      batch.set(doc(db, 'gallery', item.id), {
        titleEn: item.titleEn,
        titleBn: item.titleBn || '',
        descriptionEn: item.descriptionEn || '',
        descriptionBn: item.descriptionBn || '',
        category: item.category,
        eventDate: item.eventDate,
        imageUrl: item.imageUrl,
        storagePath: '',
        videoUrl: item.videoUrl || '',
        isPublished: item.isPublished,
        authorId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const act of duplicateActivities) {
      batch.update(doc(db, 'activities', act.id), {
        imageUrl: '',
        imageStoragePath: '',
        updatedAt: serverTimestamp(),
      });
    }
    for (const evt of duplicateEvents) {
      batch.update(doc(db, 'events', evt.id), {
        imageUrl: '',
        imageStoragePath: '',
        updatedAt: serverTimestamp(),
      });
    }
    for (const ntc of duplicateNotices) {
      batch.update(doc(db, 'notices', ntc.id), {
        attachmentUrl: '',
        attachmentName: '',
        attachmentStoragePath: '',
        attachmentType: 'none',
        updatedAt: serverTimestamp(),
      });
    }

    void batch
      .commit()
      .then(() => {
        try {
          window.localStorage.setItem(syncFlagKey, 'done');
        } catch {
          // ignore
        }
      })
      .catch((err) => {
        handleFirestoreError(err, OperationType.WRITE, 'unique_photo_sync');
      });
  }, [
    authReady,
    isAdmin,
    loadingData,
    schoolInfoExistsInDb,
    dbCategories,
    dbNotices,
    dbActivities,
    dbEvents,
    dbGallery,
  ]);

  // Keep track of live document IDs currently in Firestore so partial seeds never overwrite them
  useEffect(() => {
    const next = new Set<string>();
    dbCategories?.forEach((d) => next.add(d.id));
    dbNotices?.forEach((d) => next.add(d.id));
    dbExamRoutines?.forEach((d) => next.add(d.id));
    dbExamResults?.forEach((d) => next.add(d.id));
    dbActivities?.forEach((d) => next.add(d.id));
    dbEvents?.forEach((d) => next.add(d.id));
    dbGallery?.forEach((d) => next.add(d.id));
    existingDocIdsRef.current = next;
  }, [
    dbCategories,
    dbNotices,
    dbExamRoutines,
    dbExamResults,
    dbActivities,
    dbEvents,
    dbGallery,
  ]);

  // If DB is not yet seeded and collections are empty, serve heritage defaults (minus any dismissed IDs)
  const hasAnyLiveContent =
    schoolInfoExistsInDb ||
    (dbCategories && dbCategories.length > 0) ||
    (dbNotices && dbNotices.length > 0) ||
    (dbExamRoutines && dbExamRoutines.length > 0) ||
    (dbExamResults && dbExamResults.length > 0) ||
    (dbActivities && dbActivities.length > 0) ||
    (dbEvents && dbEvents.length > 0) ||
    (dbGallery && dbGallery.length > 0);

  const schoolInfo = dbSchoolInfo ?? DEFAULT_SCHOOL_INFO;
  const categories = hasAnyLiveContent
    ? dbCategories ?? []
    : DEFAULT_CATEGORIES.filter((c) => !dismissedDefaultIds.has(c.id));
  const notices = hasAnyLiveContent
    ? dbNotices ?? []
    : DEFAULT_NOTICES.filter((n) => !dismissedDefaultIds.has(n.id));
  const examRoutines = hasAnyLiveContent
    ? dbExamRoutines ?? []
    : DEFAULT_EXAM_ROUTINES.filter((r) => !dismissedDefaultIds.has(r.id));
  const examResults = hasAnyLiveContent
    ? dbExamResults ?? []
    : DEFAULT_EXAM_RESULTS.filter((r) => !dismissedDefaultIds.has(r.id));
  const activities = hasAnyLiveContent
    ? dbActivities ?? []
    : DEFAULT_ACTIVITIES.filter((a) => !dismissedDefaultIds.has(a.id));
  const events = hasAnyLiveContent
    ? dbEvents ?? []
    : DEFAULT_EVENTS.filter((e) => !dismissedDefaultIds.has(e.id));
  const gallery = hasAnyLiveContent
    ? dbGallery ?? []
    : DEFAULT_GALLERY.filter((g) => !dismissedDefaultIds.has(g.id));

  const value = useMemo<SchoolContextValue>(
    () => ({
      lang,
      setLang,
      toggleLang,
      user,
      authReady,
      isAdmin,
      isSuperAdmin,
      authError,
      authNotice,
      clearAuthFeedback,
      signInWithGoogle,
      signInWithPassword,
      createAdminAccount,
      resendVerificationEmail,
      refreshAuthSession,
      signOutAdmin,
      loadingData,
      schoolInfoExistsInDb,
      schoolInfo,
      categories,
      notices,
      examRoutines,
      examResults,
      activities,
      events,
      gallery,
      contactMessages,
      admissionApplications,
      admins,
      seedDefaultDataToFirestore,
      ensureSeeded,
      dismissDefaultId,
    }),
    [
      lang,
      setLang,
      toggleLang,
      user,
      authReady,
      isAdmin,
      isSuperAdmin,
      authError,
      authNotice,
      clearAuthFeedback,
      signInWithGoogle,
      signInWithPassword,
      createAdminAccount,
      resendVerificationEmail,
      refreshAuthSession,
      signOutAdmin,
      loadingData,
      schoolInfoExistsInDb,
      schoolInfo,
      categories,
      notices,
      examRoutines,
      examResults,
      activities,
      events,
      gallery,
      contactMessages,
      admissionApplications,
      admins,
      seedDefaultDataToFirestore,
      ensureSeeded,
      dismissDefaultId,
    ]
  );

  return (
    <SchoolContext.Provider value={value}>{children}</SchoolContext.Provider>
  );
};

export function useSchool(): SchoolContextValue {
  const ctx = useContext(SchoolContext);
  if (!ctx) {
    throw new Error('useSchool must be used inside SchoolProvider');
  }
  return ctx;
}
