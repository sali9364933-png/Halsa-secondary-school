import React, { useState } from 'react';
import { Edit3, Plus, Trash2, X } from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { useSchool } from '../../context/SchoolContext';
import { UI_COPY } from '../../i18n/translations';
import {
  OperationType,
  auth,
  db,
  generateSafeId,
  handleFirestoreError,
  slugifyCategory,
} from '../../lib/firebase';
import { CategoryRecord, CategoryScope } from '../../types/school';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

export const AdminCategoriesManager: React.FC = () => {
  const {
    lang,
    categories,
    schoolInfoExistsInDb,
    ensureSeeded,
    dismissDefaultId,
  } = useSchool();
  const t = UI_COPY[lang];

  const [scopeFilter, setScopeFilter] = useState<'all' | CategoryScope>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryRecord | null>(null);

  const [nameEn, setNameEn] = useState('');
  const [nameBn, setNameBn] = useState('');
  const [scope, setScope] = useState<CategoryScope>('notice');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<CategoryRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const filtered =
    scopeFilter === 'all'
      ? categories
      : categories.filter((c) => c.scope === scopeFilter);

  const openCreate = () => {
    setEditing(null);
    setNameEn('');
    setNameBn('');
    setScope(scopeFilter === 'all' ? 'notice' : scopeFilter);
    setErrorMsg(null);
    setFormOpen(true);
  };

  const openEdit = (c: CategoryRecord) => {
    setEditing(c);
    setNameEn(c.nameEn);
    setNameBn(c.nameBn);
    setScope(c.scope);
    setErrorMsg(null);
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) {
      setErrorMsg('Please sign in as an authorized administrator.');
      return;
    }
    const en = nameEn.trim().slice(0, 80);
    const bn = nameBn.trim().slice(0, 80) || en;
    if (!en) return;

    setSaving(true);
    setErrorMsg(null);
    const id = editing ? editing.id : generateSafeId('cat');
    const slug = slugifyCategory(en);

    try {
      if (editing) {
        if (!schoolInfoExistsInDb) {
          await ensureSeeded();
        }
        await updateDoc(doc(db, 'categories', id), {
          nameEn: en,
          nameBn: bn,
          slug,
          scope,
          updatedAt: serverTimestamp(),
        });
      } else {
        if (!schoolInfoExistsInDb) {
          await ensureSeeded();
        }
        await setDoc(doc(db, 'categories', id), {
          nameEn: en,
          nameBn: bn,
          slug,
          scope,
          createdBy: auth.currentUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setFormOpen(false);
    } catch (err) {
      handleFirestoreError(
        err,
        editing ? OperationType.UPDATE : OperationType.CREATE,
        `categories/${id}`
      );
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to save category.'
      );
    } finally {
      setSaving(false);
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
      await deleteDoc(doc(db, 'categories', deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `categories/${deleteTarget.id}`
      );
      setDeleteError(
        err instanceof Error ? err.message : 'Failed to delete category.'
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
            {t.admin.categoriesTab}
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            {lang === 'bn'
              ? 'নোটিশ, কার্যক্রম ও গ্যালারির ক্যাটাগরি পরিচালনা করুন।'
              : 'Manage taxonomy categories for Notices, Activities, and Photo Gallery.'}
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

      <div className="inline-flex gap-1 p-1 bg-[#F2ECEB] border border-[#DBEAFE]">
        {(['all', 'notice', 'activity', 'gallery'] as const).map((sc) => (
          <button
            key={sc}
            type="button"
            onClick={() => setScopeFilter(sc)}
            className={`px-3.5 py-1.5 text-xs font-semibold capitalize cursor-pointer ${
              scopeFilter === sc
                ? 'bg-[#1D4ED8] text-white'
                : 'text-neutral-700'
            }`}
          >
            {sc}
          </button>
        ))}
      </div>

      <div className="bg-white border border-[#DBEAFE] overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#DBEAFE] bg-[#F8FBFF] text-xs font-mono text-neutral-600">
              <th className="py-3 px-4">English Name</th>
              <th className="py-3 px-4">Bengali Name</th>
              <th className="py-3 px-4">Scope</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFF6FF]">
            {filtered.map((c) => (
              <tr key={c.id} className="hover:bg-[#F8FBFF]">
                <td className="py-3 px-4 font-semibold text-[#0F294D]">
                  {c.nameEn}
                </td>
                <td className="py-3 px-4 text-neutral-700">{c.nameBn}</td>
                <td className="py-3 px-4 text-xs font-mono uppercase text-[#1D4ED8]">
                  {c.scope}
                </td>
                <td className="py-3 px-4 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(c)}
                      className="p-1.5 border border-[#DBEAFE] hover:border-[#1D4ED8] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError(null);
                        setDeleteTarget(c);
                      }}
                      className="p-1.5 border border-[#DBEAFE] hover:border-red-600 text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {formOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setFormOpen(false)}
        >
          <div
            className="bg-white max-w-md w-full border border-[#DBEAFE]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0F294D] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-bold text-base">
                {editing ? 'Edit Category' : 'Add Category'}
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
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Scope *
                </label>
                <select
                  value={scope}
                  onChange={(e) => setScope(e.target.value as CategoryScope)}
                  className="w-full px-3 py-2 border border-[#DBEAFE] text-sm bg-white"
                >
                  <option value="notice">Notice Board</option>
                  <option value="activity">School Activities</option>
                  <option value="gallery">Photo Gallery</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Category Name (English) *
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  ক্যাটাগরির নাম (বাংলা) *
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={nameBn}
                  onChange={(e) => setNameBn(e.target.value)}
                  className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
                />
              </div>
              <div className="pt-3 border-t border-[#DBEAFE] flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2 text-xs font-semibold border border-[#DBEAFE] cursor-pointer"
                >
                  {t.admin.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-xs font-semibold bg-[#1D4ED8] text-white cursor-pointer"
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
        itemName={deleteTarget?.nameEn}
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
