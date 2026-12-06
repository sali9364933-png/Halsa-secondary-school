import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Edit3,
  Eye,
  EyeOff,
  PlayCircle,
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
import { FIELD_LIMITS, GalleryItemRecord } from '../../types/school';
import { ResilientImage } from '../ResilientImage';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

interface BatchQueueItem {
  file: File;
  previewUrl: string;
  titleEn: string;
  titleBn: string;
  progress: number;
  status: 'pending' | 'uploading' | 'done' | 'error';
  error?: string;
}

export const AdminGalleryManager: React.FC = () => {
  const {
    lang,
    gallery,
    categories,
    schoolInfoExistsInDb,
    ensureSeeded,
    dismissDefaultId,
  } = useSchool();
  const t = UI_COPY[lang];

  const galleryCategories = useMemo(
    () => categories.filter((c) => c.scope === 'gallery'),
    [categories]
  );

  // Batch multi-image upload state
  const [batchCategory, setBatchCategory] = useState(
    galleryCategories[0]?.nameEn || 'Campus Life'
  );
  const [batchDate, setBatchDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [batchDescEn, setBatchDescEn] = useState('');
  const [batchDescBn, setBatchDescBn] = useState('');
  const [batchVideoUrl, setBatchVideoUrl] = useState('');
  const [queue, setQueue] = useState<BatchQueueItem[]>([]);
  const queueRef = useRef<BatchQueueItem[]>(queue);
  queueRef.current = queue;

  useEffect(() => {
    return () => {
      for (const item of queueRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  const [uploadingBatch, setUploadingBatch] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Single edit modal state
  const [editing, setEditing] = useState<GalleryItemRecord | null>(null);
  const [editTitleEn, setEditTitleEn] = useState('');
  const [editTitleBn, setEditTitleBn] = useState('');
  const [editDescEn, setEditDescEn] = useState('');
  const [editDescBn, setEditDescBn] = useState('');
  const [editCategory, setEditCategory] = useState('Campus Life');
  const [editDate, setEditDate] = useState('');
  const [editVideoUrl, setEditVideoUrl] = useState('');
  const [editPublished, setEditPublished] = useState(true);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<GalleryItemRecord | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleSelectFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).filter((f) =>
      f.type.startsWith('image/')
    );
    setActionError(null);
    const existingKeys = new Set(
      queue.map((q) => `${q.file.name}:${q.file.size}:${q.file.lastModified}`)
    );
    const uniqueFiles: File[] = [];
    let skippedDupes = 0;
    for (const file of files) {
      const fKey = `${file.name}:${file.size}:${file.lastModified}`;
      if (existingKeys.has(fKey)) {
        skippedDupes += 1;
        continue;
      }
      existingKeys.add(fKey);
      uniqueFiles.push(file);
    }
    if (skippedDupes > 0) {
      setActionError(
        `একই ছবি (${skippedDupes}টি) পুনরায় কিউতে যোগ করা হয়নি।`
      );
    }
    const items: BatchQueueItem[] = uniqueFiles.map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
      titleEn: file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '),
      titleBn: '',
      progress: 0,
      status: 'pending',
    }));
    if (items.length > 0) {
      setQueue((prev) => [...prev, ...items]);
    }
    e.target.value = '';
  };

  const removeQueueItem = (idx: number) => {
    setQueue((prev) => {
      const target = prev[idx];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const uploadBatch = async () => {
    setActionError(null);
    setActionSuccess(null);
    if (!auth.currentUser) {
      setActionError('Please sign in as an authorized administrator to upload images.');
      return;
    }
    if (queue.length === 0) return;

    setUploadingBatch(true);

    try {
      if (!schoolInfoExistsInDb) {
        await ensureSeeded();
      }
    } catch {
      // Continue uploading even if initial seed skipped
    }

    const activeCategory =
      (batchCategory || galleryCategories[0]?.nameEn || 'Campus Life')
        .trim()
        .slice(0, FIELD_LIMITS.categoryMax) || 'Campus Life';

    let uploadedCount = 0;
    let failedCount = 0;

    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      if (item.status === 'done') continue;

      setQueue((prev) =>
        prev.map((q, idx) =>
          idx === i ? { ...q, status: 'uploading', error: undefined } : q
        )
      );

      try {
        const res = await uploadSchoolFile(item.file, 'gallery', (pct) => {
          setQueue((prev) =>
            prev.map((q, idx) => (idx === i ? { ...q, progress: pct } : q))
          );
        });

        const docId = generateSafeId('gal');
        await setDoc(doc(db, 'gallery', docId), {
          titleEn: (item.titleEn || 'School Photo')
            .trim()
            .slice(0, 200),
          titleBn: item.titleBn.trim().slice(0, 200),
          descriptionEn: batchDescEn
            .trim()
            .slice(0, FIELD_LIMITS.galleryDescMax),
          descriptionBn: batchDescBn
            .trim()
            .slice(0, FIELD_LIMITS.galleryDescMax),
          category: activeCategory,
          eventDate: batchDate.trim().slice(0, FIELD_LIMITS.dateMax),
          imageUrl: res.downloadUrl,
          storagePath: res.storagePath,
          videoUrl: batchVideoUrl.trim().slice(0, FIELD_LIMITS.urlMax),
          isPublished: true,
          authorId: auth.currentUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        URL.revokeObjectURL(item.previewUrl);
        uploadedCount += 1;
        setQueue((prev) =>
          prev.map((q, idx) =>
            idx === i ? { ...q, status: 'done', progress: 100 } : q
          )
        );
      } catch (err) {
        failedCount += 1;
        const msg = err instanceof Error ? err.message : 'Upload failed';
        setQueue((prev) =>
          prev.map((q, idx) =>
            idx === i ? { ...q, status: 'error', error: msg } : q
          )
        );
      }
    }

    setUploadingBatch(false);
    setQueue((prev) => prev.filter((q) => q.status !== 'done'));
    if (uploadedCount > 0) {
      setActionSuccess(
        `Successfully uploaded and published ${uploadedCount} photo(s).`
      );
    }
    if (failedCount > 0) {
      setActionError(
        `${failedCount} photo(s) failed to upload. See item details below.`
      );
    }
  };

  const openEdit = (item: GalleryItemRecord) => {
    setEditing(item);
    setEditTitleEn(item.titleEn);
    setEditTitleBn(item.titleBn || '');
    setEditDescEn(item.descriptionEn || '');
    setEditDescBn(item.descriptionBn || '');
    setEditCategory(item.category);
    setEditDate(item.eventDate);
    setEditVideoUrl(item.videoUrl || '');
    setEditPublished(item.isPublished);
    setEditError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSavingEdit(true);
    setEditError(null);
    try {
      if (!schoolInfoExistsInDb) {
        await ensureSeeded();
      }
      await updateDoc(doc(db, 'gallery', editing.id), {
        titleEn: editTitleEn.trim().slice(0, 200) || 'School Photo',
        titleBn: editTitleBn.trim().slice(0, 200),
        descriptionEn: editDescEn
          .trim()
          .slice(0, FIELD_LIMITS.galleryDescMax),
        descriptionBn: editDescBn
          .trim()
          .slice(0, FIELD_LIMITS.galleryDescMax),
        category: editCategory.trim().slice(0, FIELD_LIMITS.categoryMax),
        eventDate: editDate.trim().slice(0, FIELD_LIMITS.dateMax),
        videoUrl: editVideoUrl.trim().slice(0, FIELD_LIMITS.urlMax),
        isPublished: editPublished,
        updatedAt: serverTimestamp(),
      });
      setEditing(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `gallery/${editing.id}`);
      setEditError(
        err instanceof Error ? err.message : 'Failed to save gallery item.'
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const togglePublish = async (item: GalleryItemRecord) => {
    setActionError(null);
    try {
      if (!schoolInfoExistsInDb) {
        await ensureSeeded();
      }
      await updateDoc(doc(db, 'gallery', item.id), {
        isPublished: !item.isPublished,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `gallery/${item.id}`);
      setActionError(
        err instanceof Error ? err.message : 'Failed to update visibility.'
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
        deleteTarget.storagePath,
        deleteTarget.imageUrl
      );
      await deleteDoc(doc(db, 'gallery', deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `gallery/${deleteTarget.id}`
      );
      setDeleteError(
        err instanceof Error ? err.message : 'Failed to delete gallery photo.'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-bold text-[#0F294D]">
          {t.admin.galleryTab}
        </h2>
        <p className="text-xs text-neutral-500 mt-0.5">
          {lang === 'bn'
            ? 'একসাথে একাধিক ছবি আপলোড করুন, শিরোনাম ও ভিডিও লিংক যুক্ত করুন।'
            : 'Upload multiple images to Firebase Storage at once with titles, dates, categories, and optional event video links.'}
        </p>
      </div>

      {actionError && (
        <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
          {actionError}
        </div>
      )}
      {actionSuccess && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
          {actionSuccess}
        </div>
      )}

      {/* Multi-Image Upload Panel */}
      <div className="bg-white border border-[#DBEAFE] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EFF6FF] pb-4">
          <h3 className="text-base font-bold text-[#0F294D]">
            Multi-Image Batch Uploader
          </h3>
          <label className="px-4 py-2 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>Select Multiple Images</span>
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={handleSelectFiles}
              className="hidden"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">
              Category
            </label>
            <select
              value={batchCategory}
              onChange={(e) => setBatchCategory(e.target.value)}
              className="w-full px-3 py-2 border border-[#DBEAFE] text-sm bg-white"
            >
              {batchCategory &&
                !galleryCategories.some((c) => c.nameEn === batchCategory) && (
                  <option value={batchCategory}>{batchCategory}</option>
                )}
              {galleryCategories.map((c) => (
                <option key={c.id} value={c.nameEn}>
                  {c.nameEn} ({c.nameBn})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Event Date
            </label>
            <input
              type="date"
              value={batchDate}
              onChange={(e) => setBatchDate(e.target.value)}
              className="w-full px-3 py-2 border border-[#DBEAFE] text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Optional Video Link
            </label>
            <input
              type="url"
              placeholder="https://youtube.com/..."
              value={batchVideoUrl}
              onChange={(e) => setBatchVideoUrl(e.target.value)}
              className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="text"
            placeholder="Shared Description (English, optional)"
            value={batchDescEn}
            onChange={(e) => setBatchDescEn(e.target.value)}
            className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
          />
          <input
            type="text"
            placeholder="বর্ণনা (বাংলা, ঐচ্ছিক)"
            value={batchDescBn}
            onChange={(e) => setBatchDescBn(e.target.value)}
            className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
          />
        </div>

        {/* Selected Preview Queue */}
        {queue.length > 0 && (
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {queue.map((q, idx) => (
                <div
                  key={`${q.file.name}-${idx}`}
                  className="border border-[#DBEAFE] bg-[#F8FBFF] p-3 space-y-2"
                >
                  <div className="relative aspect-[4/3] bg-black/5 overflow-hidden">
                    <img
                      src={q.previewUrl}
                      alt={q.titleEn}
                      className="w-full h-full object-cover object-top"
                    />
                    <button
                      type="button"
                      disabled={uploadingBatch}
                      onClick={() => removeQueueItem(idx)}
                      className="absolute top-2 right-2 p-1 bg-black/75 text-white hover:bg-[#1D4ED8] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={q.titleEn}
                    placeholder="Title (EN)"
                    onChange={(e) =>
                      setQueue((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, titleEn: e.target.value } : item
                        )
                      )
                    }
                    className="w-full px-2.5 py-1.5 bg-white border border-[#DBEAFE] text-xs"
                  />
                  <input
                    type="text"
                    value={q.titleBn}
                    placeholder="শিরোনাম (বাংলা)"
                    onChange={(e) =>
                      setQueue((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, titleBn: e.target.value } : item
                        )
                      )
                    }
                    className="w-full px-2.5 py-1.5 bg-white border border-[#DBEAFE] text-xs"
                  />
                  {q.status === 'uploading' && (
                    <div className="w-full bg-neutral-200 h-1.5">
                      <div
                        className="bg-[#1D4ED8] h-1.5"
                        style={{ width: `${q.progress}%` }}
                      />
                    </div>
                  )}
                  {q.status === 'error' && (
                    <p className="text-xs text-red-700">{q.error}</p>
                  )}
                </div>
              ))}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={uploadingBatch}
                onClick={uploadBatch}
                className="px-5 py-2.5 bg-[#0F294D] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
              >
                {uploadingBatch
                  ? 'Uploading & Publishing...'
                  : `Upload ${queue.length} Photo(s) to Gallery`}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Existing Gallery Items Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {gallery.map((item) => (
          <div
            key={item.id}
            className="bg-white border border-[#DBEAFE] overflow-hidden flex flex-col"
          >
            <div className="relative aspect-[4/3] bg-[#EFF6FF]">
              <ResilientImage
                src={item.imageUrl}
                alt={pickText(lang, item.titleEn, item.titleBn)}
                className="w-full h-full object-cover object-top"
              />
              {item.videoUrl && (
                <span className="absolute top-2.5 right-2.5 bg-black/80 text-white px-2 py-0.5 text-[11px] font-mono inline-flex items-center gap-1">
                  <PlayCircle className="w-3 h-3 text-[#93C5FD]" />
                  VIDEO
                </span>
              )}
            </div>
            <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs font-mono text-neutral-500">
                  <span>{item.category}</span>
                  <span className="tabular-nums">{item.eventDate}</span>
                </div>
                <h4 className="font-bold text-sm text-[#0F294D] mt-1 line-clamp-1">
                  {pickText(lang, item.titleEn, item.titleBn)}
                </h4>
              </div>

              <div className="pt-2 border-t border-[#EFF6FF] flex items-center justify-between">
                <span
                  className={`text-xs font-mono ${
                    item.isPublished
                      ? 'text-emerald-700 font-semibold'
                      : 'text-neutral-500'
                  }`}
                >
                  {item.isPublished ? t.admin.published : t.admin.draft}
                </span>
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => togglePublish(item)}
                    className="p-1.5 border border-[#DBEAFE] hover:border-[#1D4ED8] cursor-pointer"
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
                    className="p-1.5 border border-[#DBEAFE] hover:border-[#1D4ED8] cursor-pointer"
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
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Edit Gallery Item Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => !savingEdit && setEditing(null)}
        >
          <div
            className="bg-white max-w-xl w-full border border-[#DBEAFE]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0F294D] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-bold text-base">Edit Gallery Item</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="text-white/75 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="p-6 space-y-4">
              {editError && (
                <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
                  {editError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Title (EN) *
                  </label>
                  <input
                    type="text"
                    required
                    value={editTitleEn}
                    onChange={(e) => setEditTitleEn(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    শিরোনাম (বাংলা)
                  </label>
                  <input
                    type="text"
                    value={editTitleBn}
                    onChange={(e) => setEditTitleBn(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Category
                  </label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm bg-white"
                  >
                    {editCategory &&
                      !galleryCategories.some(
                        (c) => c.nameEn === editCategory
                      ) && <option value={editCategory}>{editCategory}</option>}
                    {galleryCategories.map((c) => (
                      <option key={c.id} value={c.nameEn}>
                        {c.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <textarea
                  rows={2}
                  placeholder="Description (EN)"
                  value={editDescEn}
                  onChange={(e) => setEditDescEn(e.target.value)}
                  className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
                />
                <textarea
                  rows={2}
                  placeholder="বর্ণনা (বাংলা)"
                  value={editDescBn}
                  onChange={(e) => setEditDescBn(e.target.value)}
                  className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
                />
              </div>

              <input
                type="url"
                placeholder="Optional Video Link (YouTube / Vimeo)"
                value={editVideoUrl}
                onChange={(e) => setEditVideoUrl(e.target.value)}
                className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
              />

              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={editPublished}
                  onChange={(e) => setEditPublished(e.target.checked)}
                  className="accent-[#1D4ED8]"
                />
                <span>Published</span>
              </label>

              <div className="pt-3 border-t border-[#DBEAFE] flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 text-xs font-semibold border border-[#DBEAFE] cursor-pointer"
                >
                  {t.admin.cancel}
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-5 py-2 text-xs font-semibold bg-[#1D4ED8] text-white cursor-pointer"
                >
                  {savingEdit ? 'Saving...' : t.admin.save}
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
