import { Timestamp } from 'firebase/firestore';

export type Language = 'en' | 'bn';

export type ActivitySection =
  | 'educational'
  | 'daily'
  | 'national'
  | 'cultural'
  | 'sports'
  | 'achievement';

export type CategoryScope = 'notice' | 'activity' | 'gallery';

export type AttachmentType = 'none' | 'pdf' | 'image';

export interface HistoryMilestone {
  year: string;
  titleEn: string;
  titleBn: string;
  detailEn: string;
  detailBn: string;
}

export interface SchoolInfo {
  schoolNameEn: string;
  schoolNameBn: string;
  establishedYear: string;
  eiin: string;
  mottoEn: string;
  mottoBn: string;
  logoUrl: string;
  heroImageUrl: string;
  heroSubtitleEn: string;
  heroSubtitleBn: string;
  welcomeTitleEn: string;
  welcomeTitleBn: string;
  welcomeMessageEn: string;
  welcomeMessageBn: string;
  headteacherNameEn: string;
  headteacherNameBn: string;
  headteacherTitleEn: string;
  headteacherTitleBn: string;
  headteacherPhotoUrl: string;
  aboutEn: string;
  aboutBn: string;
  historyIntroEn: string;
  historyIntroBn: string;
  historyMilestones: HistoryMilestone[];
  addressEn: string;
  addressBn: string;
  phone: string;
  email: string;
  officeHoursEn: string;
  officeHoursBn: string;
  statsStudents: string;
  statsTeachers: string;
  statsPassRate: string;
  statsFoundedYear: string;
  updatedAt?: Timestamp;
}

export interface AdminUserRecord {
  id?: string;
  uid: string;
  email: string;
  username?: string;
  displayName?: string;
  addedBy: string;
  createdAt?: Timestamp;
}

