import React, { useState } from 'react';
import {
  Bell,
  Calendar,
  FileText,
  Images,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { useResolvedMediaUrl } from '../../lib/firebase';
import { NoticeRecord } from '../../types/school';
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
  const { notices, activities, gallery, schoolInfo } = useSchool();
  const resolvedLogoUrl = useResolvedMediaUrl(schoolInfo.logoUrl);
  const [tab, setTab] = useState<'notices' | 'schedule' | 'gallery'>('notices');

  if (!open) return null;

  const publishedNotices = notices.filter((n) => n.isPublished);
  const dailyRoutine = activities.filter(
    (a) => a.isPublished && a.section === 'daily'
  );
  const publishedGallery = gallery.filter((g) => g.isPublished);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Student Portal"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-600/40 bg-[#0F172A] text-[#F8FAFC] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-700/60 px-6 py-4">
          <div className="flex items-center gap-3">
            <img
              src={resolvedLogoUrl || schoolInfo.logoUrl}
              alt="Halsa Secondary School Crest"
              className="h-9 w-9 rounded-full object-cover ring-1 ring-[#F59E0B]/60"
            />
            <div>
              <h2 className="text-lg font-bold tracking-tight">Student Portal</h2>
              <p className="font-mono text-xs text-slate-400">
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
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 bg-[#334155]/60 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-[#F59E0B] hover:text-white"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#F59E0B]" />
              Faculty Admin
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
              aria-label="Close portal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex gap-2 border-b border-slate-800 px-6 py-3">
          <button
            type="button"
            onClick={() => setTab('notices')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === 'notices'
                ? 'bg-[#F59E0B] text-[#0F172A]'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Bell className="h-3.5 w-3.5" />
            Notice Board ({publishedNotices.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('schedule')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === 'schedule'
                ? 'bg-[#F59E0B] text-[#0F172A]'
                : 'text-slate-300 hover:bg-slate-800'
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
                ? 'bg-[#F59E0B] text-[#0F172A]'
                : 'text-slate-300 hover:bg-slate-800'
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
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-slate-700/60 bg-[#334155]/35 p-4 transition-colors hover:border-[#F59E0B]/50"
                >
                  <div>
                    <div className="font-mono text-xs text-[#F59E0B]">
                      {notice.publishedDate} · {notice.category}
                      {notice.isPinned ? ' · Important' : ''}
                    </div>
                    <h3 className="mt-1 text-base font-semibold text-[#F8FAFC]">
                      {notice.titleEn}
                    </h3>
                    {notice.summaryEn && (
                      <p className="mt-1 text-sm text-slate-300">
                        {notice.summaryEn}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectNotice(notice)}
                    className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-slate-500/60 px-3.5 py-2 text-xs font-semibold text-[#F8FAFC] hover:border-[#F59E0B] hover:text-[#F59E0B]"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Read Circular
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === 'schedule' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {dailyRoutine.map((item) => (
                <div
                  key={item.id}
                  className="overflow-hidden rounded-xl border border-slate-700/60 bg-[#334155]/35"
                >
                  {item.imageUrl && (
                    <div className="aspect-[16/9] bg-slate-900">
                      <ResilientImage
                        src={item.imageUrl}
                        alt={item.titleEn}
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                  )}
                  <div className="p-5">
                    <div className="font-mono text-xs text-[#F59E0B]">
                      {item.timeSlot || 'Academic Session'} ·{' '}
                      {item.badgeTextEn || item.category}
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-[#F8FAFC]">
                      {item.titleEn}
                    </h3>
                    <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                      {item.descriptionEn}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'gallery' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {publishedGallery.map((item) => (
                <div
                  key={item.id}
                  className="overflow-hidden rounded-xl border border-slate-700/60 bg-[#334155]/35"
                >
                  <div className="aspect-[16/10] bg-slate-900">
                    <ResilientImage
                      src={item.imageUrl}
                      alt={item.titleEn}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="p-4">
                    <div className="font-mono text-xs text-[#F59E0B]">
                      {item.eventDate} · {item.category}
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-[#F8FAFC]">
                      {item.titleEn}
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
