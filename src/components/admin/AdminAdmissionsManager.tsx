import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Printer,
  Search,
  Trash2,
} from 'lucide-react';
import { deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { useSchool } from '../../context/SchoolContext';
import { OperationType, db, handleFirestoreError } from '../../lib/firebase';
import {
  AdmissionApplicationRecord,
  AdmissionStatus,
} from '../../types/school';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

const STATUS_STYLES: Record<
  AdmissionStatus,
  { label: string; labelBn: string; cls: string }
> = {
  pending: {
    label: 'Pending',
    labelBn: 'অপেক্ষমাণ',
    cls: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  reviewed: {
    label: 'Reviewed',
    labelBn: 'পর্যালোচিত',
    cls: 'bg-blue-50 text-[#1D4ED8] border-blue-200',
  },
  approved: {
    label: 'Approved',
    labelBn: 'অনুমোদিত',
    cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  rejected: {
    label: 'Rejected',
    labelBn: 'বাতিল',
    cls: 'bg-rose-50 text-rose-800 border-rose-200',
  },
};

export const AdminAdmissionsManager: React.FC = () => {
  const { lang, admissionApplications } = useSchool();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] =
    useState<AdmissionApplicationRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return admissionApplications.filter((app) => {
      if (statusFilter !== 'all' && app.status !== statusFilter) return false;
      if (!q) return true;
      return (
        app.applicationNo.toLowerCase().includes(q) ||
        app.studentNameEn.toLowerCase().includes(q) ||
        (app.studentNameBn || '').toLowerCase().includes(q) ||
        app.fatherName.toLowerCase().includes(q) ||
        app.guardianPhone.toLowerCase().includes(q) ||
        app.gradeLevel.toLowerCase().includes(q)
      );
    });
  }, [admissionApplications, searchQuery, statusFilter]);

  const handleStatusChange = async (
    app: AdmissionApplicationRecord,
    nextStatus: AdmissionStatus
  ) => {
    setActionError(null);
    setUpdatingId(app.id);
    try {
      await updateDoc(doc(db, 'admissionApplications', app.id), {
        status: nextStatus,
      });
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.UPDATE,
        `admissionApplications/${app.id}`
      );
      setActionError(
        err instanceof Error ? err.message : 'Failed to update status.'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteDoc(doc(db, 'admissionApplications', deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `admissionApplications/${deleteTarget.id}`
      );
      setDeleteError(
        err instanceof Error ? err.message : 'Failed to delete application.'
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
            {lang === 'bn'
              ? 'ভর্তি আবেদন ব্যবস্থাপনা'
              : 'Student Admission Applications'}
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            {lang === 'bn'
              ? 'ওয়েবসাইটের অনলাইন ভর্তি ফরম থেকে জমাকৃত সকল শিক্ষার্থীর আবেদন দেখুন ও অনুমোদন করুন।'
              : 'Review complete student admission applications submitted online, update review status, or print records.'}
          </p>
        </div>
        <div className="text-xs font-mono bg-white border border-[#DBEAFE] px-3 py-1.5 text-[#1E3A8A]">
          Total: {admissionApplications.length} · Pending:{' '}
          {admissionApplications.filter((a) => a.status === 'pending').length}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#DBEAFE] p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              lang === 'bn'
                ? 'নাম, আবেদন নং, পিতার নাম বা মোবাইল নাম্বার দিয়ে খুঁজুন...'
                : 'Search by student name, application no., father name, or phone...'
            }
            className="w-full pl-9 pr-3 py-2 border border-[#DBEAFE] text-sm focus:border-[#1D4ED8] focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 border border-[#DBEAFE] text-sm bg-white focus:border-[#1D4ED8] focus:outline-none"
        >
          <option value="all">
            {lang === 'bn' ? 'সকল অবস্থা' : 'All Statuses'}
          </option>
          <option value="pending">Pending · অপেক্ষমাণ</option>
          <option value="reviewed">Reviewed · পর্যালোচিত</option>
          <option value="approved">Approved · অনুমোদিত</option>
          <option value="rejected">Rejected · বাতিল</option>
        </select>
      </div>

      {actionError && (
        <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
          {actionError}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#DBEAFE] p-10 text-center text-sm text-neutral-500">
          {lang === 'bn'
            ? 'কোনো ভর্তি আবেদন পাওয়া যায়নি।'
            : 'No admission applications match your filter.'}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((app) => {
            const isExpanded = expandedId === app.id;
            const badge = STATUS_STYLES[app.status] || STATUS_STYLES.pending;
            return (
              <div
                key={app.id}
                className="bg-white border border-[#DBEAFE] overflow-hidden"
              >
                <div className="p-5 flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                      <span className="font-bold text-[#1D4ED8]">
                        {app.applicationNo}
                      </span>
                      <span
                        className={`px-2 py-0.5 border text-[11px] font-semibold ${badge.cls}`}
                      >
                        {lang === 'bn' ? badge.labelBn : badge.label}
                      </span>
                      <span className="text-neutral-500">
                        {app.gradeLevel} · {app.academicYear}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-[#0F294D]">
                      {app.studentNameEn}
                      {app.studentNameBn ? (
                        <span className="ml-2 text-sm font-medium text-neutral-600">
                          ({app.studentNameBn})
                        </span>
                      ) : null}
                    </h3>
                    <div className="text-xs text-neutral-600 flex flex-wrap gap-x-4 gap-y-1">
                      <span>Father: {app.fatherName}</span>
                      <span>Mother: {app.motherName}</span>
                      <span className="font-mono text-[#0F294D] font-semibold">
                        Mobile: {app.guardianPhone}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="Update admission status"
                      value={app.status}
                      disabled={updatingId === app.id}
                      onChange={(e) =>
                        handleStatusChange(
                          app,
                          e.target.value as AdmissionStatus
                        )
                      }
                      className="px-2.5 py-1.5 border border-[#DBEAFE] text-xs font-semibold bg-[#F8FBFF] focus:border-[#1D4ED8] focus:outline-none cursor-pointer"
                    >
                      <option value="pending">Pending</option>
                      <option value="reviewed">Reviewed</option>
                      <option value="approved">Approved</option>
                      <option value="rejected">Rejected</option>
                    </select>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(isExpanded ? null : app.id)
                      }
                      className="px-3 py-1.5 border border-[#DBEAFE] hover:border-[#1D4ED8] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>
                        {isExpanded
                          ? lang === 'bn'
                            ? 'সংক্ষিপ্ত করুন'
                            : 'Hide Details'
                          : lang === 'bn'
                          ? 'বিস্তারিত দেখুন'
                          : 'View Full Form'}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError(null);
                        setDeleteTarget(app);
                      }}
                      className="p-1.5 border border-[#DBEAFE] hover:border-red-600 text-red-700 cursor-pointer"
                      aria-label="Delete application"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-[#EFF6FF] bg-[#F8FBFF] p-5 space-y-4 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div>
                        <span className="text-neutral-500 block">
                          Date of Birth
                        </span>
                        <span className="font-semibold text-[#0F294D]">
                          {app.dateOfBirth}
                        </span>
                      </div>
                      <div>
                        <span className="text-neutral-500 block">
                          Gender / Religion / Blood Group
                        </span>
                        <span className="font-semibold text-[#0F294D]">
                          {app.gender} · {app.religion}
                          {app.bloodGroup ? ` · ${app.bloodGroup}` : ''}
                        </span>
                      </div>
                      <div>
                        <span className="text-neutral-500 block">
                          Birth Registration No. / Nationality
                        </span>
                        <span className="font-mono font-semibold text-[#0F294D]">
                          {app.birthRegNo || '—'} ·{' '}
                          {app.nationality || 'Bangladeshi'}
                        </span>
                      </div>
                      <div>
                        <span className="text-neutral-500 block">
                          Father&apos;s Name &amp; Occupation
                        </span>
                        <span className="font-semibold text-[#0F294D]">
                          {app.fatherName}
                          {app.fatherOccupation
                            ? ` (${app.fatherOccupation})`
                            : ''}
                        </span>
                      </div>
                      <div>
                        <span className="text-neutral-500 block">
                          Mother&apos;s Name &amp; Occupation
                        </span>
                        <span className="font-semibold text-[#0F294D]">
                          {app.motherName}
                          {app.motherOccupation
                            ? ` (${app.motherOccupation})`
                            : ''}
                        </span>
                      </div>
                      <div>
                        <span className="text-neutral-500 block">
                          Guardian Phone / Email
                        </span>
                        <span className="font-mono font-semibold text-[#0F294D]">
                          {app.guardianPhone}
                          {app.parentEmail ? ` · ${app.parentEmail}` : ''}
                        </span>
                      </div>
                      <div>
                        <span className="text-neutral-500 block">
                          Local Guardian
                        </span>
                        <span className="font-semibold text-[#0F294D]">
                          {app.localGuardian || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-neutral-500 block">
                          Previous School / Class / Result
                        </span>
                        <span className="font-semibold text-[#0F294D]">
                          {app.previousSchool || '—'}
                          {app.previousClass ? ` (${app.previousClass})` : ''}
                          {app.previousResult
                            ? ` · ${app.previousResult}`
                            : ''}
                        </span>
                      </div>
                      <div>
                        <span className="text-neutral-500 block">
                          TC Number / Quota
                        </span>
                        <span className="font-semibold text-[#0F294D]">
                          {app.tcNumber || '—'} · {app.quota || 'General'}
                        </span>
                      </div>
                      <div className="sm:col-span-2 lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#DBEAFE]">
                        <div>
                          <span className="text-neutral-500 block">
                            Present Address
                          </span>
                          <span className="font-medium text-[#0F294D]">
                            {app.presentAddress}
                          </span>
                        </div>
                        <div>
                          <span className="text-neutral-500 block">
                            Permanent Address
                          </span>
                          <span className="font-medium text-[#0F294D]">
                            {app.permanentAddress}
                          </span>
                        </div>
                      </div>
                      {app.notes && (
                        <div className="sm:col-span-2 lg:col-span-3">
                          <span className="text-neutral-500 block">
                            Remarks / Notes
                          </span>
                          <span className="text-[#0F294D]">{app.notes}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#DBEAFE]">
                      <div className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Declaration Accepted by Applicant</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="px-3 py-1.5 bg-[#0F294D] hover:bg-[#1D4ED8] text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Print Page</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDeleteModal
        open={!!deleteTarget}
        itemName={
          deleteTarget
            ? `${deleteTarget.applicationNo} — ${deleteTarget.studentNameEn}`
            : undefined
        }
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
