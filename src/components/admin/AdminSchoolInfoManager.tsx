import React, { useEffect, useState } from 'react';
import { Plus, Save, Trash2, Upload } from 'lucide-react';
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
import { HistoryMilestone, SchoolInfo } from '../../types/school';
import { ResilientImage } from '../ResilientImage';
import { SchoolCrest } from '../SchoolCrest';

export const AdminSchoolInfoManager: React.FC = () => {
  const { lang, schoolInfo } = useSchool();
  const t = UI_COPY[lang];

  const [form, setForm] = useState<SchoolInfo>(schoolInfo);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    setForm(schoolInfo);
  }, [schoolInfo]);

  const updateField = <K extends keyof SchoolInfo>(
    key: K,
    val: SchoolInfo[K]
  ) => {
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
      if (previousUrl && previousUrl !== res.downloadUrl) {
        void deleteStorageObject(previousUrl, previousUrl);
      }
      setFeedback({
        type: 'success',
        text: 'Image uploaded. Click Save Changes to publish.',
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
        text: 'Please sign in as an authorized administrator first.',
      });
      return;
    }
    setSaving(true);
    setFeedback(null);

    const { updatedAt: _u, ...rest } = form;
    try {
      await setDoc(doc(db, 'settings', 'schoolInfo'), {
        ...rest,
        historyMilestones: form.historyMilestones.slice(0, 20),
        updatedAt: serverTimestamp(),
      });
      setFeedback({
        type: 'success',
        text:
          lang === 'bn'
            ? 'বিদ্যালয়ের তথ্য সফলভাবে সংরক্ষিত হয়েছে।'
            : 'School profile & branding saved to Firestore.',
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
          <h2 className="text-xl font-bold text-[#111111]">
            {t.admin.schoolInfoTab}
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            {lang === 'bn'
              ? 'বিদ্যালয়ের লোগো, পরিচিতি, ইতিহাস, প্রধান শিক্ষকের বাণী ও যোগাযোগ তথ্য সম্পাদনা করুন।'
              : 'Upload your official school logo, edit welcome message, history timeline, and contact details.'}
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 bg-[#6B0F1A] hover:bg-[#4A0404] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : t.admin.save}</span>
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

      {/* Logo & Identity */}
      <div className="bg-white border border-[#E5DCDC] p-6 space-y-5">
        <h3 className="text-base font-bold text-[#111111] border-b border-[#EFE8E8] pb-3">
          School Crest / Logo & Core Identity
        </h3>

        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="p-3 bg-[#FAF8F7] border border-[#E5DCDC] shrink-0">
            <SchoolCrest logoUrl={form.logoUrl} size={68} />
          </div>
          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <label className="px-4 py-2 bg-[#111111] hover:bg-[#6B0F1A] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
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
              className="w-full px-3 py-2 border border-[#E5DCDC] text-xs"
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
              className="w-full px-3 py-2 border border-[#E5DCDC] text-sm"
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
              className="w-full px-3 py-2 border border-[#E5DCDC] text-sm"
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
              className="w-full px-3 py-2 border border-[#E5DCDC] text-sm"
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
              className="w-full px-3 py-2 border border-[#E5DCDC] text-sm"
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
              className="w-full px-3 py-2 border border-[#E5DCDC] text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">EIIN</label>
            <input
              type="text"
              value={form.eiin}
              onChange={(e) => updateField('eiin', e.target.value)}
              className="w-full px-3 py-2 border border-[#E5DCDC] text-sm font-mono"
            />
          </div>
        </div>
      </div>

      {/* Hero & Statistics */}
      <div className="bg-white border border-[#E5DCDC] p-6 space-y-4">
        <h3 className="text-base font-bold text-[#111111] border-b border-[#EFE8E8] pb-3">
          Hero Banner & Academic Statistics
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <textarea
            rows={2}
            placeholder="Hero Subtitle (EN)"
            value={form.heroSubtitleEn}
            onChange={(e) => updateField('heroSubtitleEn', e.target.value)}
            className="w-full px-3 py-2 border border-[#E5DCDC] text-sm"
          />
          <textarea
            rows={2}
            placeholder="হিরো উপশিরোনাম (বাংলা)"
            value={form.heroSubtitleBn}
            onChange={(e) => updateField('heroSubtitleBn', e.target.value)}
            className="w-full px-3 py-2 border border-[#E5DCDC] text-sm"
          />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Students</label>
            <input
              type="text"
              value={form.statsStudents}
              onChange={(e) => updateField('statsStudents', e.target.value)}
              className="w-full px-3 py-2 border border-[#E5DCDC] text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Faculty</label>
            <input
              type="text"
              value={form.statsTeachers}
              onChange={(e) => updateField('statsTeachers', e.target.value)}
              className="w-full px-3 py-2 border border-[#E5DCDC] text-sm font-mono"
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
              className="w-full px-3 py-2 border border-[#E5DCDC] text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Founded</label>
            <input
              type="text"
              value={form.statsFoundedYear}
              onChange={(e) => updateField('statsFoundedYear', e.target.value)}
              className="w-full px-3 py-2 border border-[#E5DCDC] text-sm font-mono"
            />
          </div>
        </div>
      </div>

      {/* Headteacher Welcome */}
      <div className="bg-white border border-[#E5DCDC] p-6 space-y-4">
        <h3 className="text-base font-bold text-[#111111] border-b border-[#EFE8E8] pb-3">
          Welcome Message & Headteacher
        </h3>

        <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-2">
          <div className="w-20 h-20 bg-[#FAF8F7] border border-[#E5DCDC] overflow-hidden shrink-0">
            <ResilientImage
              src={form.headteacherPhotoUrl}
              alt={form.headteacherNameEn}
              className="w-full h-full object-cover object-top"
            />
          </div>
          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <label className="px-4 py-2 bg-[#111111] hover:bg-[#6B0F1A] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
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
              className="w-full px-3 py-2 border border-[#E5DCDC] text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="text"
            placeholder="Headteacher Name (EN)"
            value={form.headteacherNameEn}
            onChange={(e) => updateField('headteacherNameEn', e.target.value)}
            className="w-full px-3 py-2 border border-[#E5DCDC] text-sm"
          />
          <input
            type="text"
            placeholder="প্রধান শিক্ষকের নাম (বাংলা)"
            value={form.headteacherNameBn}
            onChange={(e) => updateField('headteacherNameBn', e.target.value)}
            className="w-full px-3 py-2 border border-[#E5DCDC] text-sm"
          />
          <textarea
            rows={4}
            placeholder="Welcome Message (EN)"
            value={form.welcomeMessageEn}
            onChange={(e) => updateField('welcomeMessageEn', e.target.value)}
            className="w-full px-3 py-2 border border-[#E5DCDC] text-sm"
          />
          <textarea
            rows={4}
            placeholder="স্বাগত বাণী (বাংলা)"
            value={form.welcomeMessageBn}
            onChange={(e) => updateField('welcomeMessageBn', e.target.value)}
            className="w-full px-3 py-2 border border-[#E5DCDC] text-sm"
          />
        </div>
      </div>

      {/* About & History Milestones */}
      <div className="bg-white border border-[#E5DCDC] p-6 space-y-4">
        <h3 className="text-base font-bold text-[#111111] border-b border-[#EFE8E8] pb-3">
          About School & 1970 Heritage Timeline
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <textarea
            rows={4}
            placeholder="About School (EN)"
            value={form.aboutEn}
            onChange={(e) => updateField('aboutEn', e.target.value)}
            className="w-full px-3 py-2 border border-[#E5DCDC] text-sm"
          />
          <textarea
            rows={4}
            placeholder="বিদ্যালয় পরিচিতি (বাংলা)"
            value={form.aboutBn}
            onChange={(e) => updateField('aboutBn', e.target.value)}
            className="w-full px-3 py-2 border border-[#E5DCDC] text-sm"
          />
        </div>

        <div className="pt-2 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">History Milestones</span>
            <button
              type="button"
              onClick={addMilestone}
              className="px-3 py-1.5 bg-[#111111] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Milestone</span>
            </button>
          </div>
          {form.historyMilestones.map((m, idx) => (
            <div
              key={idx}
              className="border border-[#E5DCDC] bg-[#FAF8F7] p-4 space-y-2"
            >
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  value={m.year}
                  placeholder="Year"
                  onChange={(e) => updateMilestone(idx, 'year', e.target.value)}
                  className="w-24 px-2.5 py-1.5 bg-white border border-[#E5DCDC] text-xs font-mono"
                />
                <input
                  type="text"
                  value={m.titleEn}
                  placeholder="Title (EN)"
                  onChange={(e) =>
                    updateMilestone(idx, 'titleEn', e.target.value)
                  }
                  className="flex-1 px-2.5 py-1.5 bg-white border border-[#E5DCDC] text-xs"
                />
                <input
                  type="text"
                  value={m.titleBn}
                  placeholder="শিরোনাম (বাংলা)"
                  onChange={(e) =>
                    updateMilestone(idx, 'titleBn', e.target.value)
                  }
                  className="flex-1 px-2.5 py-1.5 bg-white border border-[#E5DCDC] text-xs"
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
                  className="w-full px-2.5 py-1.5 bg-white border border-[#E5DCDC] text-xs"
                />
                <input
                  type="text"
                  value={m.detailBn}
                  placeholder="বিবরণ (বাংলা)"
                  onChange={(e) =>
                    updateMilestone(idx, 'detailBn', e.target.value)
                  }
                  className="w-full px-2.5 py-1.5 bg-white border border-[#E5DCDC] text-xs"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Contact Information */}
      <div className="bg-white border border-[#E5DCDC] p-6 space-y-4">
        <h3 className="text-base font-bold text-[#111111] border-b border-[#EFE8E8] pb-3">
          Office Contact Details
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="text"
            placeholder="Address (EN)"
            value={form.addressEn}
            onChange={(e) => updateField('addressEn', e.target.value)}
            className="w-full px-3 py-2 border border-[#E5DCDC] text-sm"
          />
          <input
            type="text"
            placeholder="ঠিকানা (বাংলা)"
            value={form.addressBn}
            onChange={(e) => updateField('addressBn', e.target.value)}
            className="w-full px-3 py-2 border border-[#E5DCDC] text-sm"
          />
          <input
            type="text"
            placeholder="Phone"
            value={form.phone}
            onChange={(e) => updateField('phone', e.target.value)}
            className="w-full px-3 py-2 border border-[#E5DCDC] text-sm font-mono"
          />
          <input
            type="email"
            placeholder="Official Email"
            value={form.email}
            onChange={(e) => updateField('email', e.target.value)}
            className="w-full px-3 py-2 border border-[#E5DCDC] text-sm"
          />
        </div>
      </div>
    </form>
  );
};
