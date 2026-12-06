import React, { useEffect } from 'react';
import { Download, ExternalLink, FileText, Pin, X } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { UI_COPY, pickText } from '../../i18n/translations';
import { usePlayableMediaUrl } from '../../lib/firebase';
import { NoticeRecord, isSafeAttachmentUrl } from '../../types/school';
import { ResilientImage } from '../ResilientImage';

interface NoticeModalProps {
  notice: NoticeRecord | null;
  onClose: () => void;
}

export const NoticeModal: React.FC<NoticeModalProps> = ({ notice, onClose }) => {
  const { lang } = useSchool();
  const t = UI_COPY[lang];
  const playableAttachmentUrl = usePlayableMediaUrl(notice?.attachmentUrl);

  useEffect(() => {
    if (!notice) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [notice, onClose]);

  if (!notice) return null;

  const hasValidAttachment =
    notice.attachmentType !== 'none' &&
    isSafeAttachmentUrl(notice.attachmentUrl) &&
    !!playableAttachmentUrl;
  const isExternalHttp = /^https?:\/\//i.test(playableAttachmentUrl);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F294D]/65 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="bg-white text-[#0F294D] max-w-3xl w-full max-h-[90vh] overflow-y-auto rounded-2xl border border-blue-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-[#EFF6FF] text-[#0F294D] border-b border-blue-200 px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-[#1E3A8A]">
            {notice.isPinned && (
              <span className="inline-flex items-center gap-1 text-[#1D4ED8] font-semibold">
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
            className="rounded-lg p-1.5 text-[#1E3A8A] hover:bg-blue-100 hover:text-[#0F294D] cursor-pointer"
            aria-label={t.gallery.closeModal}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0F294D]">
            {pickText(lang, notice.titleEn, notice.titleBn)}
          </h2>

          {(notice.summaryEn || notice.summaryBn) && (
            <p className="text-base font-medium text-[#1E3A8A] bg-[#EFF6FF] border border-blue-200 rounded-xl p-4 leading-relaxed">
              {pickText(lang, notice.summaryEn, notice.summaryBn)}
            </p>
          )}

          {(notice.contentEn || notice.contentBn) && (
            <div className="text-base text-slate-700 leading-relaxed whitespace-pre-line">
              {pickText(lang, notice.contentEn, notice.contentBn)}
            </div>
          )}

          {hasValidAttachment && (
            <div className="pt-4 border-t border-blue-100 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#0F294D]">
                  <FileText className="w-4 h-4 text-[#1D4ED8]" />
                  <span>{notice.attachmentName || 'Attachment'}</span>
                </div>
                <a
                  href={playableAttachmentUrl}
                  download={notice.attachmentName || 'attachment'}
                  target={isExternalHttp ? '_blank' : undefined}
                  rel={isExternalHttp ? 'noopener noreferrer' : undefined}
                  className="inline-flex items-center gap-2 rounded-lg px-4 py-2 bg-[#1D4ED8] text-white text-xs font-bold hover:bg-[#1E40AF] transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>{t.notices.downloadPdf}</span>
                  {isExternalHttp && <ExternalLink className="w-3.5 h-3.5" />}
                </a>
              </div>

              {notice.attachmentType === 'image' && (
                <div className="rounded-xl border border-blue-200 bg-[#F8FBFF] max-h-[480px] overflow-hidden">
                  <ResilientImage
                    src={notice.attachmentUrl}
                    alt={notice.attachmentName || notice.titleEn}
                    className="w-full max-h-[480px] object-contain"
                  />
                </div>
              )}

              {notice.attachmentType === 'pdf' && (
                <div className="rounded-xl border border-blue-200 bg-[#F8FBFF] overflow-hidden">
                  <div className="h-[440px]">
                    <iframe
                      src={playableAttachmentUrl}
                      title={notice.attachmentName || notice.titleEn}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="border-t border-blue-100 bg-white px-4 py-2.5 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      {lang === 'bn'
                        ? 'মোবাইলে পিডিএফ সরাসরি না দেখালে ডাউনলোড বাটনে ক্লিক করুন।'
                        : 'If the inline PDF viewer is unsupported on your device, use the download button.'}
                    </span>
                    <a
                      href={playableAttachmentUrl}
                      download={notice.attachmentName || 'notice.pdf'}
                      className="font-semibold text-[#1D4ED8] hover:underline"
                    >
                      {t.notices.downloadPdf}
                    </a>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
