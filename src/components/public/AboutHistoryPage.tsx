import React, { useEffect, useState } from 'react';
import { Award, BookOpen, Clock } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { UI_COPY, pickText } from '../../i18n/translations';
import { ResilientImage } from '../ResilientImage';
import { SchoolCrest } from '../SchoolCrest';

interface AboutHistoryPageProps {
  initialTab?: string;
}

export const AboutHistoryPage: React.FC<AboutHistoryPageProps> = ({
  initialTab,
}) => {
  const { lang, schoolInfo, activities } = useSchool();
  const t = UI_COPY[lang];

  const [tab, setTab] = useState<'about' | 'history' | 'achievements'>(
    initialTab === 'history' || initialTab === 'achievements'
      ? initialTab
      : 'about'
  );

  useEffect(() => {
    if (
      initialTab === 'about' ||
      initialTab === 'history' ||
      initialTab === 'achievements'
    ) {
      setTab(initialTab);
    }
  }, [initialTab]);

  const achievements = activities.filter(
    (a) => a.isPublished && a.section === 'achievement'
  );

  return (
    <div className="max-w-[1280px] mx-auto px-6 py-12 lg:py-16 space-y-10">
      {/* Page Header & Segmented Tab Bar */}
      <div className="border-b border-[#DBEAFE] pb-8 space-y-6">
        <div className="flex items-center gap-3 text-xs font-mono uppercase tracking-widest text-[#1D4ED8]">
          <span>{t.estBadge}</span>
          <span aria-hidden="true">·</span>
          <span>
            {t.eiinLabel}: {schoolInfo.eiin}
          </span>
        </div>
        <h1 className="font-editorial text-3xl sm:text-5xl font-bold text-[#0F294D]">
          {tab === 'about'
            ? t.about.title
            : tab === 'history'
            ? t.about.historyTitle
            : t.about.achievementsTitle}
        </h1>

        <div className="inline-flex flex-wrap gap-1 p-1 bg-[#F2ECEB] border border-[#DBEAFE]">
          <button
            type="button"
            onClick={() => setTab('about')}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'about'
                ? 'bg-[#1D4ED8] text-white'
                : 'text-neutral-700 hover:text-[#0F294D]'
            }`}
          >
            {t.about.aboutTab}
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'history'
                ? 'bg-[#1D4ED8] text-white'
                : 'text-neutral-700 hover:text-[#0F294D]'
            }`}
          >
            {t.about.historyTab}
          </button>
          <button
            type="button"
            onClick={() => setTab('achievements')}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'achievements'
                ? 'bg-[#1D4ED8] text-white'
                : 'text-neutral-700 hover:text-[#0F294D]'
            }`}
          >
            {t.about.achievementsTab}
          </button>
        </div>
      </div>

      {/* Tab 1: About School */}
      {tab === 'about' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="aspect-[16/9] bg-[#F2ECEB] border border-[#DBEAFE] overflow-hidden">
              <ResilientImage
                src={schoolInfo.heroImageUrl}
                alt={pickText(lang, schoolInfo.schoolNameEn, schoolInfo.schoolNameBn)}
                className="w-full h-full object-cover object-top"
              />
            </div>
            <p className="text-base sm:text-lg text-neutral-800 leading-relaxed whitespace-pre-line">
              {pickText(lang, schoolInfo.aboutEn, schoolInfo.aboutBn)}
            </p>
          </div>

          <aside className="lg:col-span-5 bg-white border border-[#DBEAFE] p-7 space-y-6">
            <div className="flex items-center gap-4 pb-5 border-b border-[#DBEAFE]">
              <SchoolCrest logoUrl={schoolInfo.logoUrl} size={52} />
              <div>
                <h2 className="font-editorial text-xl font-bold text-[#0F294D]">
                  {pickText(lang, schoolInfo.schoolNameEn, schoolInfo.schoolNameBn)}
                </h2>
                <p className="text-xs text-neutral-500 font-mono">
                  {pickText(lang, schoolInfo.mottoEn, schoolInfo.mottoBn)}
                </p>
              </div>
            </div>

            <dl className="divide-y divide-[#EFF6FF] text-sm">
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-neutral-500">{t.hero.statsFounded}</dt>
                <dd className="font-mono font-semibold tabular-nums">
                  {schoolInfo.establishedYear}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-neutral-500">{t.eiinLabel}</dt>
                <dd className="font-mono font-semibold tabular-nums">
                  {schoolInfo.eiin}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-neutral-500">{t.hero.statsStudents}</dt>
                <dd className="font-mono font-semibold tabular-nums text-[#1D4ED8]">
                  {schoolInfo.statsStudents}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-neutral-500">{t.hero.statsTeachers}</dt>
                <dd className="font-mono font-semibold tabular-nums">
                  {schoolInfo.statsTeachers}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-neutral-500">{t.hero.statsPassRate}</dt>
                <dd className="font-mono font-semibold tabular-nums text-[#1D4ED8]">
                  {schoolInfo.statsPassRate}
                </dd>
              </div>
            </dl>
          </aside>
        </div>
      )}

      {/* Tab 2: School History */}
      {tab === 'history' && (
        <div className="space-y-10">
          <div className="max-w-3xl">
            <p className="text-base sm:text-lg text-neutral-800 leading-relaxed whitespace-pre-line">
              {pickText(lang, schoolInfo.historyIntroEn, schoolInfo.historyIntroBn)}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {schoolInfo.historyMilestones.map((m, idx) => (
              <div
                key={`${m.year}-${idx}`}
                className="bg-white border border-[#DBEAFE] p-6 sm:p-7 space-y-3"
              >
                <div className="flex items-center justify-between border-b border-[#EFF6FF] pb-3">
                  <span className="text-2xl font-bold font-mono tabular-nums text-[#1D4ED8]">
                    {m.year}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-mono text-neutral-400">
                    <Clock className="w-3.5 h-3.5" />
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-[#0F294D]">
                  {pickText(lang, m.titleEn, m.titleBn)}
                </h3>
                <p className="text-sm text-neutral-700 leading-relaxed">
                  {pickText(lang, m.detailEn, m.detailBn)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Achievements */}
      {tab === 'achievements' && (
        <div className="space-y-6">
          {achievements.length === 0 ? (
            <div className="bg-white border border-[#DBEAFE] p-10 text-center text-neutral-500">
              {t.activities.empty}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {achievements.map((item) => (
                <article
                  key={item.id}
                  className="bg-white border border-[#DBEAFE] overflow-hidden flex flex-col"
                >
                  {item.imageUrl ? (
                    <div className="aspect-[4/3] bg-[#F2ECEB]">
                      <ResilientImage
                        src={item.imageUrl}
                        alt={pickText(lang, item.titleEn, item.titleBn)}
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                  ) : (
                    <div className="bg-[#1E40AF] text-white px-6 py-5 flex items-center justify-between">
                      <Award className="w-6 h-6 text-[#93C5FD]" />
                      <span className="text-xs font-mono uppercase tracking-wider">
                        {pickText(lang, item.badgeTextEn, item.badgeTextBn) ||
                          item.category}
                      </span>
                    </div>
                  )}
                  <div className="p-6 space-y-2.5 flex-1">
                    <div className="flex items-center gap-2 text-xs font-mono text-neutral-500 tabular-nums">
                      <span className="text-[#1D4ED8] font-semibold">
                        {pickText(lang, item.badgeTextEn, item.badgeTextBn) ||
                          item.category}
                      </span>
                      {item.activityDate && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{item.activityDate}</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-lg font-bold text-[#0F294D]">
                      {pickText(lang, item.titleEn, item.titleBn)}
                    </h3>
                    <p className="text-sm text-neutral-600 leading-relaxed">
                      {pickText(lang, item.descriptionEn, item.descriptionBn)}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
