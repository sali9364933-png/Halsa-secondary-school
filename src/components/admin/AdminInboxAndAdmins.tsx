import React, { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  MailOpen,
  Plus,
  Trash2,
  User,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { useSchool } from '../../context/SchoolContext';
import { UI_COPY } from '../../i18n/translations';
import {
  OperationType,
  SUPER_ADMIN_EMAIL,
  auth,
  db,
  handleFirestoreError,
} from '../../lib/firebase';
import {
  AdminUserRecord,
  ContactMessageRecord,
  FIELD_LIMITS,
} from '../../types/school';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

export const AdminMessagesManager: React.FC = () => {
  const { lang, contactMessages } = useSchool();
  const t = UI_COPY[lang];

  const [actionError, setActionError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] =
    useState<ContactMessageRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const toggleStatus = async (m: ContactMessageRecord) => {
    setActionError(null);
    try {
      await updateDoc(doc(db, 'contactMessages', m.id), {
        status: m.status === 'unread' ? 'read' : 'unread',
      });
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.UPDATE,
        `contactMessages/${m.id}`
      );
      setActionError(
        err instanceof Error ? err.message : 'Failed to update message status.'
      );
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteDoc(doc(db, 'contactMessages', deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `contactMessages/${deleteTarget.id}`
      );
      setDeleteError(
        err instanceof Error ? err.message : 'Failed to delete message.'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#0F294D]">
          {t.admin.messagesTab}
        </h2>
        <p className="text-xs text-neutral-500 mt-0.5">
          Inquiries submitted through the public Contact Us page.
        </p>
      </div>

      {actionError && (
        <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
          {actionError}
        </div>
      )}

      {contactMessages.length === 0 ? (
        <div className="bg-white border border-[#DBEAFE] p-10 text-center text-sm text-neutral-500">
          No contact inquiries received yet.
        </div>
      ) : (
        <div className="space-y-3">
          {contactMessages.map((msg) => (
            <div
              key={msg.id}
              className={`bg-white border p-5 space-y-3 ${
                msg.status === 'unread'
                  ? 'border-[#1D4ED8]'
                  : 'border-[#DBEAFE]'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-mono text-neutral-500">
                    <span
                      className={
                        msg.status === 'unread'
                          ? 'text-[#1D4ED8] font-semibold uppercase'
                          : 'uppercase'
                      }
                    >
                      {msg.status}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{msg.senderName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{msg.senderEmail}</span>
                    {msg.senderPhone && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{msg.senderPhone}</span>
                      </>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-[#0F294D] mt-1">
                    {msg.subject}
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleStatus(msg)}
                    className="px-3 py-1.5 text-xs font-semibold border border-[#DBEAFE] hover:border-[#1D4ED8] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {msg.status === 'unread' ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#1D4ED8]" />
                        <span>Mark Read</span>
                      </>
                    ) : (
                      <>
                        <MailOpen className="w-3.5 h-3.5" />
                        <span>Mark Unread</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteError(null);
                      setDeleteTarget(msg);
                    }}
                    className="p-1.5 border border-[#DBEAFE] hover:border-red-600 text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <p className="text-sm text-neutral-700 leading-relaxed whitespace-pre-line border-t border-[#EFF6FF] pt-3">
                {msg.message}
              </p>
            </div>
          ))}
        </div>
      )}

      <ConfirmDeleteModal
        open={!!deleteTarget}
        itemName={deleteTarget?.subject}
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

export const AdminUsersManager: React.FC = () => {
  const { lang, admins, isSuperAdmin, createAdminAccount } = useSchool();
  const t = UI_COPY[lang];

  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [newDisplayName, setNewDisplayName] = useState('');
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [createResult, setCreateResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [uidInput, setUidInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [displayNameInput, setDisplayNameInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminUserRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || !isSuperAdmin || creatingAccount) return;
    setCreateResult(null);
    setCreatingAccount(true);
    try {
      const res = await createAdminAccount(newEmail, newPassword, newDisplayName);
      setCreateResult(res);
      if (res.ok) {
        setNewEmail('');
        setNewPassword('');
        setNewDisplayName('');
      }
    } finally {
      setCreatingAccount(false);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || !isSuperAdmin) return;
    setErrorMsg(null);

    const uid = uidInput.trim();
    const email = emailInput.trim();
    if (!FIELD_LIMITS.idPattern.test(uid)) {
      setErrorMsg('UID must contain only letters, numbers, underscores, or hyphens.');
      return;
    }
    if (!email.includes('@')) {
      setErrorMsg('Valid email is required.');
      return;
    }

    setSaving(true);
    try {
      await setDoc(doc(db, 'admins', uid), {
        uid,
        email: email.slice(0, FIELD_LIMITS.emailMax),
        displayName: displayNameInput.trim().slice(0, 120),
        addedBy: auth.currentUser.uid,
        createdAt: serverTimestamp(),
      });
      setUidInput('');
      setEmailInput('');
      setDisplayNameInput('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `admins/${uid}`);
      setErrorMsg(err instanceof Error ? err.message : 'Failed to add admin.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteDoc(doc(db, 'admins', deleteTarget.uid));
      setDeleteTarget(null);
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `admins/${deleteTarget.uid}`
      );
      setDeleteError(
        err instanceof Error ? err.message : 'Failed to revoke admin access.'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#0F294D]">
          {t.admin.adminsTab}
        </h2>
        <p className="text-xs text-neutral-500 mt-0.5">
          Super Administrator ({SUPER_ADMIN_EMAIL}) can authorize additional school staff UIDs.
        </p>
      </div>

      <div className="bg-white border border-[#DBEAFE] p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <UserCheck className="w-5 h-5 text-[#1D4ED8]" />
          <div>
            <p className="text-sm font-bold text-[#0F294D]">
              {SUPER_ADMIN_EMAIL}
            </p>
            <p className="text-xs font-mono text-neutral-500">
              Primary Verified Super Administrator
            </p>
          </div>
        </div>
      </div>

      {isSuperAdmin && (
        <form
          onSubmit={handleCreateAccount}
          className="bg-white border border-[#DBEAFE] p-5 space-y-4"
        >
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-[#0F294D] flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#1D4ED8]" />
              <span>{t.admin.createAccountTitle}</span>
            </h3>
            <p className="text-xs text-neutral-500">{t.admin.createAccountDesc}</p>
          </div>

          {createResult && (
            <div
              className={`p-3 border text-xs leading-relaxed ${
                createResult.ok
                  ? 'bg-[#EFF6FF] border-[#93C5FD] text-[#1E3A8A]'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              {createResult.message}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative">
              <User className="w-3.5 h-3.5 text-[#1D4ED8]/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                required
                placeholder={
                  lang === 'bn'
                    ? 'ইউজারনেম (যেমন: teacher1) বা ইমেইল'
                    : 'Username (e.g. teacher1) or Email'
                }
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="w-full pl-8 pr-3 py-2 border border-[#DBEAFE] text-xs focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div className="relative">
              <Lock className="w-3.5 h-3.5 text-[#1D4ED8]/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showNewPassword ? 'text' : 'password'}
                required
                minLength={6}
                placeholder={t.admin.passwordPlaceholder}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full pl-8 pr-8 py-2 border border-[#DBEAFE] text-xs focus:border-[#1D4ED8] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((p) => !p)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-neutral-500 hover:text-[#1D4ED8] cursor-pointer"
                aria-label={showNewPassword ? 'Hide password' : 'Show password'}
              >
                {showNewPassword ? (
                  <EyeOff className="w-3.5 h-3.5" />
                ) : (
                  <Eye className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            <input
              type="text"
              placeholder={t.admin.staffNameLabel}
              value={newDisplayName}
              onChange={(e) => setNewDisplayName(e.target.value)}
              className="px-3 py-2 border border-[#DBEAFE] text-xs focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={creatingAccount}
            className="px-4 py-2 bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>
              {creatingAccount
                ? t.admin.creatingAccount
                : t.admin.createAccountBtn}
            </span>
          </button>
        </form>
      )}

      {isSuperAdmin && (
        <form
          onSubmit={handleAddAdmin}
          className="bg-white border border-[#DBEAFE] p-5 space-y-4"
        >
          <h3 className="text-sm font-bold text-[#0F294D]">
            Authorize Existing User by Firebase UID
          </h3>
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
              {errorMsg}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              placeholder="Firebase User UID"
              value={uidInput}
              onChange={(e) => setUidInput(e.target.value)}
              className="px-3 py-2 border border-[#DBEAFE] text-xs font-mono"
            />
            <input
              type="email"
              required
              placeholder="Verified Google Email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              className="px-3 py-2 border border-[#DBEAFE] text-xs"
            />
            <input
              type="text"
              placeholder="Staff Name"
              value={displayNameInput}
              onChange={(e) => setDisplayNameInput(e.target.value)}
              className="px-3 py-2 border border-[#DBEAFE] text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{saving ? 'Adding...' : 'Authorize Admin'}</span>
          </button>
        </form>
      )}

      <div className="bg-white border border-[#DBEAFE] overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#DBEAFE] bg-[#F8FBFF] text-xs font-mono text-neutral-600">
              <th className="py-3 px-4">Username / Email</th>
              <th className="py-3 px-4">Name</th>
              <th className="py-3 px-4">UID</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFF6FF]">
            {admins.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-6 text-center text-neutral-500 text-xs">
                  No secondary admins added yet.
                </td>
              </tr>
            ) : (
              admins.map((a) => (
                <tr key={a.uid}>
                  <td className="py-3 px-4 text-xs font-semibold">
                    {a.username ? (
                      <span className="font-mono text-[#1D4ED8]">{a.username}</span>
                    ) : (
                      a.email
                    )}
                  </td>
                  <td className="py-3 px-4 text-xs">{a.displayName || '—'}</td>
                  <td className="py-3 px-4 text-xs font-mono text-neutral-500">
                    {a.uid}
                  </td>
                  <td className="py-3 px-4 text-right">
                    {isSuperAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError(null);
                          setDeleteTarget(a);
                        }}
                        className="p-1.5 border border-[#DBEAFE] hover:border-red-600 text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ConfirmDeleteModal
        open={!!deleteTarget}
        itemName={deleteTarget?.username || deleteTarget?.email}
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
