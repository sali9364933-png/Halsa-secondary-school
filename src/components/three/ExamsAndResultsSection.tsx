import React, { useMemo, useState } from 'react';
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
import { useResolvedMediaUrl } from '../../lib/firebase';
import { AttachmentType, isSafeHttpUrl } from '../../types/school';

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
  const resolvedUrl = useResolvedMediaUrl(url);
  if (type === 'none' || !url || !resolvedUrl || !isSafeHttpUrl(resolvedUrl)) {
    return null;
  }

  if (type === 'image') {
    return (
      <button
        type="button"
        onClick={() => onPreviewImage(resolvedUrl, title)}
        className="inline-flex items-center gap-2 rounded-lg border border-[#F59E0B]/50 bg-[#F59E0B]/10 px-3.5 py-2 text-xs font-semibold text-[#FBBF24] transition-colors hover:bg-[#F59E0B] hover:text-[#0F172A]"
      >
        <FileText className="h-3.5 w-3.5" />
        <span>{labelBn}</span>
      </button>
    );
  }

  return (
    <a
      href={resolvedUrl}
      download={name || 'document.pdf'}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 rounded-lg border border-[#F59E0B]/50 bg-[#F59E0B]/10 px-3.5 py-2 text-xs font-semibold text-[#FBBF24] transition-colors hover:bg-[#F59E0B] hover:text-[#0F172A]"
    >
      <Download className="h-3.5 w-3.5" />
      <span>{labelBn}</span>
      <ExternalLink className="h-3 w-3" />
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
      className="border-t border-slate-800/80 bg-[#0F172A] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header + Tab Switcher */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-slate-800 pb-6">
          <div>
            <div className="font-mono text-xs uppercase tracking-[0.16em] text-[#F59E0B]">
              Academic Examinations · পরীক্ষা ও ফলাফল
            </div>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC]">
              পরীক্ষার রুটিন ও ফলাফল
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              বিদ্যালয়ের হালনাগাদ পরীক্ষার সময়সূচি দেখুন এবং রোল নম্বর দিয়ে পরীক্ষার ফলাফল ও মেধা তালিকা যাচাই করুন।
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-slate-700 bg-[#0B1222] p-1 self-start">
            <button
              type="button"
              onClick={() => handleSwitchTab('routines')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs sm:text-sm font-bold transition-colors ${
                activeTab === 'routines'
                  ? 'bg-[#F59E0B] text-[#0F172A]'
                  : 'text-slate-300 hover:text-white'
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
                  ? 'bg-[#F59E0B] text-[#0F172A]'
                  : 'text-slate-300 hover:text-white'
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
                  ? 'border-[#F59E0B] bg-[#F59E0B]/20 text-[#FBBF24]'
                  : 'border-slate-700 bg-[#1E293B] text-slate-300 hover:border-slate-500'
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
                    ? 'border-[#F59E0B] bg-[#F59E0B]/20 text-[#FBBF24]'
                    : 'border-slate-700 bg-[#1E293B] text-slate-300 hover:border-slate-500'
                }`}
              >
                {cls}
              </button>
            ))}
          </div>

          {activeTab === 'results' && (
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={rollSearch}
                onChange={(e) => setRollSearch(e.target.value)}
                placeholder="রোল নম্বর বা নাম লিখুন..."
                className="w-full rounded-xl border border-slate-700 bg-[#1E293B] py-2 pl-9 pr-3 text-xs sm:text-sm text-[#F8FAFC] placeholder-slate-400 focus:border-[#F59E0B] focus:outline-none"
              />
            </div>
          )}
        </div>

        {/* Tab 1: Exam Routines */}
        {activeTab === 'routines' && (
          <div className="mt-8 space-y-6">
            {filteredRoutines.length === 0 ? (
              <div className="rounded-2xl border border-slate-800 bg-[#0B1222] p-8 text-center text-sm text-slate-400">
                বর্তমানে এই শ্রেণির কোনো প্রকাশিত পরীক্ষার রুটিন নেই।
              </div>
            ) : (
              filteredRoutines.map((routine) => (
                <article
                  key={routine.id}
                  className="overflow-hidden rounded-2xl border border-slate-700/70 bg-[#1E293B]/55"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-700/60 bg-[#0B1222]/80 px-6 py-5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#F59E0B]">
                        <span>{routine.classLevel}</span>
                        <span>·</span>
                        <span>{routine.examName}</span>
                        <span>·</span>
                        <span className="text-slate-400">
                          প্রকাশ: {routine.publishedDate}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-xl font-bold text-[#F8FAFC]">
                        {routine.titleBn || routine.titleEn}
                      </h3>
                      {routine.titleBn &&
                        routine.titleEn &&
                        routine.titleBn !== routine.titleEn && (
                          <p className="mt-0.5 text-xs text-slate-400">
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
                          <tr className="border-b border-slate-700/70 bg-[#0F172A]/60 font-mono text-[11px] uppercase tracking-wider text-slate-400">
                            <th className="py-3 px-5">তারিখ (Date)</th>
                            <th className="py-3 px-4">বার (Day)</th>
                            <th className="py-3 px-4">সময় (Time)</th>
                            <th className="py-3 px-4">বিষয় (Subject)</th>
                            <th className="py-3 px-4">কোড</th>
                            <th className="py-3 px-5">কক্ষ / শিফট</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/80">
                          {routine.scheduleRows.map((row, idx) => (
                            <tr
                              key={idx}
                              className="hover:bg-slate-800/35 transition-colors"
                            >
                              <td className="py-3 px-5 font-mono text-[#FBBF24] whitespace-nowrap">
                                {row.examDate || '—'}
                              </td>
                              <td className="py-3 px-4 text-slate-300 whitespace-nowrap">
                                {row.day || '—'}
                              </td>
                              <td className="py-3 px-4 font-mono text-slate-300 whitespace-nowrap">
                                {row.timeSlot || '—'}
                              </td>
                              <td className="py-3 px-4 font-semibold text-[#F8FAFC]">
                                {row.subject}
                              </td>
                              <td className="py-3 px-4 font-mono text-slate-400 whitespace-nowrap">
                                {row.subjectCode || '—'}
                              </td>
                              <td className="py-3 px-5 text-slate-300 whitespace-nowrap">
                                {row.roomOrShift || '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {(routine.instructionsBn || routine.instructionsEn) && (
                    <div className="border-t border-slate-700/60 bg-[#0F172A]/50 px-6 py-3.5 text-xs leading-relaxed text-slate-300">
                      <span className="font-semibold text-[#F59E0B]">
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
              <div className="rounded-2xl border border-slate-800 bg-[#0B1222] p-8 text-center text-sm text-slate-400">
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
                    className="overflow-hidden rounded-2xl border border-slate-700/70 bg-[#1E293B]/55"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-700/60 bg-[#0B1222]/80 px-6 py-5">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#F59E0B]">
                          <span>{res.classLevel}</span>
                          <span>·</span>
                          <span>{res.examName}</span>
                          {res.passRate && (
                            <>
                              <span>·</span>
                              <span className="rounded bg-emerald-500/20 px-2 py-0.5 font-bold text-emerald-300">
                                পাশের হার: {res.passRate}
                              </span>
                            </>
                          )}
                          <span>·</span>
                          <span className="text-slate-400">
                            প্রকাশ: {res.publishedDate}
                          </span>
                        </div>
                        <h3 className="mt-1.5 text-xl font-bold text-[#F8FAFC]">
                          {res.titleBn || res.titleEn}
                        </h3>
                        {(res.summaryBn || res.summaryEn) && (
                          <p className="mt-1 text-xs sm:text-sm text-slate-300">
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
                            <tr className="border-b border-slate-700/70 bg-[#0F172A]/60 font-mono text-[11px] uppercase tracking-wider text-slate-400">
                              <th className="py-3 px-5">রোল (Roll)</th>
                              <th className="py-3 px-4">শিক্ষার্থীর নাম</th>
                              <th className="py-3 px-4">শাখা (Group)</th>
                              <th className="py-3 px-4">মোট নম্বর</th>
                              <th className="py-3 px-4">জিপিএ (GPA)</th>
                              <th className="py-3 px-4">গ্রেড</th>
                              <th className="py-3 px-5">ফলাফল (Status)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/80">
                            {visibleStudents.map((row, idx) => (
                              <tr
                                key={`${row.roll}-${idx}`}
                                className="hover:bg-slate-800/35 transition-colors"
                              >
                                <td className="py-3 px-5 font-mono font-bold text-[#FBBF24] whitespace-nowrap">
                                  {row.roll || '—'}
                                </td>
                                <td className="py-3 px-4 font-semibold text-[#F8FAFC]">
                                  {row.studentName}
                                </td>
                                <td className="py-3 px-4 text-slate-300 whitespace-nowrap">
                                  {row.group || '—'}
                                </td>
                                <td className="py-3 px-4 font-mono text-slate-300 whitespace-nowrap">
                                  {row.totalMarks || '—'}
                                </td>
                                <td className="py-3 px-4 font-mono font-bold text-[#F8FAFC] whitespace-nowrap">
                                  {row.gpa || '—'}
                                </td>
                                <td className="py-3 px-4 font-mono font-semibold text-amber-300 whitespace-nowrap">
                                  {row.grade || '—'}
                                </td>
                                <td className="py-3 px-5 whitespace-nowrap">
                                  <span
                                    className={`inline-block rounded px-2 py-0.5 text-[11px] font-semibold ${
                                      row.status.toLowerCase().includes('merit')
                                        ? 'bg-[#F59E0B]/20 text-[#FBBF24]'
                                        : row.status
                                            .toLowerCase()
                                            .includes('refer') ||
                                          row.status
                                            .toLowerCase()
                                            .includes('fail')
                                        ? 'bg-rose-500/20 text-rose-300'
                                        : 'bg-emerald-500/20 text-emerald-300'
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
                        <div className="p-5 text-center text-xs text-slate-400">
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewImg(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-4xl w-full overflow-hidden rounded-2xl border border-slate-700 bg-[#0F172A] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
              <h4 className="text-sm font-bold text-[#F8FAFC] truncate">
                {previewImg.title}
              </h4>
              <button
                type="button"
                onClick={() => setPreviewImg(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[78vh] overflow-auto p-4 flex justify-center bg-black/40">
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
