import React, { useState } from 'react';
import {
  CalendarClock,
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
  ExamRoutineRecord,
  ExamScheduleRow,
  FIELD_LIMITS,
  findDuplicateImageUsage,
} from '../../types/school';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

const CLASS_OPTIONS = [
  'All Classes (VI–X)',
  'Class VI',
  'Class VII',
  'Class VIII',
  'Class IX',
  'Class X',
  'SSC Examinee',
];

const EMPTY_ROW: ExamScheduleRow = {
  examDate: '',
  day: '',
  timeSlot: '10:00 AM – 01:00 PM',
  subject: '',
  subjectCode: '',
  roomOrShift: '',
};

export const AdminExamRoutineManager: React.FC = () => {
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

  const [editing, setEditing] = useState<ExamRoutineRecord | null>(null);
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
  const [instructionsEn, setInstructionsEn] = useState('');
  const [instructionsBn, setInstructionsBn] = useState('');
  const [scheduleRows, setScheduleRows] = useState<ExamScheduleRow[]>([
    { ...EMPTY_ROW },
  ]);

  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [attachmentStoragePath, setAttachmentStoragePath] = useState('');
  const [attachmentType, setAttachmentType] = useState<AttachmentType>('none');
  const [isPublished, setIsPublished] = useState(true);

  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ExamRoutineRecord | null>(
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
    setInstructionsEn('');
    setInstructionsBn('');
    setScheduleRows([{ ...EMPTY_ROW }]);
    setAttachmentUrl('');
    setAttachmentName('');
    setAttachmentStoragePath('');
    setAttachmentType('none');
    setIsPublished(true);
    setErrorMsg(null);
    setFormOpen(true);
  };

  const openEdit = (r: ExamRoutineRecord) => {
    setEditing(r);
    setTitleEn(r.titleEn);
    setTitleBn(r.titleBn || '');
    setExamName(r.examName);
    setClassLevel(r.classLevel);
    setAcademicYear(r.academicYear);
    setPublishedDate(r.publishedDate);
    setInstructionsEn(r.instructionsEn || '');
    setInstructionsBn(r.instructionsBn || '');
    setScheduleRows(
      r.scheduleRows.length > 0
        ? r.scheduleRows.map((row) => ({ ...row }))
        : [{ ...EMPTY_ROW }]
    );
    setAttachmentUrl(r.attachmentUrl || '');
    setAttachmentName(r.attachmentName || '');
    setAttachmentStoragePath(r.attachmentStoragePath || '');
    setAttachmentType(r.attachmentType || 'none');
    setIsPublished(r.isPublished);
    setErrorMsg(null);
    setFormOpen(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setUploadPct(0);
    try {
      const result = await uploadSchoolFile(file, 'routines', setUploadPct);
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
    key: keyof ExamScheduleRow,
    value: string
  ) => {
    setScheduleRows((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [key]: value } : row))
    );
  };

  const addRow = () => {
    if (scheduleRows.length >= FIELD_LIMITS.scheduleRowsMax) return;
    setScheduleRows((prev) => [...prev, { ...EMPTY_ROW }]);
  };

  const removeRow = (idx: number) => {
    setScheduleRows((prev) => prev.filter((_, i) => i !== idx));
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
      setErrorMsg('Please enter a routine title.');
      return;
    }

    const cleanExamName = examName.trim().slice(0, FIELD_LIMITS.examNameMax);
    if (!cleanExamName) {
      setErrorMsg('Please enter an exam name.');
      return;
    }

    const cleanRows = scheduleRows
      .filter((r) => r.subject.trim() || r.examDate.trim())
      .slice(0, FIELD_LIMITS.scheduleRowsMax)
      .map((r) => ({
        examDate: r.examDate.trim().slice(0, 32),
        day: r.day.trim().slice(0, 40),
        timeSlot: r.timeSlot.trim().slice(0, 64),
        subject: r.subject.trim().slice(0, 140),
        subjectCode: (r.subjectCode || '').trim().slice(0, 32),
        roomOrShift: (r.roomOrShift || '').trim().slice(0, 64),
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
        { collection: 'examRoutines', id: editing?.id }
      );
      if (dup) {
        setErrorMsg(
          `একই ছবি বিভিন্ন ক্ষেত্রে ব্যবহার করা যাবে না — এই ছবিটি ইতিমধ্যে "${dup.section}" (${dup.itemTitle}) অংশে ব্যবহৃত হয়েছে।`
        );
        return;
      }
    }

    setSaving(true);
    const id = editing ? editing.id : generateSafeId('routine');

    try {
      if (editing) {
        if (!schoolInfoExistsInDb) {
          await ensureSeeded();
        }
        await updateDoc(doc(db, 'examRoutines', id), {
          titleEn: cleanTitleEn,
          titleBn: titleBn.trim().slice(0, FIELD_LIMITS.titleMax),
          examName: cleanExamName,
          classLevel:
            classLevel.trim().slice(0, FIELD_LIMITS.classLevelMax) ||
            'All Classes',
          academicYear:
            academicYear.trim().slice(0, FIELD_LIMITS.yearMax) || '2026',
          publishedDate: publishedDate.trim().slice(0, FIELD_LIMITS.dateMax),
          instructionsEn: instructionsEn
            .trim()
            .slice(0, FIELD_LIMITS.instructionsMax),
          instructionsBn: instructionsBn
            .trim()
            .slice(0, FIELD_LIMITS.instructionsMax),
          scheduleRows: cleanRows,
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
        await setDoc(doc(db, 'examRoutines', id), {
          titleEn: cleanTitleEn,
          titleBn: titleBn.trim().slice(0, FIELD_LIMITS.titleMax),
          examName: cleanExamName,
          classLevel:
            classLevel.trim().slice(0, FIELD_LIMITS.classLevelMax) ||
            'All Classes',
          academicYear:
            academicYear.trim().slice(0, FIELD_LIMITS.yearMax) || '2026',
          publishedDate: publishedDate.trim().slice(0, FIELD_LIMITS.dateMax),
          instructionsEn: instructionsEn
            .trim()
            .slice(0, FIELD_LIMITS.instructionsMax),
          instructionsBn: instructionsBn
            .trim()
            .slice(0, FIELD_LIMITS.instructionsMax),
          scheduleRows: cleanRows,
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
        `examRoutines/${id}`
      );
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to save exam routine.'
      );
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (r: ExamRoutineRecord) => {
    setActionError(null);
    try {
      if (!schoolInfoExistsInDb) {
        await ensureSeeded();
      }
      await updateDoc(doc(db, 'examRoutines', r.id), {
        isPublished: !r.isPublished,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `examRoutines/${r.id}`);
      setActionError(
        err instanceof Error
          ? err.message
          : 'Failed to update routine publish status.'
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
      await deleteDoc(doc(db, 'examRoutines', deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `examRoutines/${deleteTarget.id}`
      );
      setDeleteError(
        err instanceof Error ? err.message : 'Failed to delete exam routine.'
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
            {t.admin.examRoutinesTab}
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            {lang === 'bn'
              ? 'শ্রেণি ও পরীক্ষা অনুযায়ী সময়সূচি টেবিল অথবা পিডিএফ/ছবি রুটিন প্রকাশ ও নিয়ন্ত্রণ করুন।'
              : 'Create, edit, publish, or draft exam timetables and upload official routine sheets.'}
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

      {/* Routines Table */}
      <div className="bg-white border border-[#DBEAFE] overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#DBEAFE] bg-[#F8FBFF] text-xs font-mono text-neutral-600">
              <th className="py-3 px-4">Routine Title</th>
              <th className="py-3 px-4">Class / Year</th>
              <th className="py-3 px-4">Subjects</th>
              <th className="py-3 px-4">Published</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFF6FF]">
            {examRoutines.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-neutral-500">
                  {lang === 'bn'
                    ? 'এখনো কোনো পরীক্ষার রুটিন তৈরি করা হয়নি।'
                    : 'No exam routines created yet.'}
                </td>
              </tr>
            ) : (
              examRoutines.map((r) => (
                <tr key={r.id} className="hover:bg-[#F8FBFF]">
                  <td className="py-3.5 px-4 max-w-md">
                    <div className="font-semibold text-[#0F294D] line-clamp-1">
                      {pickText(lang, r.titleEn, r.titleBn)}
                    </div>
                    <div className="text-xs text-neutral-500 mt-0.5 flex items-center gap-2">
                      <span className="inline-flex items-center gap-1">
                        <CalendarClock className="w-3 h-3 text-[#1D4ED8]" />
                        {r.examName}
                      </span>
                      {r.attachmentType !== 'none' && r.attachmentUrl && (
                        <span className="text-[#1D4ED8] font-mono inline-flex items-center gap-1">
                          <FileText className="w-3 h-3" />
                          {r.attachmentType.toUpperCase()}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-neutral-700 whitespace-nowrap">
                    {r.classLevel} · {r.academicYear}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-mono text-neutral-600 whitespace-nowrap">
                    {r.scheduleRows.length} rows
                  </td>
                  <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-neutral-600 whitespace-nowrap">
                    {r.publishedDate}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-mono whitespace-nowrap">
                    <span
                      className={
                        r.isPublished
                          ? 'text-emerald-700 font-semibold'
                          : 'text-neutral-500'
                      }
                    >
                      {r.isPublished ? t.admin.published : t.admin.draft}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => togglePublish(r)}
                        title={
                          r.isPublished ? t.admin.unpublish : t.admin.publish
                        }
                        className="p-1.5 border border-[#DBEAFE] hover:border-[#1D4ED8] text-neutral-700 cursor-pointer"
                      >
                        {r.isPublished ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(r)}
                        title={t.admin.edit}
                        className="p-1.5 border border-[#DBEAFE] hover:border-[#1D4ED8] text-neutral-700 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError(null);
                          setDeleteTarget(r);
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
                  ? 'Edit Exam Routine / রুটিন সম্পাদনা'
                  : 'Create Exam Routine / নতুন পরীক্ষার রুটিন'}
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
                    placeholder="e.g. Annual Examination 2026 Routine — Class IX"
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
                    placeholder="যেমন: বার্ষিক পরীক্ষা ২০২৬ সময়সূচি — নবম শ্রেণি"
                    value={titleBn}
                    onChange={(e) => setTitleBn(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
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
                    Instructions (English)
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.instructionsMax}
                    value={instructionsEn}
                    onChange={(e) => setInstructionsEn(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    নির্দেশনা (বাংলা)
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.instructionsMax}
                    value={instructionsBn}
                    onChange={(e) => setInstructionsBn(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DBEAFE] text-sm"
                  />
                </div>
              </div>

              {/* Timetable Rows Builder */}
              <div className="border border-[#DBEAFE] bg-[#F8FBFF] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-[#0F294D]">
                      Subject Timetable Rows ({scheduleRows.length}/
                      {FIELD_LIMITS.scheduleRowsMax})
                    </h4>
                    <p className="text-[11px] text-neutral-500">
                      প্রতিটি পরীক্ষার তারিখ, বার, সময়, বিষয় ও কক্ষ নম্বর যুক্ত করুন।
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addRow}
                    disabled={
                      scheduleRows.length >= FIELD_LIMITS.scheduleRowsMax
                    }
                    className="px-3 py-1.5 bg-[#0F294D] hover:bg-[#1D4ED8] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Subject Row</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {scheduleRows.map((row, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 bg-white border border-[#DBEAFE] p-2.5 items-center"
                    >
                      <input
                        type="date"
                        value={row.examDate}
                        onChange={(e) =>
                          updateRow(idx, 'examDate', e.target.value)
                        }
                        title="Exam Date"
                        className="sm:col-span-2 px-2 py-1.5 border border-[#DBEAFE] text-xs font-mono"
                      />
                      <input
                        type="text"
                        placeholder="Day (বার)"
                        value={row.day}
                        onChange={(e) => updateRow(idx, 'day', e.target.value)}
                        className="sm:col-span-2 px-2 py-1.5 border border-[#DBEAFE] text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Time (10:00 AM)"
                        value={row.timeSlot}
                        onChange={(e) =>
                          updateRow(idx, 'timeSlot', e.target.value)
                        }
                        className="sm:col-span-2 px-2 py-1.5 border border-[#DBEAFE] text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Subject Name (বিষয়)"
                        value={row.subject}
                        onChange={(e) =>
                          updateRow(idx, 'subject', e.target.value)
                        }
                        className="sm:col-span-3 px-2 py-1.5 border border-[#DBEAFE] text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Code"
                        value={row.subjectCode || ''}
                        onChange={(e) =>
                          updateRow(idx, 'subjectCode', e.target.value)
                        }
                        className="sm:col-span-1 px-2 py-1.5 border border-[#DBEAFE] text-xs font-mono"
                      />
                      <input
                        type="text"
                        placeholder="Room / Shift"
                        value={row.roomOrShift || ''}
                        onChange={(e) =>
                          updateRow(idx, 'roomOrShift', e.target.value)
                        }
                        className="sm:col-span-1 px-2 py-1.5 border border-[#DBEAFE] text-xs"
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

              {/* PDF or Image Attachment Upload */}
              <div className="bg-[#F8FBFF] border border-[#DBEAFE] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[#0F294D]">
                    Optional Routine PDF or Scanned Sheet (রুটিনের পিডিএফ বা ছবি)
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
