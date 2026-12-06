import React, { useEffect, useState } from 'react';
import {
  Award,
  Bell,
  Calendar,
  CalendarClock,
  FileText,
  Images,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { useResolvedMediaUrl } from '../../lib/firebase';
import { NoticeRecord, getNormalizedImageKey } from '../../types/school';
import { ResilientImage } from '../ResilientImage';

interface StudentPortalModalProps {
  open: boolean;
  onClose: () => void;
  onOpenAdmin: () => void;
  onSelectNotice: (notice: NoticeRecord) => void;
}

export const StudentPortalModal: React.FC<StudentPortalModalProps> = ({
  open,
  onClose,
  onOpenAdmin,
  onSelectNotice,
}) => {
  const { notices, examRoutines, examResults, activities, gallery, schoolInfo } =
    useSchool();
  const resolvedLogoUrl = useResolvedMediaUrl(schoolInfo.logoUrl);
  const [tab, setTab] = useState<
    'notices' | 'routines' | 'results' | 'schedule' | 'gallery'
  >('notices');
  const [rollQuery, setRollQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const publishedNotices = notices.filter((n) => n.isPublished);
  const publishedRoutines = examRoutines.filter((r) => r.isPublished);
  const publishedResults = examResults.filter((r) => r.isPublished);
  const dailyRoutine = activities.filter(
    (a) => a.isPublished && a.section === 'daily'
  );
  const seenGalleryKeys = new Set<string>();
  const publishedGallery = gallery.filter((g) => {
    if (!g.isPublished || !g.imageUrl) return false;
    const key = getNormalizedImageKey(g.imageUrl);
    if (key && seenGalleryKeys.has(key)) return false;
    if (key) seenGalleryKeys.add(key);
    return true;
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F294D]/65 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Student Portal"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-blue-200 bg-white text-[#0F294D] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-blue-100 bg-[#EFF6FF] px-6 py-4">
          <div className="flex items-center gap-3">
            <img
              src={resolvedLogoUrl || schoolInfo.logoUrl}
              alt="Halsa Secondary School Crest"
              className="h-9 w-9 rounded-full object-cover ring-2 ring-[#1D4ED8]/40"
            />
            <div>
              <h2 className="text-lg font-bold tracking-tight text-[#0F294D]">
                Student Portal
              </h2>
              <p className="font-mono text-xs text-[#1E3A8A]">
                {schoolInfo.schoolNameEn} · EIIN {schoolInfo.eiin}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAdmin();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-medium text-[#1E3A8A] transition-colors hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#1D4ED8]" />
              Faculty Admin
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-[#1E3A8A] transition-colors hover:bg-blue-100 hover:text-[#0F294D]"
              aria-label="Close portal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-blue-100 bg-[#F8FBFF] px-6 py-3">
          <button
            type="button"
            onClick={() => setTab('notices')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === 'notices'
                ? 'bg-[#1D4ED8] text-white shadow-sm'
                : 'text-[#1E3A8A] hover:bg-blue-100/70'
            }`}
          >
            <Bell className="h-3.5 w-3.5" />
            Notice Board ({publishedNotices.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('routines')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === 'routines'
                ? 'bg-[#1D4ED8] text-white shadow-sm'
                : 'text-[#1E3A8A] hover:bg-blue-100/70'
            }`}
          >
            <CalendarClock className="h-3.5 w-3.5" />
            Exam Routine ({publishedRoutines.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('results')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === 'results'
                ? 'bg-[#1D4ED8] text-white shadow-sm'
                : 'text-[#1E3A8A] hover:bg-blue-100/70'
            }`}
          >
            <Award className="h-3.5 w-3.5" />
            Results ({publishedResults.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('schedule')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === 'schedule'
                ? 'bg-[#1D4ED8] text-white shadow-sm'
                : 'text-[#1E3A8A] hover:bg-blue-100/70'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            Daily Schedule
          </button>
          <button
            type="button"
            onClick={() => setTab('gallery')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === 'gallery'
                ? 'bg-[#1D4ED8] text-white shadow-sm'
                : 'text-[#1E3A8A] hover:bg-blue-100/70'
            }`}
          >
            <Images className="h-3.5 w-3.5" />
            Campus Archive ({publishedGallery.length})
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'notices' && (
            <div className="space-y-3">
              {publishedNotices.map((notice) => (
                <div
                  key={notice.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-blue-200 bg-[#F8FBFF] p-4 transition-colors hover:border-[#1D4ED8]"
                >
                  <div>
                    <div className="font-mono text-xs text-[#1D4ED8]">
                      {notice.publishedDate} · {notice.category}
                      {notice.isPinned ? ' · Important' : ''}
                    </div>
                    <h3 className="mt-1 text-base font-semibold text-[#0F294D]">
                      {notice.titleBn || notice.titleEn}
                    </h3>
                    {(notice.summaryBn || notice.summaryEn) && (
                      <p className="mt-1 text-sm text-slate-600">
                        {notice.summaryBn || notice.summaryEn}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectNotice(notice)}
                    className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#1D4ED8] hover:border-[#1D4ED8] hover:bg-[#1D4ED8] hover:text-white transition-colors"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Read Circular
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === 'routines' && (
            <div className="space-y-4">
              {publishedRoutines.length === 0 ? (
                <p className="text-sm text-slate-500">
                  বর্তমানে কোনো প্রকাশিত পরীক্ষার রুটিন নেই।
                </p>
              ) : (
                publishedRoutines.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl border border-blue-200 bg-[#F8FBFF] p-4 space-y-3"
                  >
                    <div>
                      <div className="font-mono text-xs text-[#1D4ED8]">
                        {r.classLevel} · {r.examName} · {r.publishedDate}
                      </div>
                      <h3 className="mt-1 text-base font-bold text-[#0F294D]">
                        {r.titleBn || r.titleEn}
                      </h3>
                    </div>
                    {r.scheduleRows.length > 0 && (
                      <div className="overflow-x-auto rounded-lg border border-blue-100 bg-white p-2">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-blue-100 text-[#1E3A8A] font-mono">
                              <th className="py-2 pr-3 pl-2">তারিখ</th>
                              <th className="py-2 pr-3">সময়</th>
                              <th className="py-2 pr-3">বিষয়</th>
                              <th className="py-2">কক্ষ</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-blue-50">
                            {r.scheduleRows.map((row, idx) => (
                              <tr key={idx}>
                                <td className="py-2 pr-3 pl-2 font-mono text-[#1D4ED8] tabular-nums">
                                  {row.examDate}
                                </td>
                                <td className="py-2 pr-3 font-mono text-slate-600 tabular-nums">
                                  {row.timeSlot}
                                </td>
                                <td className="py-2 pr-3 font-semibold text-[#0F294D]">
                                  {row.subject}
                                </td>
                                <td className="py-2 text-slate-600">
                                  {row.roomOrShift || '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'results' && (
            <div className="space-y-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1D4ED8]/70" />
                <input
                  type="text"
                  value={rollQuery}
                  onChange={(e) => setRollQuery(e.target.value)}
                  placeholder="রোল নম্বর বা শিক্ষার্থীর নাম দিয়ে খুঁজুন..."
                  className="w-full rounded-xl border border-blue-200 bg-[#F8FBFF] py-2 pl-9 pr-3 text-xs text-[#0F294D] placeholder-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                />
              </div>

              {publishedResults.length === 0 ? (
                <p className="text-sm text-slate-500">
                  বর্তমানে কোনো প্রকাশিত পরীক্ষার রেজাল্ট নেই।
                </p>
              ) : (
                publishedResults.map((res) => {
                  const q = rollQuery.trim().toLowerCase();
                  const rows = q
                    ? res.studentRows.filter(
                        (row) =>
                          row.roll.toLowerCase().includes(q) ||
                          row.studentName.toLowerCase().includes(q)
                      )
                    : res.studentRows;

                  return (
                    <div
                      key={res.id}
                      className="rounded-xl border border-blue-200 bg-[#F8FBFF] p-4 space-y-3"
                    >
                      <div>
                        <div className="font-mono text-xs text-[#1D4ED8]">
                          {res.classLevel} · {res.examName}
                          {res.passRate ? ` · পাশের হার ${res.passRate}` : ''}
                        </div>
                        <h3 className="mt-1 text-base font-bold text-[#0F294D]">
                          {res.titleBn || res.titleEn}
                        </h3>
                      </div>
                      {rows.length > 0 && (
                        <div className="overflow-x-auto rounded-lg border border-blue-100 bg-white p-2">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="border-b border-blue-100 text-[#1E3A8A] font-mono">
                                <th className="py-2 pr-3 pl-2">রোল</th>
                                <th className="py-2 pr-3">নাম</th>
                                <th className="py-2 pr-3">জিপিএ</th>
                                <th className="py-2 pr-3">গ্রেড</th>
                                <th className="py-2">ফলাফল</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-blue-50">
                              {rows.map((row, idx) => (
                                <tr key={idx}>
                                  <td className="py-2 pr-3 pl-2 font-mono font-bold text-[#1D4ED8] tabular-nums">
                                    {row.roll}
                                  </td>
                                  <td className="py-2 pr-3 font-semibold text-[#0F294D]">
                                    {row.studentName}
                                  </td>
                                  <td className="py-2 pr-3 font-mono text-[#0F294D] tabular-nums">
                                    {row.gpa || '—'}
                                  </td>
                                  <td className="py-2 pr-3 font-mono text-[#1D4ED8] font-semibold">
                                    {row.grade || '—'}
                                  </td>
                                  <td className="py-2 text-emerald-700 font-semibold">
                                    {row.status}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {tab === 'schedule' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {dailyRoutine.map((item) => {
                const showScheduleImage =
                  Boolean(item.imageUrl) &&
                  !seenGalleryKeys.has(getNormalizedImageKey(item.imageUrl));
                return (
                <div
                  key={item.id}
                  className="overflow-hidden rounded-xl border border-blue-200 bg-[#F8FBFF]"
                >
                  {showScheduleImage && item.imageUrl && (
                    <div className="aspect-[16/9] bg-blue-50">
                      <ResilientImage
                        src={item.imageUrl}
                        alt={item.titleEn}
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                  )}
                  <div className="p-5">
                    <div className="font-mono text-xs text-[#1D4ED8]">
                      {item.timeSlot || 'Academic Session'} ·{' '}
                      {item.badgeTextEn || item.category}
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-[#0F294D]">
                      {item.titleBn || item.titleEn}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                      {item.descriptionBn || item.descriptionEn}
                    </p>
                  </div>
                </div>
                );
              })}
            </div>
          )}

          {tab === 'gallery' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {publishedGallery.map((item) => (
                <div
                  key={item.id}
                  className="overflow-hidden rounded-xl border border-blue-200 bg-[#F8FBFF]"
                >
                  <div className="aspect-[16/10] bg-blue-50">
                    <ResilientImage
                      src={item.imageUrl}
                      alt={item.titleEn}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="p-4">
                    <div className="font-mono text-xs text-[#1D4ED8]">
                      {item.eventDate} · {item.category}
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-[#0F294D]">
                      {item.titleBn || item.titleEn}
                    </h3>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
