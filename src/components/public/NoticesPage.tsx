import React, { useMemo, useState } from 'react';
import { FileText, Pin, Search } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { UI_COPY, pickText } from '../../i18n/translations';
import { NoticeRecord } from '../../types/school';

interface NoticesPageProps {
  onSelectNotice: (notice: NoticeRecord) => void;
}

export const NoticesPage: React.FC<NoticesPageProps> = ({ onSelectNotice }) => {
  const { lang, notices, categories } = useSchool();
  const t = UI_COPY[lang];

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const noticeCategories = useMemo(
    () => categories.filter((c) => c.scope === 'notice'),
    [categories]
  );

  const publishedNotices = useMemo(
    () => notices.filter((n) => n.isPublished),
    [notices]
  );

  const filteredNotices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedNotices.filter((n) => {
      const catMatch =
        selectedCategory === 'all' ||
        n.category.toLowerCase() === selectedCategory.toLowerCase();
      if (!catMatch) return false;
      if (!q) return true;
      return (
        n.titleEn.toLowerCase().includes(q) ||
        (n.titleBn || '').toLowerCase().includes(q) ||
        (n.summaryEn || '').toLowerCase().includes(q) ||
        (n.summaryBn || '').toLowerCase().includes(q) ||
        n.category.toLowerCase().includes(q)
      );
    });
  }, [publishedNotices, searchQuery, selectedCategory]);

  return (
    <div className="max-w-[1280px] mx-auto px-6 py-12 lg:py-16 space-y-10">
      {/* Header & Controls */}
      <div className="border-b border-[#E5DCDC] pb-8 space-y-6">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-[#6B0F1A]">
            {t.home.latestNoticesKicker}
          </p>
          <h1 className="font-editorial text-3xl sm:text-5xl font-bold text-[#111111] mt-1">
            {t.notices.title}
          </h1>
          <p className="text-base text-neutral-600 mt-3 max-w-2xl">
            {t.notices.subtitle}
          </p>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Category Filter Bar */}
          <div className="flex flex-wrap gap-1.5 p-1.5 bg-[#F2ECEB] border border-[#E5DCDC]">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-[#6B0F1A] text-white'
                  : 'text-neutral-700 hover:text-[#111111]'
              }`}
            >
              {t.notices.allCategories}
            </button>
            {noticeCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.nameEn)}
                className={`px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  selectedCategory.toLowerCase() === cat.nameEn.toLowerCase()
                    ? 'bg-[#6B0F1A] text-white'
                    : 'text-neutral-700 hover:text-[#111111]'
                }`}
              >
                {pickText(lang, cat.nameEn, cat.nameBn)}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.notices.searchPlaceholder}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#E5DCDC] text-sm focus:outline-none focus:border-[#6B0F1A]"
            />
          </div>
        </div>
      </div>

      {/* Notices List */}
      {filteredNotices.length === 0 ? (
        <div className="bg-white border border-[#E5DCDC] p-12 text-center text-neutral-500">
          {t.notices.noResults}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredNotices.map((notice) => (
            <article
              key={notice.id}
              onClick={() => onSelectNotice(notice)}
              className={`bg-white border p-6 transition-colors cursor-pointer group ${
                notice.isPinned
                  ? 'border-[#6B0F1A] bg-[#FFFCFC]'
                  : 'border-[#E5DCDC] hover:border-[#6B0F1A]'
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-neutral-500 tabular-nums">
                    {notice.isPinned && (
                      <span className="inline-flex items-center gap-1 text-[#6B0F1A] font-semibold">
                        <Pin className="w-3.5 h-3.5" />
                        {t.notices.pinned}
                      </span>
                    )}
                    {notice.isPinned && <span aria-hidden="true">·</span>}
                    <span className="text-[#111111] font-medium">
                      {notice.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {t.notices.publishedOn}: {notice.publishedDate}
                    </span>
                    {notice.attachmentType !== 'none' &&
                      notice.attachmentUrl && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-[#6B0F1A]">
                            <FileText className="w-3.5 h-3.5" />
                            {notice.attachmentType.toUpperCase()}
                          </span>
                        </>
                      )}
                  </div>

                  <h2 className="text-lg sm:text-xl font-bold text-[#111111] group-hover:text-[#6B0F1A] transition-colors">
                    {pickText(lang, notice.titleEn, notice.titleBn)}
                  </h2>

                  {(notice.summaryEn || notice.summaryBn) && (
                    <p className="text-sm text-neutral-600 leading-relaxed max-w-3xl">
                      {pickText(lang, notice.summaryEn, notice.summaryBn)}
                    </p>
                  )}
                </div>

                <div className="shrink-0">
                  <span className="inline-block px-4 py-2 text-xs font-semibold border border-[#6B0F1A] text-[#6B0F1A] group-hover:bg-[#6B0F1A] group-hover:text-white transition-colors whitespace-nowrap">
                    {t.notices.viewDetails}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
