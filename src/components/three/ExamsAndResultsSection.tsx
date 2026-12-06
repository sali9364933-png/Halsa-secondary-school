import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CalendarClock,
  Download,
  ExternalLink,
  FileText,
  Search,
  X,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { usePlayableMediaUrl } from '../../lib/firebase';
import { AttachmentType, isSafeAttachmentUrl } from '../../types/school';

interface AttachmentButtonProps {
  url?: string;
  name?: string;
  type: AttachmentType;
  labelBn: string;
  onPreviewImage: (resolvedUrl: string, title: string) => void;
  title: string;
}

const ResolvedAttachmentAction: React.FC<AttachmentButtonProps> = ({
  url,
  name,
  type,
  labelBn,
  onPreviewImage,
  title,
}) => {
  const playableUrl = usePlayableMediaUrl(url);
  if (type === 'none' || !url || !playableUrl || (!playableUrl.startsWith('blob:') && !isSafeAttachmentUrl(playableUrl))) {
    return null;
  }

  if (type === 'image') {
    return (
      <button
        type="button"
        onClick={() => onPreviewImage(playableUrl, title)}
        className="inline-flex items-center gap-2 rounded-lg border border-[#1D4ED8]/35 bg-[#EFF6FF] px-3.5 py-2 text-xs font-semibold text-[#1D4ED8] transition-colors hover:bg-[#1D4ED8] hover:text-white cursor-pointer"
      >
        <FileText className="h-3.5 w-3.5" />
        <span>{labelBn}</span>
      </button>
    );
  }

  const isExternalHttp = /^https?:\/\//i.test(playableUrl);

  return (
    <a
      href={playableUrl}
      download={name || 'document.pdf'}
      target={isExternalHttp ? '_blank' : undefined}
      rel={isExternalHttp ? 'noopener noreferrer' : undefined}
      className="inline-flex items-center gap-2 rounded-lg border border-[#1D4ED8]/35 bg-[#EFF6FF] px-3.5 py-2 text-xs font-semibold text-[#1D4ED8] transition-colors hover:bg-[#1D4ED8] hover:text-white"
    >
      <Download className="h-3.5 w-3.5" />
      <span>{labelBn}</span>
      {isExternalHttp && <ExternalLink className="h-3 w-3" />}
    </a>
  );
};

