import React, { useState } from 'react';
import {
  Award,
  Edit3,
  Eye,
  EyeOff,
  FileText,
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
  ExamResultRecord,
  FIELD_LIMITS,
  StudentResultRow,
  findDuplicateImageUsage,
} from '../../types/school';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

const CLASS_OPTIONS = [
  'Class VI',
  'Class VII',
  'Class VIII',
  'Class IX',
  'Class X',
  'SSC Board Result',
];

const EMPTY_STUDENT_ROW: StudentResultRow = {
  roll: '',
  studentName: '',
  group: '',
  totalMarks: '',
  gpa: '',
  grade: '',
  status: 'Passed',
};

export const AdminExamResultManager: React.FC = () => {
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

  const [editing, setEditing] = useState<ExamResultRecord | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const [titleEn, setTitleEn] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [examName, setExamName] = useState('Annual Examination 2026');
  const [classLevel, setClassLevel] = useState('Class IX');
  const [academicYear, setAcademicYear] = useState(
    String(new Date().getFullYear())
  );
  const [publishedDate, setPublishedDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [passRate, setPassRate] = useState('98.0%');
  const [summaryEn, setSummaryEn] = useState('');
  const [summaryBn, setSummaryBn] = useState('');
  const [studentRows, setStudentRows] = useState<StudentResultRow[]>([
    { ...EMPTY_STUDENT_ROW },
  ]);
  const [bulkInput, setBulkInput] = useState('');

  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [attachmentStoragePath, setAttachmentStoragePath] = useState('');
  const [attachmentType, setAttachmentType] = useState<AttachmentType>('none');
  const [isPublished, setIsPublished] = useState(true);

  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ExamResultRecord | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setTitleEn('');
    setTitleBn('');
    setExamName('Annual Examination 2026');
    setClassLevel('Class IX');
    setAcademicYear(String(new Date().getFullYear()));
    setPublishedDate(new Date().toISOString().slice(0, 10));
    setPassRate('98.0%');
    setSummaryEn('');
    setSummaryBn('');
    setStudentRows([{ ...EMPTY_STUDENT_ROW }]);
    setBulkInput('');
    setAttachmentUrl('');
    setAttachmentName('');
    setAttachmentStoragePath('');
    setAttachmentType('none');
    setIsPublished(true);
    setErrorMsg(null);
    setFormOpen(true);
  };

  const openEdit = (res: ExamResultRecord) => {
    setEditing(res);
    setTitleEn(res.titleEn);
    setTitleBn(res.titleBn || '');
    setExamName(res.examName);
    setClassLevel(res.classLevel);
    setAcademicYear(res.academicYear);
    setPublishedDate(res.publishedDate);
    setPassRate(res.passRate || '');
    setSummaryEn(res.summaryEn || '');
    setSummaryBn(res.summaryBn || '');
    setStudentRows(
      res.studentRows.length > 0
        ? res.studentRows.map((row) => ({ ...row }))
        : [{ ...EMPTY_STUDENT_ROW }]
    );
    setBulkInput('');
    setAttachmentUrl(res.attachmentUrl || '');
    setAttachmentName(res.attachmentName || '');
    setAttachmentStoragePath(res.attachmentStoragePath || '');
    setAttachmentType(res.attachmentType || 'none');
    setIsPublished(res.isPublished);
    setErrorMsg(null);
    setFormOpen(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setUploadPct(0);
    try {
      const result = await uploadSchoolFile(file, 'results', setUploadPct);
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

  const updateRow = (
    idx: number,
    key: keyof StudentResultRow,
    value: string
  ) => {
    setStudentRows((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [key]: value } : row))
    );
  };

  const addRow = () => {
    if (studentRows.length >= FIELD_LIMITS.studentRowsMax) return;
    setStudentRows((prev) => [...prev, { ...EMPTY_STUDENT_ROW }]);
  };

  const removeRow = (idx: number) => {
    setStudentRows((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleBulkImport = () => {
    const lines = bulkInput
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    const parsed: StudentResultRow[] = lines.map((line) => {
      const cols = line.split(/[,|\t]/).map((c) => c.trim());
      return {
        roll: (cols[0] || '').slice(0, 24),
        studentName: (cols[1] || '').slice(0, 120),
        group: (cols[2] || '').slice(0, 48),
        totalMarks: (cols[3] || '').slice(0, 24),
        gpa: (cols[4] || '').slice(0, 16),
        grade: (cols[5] || '').slice(0, 16),
        status: (cols[6] || 'Passed').slice(0, 40),
      };
    });

    setStudentRows((prev) => {
      const existingNonEmpty = prev.filter(
        (r) => r.roll.trim() || r.studentName.trim()
      );
      return [...existingNonEmpty, ...parsed].slice(
        0,
        FIELD_LIMITS.studentRowsMax
      );
    });
    setBulkInput('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    setErrorMsg(null);

    const cleanTitleEn = (titleEn.trim() || titleBn.trim()).slice(
      0,
      FIELD_LIMITS.titleMax
    );
    if (!cleanTitleEn) {
      setErrorMsg('Please enter a result title.');
      return;
    }

    const cleanExamName = examName.trim().slice(0, FIELD_LIMITS.examNameMax);
    if (!cleanExamName) {
      setErrorMsg('Please enter an exam name.');
      return;
    }

    const cleanRows = studentRows
      .filter((r) => r.roll.trim() || r.studentName.trim())
      .slice(0, FIELD_LIMITS.studentRowsMax)
      .map((r) => ({
        roll: r.roll.trim().slice(0, 24),
        studentName: r.studentName.trim().slice(0, 120),
        group: (r.group || '').trim().slice(0, 48),
        totalMarks: (r.totalMarks || '').trim().slice(0, 24),
        gpa: (r.gpa || '').trim().slice(0, 16),
        grade: (r.grade || '').trim().slice(0, 16),
        status: (r.status || 'Passed').trim().slice(0, 40),
      }));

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
        { collection: 'examResults', id: editing?.id }
      );
      if (dup) {
        setErrorMsg(
          `একই ছবি বিভিন্ন ক্ষেত্রে ব্যবহার করা যাবে না — এই ছবিটি ইতিমধ্যে "${dup.section}" (${dup.itemTitle}) অংশে ব্যবহৃত হয়েছে।`
        );
        return;
      }
    }

    setSaving(true);
    const id = editing ? editing.id : generateSafeId('result');

    try {
      if (editing) {
        if (!schoolInfoExistsInDb) {
          await ensureSeeded();
        }
        await updateDoc(doc(db, 'examResults', id), {
          titleEn: cleanTitleEn,
          titleBn: titleBn.trim().slice(0, FIELD_LIMITS.titleMax),
          examName: cleanExamName,
          classLevel:
            classLevel.trim().slice(0, FIELD_LIMITS.classLevelMax) ||
            'Class IX',
          academicYear:
            academicYear.trim().slice(0, FIELD_LIMITS.yearMax) || '2026',
          publishedDate: publishedDate.trim().slice(0, FIELD_LIMITS.dateMax),
          passRate: passRate.trim().slice(0, FIELD_LIMITS.passRateMax),
          summaryEn: summaryEn.trim().slice(0, FIELD_LIMITS.instructionsMax),
          summaryBn: summaryBn.trim().slice(0, FIELD_LIMITS.instructionsMax),
          studentRows: cleanRows,
          attachmentUrl: cleanUrl,
          attachmentName: cleanUrl ? attachmentName.trim().slice(0, 255) : '',
          attachmentStoragePath: finalStoragePath,
          attachmentType: finalAttachmentType,
          isPublished,
          updatedAt: serverTimestamp(),
        });
      } else {
        if (!schoolInfoExistsInDb) {
          await ensureSeeded();
        }
        await setDoc(doc(db, 'examResults', id), {
          titleEn: cleanTitleEn,
          titleBn: titleBn.trim().slice(0, FIELD_LIMITS.titleMax),
          examName: cleanExamName,
          classLevel:
            classLevel.trim().slice(0, FIELD_LIMITS.classLevelMax) ||
            'Class IX',
          academicYear:
            academicYear.trim().slice(0, FIELD_LIMITS.yearMax) || '2026',
          publishedDate: publishedDate.trim().slice(0, FIELD_LIMITS.dateMax),
          passRate: passRate.trim().slice(0, FIELD_LIMITS.passRateMax),
          summaryEn: summaryEn.trim().slice(0, FIELD_LIMITS.instructionsMax),
          summaryBn: summaryBn.trim().slice(0, FIELD_LIMITS.instructionsMax),
          studentRows: cleanRows,
          attachmentUrl: cleanUrl,
          attachmentName: cleanUrl ? attachmentName.trim().slice(0, 255) : '',
          attachmentStoragePath: finalStoragePath,
          attachmentType: finalAttachmentType,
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
        `examResults/${id}`
      );
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to save exam result.'
      );
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (res: ExamResultRecord) => {
    setActionError(null);
    try {
      if (!schoolInfoExistsInDb) {
        await ensureSeeded();
      }
      await updateDoc(doc(db, 'examResults', res.id), {
        isPublished: !res.isPublished,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `examResults/${res.id}`);
      setActionError(
        err instanceof Error
          ? err.message
          : 'Failed to update result publish status.'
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
      await deleteDoc(doc(db, 'examResults', deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `examResults/${deleteTarget.id}`
      );
      setDeleteError(
        err instanceof Error ? err.message : 'Failed to delete exam result.'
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
            {t.admin.examResultsTab}
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            {lang === 'bn'
              ? 'শিক্ষার্থীদের রোল ও জিপিএ ফলাফল তালিকা অথবা অফিশিয়াল রেজাল্ট শীট (PDF/ছবি) প্রকাশ ও নিয়ন্ত্রণ করুন।'
              : 'Publish searchable roll/GPA student results and downloadable official mark sheets.'}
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

      {/* Results Table */}
      <div className="bg-white border border-[#DBEAFE] overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#DBEAFE] bg-[#F8FBFF] text-xs font-mono text-neutral-600">
              <th className="py-3 px-4">Result Title</th>
              <th className="py-3 px-4">Class / Year</th>
              <th className="py-3 px-4">Pass Rate</th>
              <th className="py-3 px-4">Students</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFF6FF]">
            {examResults.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-neutral-500">
                  {lang === 'bn'
                    ? 'এখনো কোনো পরীক্ষার রেজাল্ট যুক্ত করা হয়নি।'
                    : 'No exam results created yet.'}
                </td>
              </tr>
            ) : (
              examResults.map((res) => (
                <tr key={res.id} className="hover:bg-[#F8FBFF]">
                  <td className="py-3.5 px-4 max-w-md">
                    <div className="font-semibold text-[#0F294D] line-clamp-1">
                      {pickText(lang, res.titleEn, res.titleBn)}
                    </div>
                    <div className="text-xs text-neutral-500 mt-0.5 flex items-center gap-2">
                      <span className="inline-flex items-center gap-1">
                        <Award className="w-3 h-3 text-[#1D4ED8]" />
                        {res.examName}
                      </span>
                      {res.attachmentType !== 'none' && res.attachmentUrl && (
                        <span className="text-[#1D4ED8] font-mono inline-flex items-center gap-1">
                          <FileText className="w-3 h-3" />
                          {res.attachmentType.toUpperCase()}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-neutral-700 whitespace-nowrap">
                    {res.classLevel} · {res.academicYear}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-mono font-semibold text-emerald-700 whitespace-nowrap">
                    {res.passRate || '—'}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-mono text-neutral-600 whitespace-nowrap">
                    {res.studentRows.length} entries
                  </td>
                  <td className="py-3.5 px-4 text-xs font-mono whitespace-nowrap">
                    <span
                      className={
                        res.isPublished
                          ? 'text-emerald-700 font-semibold'
                          : 'text-neutral-500'
                      }
                    >
                      {res.isPublished ? t.admin.published : t.admin.draft}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => togglePublish(res)}
                        title={
                          res.isPublished ? t.admin.unpublish : t.admin.publish
                        }
                        className="p-1.5 border border-[#DBEAFE] hover:border-[#1D4ED8] text-neutral-700 cursor-pointer"
                      >
                        {res.isPublished ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(res)}
                        title={t.admin.edit}
                        className="p-1.5 border border-[#DBEAFE] hover:border-[#1D4ED8] text-neutral-700 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError(null);
                          setDeleteTarget(res);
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
            className="bg-white max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-[#DBEAFE]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-[#0F294D] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-bold text-base">
                {editing
                  ? 'Edit Exam Result / রেজাল্ট সম্পাদনা'
                  : 'Publish Exam Result / নতুন পরীক্ষার রেজাল্ট'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="text-white/75 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-5">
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
                    placeholder="e.g. Annual Examination 2026 Result — Class IX"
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
                    placeholder="যেমন: বার্ষিক পরীক্ষা ২০২৬ ফলাফল — নবম শ্রেণি"
                    value={titleBn}
                    onChange={(e) => setTitleBn(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">
                    Exam Name *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.examNameMax}
                    value={examName}
                    onChange={(e) => setExamName(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Class *
                  </label>
                  <select
                    value={classLevel}
                    onChange={(e) => setClassLevel(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm bg-white"
                  >
                    {classLevel && !CLASS_OPTIONS.includes(classLevel) && (
                      <option value={classLevel}>{classLevel}</option>
                    )}
                    {CLASS_OPTIONS.map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Year *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.yearMax}
                    value={academicYear}
                    onChange={(e) => setAcademicYear(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Pass Rate
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.passRateMax}
                    placeholder="98.4%"
                    value={passRate}
                    onChange={(e) => setPassRate(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Published Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={publishedDate}
                    onChange={(e) => setPublishedDate(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Summary (English)
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.instructionsMax}
                    value={summaryEn}
                    onChange={(e) => setSummaryEn(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    সংক্ষিপ্ত মন্তব্য (বাংলা)
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.instructionsMax}
                    value={summaryBn}
                    onChange={(e) => setSummaryBn(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
                  />
                </div>
              </div>

              {/* Bulk Paste Helper */}
              <div className="border border-[#DBEAFE] bg-[#F8FBFF] p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold text-[#0F294D]">
                    Quick Bulk Import (Comma-separated lines)
                  </label>
                  <button
                    type="button"
                    onClick={handleBulkImport}
                    className="px-3 py-1 bg-[#0F294D] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
                  >
                    Import Rows
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={bulkInput}
                  onChange={(e) => setBulkInput(e.target.value)}
                  placeholder="Format per line: Roll, Student Name, Group, Total Marks, GPA, Grade, Status (e.g. 101, Tanvir Hasan, Science, 886, 5.00, A+, Merit 1st)"
                  className="w-full px-3 py-2 bg-white border border-[#DBEAFE] text-xs font-mono"
                />
              </div>

              {/* Student Result Rows Builder */}
              <div className="border border-[#DBEAFE] bg-[#F8FBFF] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-[#0F294D]">
                      Student Roll &amp; Result Rows ({studentRows.length}/
                      {FIELD_LIMITS.studentRowsMax})
                    </h4>
                    <p className="text-[11px] text-neutral-500">
                      রোল নম্বর অনুযায়ী শিক্ষার্থীর নাম, বিভাগ, নম্বর, জিপিএ ও গ্রেড যুক্ত করুন।
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addRow}
                    disabled={
                      studentRows.length >= FIELD_LIMITS.studentRowsMax
                    }
                    className="px-3 py-1.5 bg-[#0F294D] hover:bg-[#1D4ED8] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Student Row</span>
                  </button>
                </div>

                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {studentRows.map((row, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 bg-white border border-[#DBEAFE] p-2.5 items-center"
                    >
                      <input
                        type="text"
                        placeholder="Roll"
                        value={row.roll}
                        onChange={(e) => updateRow(idx, 'roll', e.target.value)}
                        className="sm:col-span-1 px-2 py-1.5 border border-[#DBEAFE] text-xs font-mono"
                      />
                      <input
                        type="text"
                        placeholder="Student Name (নাম)"
                        value={row.studentName}
                        onChange={(e) =>
                          updateRow(idx, 'studentName', e.target.value)
                        }
                        className="sm:col-span-3 px-2 py-1.5 border border-[#DBEAFE] text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Group"
                        value={row.group || ''}
                        onChange={(e) => updateRow(idx, 'group', e.target.value)}
                        className="sm:col-span-2 px-2 py-1.5 border border-[#DBEAFE] text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Marks"
                        value={row.totalMarks || ''}
                        onChange={(e) =>
                          updateRow(idx, 'totalMarks', e.target.value)
                        }
                        className="sm:col-span-1 px-2 py-1.5 border border-[#DBEAFE] text-xs font-mono"
                      />
                      <input
                        type="text"
                        placeholder="GPA"
                        value={row.gpa || ''}
                        onChange={(e) => updateRow(idx, 'gpa', e.target.value)}
                        className="sm:col-span-1 px-2 py-1.5 border border-[#DBEAFE] text-xs font-mono"
                      />
                      <input
                        type="text"
                        placeholder="Grade"
                        value={row.grade || ''}
                        onChange={(e) => updateRow(idx, 'grade', e.target.value)}
                        className="sm:col-span-1 px-2 py-1.5 border border-[#DBEAFE] text-xs font-mono"
                      />
                      <input
                        type="text"
                        placeholder="Status"
                        value={row.status}
                        onChange={(e) =>
                          updateRow(idx, 'status', e.target.value)
                        }
                        className="sm:col-span-2 px-2 py-1.5 border border-[#DBEAFE] text-xs"
                      />
                      <div className="sm:col-span-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() => removeRow(idx)}
                          title="Remove Row"
                          className="p-1.5 text-red-700 hover:bg-red-50 border border-[#DBEAFE] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* PDF or Image Result Sheet Upload */}
              <div className="bg-[#F8FBFF] border border-[#DBEAFE] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[#0F294D]">
                    Optional Result Sheet PDF or Scanned Image (রেজাল্ট শীট PDF/ছবি)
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
                    placeholder="Or paste PDF/Image URL..."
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
                    <option value="image">Image Sheet</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                    className="accent-[#1D4ED8]"
                  />
                  <span>Publish Live on Website (প্রকাশ করুন)</span>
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
