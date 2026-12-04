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
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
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
  OperationType,
  SUPER_ADMIN_EMAIL,
  auth,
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
  signInWithGoogle: () => Promise<void>;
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
  const autoSeedAttemptedRef = useRef(false);
  const seedPromiseRef = useRef<Promise<void> | null>(null);

  useEffect(() => {
    void testConnection();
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
      if (emailVerified) {
        try {
          const adminDoc = await getDoc(doc(db, 'admins', nextUser.uid));
          setIsAdmin(adminDoc.exists());
        } catch {
          setIsAdmin(false);
        }
      } else {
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

  // Subscribe to Notices, Activities, Events, Gallery (admin gets all if superAdmin, public gets published only)
  useEffect(() => {
    if (!authReady) return;

    const noticesRef = isSuperAdmin
      ? collection(db, 'notices')
      : query(collection(db, 'notices'), where('isPublished', '==', true));

    const activitiesRef = isSuperAdmin
      ? collection(db, 'activities')
      : query(collection(db, 'activities'), where('isPublished', '==', true));

    const eventsRef = isSuperAdmin
      ? collection(db, 'events')
      : query(collection(db, 'events'), where('isPublished', '==', true));

    const galleryRef = isSuperAdmin
      ? collection(db, 'gallery')
      : query(collection(db, 'gallery'), where('isPublished', '==', true));

    const routinesRef = isSuperAdmin
      ? collection(db, 'examRoutines')
      : query(collection(db, 'examRoutines'), where('isPublished', '==', true));

    const resultsRef = isSuperAdmin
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
            return (b.publishedDate || '').localeCompare(a.publishedDate || '');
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
          .sort((a, b) => (b.publishedDate || '').localeCompare(a.publishedDate || ''));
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
          .sort((a, b) => (b.publishedDate || '').localeCompare(a.publishedDate || ''));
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
          .sort((a, b) => (b.activityDate || '').localeCompare(a.activityDate || ''));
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
          .sort((a, b) => (b.eventDate || '').localeCompare(a.eventDate || ''));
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
          .sort((a, b) => (b.eventDate || '').localeCompare(a.eventDate || ''));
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
  }, [authReady, isSuperAdmin]);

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

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign in failed';
      setAuthError(msg);
      throw err;
    }
  }, []);

  const signOutAdmin = useCallback(async () => {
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
        if (excludeIds) {
          excludeIds.forEach((id) => skipped.add(id));
        }

        const batch = writeBatch(db);

        const { updatedAt: _u, ...infoPayload } = DEFAULT_SCHOOL_INFO;
        batch.set(doc(db, 'settings', 'schoolInfo'), {
          ...infoPayload,
          updatedAt: serverTimestamp(),
        });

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
    [isAdmin]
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
      signInWithGoogle,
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
      signInWithGoogle,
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
