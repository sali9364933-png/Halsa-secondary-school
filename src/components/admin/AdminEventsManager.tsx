import React, { useState } from 'react';
import {
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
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
  EventRecord,
  FIELD_LIMITS,
  findDuplicateImageUsage,
} from '../../types/school';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

export const AdminEventsManager: React.FC = () => {
  const {
    lang,
    schoolInfo,
    gallery,
    activities,
    events,
    notices,
    examRoutines,
    examResults,
    schoolInfoExistsInDb,
    ensureSeeded,
    dismissDefaultId,
  } = useSchool();
  const t = UI_COPY[lang];

  const [editing, setEditing] = useState<EventRecord | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const [titleEn, setTitleEn] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [descriptionBn, setDescriptionBn] = useState('');
  const [eventDate, setEventDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [eventTime, setEventTime] = useState('');
  const [venueEn, setVenueEn] = useState('');
  const [venueBn, setVenueBn] = useState('');
  const [category, setCategory] = useState('School Event');
  const [imageUrl, setImageUrl] = useState('');
  const [imageStoragePath, setImageStoragePath] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPublished, setIsPublished] = useState(true);

  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setTitleEn('');
    setTitleBn('');
    setDescriptionEn('');
    setDescriptionBn('');
    setEventDate(new Date().toISOString().slice(0, 10));
    setEventTime('09:00 AM – 01:00 PM');
    setVenueEn('School Auditorium');
    setVenueBn('বিদ্যালয় মিলনায়তন');
    setCategory('School Event');
    setImageUrl('');
    setImageStoragePath('');
    setVideoUrl('');
    setIsFeatured(false);
    setIsPublished(true);
    setErrorMsg(null);
    setFormOpen(true);
  };

  const openEdit = (evt: EventRecord) => {
    setEditing(evt);
    setTitleEn(evt.titleEn);
    setTitleBn(evt.titleBn || '');
    setDescriptionEn(evt.descriptionEn);
    setDescriptionBn(evt.descriptionBn || '');
    setEventDate(evt.eventDate);
    setEventTime(evt.eventTime || '');
    setVenueEn(evt.venueEn || '');
    setVenueBn(evt.venueBn || '');
    setCategory(evt.category);
    setImageUrl(evt.imageUrl || '');
    setImageStoragePath(evt.imageStoragePath || '');
    setVideoUrl(evt.videoUrl || '');
    setIsFeatured(evt.isFeatured);
    setIsPublished(evt.isPublished);
    setErrorMsg(null);
    setFormOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setUploadPct(0);
    try {
      const res = await uploadSchoolFile(file, 'events', setUploadPct);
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
        { collection: 'events', id: editing?.id }
      );
      if (dup) {
        setErrorMsg(
          `একই ছবি বিভিন্ন ক্ষেত্রে ব্যবহার করা যাবে না — এই ছবিটি ইতিমধ্যে "${dup.section}" (${dup.itemTitle}) অংশে ব্যবহৃত হয়েছে।`
        );
        return;
      }
    }

    setSaving(true);
    const id = editing ? editing.id : generateSafeId('evt');

    const payload = {
      titleEn: cleanTitle,
      titleBn: titleBn.trim().slice(0, FIELD_LIMITS.titleMax),
      descriptionEn: cleanDesc,
      descriptionBn: descriptionBn.trim().slice(0, FIELD_LIMITS.descriptionMax),
      eventDate: eventDate.trim().slice(0, FIELD_LIMITS.dateMax),
      eventTime: eventTime.trim().slice(0, 64),
      venueEn: venueEn.trim().slice(0, 200),
      venueBn: venueBn.trim().slice(0, 200),
      category: category.trim().slice(0, FIELD_LIMITS.categoryMax) || 'School Event',
      imageUrl: imageUrl.trim().slice(0, FIELD_LIMITS.urlMax),
      imageStoragePath: imageStoragePath.slice(0, 512),
      videoUrl: videoUrl.trim().slice(0, FIELD_LIMITS.urlMax),
      isFeatured,
      isPublished,
    };

    try {
      if (editing) {
        if (!schoolInfoExistsInDb) {
          await ensureSeeded();
        }
        await updateDoc(doc(db, 'events', id), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        if (!schoolInfoExistsInDb) {
          await ensureSeeded();
        }
        await setDoc(doc(db, 'events', id), {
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
        `events/${id}`
      );
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save event.');
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (evt: EventRecord) => {
    setActionError(null);
    try {
      if (!schoolInfoExistsInDb) {
        await ensureSeeded();
      }
      await updateDoc(doc(db, 'events', evt.id), {
        isPublished: !evt.isPublished,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `events/${evt.id}`);
      setActionError(
        err instanceof Error ? err.message : 'Failed to update event status.'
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
      await deleteDoc(doc(db, 'events', deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `events/${deleteTarget.id}`
      );
      setDeleteError(
        err instanceof Error ? err.message : 'Failed to delete event.'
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
            {t.admin.eventsTab}
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            {lang === 'bn'
              ? 'বিদ্যালয়ের অনুষ্ঠান, তারিখ, স্থান ও ভিডিও লিংক পরিচালনা করুন।'
              : 'Schedule school ceremonies, sports days, cultural nights, and optional event videos.'}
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

      {actionError && (
        <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
          {actionError}
        </div>
      )}

      <div className="bg-white border border-[#DBEAFE] overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#DBEAFE] bg-[#F8FBFF] text-xs font-mono text-neutral-600">
              <th className="py-3 px-4">Event</th>
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Venue</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFF6FF]">
            {events.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-neutral-500">
                  No events created yet.
                </td>
              </tr>
            ) : (
              events.map((evt) => (
                <tr key={evt.id} className="hover:bg-[#F8FBFF]">
                  <td className="py-3.5 px-4 max-w-sm">
                    <div className="font-semibold text-[#0F294D] flex items-center gap-1.5">
                      {evt.isFeatured && (
                        <Star className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                      )}
                      <span className="line-clamp-1">
                        {pickText(lang, evt.titleEn, evt.titleBn)}
                      </span>
                    </div>
                    <div className="text-xs text-neutral-500">{evt.category}</div>
                  </td>
                  <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-neutral-600 whitespace-nowrap">
                    {evt.eventDate}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-neutral-600">
                    {pickText(lang, evt.venueEn, evt.venueBn)}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-mono whitespace-nowrap">
                    <span
                      className={
                        evt.isPublished
                          ? 'text-emerald-700 font-semibold'
                          : 'text-neutral-500'
                      }
                    >
                      {evt.isPublished ? t.admin.published : t.admin.draft}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => togglePublish(evt)}
                        className="p-1.5 border border-[#DBEAFE] hover:border-[#1D4ED8] text-neutral-700 cursor-pointer"
                      >
                        {evt.isPublished ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(evt)}
                        className="p-1.5 border border-[#DBEAFE] hover:border-[#1D4ED8] text-neutral-700 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError(null);
                          setDeleteTarget(evt);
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
                {editing ? 'Edit Event' : 'Create Event'}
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

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Event Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Time
                  </label>
                  <input
                    type="text"
                    value={eventTime}
                    onChange={(e) => setEventTime(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Category *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.categoryMax}
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Venue (English)
                  </label>
                  <input
                    type="text"
                    maxLength={200}
                    value={venueEn}
                    onChange={(e) => setVenueEn(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    স্থান (বাংলা)
                  </label>
                  <input
                    type="text"
                    maxLength={200}
                    value={venueBn}
                    onChange={(e) => setVenueBn(e.target.value)}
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

              <div className="bg-[#F8FBFF] border border-[#DBEAFE] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold">
                    Event Banner Image & Optional Video Link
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
                  placeholder="Cover Image URL"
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

              <div className="flex flex-wrap gap-6">
                <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="accent-[#1D4ED8]"
                  />
                  <span>Featured Event</span>
                </label>
                <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                    className="accent-[#1D4ED8]"
                  />
                  <span>Publish on Public Website</span>
                </label>
              </div>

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