export interface CategoryRecord {
  id: string;
  nameEn: string;
  nameBn: string;
  slug: string;
  scope: CategoryScope;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface NoticeRecord {
  id: string;
  titleEn: string;
  titleBn?: string;
  summaryEn?: string;
  summaryBn?: string;
  contentEn?: string;
  contentBn?: string;
  category: string;
  publishedDate: string;
  attachmentUrl?: string;
  attachmentName?: string;
  attachmentStoragePath?: string;
  attachmentType: AttachmentType;
  isPinned: boolean;
  isPublished: boolean;
  authorId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ActivityRecord {
  id: string;
  section: ActivitySection;
  category: string;
  titleEn: string;
  titleBn?: string;
  descriptionEn: string;
  descriptionBn?: string;
  activityDate?: string;
  timeSlot?: string;
  imageUrl?: string;
  imageStoragePath?: string;
  videoUrl?: string;
  badgeTextEn?: string;
  badgeTextBn?: string;
  isPublished: boolean;
  authorId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface EventRecord {
  id: string;
  titleEn: string;
  titleBn?: string;
  descriptionEn: string;
  descriptionBn?: string;
  eventDate: string;
  eventTime?: string;
  venueEn?: string;
  venueBn?: string;
  category: string;
  imageUrl?: string;
  imageStoragePath?: string;
  videoUrl?: string;
  isFeatured: boolean;
  isPublished: boolean;
  authorId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface GalleryItemRecord {
  id: string;
  titleEn: string;
  titleBn?: string;
  descriptionEn?: string;
  descriptionBn?: string;
  category: string;
  eventDate: string;
  imageUrl: string;
  storagePath?: string;
  videoUrl?: string;
  isPublished: boolean;
  authorId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ContactMessageRecord {
  id: string;
  senderName: string;
  senderEmail: string;
  senderPhone?: string;
  subject: string;
  message: string;
  status: 'unread' | 'read';
  createdAt?: Timestamp;
}

export type AdmissionStatus = 'pending' | 'reviewed' | 'approved' | 'rejected';

export interface AdmissionApplicationRecord {
  id: string;
  applicationNo: string;
  academicYear: string;
  gradeLevel: string;
  studentNameEn: string;
  studentNameBn?: string;
  dateOfBirth: string;
  gender: 'Male' | 'Female' | 'Other';
  religion: string;
  bloodGroup?: string;
  birthRegNo?: string;
  nationality?: string;
  fatherName: string;
  fatherOccupation?: string;
  motherName: string;
  motherOccupation?: string;
  guardianPhone: string;
  parentEmail?: string;
  localGuardian?: string;
  presentAddress: string;
  permanentAddress: string;
  previousSchool?: string;
  previousClass?: string;
  previousResult?: string;
  tcNumber?: string;
  quota?: string;
  notes?: string;
  status: AdmissionStatus;
  createdAt?: Timestamp;
}

export interface ExamScheduleRow {
  examDate: string;
  day: string;
  timeSlot: string;
  subject: string;
  subjectCode?: string;
  roomOrShift?: string;
}

export interface ExamRoutineRecord {
  id: string;
  titleEn: string;
  titleBn?: string;
  examName: string;
  classLevel: string;
  academicYear: string;
  publishedDate: string;
  instructionsEn?: string;
  instructionsBn?: string;
  scheduleRows: ExamScheduleRow[];
  attachmentUrl?: string;
  attachmentName?: string;
  attachmentStoragePath?: string;
  attachmentType: AttachmentType;
  isPublished: boolean;
  authorId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface StudentResultRow {
  roll: string;
  studentName: string;
  group?: string;
  gpa?: string;
  grade?: string;
  totalMarks?: string;
  status: string;
}

export interface ExamResultRecord {
  id: string;
  titleEn: string;
  titleBn?: string;
  examName: string;
  classLevel: string;
  academicYear: string;
  publishedDate: string;
  passRate?: string;
  summaryEn?: string;
  summaryBn?: string;
  studentRows: StudentResultRow[];
  attachmentUrl?: string;
  attachmentName?: string;
  attachmentStoragePath?: string;
  attachmentType: AttachmentType;
  isPublished: boolean;
  authorId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export const FIELD_LIMITS = {
  titleMax: 240,
  summaryMax: 600,
  contentMax: 10000,
  descriptionMax: 6000,
  galleryDescMax: 1500,
  instructionsMax: 3000,
  examNameMax: 120,
  classLevelMax: 80,
  yearMax: 16,
  passRateMax: 32,
  scheduleRowsMax: 30,
  studentRowsMax: 100,
  categoryMax: 80,
  urlMax: 2048,
  dateMax: 32,
  nameMax: 120,
  emailMax: 160,
  phoneMax: 40,
  subjectMax: 200,
  messageMax: 4000,
  addressMax: 300,
  occupationMax: 80,
  birthRegMax: 32,
  bloodGroupMax: 20,
  nationalityMax: 60,
  localGuardianMax: 140,
  previousSchoolMax: 160,
  previousClassMax: 60,
  previousResultMax: 80,
  tcMax: 60,
  quotaMax: 60,
  notesMax: 600,
  idPattern: /^[a-zA-Z0-9_\-]+$/,
  slugPattern: /^[a-z0-9_\-]+$/,
} as const;

export function isSafeHttpUrl(url?: string): boolean {
  if (!url || !url.trim()) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return true;
  if (/^firestore-media:\/\/[a-zA-Z0-9_\-]+$/.test(trimmed)) return true;
  if (/^data:image\/(jpeg|png|webp|gif);base64,/i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeAttachmentUrl(url?: string): boolean {
  if (isSafeHttpUrl(url)) return true;
  if (!url || !url.trim()) return false;
  return /^data:application\/pdf;base64,/i.test(url.trim());
}

const IMAGE_KEY_ALIASES: Record<string, string> = {
  'fb_img_1796231038134_dd8ceeed.jpg': 'school_asset_dd8ceeed',
  'step_333_media_1__1__dd8ceeed.jpg': 'school_asset_dd8ceeed',
  'fb_img_1796230793636_8ffb3026.jpg': 'school_asset_8ffb3026',
  'step_333_media_3_8ffb3026.jpg': 'school_asset_8ffb3026',
  'fb_img_1796230855743_cce7c21d.jpg': 'school_asset_cce7c21d',
  'step_333_media_4_cce7c21d.jpg': 'school_asset_cce7c21d',
  'fb_img_1796230999791_b779cac9.jpg': 'school_asset_b779cac9',
  'step_333_media_5_b779cac9.jpg': 'school_asset_b779cac9',
  'fb_img_1796230817537_1597954a.jpg': 'school_asset_1597954a',
  'step_348_media_0_1597954a.jpg': 'school_asset_1597954a',
};

export function getNormalizedImageKey(url?: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  const lower = trimmed.toLowerCase();

  if (lower.startsWith('/assets/aistudio/')) {
    const file = lower.split('/').pop()?.split('?')[0] || lower;
    return IMAGE_KEY_ALIASES[file] || `/assets/aistudio/${file}`;
  }
  if (lower.includes('school_campus_hero')) {
    return '/assets/aistudio/img_d0b8ff53-23ae-412e-864f-a2da476806e9_8eff8ed3.jpg';
  }
  if (lower.includes('school_science_lab')) {
    return '/assets/aistudio/img_521f89c4-c56f-4abd-bc1c-7ebf28de8c5e_b8ad4b6c.jpg';
  }
  if (lower.includes('school_national_celebration')) {
    return '/assets/aistudio/img_9a4087d6-87c9-4c45-8e13-e8a5cbc9d80a_8d4614f6.jpg';
  }
  if (lower.includes('school_cultural_program')) {
    return '/assets/aistudio/img_b6935834-6441-439d-834f-b0c0ec06dab7_37ca3876.jpg';
  }
  if (lower.includes('school_sports_day')) {
    return '/assets/aistudio/img_3c20f837-13fb-4fdd-b77c-92e0f14b80f4_f537dc1f.jpg';
  }
  if (lower.includes('headteacher_portrait')) {
    return '/assets/aistudio/fb_img_1796230986678_0e7b9a9e.jpg';
  }
  if (lower.startsWith('data:')) {
    return trimmed;
  }
  return trimmed.replace(/\/+$/, '');
}

export interface DuplicateImageUsage {
  section: string;
  itemTitle: string;
}

export function findDuplicateImageUsage(
  candidateUrl: string | undefined,
  dataset: {
    schoolInfo?: SchoolInfo;
    gallery?: GalleryItemRecord[];
    activities?: ActivityRecord[];
    events?: EventRecord[];
    notices?: NoticeRecord[];
    examRoutines?: ExamRoutineRecord[];
    examResults?: ExamResultRecord[];
  },
  exclude?: {
    collection:
      | 'schoolInfo_logo'
      | 'schoolInfo_hero'
      | 'schoolInfo_headteacher'
      | 'gallery'
      | 'activities'
      | 'events'
      | 'notices'
      | 'examRoutines'
      | 'examResults';
    id?: string;
  }
): DuplicateImageUsage | null {
  const targetKey = getNormalizedImageKey(candidateUrl);
  if (!targetKey) return null;

  if (dataset.schoolInfo) {
    if (
      exclude?.collection !== 'schoolInfo_logo' &&
      getNormalizedImageKey(dataset.schoolInfo.logoUrl) === targetKey
    ) {
      return { section: 'বিদ্যালয়ের লোগো', itemTitle: 'School Logo' };
    }
    if (
      exclude?.collection !== 'schoolInfo_hero' &&
      getNormalizedImageKey(dataset.schoolInfo.heroImageUrl) === targetKey
    ) {
      return { section: 'ক্যাম্পাস ব্যানার', itemTitle: 'Hero Banner' };
    }
    if (
      exclude?.collection !== 'schoolInfo_headteacher' &&
      getNormalizedImageKey(dataset.schoolInfo.headteacherPhotoUrl) === targetKey
    ) {
      return {
        section: 'প্রধান শিক্ষকের ছবি',
        itemTitle: dataset.schoolInfo.headteacherNameBn || dataset.schoolInfo.headteacherNameEn,
      };
    }
  }

  for (const g of dataset.gallery || []) {
    if (exclude?.collection === 'gallery' && exclude.id === g.id) continue;
    if (getNormalizedImageKey(g.imageUrl) === targetKey) {
      return { section: 'ফটো গ্যালারি', itemTitle: g.titleBn || g.titleEn };
    }
  }

  for (const a of dataset.activities || []) {
    if (exclude?.collection === 'activities' && exclude.id === a.id) continue;
    if (getNormalizedImageKey(a.imageUrl) === targetKey) {
      return { section: 'কার্যক্রম', itemTitle: a.titleBn || a.titleEn };
    }
  }

  for (const e of dataset.events || []) {
    if (exclude?.collection === 'events' && exclude.id === e.id) continue;
    if (getNormalizedImageKey(e.imageUrl) === targetKey) {
      return { section: 'ইভেন্ট', itemTitle: e.titleBn || e.titleEn };
    }
  }

  for (const n of dataset.notices || []) {
    if (exclude?.collection === 'notices' && exclude.id === n.id) continue;
    if (n.attachmentType === 'image' && getNormalizedImageKey(n.attachmentUrl) === targetKey) {
      return { section: 'নোটিশ বোর্ড', itemTitle: n.titleBn || n.titleEn };
    }
  }

  for (const r of dataset.examRoutines || []) {
    if (exclude?.collection === 'examRoutines' && exclude.id === r.id) continue;
    if (r.attachmentType === 'image' && getNormalizedImageKey(r.attachmentUrl) === targetKey) {
      return { section: 'পরীক্ষার রুটিন', itemTitle: r.titleBn || r.titleEn };
    }
  }

  for (const res of dataset.examResults || []) {
    if (exclude?.collection === 'examResults' && exclude.id === res.id) continue;
    if (res.attachmentType === 'image' && getNormalizedImageKey(res.attachmentUrl) === targetKey) {
      return { section: 'পরীক্ষার রেজাল্ট', itemTitle: res.titleBn || res.titleEn };
    }
  }

  return null;
}

export function getEmbedVideoUrl(url?: string): string | null {
  if (!url || !isSafeHttpUrl(url)) return null;
  try {
    const trimmed = url.trim();
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();

    if (host.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_\-]{6,20}$/.test(v)) {
        return `https://www.youtube.com/embed/${v}`;
      }
      if (parsed.pathname.startsWith('/embed/')) {
        return trimmed;
      }
      const liveMatch = parsed.pathname.match(/^\/live\/([a-zA-Z0-9_\-]{6,20})/);
      if (liveMatch) {
        return `https://www.youtube.com/embed/${liveMatch[1]}`;
      }
      const shortsMatch = parsed.pathname.match(/^\/shorts\/([a-zA-Z0-9_\-]{6,20})/);
      if (shortsMatch) {
        return `https://www.youtube.com/embed/${shortsMatch[1]}`;
      }
    }
    if (host === 'youtu.be') {
      const id = parsed.pathname.replace('/', '').trim();
      if (id && /^[a-zA-Z0-9_\-]{6,20}$/.test(id)) {
        return `https://www.youtube.com/embed/${id}`;
      }
    }
    if (host.includes('vimeo.com')) {
      const id = parsed.pathname.replace('/', '').trim();
      if (id && /^[0-9]+$/.test(id)) {
        return `https://player.vimeo.com/video/${id}`;
      }
    }
    if (host.includes('facebook.com') || host === 'fb.watch') {
      if (host.includes('facebook.com') && parsed.pathname.includes('/plugins/video.php')) {
        return trimmed;
      }
      return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(
        trimmed
      )}&show_text=false&width=1280`;
    }
  } catch {
    return null;
  }
  return null;
}
