import React, { useEffect, useRef, useState } from 'react';
import { Clock, Mail, MapPin, Phone, Plus, Save, Trash2, Upload } from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useSchool } from '../../context/SchoolContext';
import { UI_COPY } from '../../i18n/translations';
import {
  OperationType,
  auth,
  db,
  deleteStorageObject,
  handleFirestoreError,
  uploadSchoolFile,
} from '../../lib/firebase';
import {
  DEFAULT_LOGO_URL,
  SCHOOL_PHOTOS,
} from '../../data/defaultSchoolData';
import {
  HistoryMilestone,
  SchoolInfo,
  findDuplicateImageUsage,
  getNormalizedImageKey,
} from '../../types/school';
import { ResilientImage } from '../ResilientImage';
import { SchoolCrest } from '../SchoolCrest';

function clampString(val: unknown, maxLen: number): string {
  return String(val ?? '')
    .trim()
    .slice(0, maxLen);
}

export const AdminSchoolInfoManager: React.FC = () => {
  const {
    lang,
    schoolInfo,
    gallery,
    activities,
    events,
    notices,
    examRoutines,
    examResults,
  } = useSchool();
  const t = UI_COPY[lang];

  const [form, setForm] = useState<SchoolInfo>(schoolInfo);
  const hasDirtyEditsRef = useRef(false);
  const pendingCleanupUrlsRef = useRef<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!hasDirtyEditsRef.current) {
      setForm(schoolInfo);
    }
  }, [schoolInfo]);

  const updateField = <K extends keyof SchoolInfo>(
    key: K,
    val: SchoolInfo[K]
  ) => {
    hasDirtyEditsRef.current = true;
    setForm((prev) => ({ ...prev, [key]: val }));
  };

  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'logoUrl' | 'heroImageUrl' | 'headteacherPhotoUrl'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingField(field);
    setFeedback(null);
    const previousUrl = form[field];
    try {
      const res = await uploadSchoolFile(file, 'branding');
      updateField(field, res.downloadUrl);
      if (
        previousUrl &&
        previousUrl !== res.downloadUrl &&
        !pendingCleanupUrlsRef.current.includes(previousUrl)
      ) {
        pendingCleanupUrlsRef.current.push(previousUrl);
      }
      setFeedback({
        type: 'success',
        text:
          lang === 'bn'
            ? 'ছবি আপলোড সম্পন্ন হয়েছে। প্রকাশ করতে "সংরক্ষণ করুন" বাটনে ক্লিক করুন।'
            : 'Image uploaded. Click Save Changes to publish.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Upload failed.',
      });
    } finally {
      setUploadingField(null);
      e.target.value = '';
    }
  };

  const addMilestone = () => {
    if (form.historyMilestones.length >= 20) return;
    const next: HistoryMilestone = {
      year: '2026',
      titleEn: '',
      titleBn: '',
      detailEn: '',
      detailBn: '',
    };
    updateField('historyMilestones', [...form.historyMilestones, next]);
  };

  const updateMilestone = (
    idx: number,
    key: keyof HistoryMilestone,
    val: string
  ) => {
    const next = form.historyMilestones.map((m, i) =>
      i === idx ? { ...m, [key]: val } : m
    );
    updateField('historyMilestones', next);
  };

  const removeMilestone = (idx: number) => {
    updateField(
      'historyMilestones',
      form.historyMilestones.filter((_, i) => i !== idx)
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) {
      setFeedback({
        type: 'error',
        text:
          lang === 'bn'
            ? 'অনুগ্রহ করে প্রথমে অনুমোদিত অ্যাডমিন অ্যাকাউন্টে সাইন ইন করুন।'
            : 'Please sign in as an authorized administrator first.',
      });
      return;
    }

    const schoolNameEn = clampString(form.schoolNameEn, 160);
    const schoolNameBn = clampString(form.schoolNameBn, 160);
    const establishedYear = clampString(form.establishedYear, 10) || '1970';
    const cleanPhone = clampString(form.phone, 64);
    const cleanEmail = clampString(form.email, 160);

    if (schoolNameEn.length < 2 || schoolNameBn.length < 2) {
      setFeedback({
        type: 'error',
        text:
          lang === 'bn'
            ? 'বিদ্যালয়ের ইংরেজি ও বাংলা নাম কমপক্ষে ২ অক্ষরের হতে হবে।'
            : 'Both English and Bengali school names must be at least 2 characters.',
      });
      return;
    }

    if (cleanEmail && (!cleanEmail.includes('@') || !cleanEmail.includes('.'))) {
      setFeedback({
        type: 'error',
        text:
          lang === 'bn'
            ? 'অনুগ্রহ করে একটি সঠিক ইমেইল এড্রেস লিখুন (যেমন: office@school.edu.bd)।'
            : 'Please enter a valid email address.',
      });
      return;
    }

    const logoKey = getNormalizedImageKey(form.logoUrl);
    const heroKey = getNormalizedImageKey(form.heroImageUrl);
    const headKey = getNormalizedImageKey(form.headteacherPhotoUrl);
    if (
      (logoKey && heroKey && logoKey === heroKey) ||
      (logoKey && headKey && logoKey === headKey) ||
      (heroKey && headKey && heroKey === headKey)
    ) {
      setFeedback({
        type: 'error',
        text:
          lang === 'bn'
            ? 'একই ছবি লোগো, ব্যানার এবং প্রধান শিক্ষকের ছবি হিসেবে একাধিক ক্ষেত্রে ব্যবহার করা যাবে না।'
            : 'The same photo cannot be reused across logo, banner, and headteacher portrait.',
      });
      return;
    }

    const dataset = { gallery, activities, events, notices, examRoutines, examResults };
    const checks: {
      url: string;
      changed: boolean;
      collection: 'schoolInfo_logo' | 'schoolInfo_hero' | 'schoolInfo_headteacher';
    }[] = [
      {
        url: form.logoUrl,
        changed: logoKey !== getNormalizedImageKey(schoolInfo.logoUrl),
        collection: 'schoolInfo_logo',
      },
      {
        url: form.heroImageUrl,
        changed: heroKey !== getNormalizedImageKey(schoolInfo.heroImageUrl),
        collection: 'schoolInfo_hero',
      },
      {
        url: form.headteacherPhotoUrl,
        changed: headKey !== getNormalizedImageKey(schoolInfo.headteacherPhotoUrl),
        collection: 'schoolInfo_headteacher',
      },
    ];
    for (const chk of checks) {
      if (!chk.changed || !chk.url.trim()) continue;
      const dup = findDuplicateImageUsage(chk.url, dataset, { collection: chk.collection });
      if (dup) {
        setFeedback({
          type: 'error',
          text: `একই ছবি বিভিন্ন ক্ষেত্রে ব্যবহার করা যাবে না — এই ছবিটি ইতিমধ্যে "${dup.section}" (${dup.itemTitle}) অংশে ব্যবহৃত হয়েছে।`,
        });
        return;
      }
    }

    setSaving(true);
    setFeedback(null);

    const milestones: HistoryMilestone[] = (form.historyMilestones || [])
      .slice(0, 20)
      .map((m) => ({
        year: clampString(m.year, 16),
        titleEn: clampString(m.titleEn, 200),
        titleBn: clampString(m.titleBn, 200),
        detailEn: clampString(m.detailEn, 1000),
        detailBn: clampString(m.detailBn, 1000),
      }));

    // Build exact payload matching firestore.rules `isValidSchoolInfo`
    const payload = {
      schoolNameEn,
      schoolNameBn,
      establishedYear: establishedYear.length >= 4 ? establishedYear : '1970',
      eiin: clampString(form.eiin, 32),
      mottoEn: clampString(form.mottoEn, 240),
      mottoBn: clampString(form.mottoBn, 240),
      logoUrl: clampString(form.logoUrl, 2048),
      heroImageUrl: clampString(form.heroImageUrl, 2048),
      heroSubtitleEn: clampString(form.heroSubtitleEn, 400),
      heroSubtitleBn: clampString(form.heroSubtitleBn, 400),
      welcomeTitleEn: clampString(form.welcomeTitleEn, 200),
      welcomeTitleBn: clampString(form.welcomeTitleBn, 200),
      welcomeMessageEn: clampString(form.welcomeMessageEn, 4000),
      welcomeMessageBn: clampString(form.welcomeMessageBn, 4000),
      headteacherNameEn: clampString(form.headteacherNameEn, 140),
      headteacherNameBn: clampString(form.headteacherNameBn, 140),
      headteacherTitleEn: clampString(form.headteacherTitleEn, 140),
      headteacherTitleBn: clampString(form.headteacherTitleBn, 140),
      headteacherPhotoUrl: clampString(form.headteacherPhotoUrl, 2048),
      aboutEn: clampString(form.aboutEn, 5000),
      aboutBn: clampString(form.aboutBn, 5000),
      historyIntroEn: clampString(form.historyIntroEn, 4000),
      historyIntroBn: clampString(form.historyIntroBn, 4000),
      historyMilestones: milestones,
      addressEn: clampString(form.addressEn, 300),
      addressBn: clampString(form.addressBn, 300),
      phone: cleanPhone,
      email: cleanEmail,
      officeHoursEn: clampString(form.officeHoursEn, 160),
      officeHoursBn: clampString(form.officeHoursBn, 160),
      statsStudents: clampString(form.statsStudents, 24),
      statsTeachers: clampString(form.statsTeachers, 24),
      statsPassRate: clampString(form.statsPassRate, 24),
      statsFoundedYear: clampString(form.statsFoundedYear, 12),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'settings', 'schoolInfo'), payload);
      const activeUrls = new Set([
        payload.logoUrl,
        payload.heroImageUrl,
        payload.headteacherPhotoUrl,
      ]);
      const staleUrls = pendingCleanupUrlsRef.current.filter(
        (u) => u && !activeUrls.has(u)
      );
      pendingCleanupUrlsRef.current = [];
      for (const staleUrl of staleUrls) {
        void deleteStorageObject(staleUrl, staleUrl);
      }
      hasDirtyEditsRef.current = false;
      setFeedback({
        type: 'success',
        text:
          lang === 'bn'
            ? 'মোবাইল নাম্বার, ইমেইল ও বিদ্যালয়ের তথ্য সফলভাবে সংরক্ষিত হয়েছে এবং ওয়েবসাইটে লাইভ হয়েছে।'
            : 'Contact details (mobile & email) and school profile saved live to the website.',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/schoolInfo');
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0F294D]">
            {t.admin.schoolInfoTab}
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            {lang === 'bn'
              ? 'ওয়েবসাইটের মোবাইল নাম্বার, ইমেইল এড্রেস, ঠিকানা, লোগো ও বিদ্যালয়ের তথ্য এখান থেকে পরিবর্তন করুন।'
              : 'Update website mobile number, official email address, campus address, logo, and school profile.'}
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? (lang === 'bn' ? 'সংরক্ষণ হচ্ছে...' : 'Saving...') : t.admin.save}</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`p-3.5 border text-sm ${
            feedback.type === 'error'
              ? 'bg-red-50 border-red-300 text-red-900'
              : 'bg-emerald-50 border-emerald-300 text-emerald-900'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Primary Contact Details: Mobile Number & Email Address */}
      <div className="bg-white border-2 border-[#93C5FD] p-6 space-y-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFF6FF] pb-3">
          <div>
            <h3 className="text-base font-bold text-[#0F294D]">
              {lang === 'bn'
                ? 'যোগাযোগের তথ্য (মোবাইল নাম্বার ও ইমেইল এড্রেস)'
                : 'Website Contact Details (Mobile Number & Official Email)'}
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">
              {lang === 'bn'
                ? 'এখানে পরিবর্তন করলে ওয়েবসাইটের ভর্তি ও ফুটার সেকশনে সাথে সাথে আপডেট হবে।'
                : 'Changes saved here update the phone number, email address, and office hours shown across the public website.'}
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>
              {saving
                ? lang === 'bn'
                  ? 'সংরক্ষণ হচ্ছে...'
                  : 'Saving...'
                : lang === 'bn'
                ? 'যোগাযোগ তথ্য সংরক্ষণ করুন'
                : 'Save Contact Info'}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="admin-school-phone"
              className="flex items-center gap-1.5 text-xs font-bold text-[#0F294D] mb-1.5"
            >
              <Phone className="w-3.5 h-3.5 text-[#1D4ED8]" />
              <span>
                {lang === 'bn'
                  ? 'মোবাইল নাম্বার (Mobile Number)'
                  : 'Mobile / Phone Number (মোবাইল নাম্বার)'}
              </span>
            </label>
            <input
              id="admin-school-phone"
              type="tel"
              maxLength={64}
              placeholder="+880 17XX-XXXXXX"
              value={form.phone}
              onChange={(e) => updateField('phone', e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#F8FBFF] border border-[#DBEAFE] focus:border-[#1D4ED8] focus:bg-white focus:outline-none text-sm font-mono text-[#0F294D]"
            />
          </div>

          <div>
            <label
              htmlFor="admin-school-email"
              className="flex items-center gap-1.5 text-xs font-bold text-[#0F294D] mb-1.5"
            >
              <Mail className="w-3.5 h-3.5 text-[#1D4ED8]" />
              <span>
                {lang === 'bn'
                  ? 'অফিশিয়াল ইমেইল এড্রেস (Email Address)'
                  : 'Official Email Address (ইমেইল এড্রেস)'}
              </span>
            </label>
            <input
              id="admin-school-email"
              type="email"
              maxLength={160}
              placeholder="office@halsasecondary.edu.bd"
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#F8FBFF] border border-[#DBEAFE] focus:border-[#1D4ED8] focus:bg-white focus:outline-none text-sm text-[#0F294D]"
            />
          </div>

          <div>
            <label
              htmlFor="admin-school-address-en"
              className="flex items-center gap-1.5 text-xs font-semibold text-[#0F294D] mb-1.5"
            >
              <MapPin className="w-3.5 h-3.5 text-[#1D4ED8]" />
              <span>Campus Address (English)</span>
            </label>
            <input
              id="admin-school-address-en"
              type="text"
              maxLength={300}
              placeholder="Halsa Bazar, Mirpur, Kushtia, Bangladesh"
              value={form.addressEn}
              onChange={(e) => updateField('addressEn', e.target.value)}
              className="w-full px-3.5 py-2 border border-[#DBEAFE] focus:border-[#1D4ED8] focus:outline-none text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="admin-school-address-bn"
              className="flex items-center gap-1.5 text-xs font-semibold text-[#0F294D] mb-1.5"
            >
              <MapPin className="w-3.5 h-3.5 text-[#1D4ED8]" />
              <span>বিদ্যালয়ের ঠিকানা (বাংলা)</span>
            </label>
            <input
              id="admin-school-address-bn"
              type="text"
              maxLength={300}
              placeholder="হালসা বাজার, মিরপুর, কুষ্টিয়া, বাংলাদেশ"
              value={form.addressBn}
              onChange={(e) => updateField('addressBn', e.target.value)}
              className="w-full px-3.5 py-2 border border-[#DBEAFE] focus:border-[#1D4ED8] focus:outline-none text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="admin-school-hours-en"
              className="flex items-center gap-1.5 text-xs font-semibold text-[#0F294D] mb-1.5"
            >
              <Clock className="w-3.5 h-3.5 text-[#1D4ED8]" />
              <span>Office Hours (English)</span>
            </label>
            <input
              id="admin-school-hours-en"
              type="text"
              maxLength={160}
              placeholder="Sunday – Thursday · 09:00 AM – 04:00 PM"
              value={form.officeHoursEn}
              onChange={(e) => updateField('officeHoursEn', e.target.value)}
              className="w-full px-3.5 py-2 border border-[#DBEAFE] focus:border-[#1D4ED8] focus:outline-none text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="admin-school-hours-bn"
              className="flex items-center gap-1.5 text-xs font-semibold text-[#0F294D] mb-1.5"
            >
              <Clock className="w-3.5 h-3.5 text-[#1D4ED8]" />
              <span>অফিসের সময়সূচি (বাংলা)</span>
            </label>
            <input
              id="admin-school-hours-bn"
              type="text"
              maxLength={160}
              placeholder="রবিবার – বৃহস্পতিবার · সকাল ০৯:০০ – বিকাল ০৪:০০"
              value={form.officeHoursBn}
              onChange={(e) => updateField('officeHoursBn', e.target.value)}
              className="w-full px-3.5 py-2 border border-[#DBEAFE] focus:border-[#1D4ED8] focus:outline-none text-sm"
            />
          </div>
        </div>
      </div>

      {/* Logo & Identity */}
      <div className="bg-white border border-[#DBEAFE] p-6 space-y-5">
        <h3 className="text-base font-bold text-[#0F294D] border-b border-[#EFF6FF] pb-3">
          School Crest / Logo & Core Identity
        </h3>

        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="p-3 bg-[#F8FBFF] border border-[#DBEAFE] shrink-0">
            <SchoolCrest logoUrl={form.logoUrl} size={68} />
          </div>
          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <label className="px-4 py-2 bg-[#0F294D] hover:bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {uploadingField === 'logoUrl'
                    ? 'Uploading...'
                    : 'Upload Custom School Logo'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageUpload(e, 'logoUrl')}
                  className="hidden"
                />
              </label>
              {form.logoUrl !== DEFAULT_LOGO_URL && (
                <button
                  type="button"
                  onClick={() => updateField('logoUrl', DEFAULT_LOGO_URL)}
                  className="text-xs text-red-700 hover:underline cursor-pointer"
                >
                  Restore Official Logo
                </button>
              )}
            </div>
            <input
              type="text"
              placeholder="Or paste logo image URL"
              value={form.logoUrl}
              onChange={(e) => updateField('logoUrl', e.target.value)}
              className="w-full px-3 py-2 border border-[#DBEAFE] text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">
              School Name (English) *
            </label>
            <input
              type="text"
              required
              value={form.schoolNameEn}
              onChange={(e) => updateField('schoolNameEn', e.target.value)}
              className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              বিদ্যালয়ের নাম (বাংলা) *
            </label>
            <input
              type="text"
              required
              value={form.schoolNameBn}
              onChange={(e) => updateField('schoolNameBn', e.target.value)}
              className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Motto (English)
            </label>
            <input
              type="text"
              value={form.mottoEn}
              onChange={(e) => updateField('mottoEn', e.target.value)}
              className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              মূলমন্ত্র (বাংলা)
            </label>
            <input
              type="text"
              value={form.mottoBn}
              onChange={(e) => updateField('mottoBn', e.target.value)}
              className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Established Year
            </label>
            <input
              type="text"
              value={form.establishedYear}
              onChange={(e) => updateField('establishedYear', e.target.value)}
              className="w-full px-3 py-2 border border-[#DBEAFE] text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">EIIN</label>
            <input
              type="text"
              value={form.eiin}
              onChange={(e) => updateField('eiin', e.target.value)}
              className="w-full px-3 py-2 border border-[#DBEAFE] text-sm font-mono"
            />
          </div>
        </div>
      </div>

      {/* Hero & Statistics */}
      <div className="bg-white border border-[#DBEAFE] p-6 space-y-4">
        <h3 className="text-base font-bold text-[#0F294D] border-b border-[#EFF6FF] pb-3">
          Hero Banner & Academic Statistics
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <textarea
            rows={2}
            placeholder="Hero Subtitle (EN)"
            value={form.heroSubtitleEn}
            onChange={(e) => updateField('heroSubtitleEn', e.target.value)}
            className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
          />
          <textarea
            rows={2}
            placeholder="হিরো উপশিরোনাম (বাংলা)"
            value={form.heroSubtitleBn}
            onChange={(e) => updateField('heroSubtitleBn', e.target.value)}
            className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
          />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Students</label>
            <input
              type="text"
              value={form.statsStudents}
              onChange={(e) => updateField('statsStudents', e.target.value)}
              className="w-full px-3 py-2 border border-[#DBEAFE] text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Faculty</label>
            <input
              type="text"
              value={form.statsTeachers}
              onChange={(e) => updateField('statsTeachers', e.target.value)}
              className="w-full px-3 py-2 border border-[#DBEAFE] text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              SSC Pass Rate
            </label>
            <input
              type="text"
              value={form.statsPassRate}
              onChange={(e) => updateField('statsPassRate', e.target.value)}
              className="w-full px-3 py-2 border border-[#DBEAFE] text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Founded</label>
            <input
              type="text"
              value={form.statsFoundedYear}
              onChange={(e) => updateField('statsFoundedYear', e.target.value)}
              className="w-full px-3 py-2 border border-[#DBEAFE] text-sm font-mono"
            />
          </div>
        </div>
      </div>

      {/* Headteacher Welcome */}
      <div className="bg-white border border-[#DBEAFE] p-6 space-y-4">
        <h3 className="text-base font-bold text-[#0F294D] border-b border-[#EFF6FF] pb-3">
          Welcome Message & Headteacher
        </h3>

        <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-2">
          <div className="w-20 h-20 bg-[#F8FBFF] border border-[#DBEAFE] overflow-hidden shrink-0">
            <ResilientImage
              src={form.headteacherPhotoUrl}
              alt={form.headteacherNameEn}
              className="w-full h-full object-cover object-top"
            />
          </div>
          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <label className="px-4 py-2 bg-[#0F294D] hover:bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {uploadingField === 'headteacherPhotoUrl'
                    ? 'Uploading...'
                    : 'Upload Headteacher Photo'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageUpload(e, 'headteacherPhotoUrl')}
                  className="hidden"
                />
              </label>
              {form.headteacherPhotoUrl !== SCHOOL_PHOTOS.headteacher && (
                <button
                  type="button"
                  onClick={() =>
                    updateField('headteacherPhotoUrl', SCHOOL_PHOTOS.headteacher)
                  }
                  className="text-xs text-red-700 hover:underline cursor-pointer"
                >
                  Restore Current Headteacher Photo
                </button>
              )}
            </div>
            <input
              type="text"
              placeholder="Or paste headteacher photo URL"
              value={form.headteacherPhotoUrl}
              onChange={(e) =>
                updateField('headteacherPhotoUrl', e.target.value)
              }
              className="w-full px-3 py-2 border border-[#DBEAFE] text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="text"
            placeholder="Headteacher Name (EN)"
            value={form.headteacherNameEn}
            onChange={(e) => updateField('headteacherNameEn', e.target.value)}
            className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
          />
          <input
            type="text"
            placeholder="প্রধান শিক্ষকের নাম (বাংলা)"
            value={form.headteacherNameBn}
            onChange={(e) => updateField('headteacherNameBn', e.target.value)}
            className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
          />
          <textarea
            rows={4}
            placeholder="Welcome Message (EN)"
            value={form.welcomeMessageEn}
            onChange={(e) => updateField('welcomeMessageEn', e.target.value)}
            className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
          />
          <textarea
            rows={4}
            placeholder="স্বাগত বাণী (বাংলা)"
            value={form.welcomeMessageBn}
            onChange={(e) => updateField('welcomeMessageBn', e.target.value)}
            className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
          />
        </div>
      </div>

      {/* About & History Milestones */}
      <div className="bg-white border border-[#DBEAFE] p-6 space-y-4">
        <h3 className="text-base font-bold text-[#0F294D] border-b border-[#EFF6FF] pb-3">
          About School & 1970 Heritage Timeline
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <textarea
            rows={4}
            placeholder="About School (EN)"
            value={form.aboutEn}
            onChange={(e) => updateField('aboutEn', e.target.value)}
            className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
          />
          <textarea
            rows={4}
            placeholder="বিদ্যালয় পরিচিতি (বাংলা)"
            value={form.aboutBn}
            onChange={(e) => updateField('aboutBn', e.target.value)}
            className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
          />
        </div>

        <div className="pt-2 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">History Milestones</span>
            <button
              type="button"
              onClick={addMilestone}
              className="px-3 py-1.5 bg-[#0F294D] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Milestone</span>
            </button>
          </div>
          {form.historyMilestones.map((m, idx) => (
            <div
              key={idx}
              className="border border-[#DBEAFE] bg-[#F8FBFF] p-4 space-y-2"
            >
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  value={m.year}
                  placeholder="Year"
                  onChange={(e) => updateMilestone(idx, 'year', e.target.value)}
                  className="w-24 px-2.5 py-1.5 bg-white border border-[#DBEAFE] text-xs font-mono"
                />
                <input
                  type="text"
                  value={m.titleEn}
                  placeholder="Title (EN)"
                  onChange={(e) =>
                    updateMilestone(idx, 'titleEn', e.target.value)
                  }
                  className="flex-1 px-2.5 py-1.5 bg-white border border-[#DBEAFE] text-xs"
                />
                <input
                  type="text"
                  value={m.titleBn}
                  placeholder="শিরোনাম (বাংলা)"
                  onChange={(e) =>
                    updateMilestone(idx, 'titleBn', e.target.value)
                  }
                  className="flex-1 px-2.5 py-1.5 bg-white border border-[#DBEAFE] text-xs"
                />
                <button
                  type="button"
                  onClick={() => removeMilestone(idx)}
                  className="p-1.5 text-red-700 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={m.detailEn}
                  placeholder="Detail (EN)"
                  onChange={(e) =>
                    updateMilestone(idx, 'detailEn', e.target.value)
                  }
                  className="w-full px-2.5 py-1.5 bg-white border border-[#DBEAFE] text-xs"
                />
                <input
                  type="text"
                  value={m.detailBn}
                  placeholder="বিবরণ (বাংলা)"
                  onChange={(e) =>
                    updateMilestone(idx, 'detailBn', e.target.value)
                  }
                  className="w-full px-2.5 py-1.5 bg-white border border-[#DBEAFE] text-xs"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? (lang === 'bn' ? 'সংরক্ষণ হচ্ছে...' : 'Saving...') : t.admin.save}</span>
        </button>
      </div>
    </form>
  );
};