export const ExamsAndResultsSection: React.FC = () => {
  const { examRoutines, examResults } = useSchool();
  const [activeTab, setActiveTab] = useState<'routines' | 'results'>('routines');
  const [selectedClass, setSelectedClass] = useState<string>('ALL');
  const [rollSearch, setRollSearch] = useState('');
  const [previewImg, setPreviewImg] = useState<{
    url: string;
    title: string;
  } | null>(null);

  useEffect(() => {
    if (!previewImg) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPreviewImg(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewImg]);

  const publishedRoutines = useMemo(
    () => examRoutines.filter((r) => r.isPublished),
    [examRoutines]
  );
  const publishedResults = useMemo(
    () => examResults.filter((r) => r.isPublished),
    [examResults]
  );

  const classOptions = useMemo(() => {
    const source =
      activeTab === 'routines' ? publishedRoutines : publishedResults;
    const set = new Set<string>();
    source.forEach((item) => {
      if (item.classLevel) set.add(item.classLevel);
    });
    return Array.from(set);
  }, [activeTab, publishedRoutines, publishedResults]);

  const filteredRoutines = useMemo(() => {
    if (selectedClass === 'ALL') return publishedRoutines;
    return publishedRoutines.filter((r) => r.classLevel === selectedClass);
  }, [publishedRoutines, selectedClass]);

  const filteredResults = useMemo(() => {
    const byClass =
      selectedClass === 'ALL'
        ? publishedResults
        : publishedResults.filter((r) => r.classLevel === selectedClass);

    const q = rollSearch.trim().toLowerCase();
    if (!q) return byClass;

    return byClass.filter(
      (res) =>
        res.titleEn.toLowerCase().includes(q) ||
        (res.titleBn || '').toLowerCase().includes(q) ||
        res.examName.toLowerCase().includes(q) ||
        res.studentRows.some(
          (row) =>
            row.roll.toLowerCase().includes(q) ||
            row.studentName.toLowerCase().includes(q)
        )
    );
  }, [publishedResults, selectedClass, rollSearch]);

  const handleSwitchTab = (tab: 'routines' | 'results') => {
    setActiveTab(tab);
    setSelectedClass('ALL');
  };

  return (
    <section
      id="exams-results"
      className="scroll-mt-20 border-t border-blue-100 bg-white py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header + Tab Switcher */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-blue-100 pb-6">
          <div>
            <div className="font-mono text-xs uppercase tracking-[0.16em] text-[#1D4ED8]">
              Academic Examinations · পরীক্ষা ও ফলাফল
            </div>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[#0F294D]">
              পরীক্ষার রুটিন ও ফলাফল
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              বিদ্যালয়ের হালনাগাদ পরীক্ষার সময়সূচি দেখুন এবং রোল নম্বর দিয়ে পরীক্ষার ফলাফল ও মেধা তালিকা যাচাই করুন।
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-blue-200 bg-[#EFF6FF] p-1 self-start">
            <button
              type="button"
              onClick={() => handleSwitchTab('routines')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs sm:text-sm font-bold transition-colors ${
                activeTab === 'routines'
                  ? 'bg-[#1D4ED8] text-white shadow-sm'
                  : 'text-[#1E3A8A] hover:bg-white/75'
              }`}
            >
              <CalendarClock className="h-4 w-4" />
              <span>পরীক্ষার রুটিন ({publishedRoutines.length})</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchTab('results')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs sm:text-sm font-bold transition-colors ${
                activeTab === 'results'
                  ? 'bg-[#1D4ED8] text-white shadow-sm'
                  : 'text-[#1E3A8A] hover:bg-white/75'
              }`}
            >
              <Award className="h-4 w-4" />
              <span>পরীক্ষার রেজাল্ট ({publishedResults.length})</span>
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedClass('ALL')}
              className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
                selectedClass === 'ALL'
                  ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                  : 'border-blue-200 bg-[#F8FBFF] text-[#1E3A8A] hover:border-[#1D4ED8]/60'
              }`}
            >
              সকল শ্রেণি
            </button>
            {classOptions.map((cls) => (
              <button
                key={cls}
                type="button"
                onClick={() => setSelectedClass(cls)}
                className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
                  selectedClass === cls
                    ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                    : 'border-blue-200 bg-[#F8FBFF] text-[#1E3A8A] hover:border-[#1D4ED8]/60'
                }`}
              >
                {cls}
              </button>
            ))}
          </div>

          {activeTab === 'results' && (
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1D4ED8]/70" />
              <input
                type="text"
                value={rollSearch}
                onChange={(e) => setRollSearch(e.target.value)}
                placeholder="রোল নম্বর বা নাম লিখুন..."
                className="w-full rounded-xl border border-blue-200 bg-[#F8FBFF] py-2 pl-9 pr-3 text-xs sm:text-sm text-[#0F294D] placeholder-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
              />
            </div>
          )}
        </div>

        {/* Tab 1: Exam Routines */}
        {activeTab === 'routines' && (
          <div className="mt-8 space-y-6">
            {filteredRoutines.length === 0 ? (
              <div className="rounded-2xl border border-blue-200 bg-[#F8FBFF] p-8 text-center text-sm text-slate-600">
                বর্তমানে এই শ্রেণির কোনো প্রকাশিত পরীক্ষার রুটিন নেই।
              </div>
            ) : (
              filteredRoutines.map((routine) => (
                <article
                  key={routine.id}
                  className="overflow-hidden rounded-2xl border border-blue-200 bg-white shadow-sm"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-blue-100 bg-[#EFF6FF]/85 px-6 py-5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#1D4ED8]">
                        <span>{routine.classLevel}</span>
                        <span>·</span>
                        <span>{routine.examName}</span>
                        <span>·</span>
                        <span className="text-slate-600">
                          প্রকাশ: {routine.publishedDate}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-xl font-bold text-[#0F294D]">
                        {routine.titleBn || routine.titleEn}
                      </h3>
                      {routine.titleBn &&
                        routine.titleEn &&
                        routine.titleBn !== routine.titleEn && (
                          <p className="mt-0.5 text-xs text-slate-600">
                            {routine.titleEn}
                          </p>
                        )}
                    </div>

                    <ResolvedAttachmentAction
                      url={routine.attachmentUrl}
                      name={routine.attachmentName}
                      type={routine.attachmentType}
                      title={routine.titleBn || routine.titleEn}
                      labelBn="রুটিন শিট দেখুন / ডাউনলোড"
                      onPreviewImage={(url, title) =>
                        setPreviewImg({ url, title })
                      }
                    />
                  </div>

                  {routine.scheduleRows.length > 0 && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                          <tr className="border-b border-blue-100 bg-[#F8FBFF] font-mono text-[11px] uppercase tracking-wider text-[#1E3A8A]">
                            <th className="py-3 px-5">তারিখ (Date)</th>
                            <th className="py-3 px-4">বার (Day)</th>
                            <th className="py-3 px-4">সময় (Time)</th>
                            <th className="py-3 px-4">বিষয় (Subject)</th>
                            <th className="py-3 px-4">কোড</th>
                            <th className="py-3 px-5">কক্ষ / শিফট</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-blue-100">
                          {routine.scheduleRows.map((row, idx) => (
                            <tr
                              key={idx}
                              className="hover:bg-[#EFF6FF]/60 transition-colors"
                            >
                              <td className="py-3 px-5 font-mono font-semibold text-[#1D4ED8] whitespace-nowrap tabular-nums">
                                {row.examDate || '—'}
                              </td>
                              <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                                {row.day || '—'}
                              </td>
                              <td className="py-3 px-4 font-mono text-slate-700 whitespace-nowrap tabular-nums">
                                {row.timeSlot || '—'}
                              </td>
                              <td className="py-3 px-4 font-semibold text-[#0F294D]">
                                {row.subject}
                              </td>
                              <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap tabular-nums">
                                {row.subjectCode || '—'}
                              </td>
                              <td className="py-3 px-5 text-slate-600 whitespace-nowrap">
                                {row.roomOrShift || '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {(routine.instructionsBn || routine.instructionsEn) && (
                    <div className="border-t border-blue-100 bg-[#F8FBFF] px-6 py-3.5 text-xs leading-relaxed text-slate-700">
                      <span className="font-semibold text-[#1D4ED8]">
                        বিশেষ নির্দেশনা:{' '}
                      </span>
                      {routine.instructionsBn || routine.instructionsEn}
                    </div>
                  )}
                </article>
              ))
            )}
          </div>
        )}

        {/* Tab 2: Exam Results */}
        {activeTab === 'results' && (
          <div className="mt-8 space-y-6">
            {filteredResults.length === 0 ? (
              <div className="rounded-2xl border border-blue-200 bg-[#F8FBFF] p-8 text-center text-sm text-slate-600">
                কোনো প্রকাশিত পরীক্ষার রেজাল্ট পাওয়া যায়নি।
              </div>
            ) : (
              filteredResults.map((res) => {
                const q = rollSearch.trim().toLowerCase();
                const visibleStudents = q
                  ? res.studentRows.filter(
                      (row) =>
                        row.roll.toLowerCase().includes(q) ||
                        row.studentName.toLowerCase().includes(q)
                    )
                  : res.studentRows;

                return (
                  <article
                    key={res.id}
                    className="overflow-hidden rounded-2xl border border-blue-200 bg-white shadow-sm"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-blue-100 bg-[#EFF6FF]/85 px-6 py-5">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#1D4ED8]">
                          <span>{res.classLevel}</span>
                          <span>·</span>
                          <span>{res.examName}</span>
                          {res.passRate && (
                            <>
                              <span>·</span>
                              <span className="font-bold text-emerald-700">
                                পাশের হার: {res.passRate}
                              </span>
                            </>
                          )}
                          <span>·</span>
                          <span className="text-slate-600">
                            প্রকাশ: {res.publishedDate}
                          </span>
                        </div>
                        <h3 className="mt-1.5 text-xl font-bold text-[#0F294D]">
                          {res.titleBn || res.titleEn}
                        </h3>
                        {(res.summaryBn || res.summaryEn) && (
                          <p className="mt-1 text-xs sm:text-sm text-slate-600">
                            {res.summaryBn || res.summaryEn}
                          </p>
                        )}
                      </div>

                      <ResolvedAttachmentAction
                        url={res.attachmentUrl}
                        name={res.attachmentName}
                        type={res.attachmentType}
                        title={res.titleBn || res.titleEn}
                        labelBn="রেজাল্ট শিট দেখুন / ডাউনলোড"
                        onPreviewImage={(url, title) =>
                          setPreviewImg({ url, title })
                        }
                      />
                    </div>

                    {visibleStudents.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs sm:text-sm">
                          <thead>
                            <tr className="border-b border-blue-100 bg-[#F8FBFF] font-mono text-[11px] uppercase tracking-wider text-[#1E3A8A]">
                              <th className="py-3 px-5">রোল (Roll)</th>
                              <th className="py-3 px-4">শিক্ষার্থীর নাম</th>
                              <th className="py-3 px-4">শাখা (Group)</th>
                              <th className="py-3 px-4">মোট নম্বর</th>
                              <th className="py-3 px-4">জিপিএ (GPA)</th>
                              <th className="py-3 px-4">গ্রেড</th>
                              <th className="py-3 px-5">ফলাফল (Status)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-blue-100">
                            {visibleStudents.map((row, idx) => (
                              <tr
                                key={`${row.roll}-${idx}`}
                                className="hover:bg-[#EFF6FF]/60 transition-colors"
                              >
                                <td className="py-3 px-5 font-mono font-bold text-[#1D4ED8] whitespace-nowrap tabular-nums">
                                  {row.roll || '—'}
                                </td>
                                <td className="py-3 px-4 font-semibold text-[#0F294D]">
                                  {row.studentName}
                                </td>
                                <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                                  {row.group || '—'}
                                </td>
                                <td className="py-3 px-4 font-mono text-slate-700 whitespace-nowrap tabular-nums">
                                  {row.totalMarks || '—'}
                                </td>
                                <td className="py-3 px-4 font-mono font-bold text-[#0F294D] whitespace-nowrap tabular-nums">
                                  {row.gpa || '—'}
                                </td>
                                <td className="py-3 px-4 font-mono font-semibold text-[#1D4ED8] whitespace-nowrap">
                                  {row.grade || '—'}
                                </td>
                                <td className="py-3 px-5 whitespace-nowrap">
                                  <span
                                    className={`inline-block rounded px-2 py-0.5 text-[11px] font-semibold ${
                                      row.status.toLowerCase().includes('merit')
                                        ? 'bg-blue-100 text-[#1E40AF]'
                                        : row.status
                                            .toLowerCase()
                                            .includes('refer') ||
                                          row.status
                                            .toLowerCase()
                                            .includes('fail')
                                        ? 'bg-rose-100 text-rose-800'
                                        : 'bg-emerald-100 text-emerald-800'
                                    }`}
                                  >
                                    {row.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      res.studentRows.length > 0 && (
                        <div className="p-5 text-center text-xs text-slate-500">
                          এই রোল বা নামে কোনো ফলাফল পাওয়া যায়নি।
                        </div>
                      )
                    )}
                  </article>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Attachment Image Preview Modal */}
      {previewImg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F294D]/75 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewImg(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-4xl w-full overflow-hidden rounded-2xl border border-blue-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-blue-100 bg-[#EFF6FF] px-5 py-3.5">
              <h4 className="text-sm font-bold text-[#0F294D] truncate">
                {previewImg.title}
              </h4>
              <button
                type="button"
                onClick={() => setPreviewImg(null)}
                className="rounded-lg p-1.5 text-[#1E3A8A] hover:bg-blue-100 hover:text-[#0F294D]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[78vh] overflow-auto p-4 flex justify-center bg-[#F8FBFF]">
              <img
                src={previewImg.url}
                alt={previewImg.title}
                className="max-w-full h-auto rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
