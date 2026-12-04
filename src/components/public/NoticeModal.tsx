import React from 'react';
import { Download, ExternalLink, FileText, Pin, X } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { UI_COPY, pickText } from '../../i18n/translations';
import { useResolvedMediaUrl } from '../../lib/firebase';
import { NoticeRecord, isSafeHttpUrl } from '../../types/school';
import { ResilientImage } from '../ResilientImage';

interface NoticeModalProps {
  notice: NoticeRecord | null;
  onClose: () => void;
}

export const NoticeModal: React.FC<NoticeModalProps> = ({ notice, onClose }) => {
  const { lang } = useSchool();
  const t = UI_COPY[lang];
  const resolvedAttachmentUrl = useResolvedMediaUrl(notice?.attachmentUrl);

  if (!notice) return null;

  const hasValidAttachment =
    notice.attachmentType !== 'none' &&
    isSafeHttpUrl(notice.attachmentUrl) &&
    !!resolvedAttachmentUrl;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#0F172A] text-[#F8FAFC] max-w-3xl w-full max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-600/40 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-[#090E1A] text-[#F8FAFC] border-b border-slate-700/60 px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-slate-300">
            {notice.isPinned && (
              <span className="inline-flex items-center gap-1 text-[#F59E0B] font-semibold">
                <Pin className="w-3.5 h-3.5" />
                {t.notices.pinned}
              </span>
            )}
            {notice.isPinned && <span aria-hidden="true">·</span>}
            <span>{notice.category}</span>
            <span aria-hidden="true">·</span>
            <span>
              {t.notices.publishedOn}: {notice.publishedDate}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
            aria-label={t.gallery.closeModal}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC]">
            {pickText(lang, notice.titleEn, notice.titleBn)}
          </h2>

          {(notice.summaryEn || notice.summaryBn) && (
            <p className="text-base font-medium text-[#F59E0B] bg-[#334155]/40 border border-slate-600/40 rounded-xl p-4 leading-relaxed">
              {pickText(lang, notice.summaryEn, notice.summaryBn)}
            </p>
          )}

          {(notice.contentEn || notice.contentBn) && (
            <div className="text-base text-slate-300 leading-relaxed whitespace-pre-line">
              {pickText(lang, notice.contentEn, notice.contentBn)}
            </div>
          )}

          {hasValidAttachment && (
            <div className="pt-4 border-t border-slate-700/60 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
                  <FileText className="w-4 h-4 text-[#F59E0B]" />
                  <span>{notice.attachmentName || 'Attachment'}</span>
                </div>
                <a
                  href={resolvedAttachmentUrl}
                  download={notice.attachmentName || 'attachment'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg px-4 py-2 bg-[#F59E0B] text-[#0F172A] text-xs font-bold hover:bg-[#FBBF24] transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>{t.notices.downloadPdf}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {notice.attachmentType === 'image' && (
                <div className="rounded-xl border border-slate-700/60 bg-[#090E1A] max-h-[480px] overflow-hidden">
                  <ResilientImage
                    src={notice.attachmentUrl}
                    alt={notice.attachmentName || notice.titleEn}
                    className="w-full max-h-[480px] object-contain"
                  />
                </div>
              )}

              {notice.attachmentType === 'pdf' && (
                <div className="rounded-xl border border-slate-700/60 bg-[#090E1A] h-[440px] overflow-hidden">
                  <iframe
                    src={resolvedAttachmentUrl}
                    title={notice.attachmentName || notice.titleEn}
                    className="w-full h-full"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
