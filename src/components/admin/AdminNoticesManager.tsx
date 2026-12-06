import React, { useMemo, useState } from 'react';
import {
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Pin,
  Plus,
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
  AttachmentType,
  FIELD_LIMITS,
  NoticeRecord,
  findDuplicateImageUsage,
} from '../../types/school';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

export const AdminNoticesManager: React.FC = () => {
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

  const noticeCategories = useMemo(
    () => categories.filter((c) => c.scope === 'notice'),
    [categories]
  );

  const [editing, setEditing] = useState<NoticeRecord | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const [titleEn, setTitleEn] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [summaryEn, setSummaryEn] = useState('');
  const [summaryBn, setSummaryBn] = useState('');
  const [contentEn, setContentEn] = useState('');
  const [contentBn, setContentBn] = useState('');
  const [category, setCategory] = useState('Academic');
  const [publishedDate, setPublishedDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [attachmentStoragePath, setAttachmentStoragePath] = useState('');
  const [attachmentType, setAttachmentType] = useState<AttachmentType>('none');
  const [isPinned, setIsPinned] = useState(false);
  const [isPublished, setIsPublished] = useState(true);

  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<NoticeRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setTitleEn('');
    setTitleBn('');
    setSummaryEn('');
    setSummaryBn('');
    setContentEn('');
    setContentBn('');
    setCategory(noticeCategories[0]?.nameEn || 'Academic');
    setPublishedDate(new Date().toISOString().slice(0, 10));
    setAttachmentUrl('');
    setAttachmentName('');
    setAttachmentStoragePath('');
    setAttachmentType('none');
    setIsPinned(false);
    setIsPublished(true);
    setErrorMsg(null);
    setFormOpen(true);
  };

  const openEdit = (n: NoticeRecord) => {
    setEditing(n);
    setTitleEn(n.titleEn);
    setTitleBn(n.titleBn || '');
    setSummaryEn(n.summaryEn || '');
    setSummaryBn(n.summaryBn || '');
    setContentEn(n.contentEn || '');
    setContentBn(n.contentBn || '');
    setCategory(n.category);
    setPublishedDate(n.publishedDate);
    setAttachmentUrl(n.attachmentUrl || '');
    setAttachmentName(n.attachmentName || '');
    setAttachmentStoragePath(n.attachmentStoragePath || '');
    setAttachmentType(n.attachmentType || 'none');
    setIsPinned(n.isPinned);
    setIsPublished(n.isPublished);
    setErrorMsg(null);
    setFormOpen(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setUploadPct(0);
    try {
      const result = await uploadSchoolFile(file, 'notices', setUploadPct);
      setAttachmentUrl(result.downloadUrl);
      setAttachmentName(result.fileName);
      setAttachmentStoragePath(result.storagePath);
      setAttachmentType(file.type === 'application/pdf' ? 'pdf' : 'image');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'File upload failed.'
      );
    } finally {
      setUploadPct(null);
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    setErrorMsg(null);

    const cleanTitleEn = titleEn.trim().slice(0, FIELD_LIMITS.titleMax);
    if (!cleanTitleEn) {
      setErrorMsg('English title is required.');
      return;
    }

    const cleanUrl = attachmentUrl.trim().slice(0, FIELD_LIMITS.urlMax);
    const finalAttachmentType: AttachmentType = cleanUrl
      ? attachmentType === 'none'
        ? cleanUrl.toLowerCase().includes('.pdf') ||
          /^data:application\/pdf/i.test(cleanUrl)
          ? 'pdf'
          : 'image'
        : attachmentType
      : 'none';
    const finalStoragePath = cleanUrl
      ? attachmentStoragePath.slice(0, 512)
      : '';

    if (cleanUrl && finalAttachmentType === 'image') {
      const dup = findDuplicateImageUsage(
        cleanUrl,
        { schoolInfo, gallery, activities, events, notices, examRoutines, examResults },
        { collection: 'notices', id: editing?.id }
      );
      if (dup) {
        setErrorMsg(
          `একই ছবি বিভিন্ন ক্ষেত্রে ব্যবহার করা যাবে না — এই ছবিটি ইতিমধ্যে "${dup.section}" (${dup.itemTitle}) অংশে ব্যবহৃত হয়েছে।`
        );
        return;
      }
    }

    setSaving(true);
    const id = editing ? editing.id : generateSafeId('notice');

    try {
      if (editing) {
        if (!schoolInfoExistsInDb) {
          await ensureSeeded();
        }
        await updateDoc(doc(db, 'notices', id), {
          titleEn: cleanTitleEn,
          titleBn: titleBn.trim().slice(0, FIELD_LIMITS.titleMax),
          summaryEn: summaryEn.trim().slice(0, FIELD_LIMITS.summaryMax),
          summaryBn: summaryBn.trim().slice(0, FIELD_LIMITS.summaryMax),
          contentEn: contentEn.trim().slice(0, FIELD_LIMITS.contentMax),
          contentBn: contentBn.trim().slice(0, FIELD_LIMITS.contentMax),
          category: category.trim().slice(0, FIELD_LIMITS.categoryMax),
          publishedDate: publishedDate.trim().slice(0, FIELD_LIMITS.dateMax),
          attachmentUrl: cleanUrl,
          attachmentName: cleanUrl ? attachmentName.trim().slice(0, 255) : '',
          attachmentStoragePath: finalStoragePath,
          attachmentType: finalAttachmentType,
          isPinned,
          isPublished,
          updatedAt: serverTimestamp(),
        });
      } else {
        if (!schoolInfoExistsInDb) {
          await ensureSeeded();
        }
        await setDoc(doc(db, 'notices', id), {
          titleEn: cleanTitleEn,
          titleBn: titleBn.trim().slice(0, FIELD_LIMITS.titleMax),
          summaryEn: summaryEn.trim().slice(0, FIELD_LIMITS.summaryMax),
          summaryBn: summaryBn.trim().slice(0, FIELD_LIMITS.summaryMax),
          contentEn: contentEn.trim().slice(0, FIELD_LIMITS.contentMax),
          contentBn: contentBn.trim().slice(0, FIELD_LIMITS.contentMax),
          category: category.trim().slice(0, FIELD_LIMITS.categoryMax),
          publishedDate: publishedDate.trim().slice(0, FIELD_LIMITS.dateMax),
          attachmentUrl: cleanUrl,
          attachmentName: cleanUrl ? attachmentName.trim().slice(0, 255) : '',
          attachmentStoragePath: finalStoragePath,
          attachmentType: finalAttachmentType,
          isPinned,
          isPublished,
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
        `notices/${id}`
      );
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to save notice.'
      );
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (n: NoticeRecord) => {
    setActionError(null);
    try {
      if (!schoolInfoExistsInDb) {
        await ensureSeeded();
      }
      await updateDoc(doc(db, 'notices', n.id), {
        isPublished: !n.isPublished,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `notices/${n.id}`);
      setActionError(
        err instanceof Error ? err.message : 'Failed to update notice status.'
      );
    }
  };

  const togglePin = async (n: NoticeRecord) => {
    setActionError(null);
    try {
      if (!schoolInfoExistsInDb) {
        await ensureSeeded();
      }
      await updateDoc(doc(db, 'notices', n.id), {
        isPinned: !n.isPinned,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `notices/${n.id}`);
      setActionError(
        err instanceof Error ? err.message : 'Failed to update pin status.'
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
        deleteTarget.attachmentStoragePath,
        deleteTarget.attachmentUrl
      );
      await deleteDoc(doc(db, 'notices', deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `notices/${deleteTarget.id}`
      );
      setDeleteError(
        err instanceof Error ? err.message : 'Failed to delete notice.'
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
            {t.admin.noticesTab}
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            {lang === 'bn'
              ? 'পিডিএফ বা ছবি সংযুক্তিসহ নোটিশ প্রকাশ, পিন ও সম্পাদনা করুন।'
              : 'Upload PDF or image attachments, pin important circulars, and publish live.'}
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

      {/* Notices Table */}
      <div className="bg-white border border-[#DBEAFE] overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#DBEAFE] bg-[#F8FBFF] text-xs font-mono text-neutral-600">
              <th className="py-3 px-4">Title</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFF6FF]">
            {notices.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-neutral-500">
                  No notices created yet.
                </td>
              </tr>
            ) : (
              notices.map((n) => (
                <tr key={n.id} className="hover:bg-[#F8FBFF]">
                  <td className="py-3.5 px-4 max-w-md">
                    <div className="font-semibold text-[#0F294D] line-clamp-1">
                      {pickText(lang, n.titleEn, n.titleBn)}
                    </div>
                    {n.attachmentType !== 'none' && n.attachmentUrl && (
                      <div className="text-xs text-[#1D4ED8] font-mono inline-flex items-center gap-1 mt-0.5">
                        <FileText className="w-3 h-3" />
                        <span>{n.attachmentName || n.attachmentType}</span>
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-neutral-600 whitespace-nowrap">
                    {n.category}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-neutral-600 whitespace-nowrap">
                    {n.publishedDate}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-mono whitespace-nowrap">
                    <span
                      className={
                        n.isPublished
                          ? 'text-emerald-700 font-semibold'
                          : 'text-neutral-500'
                      }
                    >
                      {n.isPublished ? t.admin.published : t.admin.draft}
                    </span>
                    {n.isPinned && (
                      <span className="ml-2 text-[#1D4ED8] font-semibold">
                        · {t.notices.pinned}
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => togglePin(n)}
                        title="Toggle Pin"
                        className={`p-1.5 border border-[#DBEAFE] hover:border-[#1D4ED8] cursor-pointer ${
                          n.isPinned
                            ? 'bg-[#1D4ED8] text-white'
                            : 'text-neutral-600'
                        }`}
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => togglePublish(n)}
                        title={n.isPublished ? t.admin.unpublish : t.admin.publish}
                        className="p-1.5 border border-[#DBEAFE] hover:border-[#1D4ED8] text-neutral-700 cursor-pointer"
                      >
                        {n.isPublished ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(n)}
                        title={t.admin.edit}
                        className="p-1.5 border border-[#DBEAFE] hover:border-[#1D4ED8] text-neutral-700 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError(null);
                          setDeleteTarget(n);
                        }}
                        title={t.admin.delete}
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
                {editing ? 'Edit Notice' : 'Create Official Notice'}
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                      !noticeCategories.some((c) => c.nameEn === category) && (
                        <option value={category}>{category}</option>
                      )}
                    {noticeCategories.map((c) => (
                      <option key={c.id} value={c.nameEn}>
                        {c.nameEn} ({c.nameBn})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Publication Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={publishedDate}
                    onChange={(e) => setPublishedDate(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Summary (English)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={FIELD_LIMITS.summaryMax}
                    value={summaryEn}
                    onChange={(e) => setSummaryEn(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    সংক্ষিপ্ত বিবরণ (বাংলা)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={FIELD_LIMITS.summaryMax}
                    value={summaryBn}
                    onChange={(e) => setSummaryBn(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Full Details (English)
                  </label>
                  <textarea
                    rows={4}
                    maxLength={FIELD_LIMITS.contentMax}
                    value={contentEn}
                    onChange={(e) => setContentEn(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    বিস্তারিত (বাংলা)
                  </label>
                  <textarea
                    rows={4}
                    maxLength={FIELD_LIMITS.contentMax}
                    value={contentBn}
                    onChange={(e) => setContentBn(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
                  />
                </div>
              </div>

              {/* PDF or Image Attachment Upload */}
              <div className="bg-[#F8FBFF] border border-[#DBEAFE] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[#0F294D]">
                    PDF or Image Attachment (Firebase Storage)
                  </label>
                  <label className="px-3 py-1.5 bg-[#0F294D] hover:bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload PDF / Image</span>
                    <input
                      type="file"
                      accept="application/pdf,image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {uploadPct !== null && (
                  <div className="w-full bg-neutral-200 h-2">
                    <div
                      className="bg-[#1D4ED8] h-2 transition-all"
                      style={{ width: `${uploadPct}%` }}
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    placeholder="Or paste attachment URL..."
                    value={attachmentUrl}
                    onChange={(e) => setAttachmentUrl(e.target.value)}
                    className="sm:col-span-2 px-3 py-2 bg-white border border-[#DBEAFE] text-xs"
                  />
                  <select
                    value={attachmentType}
                    onChange={(e) =>
                      setAttachmentType(e.target.value as AttachmentType)
                    }
                    className="px-3 py-2 bg-white border border-[#DBEAFE] text-xs"
                  >
                    <option value="none">No Attachment</option>
                    <option value="pdf">PDF Document</option>
                    <option value="image">Image Attachment</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-2">
                <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPinned}
                    onChange={(e) => setIsPinned(e.target.checked)}
                    className="accent-[#1D4ED8]"
                  />
                  <span>Pin as Important Notice</span>
                </label>
                <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                    className="accent-[#1D4ED8]"
                  />
                  <span>Publish Immediately</span>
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
