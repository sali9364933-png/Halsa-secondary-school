import React, { useMemo, useState } from 'react';
import { Edit3, Eye, EyeOff, Plus, Trash2, Upload, X } from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { useSchool } from '../../context/SchoolContext';
import { UI_COPY, pickText } from '../../i18n/translations';
import {
  OperationType,
  auth,
  db,
  deleteStorageObject,
  generateSafeId,
  handleFirestoreError,
  uploadSchoolFile,
} from '../../lib/firebase';
import {
  ActivityRecord,
  ActivitySection,
  FIELD_LIMITS,
  findDuplicateImageUsage,
} from '../../types/school';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

const SECTIONS: ActivitySection[] = [
  'educational',
  'daily',
  'national',
  'cultural',
  'sports',
  'achievement',
];

export const AdminActivitiesManager: React.FC = () => {
  const {
    lang,
    schoolInfo,
    gallery,
    activities,
    events,
    notices,
    examRoutines,
    examResults,
    categories,
    schoolInfoExistsInDb,
    ensureSeeded,
    dismissDefaultId,
  } = useSchool();
  const t = UI_COPY[lang];

  const activityCategories = useMemo(
    () => categories.filter((c) => c.scope === 'activity'),
    [categories]
  );

  const [sectionFilter, setSectionFilter] = useState<'all' | ActivitySection>(
    'all'
  );
  const [editing, setEditing] = useState<ActivityRecord | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const [section, setSection] = useState<ActivitySection>('educational');
  const [category, setCategory] = useState('STEM & Lab');
  const [titleEn, setTitleEn] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [descriptionBn, setDescriptionBn] = useState('');
  const [activityDate, setActivityDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [timeSlot, setTimeSlot] = useState('');
  const [badgeTextEn, setBadgeTextEn] = useState('');
  const [badgeTextBn, setBadgeTextBn] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageStoragePath, setImageStoragePath] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [isPublished, setIsPublished] = useState(true);

  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ActivityRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (sectionFilter === 'all') return activities;
    return activities.filter((a) => a.section === sectionFilter);
  }, [activities, sectionFilter]);

  const openCreate = () => {
    setEditing(null);
    setSection(sectionFilter === 'all' ? 'educational' : sectionFilter);
    setCategory(activityCategories[0]?.nameEn || 'STEM & Lab');
    setTitleEn('');
    setTitleBn('');
    setDescriptionEn('');
    setDescriptionBn('');
    setActivityDate(new Date().toISOString().slice(0, 10));
    setTimeSlot('');
    setBadgeTextEn('');
    setBadgeTextBn('');
    setImageUrl('');
    setImageStoragePath('');
    setVideoUrl('');
    setIsPublished(true);
    setErrorMsg(null);
    setFormOpen(true);
  };

  const openEdit = (item: ActivityRecord) => {
    setEditing(item);
    setSection(item.section);
    setCategory(item.category);
    setTitleEn(item.titleEn);
    setTitleBn(item.titleBn || '');
    setDescriptionEn(item.descriptionEn);
    setDescriptionBn(item.descriptionBn || '');
    setActivityDate(item.activityDate || '');
    setTimeSlot(item.timeSlot || '');
    setBadgeTextEn(item.badgeTextEn || '');
    setBadgeTextBn(item.badgeTextBn || '');
    setImageUrl(item.imageUrl || '');
    setImageStoragePath(item.imageStoragePath || '');
    setVideoUrl(item.videoUrl || '');
    setIsPublished(item.isPublished);
    setErrorMsg(null);
    setFormOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setUploadPct(0);
    try {
      const res = await uploadSchoolFile(file, 'activities', setUploadPct);
      setImageUrl(res.downloadUrl);
      setImageStoragePath(res.storagePath);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadPct(null);
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    setErrorMsg(null);

    const cleanTitle = titleEn.trim().slice(0, FIELD_LIMITS.titleMax);
    const cleanDesc = descriptionEn.trim().slice(0, FIELD_LIMITS.descriptionMax);
    if (!cleanTitle || !cleanDesc) {
      setErrorMsg('English title and description are required.');
      return;
    }

    const cleanImageUrl = imageUrl.trim().slice(0, FIELD_LIMITS.urlMax);
    if (cleanImageUrl) {
      const dup = findDuplicateImageUsage(
        cleanImageUrl,
        { schoolInfo, gallery, activities, events, notices, examRoutines, examResults },
        { collection: 'activities', id: editing?.id }
      );
      if (dup) {
        setErrorMsg(
          `একই ছবি বিভিন্ন ক্ষেত্রে ব্যবহার করা যাবে না — এই ছবিটি ইতিমধ্যে "${dup.section}" (${dup.itemTitle}) অংশে ব্যবহৃত হয়েছে।`
        );
        return;
      }
    }

    setSaving(true);
    const id = editing ? editing.id : generateSafeId('act');

    const payload = {
      section,
      category: category.trim().slice(0, FIELD_LIMITS.categoryMax),
      titleEn: cleanTitle,
      titleBn: titleBn.trim().slice(0, FIELD_LIMITS.titleMax),
      descriptionEn: cleanDesc,
      descriptionBn: descriptionBn.trim().slice(0, FIELD_LIMITS.descriptionMax),
      activityDate: activityDate.trim().slice(0, FIELD_LIMITS.dateMax),
      timeSlot: timeSlot.trim().slice(0, 80),
      imageUrl: imageUrl.trim().slice(0, FIELD_LIMITS.urlMax),
      imageStoragePath: imageStoragePath.slice(0, 512),
      videoUrl: videoUrl.trim().slice(0, FIELD_LIMITS.urlMax),
      badgeTextEn: badgeTextEn.trim().slice(0, 80),
      badgeTextBn: badgeTextBn.trim().slice(0, 80),
      isPublished,
    };

    try {
      if (editing) {
        if (!schoolInfoExistsInDb) {
          await ensureSeeded();
        }
        await updateDoc(doc(db, 'activities', id), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        if (!schoolInfoExistsInDb) {
          await ensureSeeded();
        }
        await setDoc(doc(db, 'activities', id), {
          ...payload,
          authorId: auth.currentUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setFormOpen(false);
    } catch (err) {
      handleFirestoreError(
        err,
        editing ? OperationType.UPDATE : OperationType.CREATE,
        `activities/${id}`
      );
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to save activity.'
      );
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (item: ActivityRecord) => {
    setActionError(null);
    try {
      if (!schoolInfoExistsInDb) {
        await ensureSeeded();
      }
      await updateDoc(doc(db, 'activities', item.id), {
        isPublished: !item.isPublished,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `activities/${item.id}`);
      setActionError(
        err instanceof Error ? err.message : 'Failed to update activity status.'
      );
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      dismissDefaultId(deleteTarget.id);
      if (!schoolInfoExistsInDb) {
        await ensureSeeded(deleteTarget.id);
      }
      await deleteStorageObject(
        deleteTarget.imageStoragePath,
        deleteTarget.imageUrl
      );
      await deleteDoc(doc(db, 'activities', deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `activities/${deleteTarget.id}`
      );
      setDeleteError(
        err instanceof Error ? err.message : 'Failed to delete activity.'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0F294D]">
            {t.admin.activitiesTab}
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            {lang === 'bn'
              ? 'শিক্ষা, দৈনন্দিন রুটিন, জাতীয় দিবস, সংস্কৃতি, ক্রীড়া ও অর্জন পরিচালনা করুন।'
              : 'Manage Educational, Daily, National Day, Cultural, Sports, and Achievement programs.'}
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="px-4 py-2.5 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t.admin.createNew}</span>
        </button>
      </div>

      {/* Section Filter */}
      <div className="flex flex-wrap gap-1.5 p-1.5 bg-[#EFF6FF] border border-[#DBEAFE]">
        <button
          type="button"
          onClick={() => setSectionFilter('all')}
          className={`px-3 py-1.5 text-xs font-semibold cursor-pointer ${
            sectionFilter === 'all'
              ? 'bg-[#1D4ED8] text-white'
              : 'text-neutral-700'
          }`}
        >
          {t.activities.allSections}
        </button>
        {SECTIONS.map((sec) => (
          <button
            key={sec}
            type="button"
            onClick={() => setSectionFilter(sec)}
            className={`px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              sectionFilter === sec
                ? 'bg-[#1D4ED8] text-white'
                : 'text-neutral-700'
            }`}
          >
            {t.activities.sections[sec]}
          </button>
        ))}
      </div>

      {actionError && (
        <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
          {actionError}
        </div>
      )}

      {/* Table */}
      <div className="bg-white border border-[#DBEAFE] overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#DBEAFE] bg-[#F8FBFF] text-xs font-mono text-neutral-600">
              <th className="py-3 px-4">Title</th>
              <th className="py-3 px-4">Section</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFF6FF]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-neutral-500">
                  No activities in this section yet.
                </td>
              </tr>
            ) : (
              filtered.map((item) => (
                <tr key={item.id} className="hover:bg-[#F8FBFF]">
                  <td className="py-3.5 px-4 max-w-sm">
                    <div className="font-semibold text-[#0F294D] line-clamp-1">
                      {pickText(lang, item.titleEn, item.titleBn)}
                    </div>
                    <div className="text-xs font-mono text-neutral-500">
                      {item.activityDate || item.timeSlot || ''}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#1D4ED8] font-medium whitespace-nowrap">
                    {t.activities.sections[item.section]}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-neutral-600 whitespace-nowrap">
                    {item.category}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-mono whitespace-nowrap">
                    <span
                      className={
                        item.isPublished
                          ? 'text-emerald-700 font-semibold'
                          : 'text-neutral-500'
                      }
                    >
                      {item.isPublished ? t.admin.published : t.admin.draft}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => togglePublish(item)}
                        className="p-1.5 border border-[#DBEAFE] hover:border-[#1D4ED8] text-neutral-700 cursor-pointer"
                      >
                        {item.isPublished ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="p-1.5 border border-[#DBEAFE] hover:border-[#1D4ED8] text-neutral-700 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError(null);
                          setDeleteTarget(item);
                        }}
                        className="p-1.5 border border-[#DBEAFE] hover:border-red-600 text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => !saving && setFormOpen(false)}
        >
          <div
            className="bg-white max-w-3xl w-full max-h-[90vh] overflow-y-auto border border-[#DBEAFE]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-[#0F294D] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-bold text-base">
                {editing ? 'Edit Activity / Program' : 'Create Activity / Program'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="text-white/75 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              {errorMsg && (
                <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Program Section *
                  </label>
                  <select
                    value={section}
                    onChange={(e) =>
                      setSection(e.target.value as ActivitySection)
                    }
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm bg-white"
                  >
                    {SECTIONS.map((s) => (
                      <option key={s} value={s}>
                        {t.activities.sections[s]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Category *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm bg-white"
                  >
                    {category &&
                      !activityCategories.some((c) => c.nameEn === category) && (
                        <option value={category}>{category}</option>
                      )}
                    {activityCategories.map((c) => (
                      <option key={c.id} value={c.nameEn}>
                        {c.nameEn} ({c.nameBn})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Title (English) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.titleMax}
                    value={titleEn}
                    onChange={(e) => setTitleEn(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    শিরোনাম (বাংলা)
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.titleMax}
                    value={titleBn}
                    onChange={(e) => setTitleBn(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Description (English) *
                  </label>
                  <textarea
                    rows={4}
                    required
                    maxLength={FIELD_LIMITS.descriptionMax}
                    value={descriptionEn}
                    onChange={(e) => setDescriptionEn(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    বিবরণ (বাংলা)
                  </label>
                  <textarea
                    rows={4}
                    maxLength={FIELD_LIMITS.descriptionMax}
                    value={descriptionBn}
                    onChange={(e) => setDescriptionBn(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={activityDate}
                    onChange={(e) => setActivityDate(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Daily Time Slot (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 09:30 AM – 10:00 AM"
                    maxLength={80}
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Highlight Label (EN)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 1st Place / Science Wing"
                    maxLength={80}
                    value={badgeTextEn}
                    onChange={(e) => setBadgeTextEn(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Highlight Label (BN)
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={badgeTextBn}
                    onChange={(e) => setBadgeTextBn(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
                  />
                </div>
              </div>

              <div className="bg-[#F8FBFF] border border-[#DBEAFE] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold">
                    Cover Image (Firebase Storage or URL)
                  </label>
                  <label className="px-3 py-1.5 bg-[#0F294D] hover:bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                {uploadPct !== null && (
                  <div className="w-full bg-neutral-200 h-2">
                    <div
                      className="bg-[#1D4ED8] h-2"
                      style={{ width: `${uploadPct}%` }}
                    />
                  </div>
                )}
                <input
                  type="text"
                  placeholder="Image URL"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#DBEAFE] text-xs"
                />
                <input
                  type="url"
                  placeholder="Optional Video Link (YouTube / Vimeo URL)"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#DBEAFE] text-xs"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="accent-[#1D4ED8]"
                />
                <span>Publish on Public Website</span>
              </label>

              <div className="pt-4 border-t border-[#DBEAFE] flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2 text-xs font-semibold border border-[#DBEAFE] cursor-pointer"
                >
                  {t.admin.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadPct !== null}
                  className="px-5 py-2 text-xs font-semibold bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white cursor-pointer"
                >
                  {saving ? 'Saving...' : t.admin.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDeleteModal
        open={!!deleteTarget}
        itemName={deleteTarget?.titleEn}
        loading={deleting}
        errorMsg={deleteError}
        onCancel={() => {
          setDeleteError(null);
          setDeleteTarget(null);
        }}
        onConfirm={confirmDelete}
      />
    </div>
  );
};
