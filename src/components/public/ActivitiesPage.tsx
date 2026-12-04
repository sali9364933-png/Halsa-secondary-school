import React, { useEffect, useState } from 'react';
import { Clock, ExternalLink, PlayCircle, X } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { UI_COPY, pickText } from '../../i18n/translations';
import {
  ActivityRecord,
  ActivitySection,
  getEmbedVideoUrl,
  isSafeHttpUrl,
} from '../../types/school';
import { ResilientImage } from '../ResilientImage';

interface ActivitiesPageProps {
  initialSection?: string;
}

const SECTION_ORDER: ActivitySection[] = [
  'educational',
  'daily',
  'national',
  'cultural',
  'sports',
  'achievement',
];

export const ActivitiesPage: React.FC<ActivitiesPageProps> = ({
  initialSection,
}) => {
  const { lang, activities } = useSchool();
  const t = UI_COPY[lang];

  const isValidSection = (val?: string): val is ActivitySection =>
    !!val && SECTION_ORDER.includes(val as ActivitySection);

  const [activeSection, setActiveSection] = useState<'all' | ActivitySection>(
    isValidSection(initialSection) ? initialSection : 'all'
  );
  const [selectedActivity, setSelectedActivity] = useState<ActivityRecord | null>(
    null
  );

  useEffect(() => {
    if (isValidSection(initialSection)) {
      setActiveSection(initialSection);
    }
  }, [initialSection]);

  const published = activities.filter((a) => a.isPublished);
  const filtered =
    activeSection === 'all'
      ? published
      : published.filter((a) => a.section === activeSection);

  return (
    <div className="max-w-[1280px] mx-auto px-6 py-12 lg:py-16 space-y-10">
      <div className="border-b border-[#E5DCDC] pb-8 space-y-6">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-[#6B0F1A]">
            {t.home.recentActivitiesKicker}
          </p>
          <h1 className="font-editorial text-3xl sm:text-5xl font-bold text-[#111111] mt-1">
            {t.activities.title}
          </h1>
          <p className="text-base text-neutral-600 mt-3 max-w-2xl">
            {t.activities.subtitle}
          </p>
        </div>

        {/* Segmented Filter Tabs */}
        <div className="flex flex-wrap gap-1.5 p-1.5 bg-[#F2ECEB] border border-[#E5DCDC]">
          <button
            type="button"
            onClick={() => setActiveSection('all')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeSection === 'all'
                ? 'bg-[#6B0F1A] text-white'
                : 'text-neutral-700 hover:text-[#111111]'
            }`}
          >
            {t.activities.allSections}
          </button>
          {SECTION_ORDER.map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => setActiveSection(sec)}
              className={`px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeSection === sec
                  ? 'bg-[#6B0F1A] text-white'
                  : 'text-neutral-700 hover:text-[#111111]'
              }`}
            >
              {t.activities.sections[sec]}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E5DCDC] p-12 text-center text-neutral-500">
          {t.activities.empty}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => (
            <article
              key={item.id}
              onClick={() => setSelectedActivity(item)}
              className="bg-white border border-[#E5DCDC] overflow-hidden flex flex-col hover:border-[#6B0F1A] transition-colors cursor-pointer group"
            >
              {item.imageUrl ? (
                <div className="aspect-[4/3] bg-[#F2ECEB] overflow-hidden">
                  <ResilientImage
                    src={item.imageUrl}
                    alt={pickText(lang, item.titleEn, item.titleBn)}
                    className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
              ) : (
                <div className="bg-[#111111] text-white px-6 py-5 flex items-center justify-between border-b border-white/10">
                  <span className="text-xs font-mono uppercase tracking-widest text-[#E4A5AE]">
                    {t.activities.sections[item.section]}
                  </span>
                  {item.timeSlot && (
                    <span className="text-xs font-mono tabular-nums text-white/85 inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      {item.timeSlot}
                    </span>
                  )}
                </div>
              )}

              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-neutral-500">
                    <span className="text-[#6B0F1A] font-semibold">
                      {t.activities.sections[item.section]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.category}</span>
                    {item.activityDate && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{item.activityDate}</span>
                      </>
                    )}
                  </div>
                  <h2 className="text-lg font-bold text-[#111111] group-hover:text-[#6B0F1A] transition-colors">
                    {pickText(lang, item.titleEn, item.titleBn)}
                  </h2>
                  <p className="text-sm text-neutral-600 leading-relaxed line-clamp-3">
                    {pickText(lang, item.descriptionEn, item.descriptionBn)}
                  </p>
                </div>

                {(item.badgeTextEn || item.videoUrl) && (
                  <div className="pt-3 border-t border-[#EFE8E8] flex items-center justify-between text-xs text-neutral-600">
                    <span>
                      {pickText(lang, item.badgeTextEn, item.badgeTextBn)}
                    </span>
                    {item.videoUrl && isSafeHttpUrl(item.videoUrl) && (
                      <span className="inline-flex items-center gap-1 text-[#6B0F1A] font-semibold">
                        <PlayCircle className="w-4 h-4" />
                        {t.activities.watchVideo}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Activity Detail Modal */}
      {selectedActivity && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setSelectedActivity(null)}
        >
          <div
            className="bg-white max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-[#E5DCDC]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white border-b border-[#E5DCDC] px-6 py-4 flex items-center justify-between gap-4">
              <div className="text-xs font-mono text-[#6B0F1A] font-semibold">
                {t.activities.sections[selectedActivity.section]} ·{' '}
                {selectedActivity.category}
              </div>
              <button
                type="button"
                onClick={() => setSelectedActivity(null)}
                className="p-1.5 text-neutral-600 hover:text-[#111111] cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {selectedActivity.imageUrl && (
                <div className="aspect-[16/9] bg-[#F2ECEB] overflow-hidden">
                  <ResilientImage
                    src={selectedActivity.imageUrl}
                    alt={pickText(
                      lang,
                      selectedActivity.titleEn,
                      selectedActivity.titleBn
                    )}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              )}

              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#111111]">
                {pickText(
                  lang,
                  selectedActivity.titleEn,
                  selectedActivity.titleBn
                )}
              </h2>

              <div className="flex flex-wrap gap-3 text-xs font-mono text-neutral-500 tabular-nums">
                {selectedActivity.activityDate && (
                  <span>{selectedActivity.activityDate}</span>
                )}
                {selectedActivity.timeSlot && (
                  <span>{selectedActivity.timeSlot}</span>
                )}
              </div>

              <p className="text-base text-neutral-700 leading-relaxed whitespace-pre-line">
                {pickText(
                  lang,
                  selectedActivity.descriptionEn,
                  selectedActivity.descriptionBn
                )}
              </p>

              {selectedActivity.videoUrl &&
                isSafeHttpUrl(selectedActivity.videoUrl) && (
                  <div className="pt-4 border-t border-[#E5DCDC] space-y-3">
                    {getEmbedVideoUrl(selectedActivity.videoUrl) ? (
                      <div className="aspect-video bg-black">
                        <iframe
                          src={getEmbedVideoUrl(selectedActivity.videoUrl)!}
                          title={selectedActivity.titleEn}
                          className="w-full h-full"
                          allowFullScreen
                        />
                      </div>
                    ) : (
                      <a
                        href={selectedActivity.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#6B0F1A] text-white text-sm font-semibold hover:bg-[#4A0404]"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span>{t.activities.watchVideo}</span>
                      </a>
                    )}
                  </div>
                )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
