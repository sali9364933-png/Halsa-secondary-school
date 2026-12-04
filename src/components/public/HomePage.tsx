import React, { useState } from 'react';
import {
  ArrowRight,
  Calendar,
  FileText,
  MapPin,
  Pin,
  PlayCircle,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { UI_COPY, pickText } from '../../i18n/translations';
import { NoticeRecord } from '../../types/school';
import { ResilientImage } from '../ResilientImage';
import { SchoolCrest } from '../SchoolCrest';
import { PublicRoute } from './PublicNavbar';

interface HomePageProps {
  onNavigate: (route: PublicRoute, section?: string) => void;
  onSelectNotice: (notice: NoticeRecord) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  onNavigate,
  onSelectNotice,
}) => {
  const { lang, schoolInfo, notices, activities, events, gallery } = useSchool();
  const t = UI_COPY[lang];
  const [heroLoaded] = useState(true);

  const publishedNotices = notices.filter((n) => n.isPublished).slice(0, 5);
  const publishedActivities = activities.filter((a) => a.isPublished).slice(0, 4);
  const publishedEvents = events.filter((e) => e.isPublished).slice(0, 3);
  const publishedGallery = gallery.filter((g) => g.isPublished).slice(0, 4);

  return (
    <div className="space-y-0">
      {/* 1. Editorial Institutional Hero Split */}
      <section className="bg-[#111111] text-white border-b border-[#2A1B1D]">
        <div className="max-w-[1280px] mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left Typography Column */}
          <div className="lg:col-span-6 px-6 py-12 lg:py-16 lg:pr-12 flex flex-col justify-center space-y-6 bg-gradient-to-br from-[#4A0404] via-[#2A0509] to-[#111111]">
            <div className="flex items-center gap-3">
              <SchoolCrest logoUrl={schoolInfo.logoUrl} size={48} inverted />
              <div className="text-xs font-mono tracking-widest uppercase text-[#F2CFD3] tabular-nums">
                {t.estBadge} · {t.eiinLabel} {schoolInfo.eiin}
              </div>
            </div>

            <h1 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-bold leading-[1.12] tracking-tight text-white">
              {pickText(lang, schoolInfo.schoolNameEn, schoolInfo.schoolNameBn)}
            </h1>

            <p className="text-base sm:text-lg text-white/85 leading-relaxed max-w-xl">
              {pickText(lang, schoolInfo.heroSubtitleEn, schoolInfo.heroSubtitleBn)}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('notices')}
                className="px-6 py-3 bg-[#6B0F1A] hover:bg-[#8B1E2B] text-white text-sm font-semibold border border-white/20 inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{t.hero.ctaNotices}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('about', 'about')}
                className="px-6 py-3 bg-white text-[#111111] hover:bg-[#F2ECEB] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                {t.hero.ctaExplore}
              </button>
            </div>
          </div>

          {/* Right Campus Photography Column */}
          <div className="lg:col-span-6 relative min-h-[280px] sm:min-h-[360px] lg:min-h-[460px] bg-[#1A1415]">
            {heroLoaded && (
              <ResilientImage
                src={schoolInfo.heroImageUrl}
                alt={pickText(lang, schoolInfo.schoolNameEn, schoolInfo.schoolNameBn)}
                className="w-full h-full lg:absolute lg:inset-0 object-cover object-top"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent pointer-events-none" />
            <div className="absolute bottom-5 left-6 right-6 text-white flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
              <span className="inline-flex items-center gap-1.5 text-white/90">
                <MapPin className="w-3.5 h-3.5 text-[#E4A5AE]" />
                {pickText(lang, schoolInfo.addressEn, schoolInfo.addressBn)}
              </span>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column KPI Strip */}
        <div className="bg-white text-[#111111] border-t border-[#E5DCDC]">
          <div className="max-w-[1280px] mx-auto grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-[#E5DCDC]">
            <div className="px-6 py-5">
              <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#6B0F1A]">
                {schoolInfo.statsStudents}
              </div>
              <div className="text-xs text-neutral-600 mt-1 font-medium">
                {t.hero.statsStudents}
              </div>
            </div>
            <div className="px-6 py-5">
              <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#111111]">
                {schoolInfo.statsTeachers}
              </div>
              <div className="text-xs text-neutral-600 mt-1 font-medium">
                {t.hero.statsTeachers}
              </div>
            </div>
            <div className="px-6 py-5">
              <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#6B0F1A]">
                {schoolInfo.statsPassRate}
              </div>
              <div className="text-xs text-neutral-600 mt-1 font-medium">
                {t.hero.statsPassRate}
              </div>
            </div>
            <div className="px-6 py-5">
              <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#111111]">
                {schoolInfo.statsFoundedYear}
              </div>
              <div className="text-xs text-neutral-600 mt-1 font-medium">
                {t.hero.statsFounded}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Welcome Message & Latest Notices (Editorial Split) */}
      <section className="max-w-[1280px] mx-auto px-6 py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Headteacher Welcome Message */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-2 border-b border-[#E5DCDC] pb-4">
              <p className="text-xs font-mono uppercase tracking-widest text-[#6B0F1A]">
                {t.home.welcomeKicker}
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#111111]">
                {pickText(lang, schoolInfo.welcomeTitleEn, schoolInfo.welcomeTitleBn)}
              </h2>
            </div>

            <div className="flex flex-col sm:flex-row gap-6 items-start">
              <div className="w-full sm:w-44 aspect-[4/3] shrink-0 bg-[#F2ECEB] border border-[#E5DCDC] overflow-hidden">
                <ResilientImage
                  src={schoolInfo.headteacherPhotoUrl}
                  alt={pickText(
                    lang,
                    schoolInfo.headteacherNameEn,
                    schoolInfo.headteacherNameBn
                  )}
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="space-y-4">
                <p className="text-base text-neutral-700 leading-relaxed">
                  {pickText(
                    lang,
                    schoolInfo.welcomeMessageEn,
                    schoolInfo.welcomeMessageBn
                  )}
                </p>
                <div className="pt-3 border-t border-[#E5DCDC]">
                  <p className="font-semibold text-sm text-[#111111]">
                    {pickText(
                      lang,
                      schoolInfo.headteacherNameEn,
                      schoolInfo.headteacherNameBn
                    )}
                  </p>
                  <p className="text-xs text-neutral-500">
                    {pickText(
                      lang,
                      schoolInfo.headteacherTitleEn,
                      schoolInfo.headteacherTitleBn
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Latest Notices Panel */}
          <div className="lg:col-span-5 bg-white border border-[#E5DCDC] p-6 sm:p-7 space-y-5">
            <div className="flex items-end justify-between gap-4 border-b border-[#E5DCDC] pb-4">
              <div>
                <p className="text-xs font-mono uppercase tracking-widest text-[#6B0F1A]">
                  {t.home.latestNoticesKicker}
                </p>
                <h3 className="font-editorial text-2xl font-bold text-[#111111] mt-1">
                  {t.home.latestNoticesTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('notices')}
                className="text-xs font-semibold text-[#6B0F1A] hover:text-[#4A0404] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{t.home.viewAllNotices}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {publishedNotices.length === 0 ? (
              <p className="text-sm text-neutral-500 py-6">{t.notices.noResults}</p>
            ) : (
              <div className="divide-y divide-[#EFE8E8]">
                {publishedNotices.map((notice) => (
                  <button
                    key={notice.id}
                    type="button"
                    onClick={() => onSelectNotice(notice)}
                    className="w-full text-left py-4 first:pt-1 last:pb-1 group cursor-pointer"
                  >
                    <div className="flex items-center gap-2 text-xs text-neutral-500 font-mono tabular-nums mb-1.5">
                      {notice.isPinned && (
                        <span className="inline-flex items-center gap-1 text-[#6B0F1A] font-semibold">
                          <Pin className="w-3 h-3" />
                          {t.notices.pinned}
                        </span>
                      )}
                      {notice.isPinned && <span aria-hidden="true">·</span>}
                      <span>{notice.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{notice.publishedDate}</span>
                      {notice.attachmentType !== 'none' && notice.attachmentUrl && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-[#4A0404]">
                            <FileText className="w-3 h-3" />
                            {notice.attachmentType.toUpperCase()}
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-[#111111] group-hover:text-[#6B0F1A] transition-colors line-clamp-2">
                      {pickText(lang, notice.titleEn, notice.titleBn)}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. School Introduction & 1970 Heritage */}
      <section className="bg-white border-y border-[#E5DCDC]">
        <div className="max-w-[1280px] mx-auto px-6 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-mono uppercase tracking-widest text-[#6B0F1A]">
              {t.home.introKicker}
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#111111]">
              {t.home.introTitle}
            </h2>
            <p className="text-base text-neutral-700 leading-relaxed">
              {pickText(lang, schoolInfo.aboutEn, schoolInfo.aboutBn)}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('about', 'history')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#6B0F1A] hover:text-[#4A0404] border-b border-[#6B0F1A] pb-1 cursor-pointer"
            >
              <span>{t.home.readFullHistory}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {schoolInfo.historyMilestones.slice(0, 3).map((m, idx) => (
              <div
                key={`${m.year}-${idx}`}
                className="bg-[#FAF8F7] border border-[#E5DCDC] p-5 flex flex-col justify-between space-y-4"
              >
                <span className="text-2xl font-bold font-mono tabular-nums text-[#6B0F1A]">
                  {m.year}
                </span>
                <div className="space-y-1.5">
                  <h3 className="text-sm font-bold text-[#111111]">
                    {pickText(lang, m.titleEn, m.titleBn)}
                  </h3>
                  <p className="text-xs text-neutral-600 leading-relaxed line-clamp-4">
                    {pickText(lang, m.detailEn, m.detailBn)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Recent Campus Activities */}
      <section className="max-w-[1280px] mx-auto px-6 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5DCDC] pb-5 mb-8">
          <div>
            <p className="text-xs font-mono uppercase tracking-widest text-[#6B0F1A]">
              {t.home.recentActivitiesKicker}
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#111111] mt-1">
              {t.home.recentActivitiesTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('activities')}
            className="text-sm font-semibold text-[#6B0F1A] hover:text-[#4A0404] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <span>{t.home.exploreAllActivities}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {publishedActivities.map((act) => (
            <article
              key={act.id}
              onClick={() => onNavigate('activities', act.section)}
              className="bg-white border border-[#E5DCDC] overflow-hidden flex flex-col hover:border-[#6B0F1A] transition-colors cursor-pointer group"
            >
              <div className="aspect-[4/3] bg-[#F2ECEB] overflow-hidden">
                <ResilientImage
                  src={act.imageUrl}
                  alt={pickText(lang, act.titleEn, act.titleBn)}
                  fallbackLabel={t.activities.sections[act.section]}
                  className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-300"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs text-neutral-500 font-mono">
                    <span className="text-[#6B0F1A] font-medium">
                      {t.activities.sections[act.section]}
                    </span>
                    {act.activityDate && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{act.activityDate}</span>
                      </>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-[#111111] group-hover:text-[#6B0F1A] transition-colors line-clamp-2">
                    {pickText(lang, act.titleEn, act.titleBn)}
                  </h3>
                  <p className="text-xs text-neutral-600 leading-relaxed line-clamp-3">
                    {pickText(lang, act.descriptionEn, act.descriptionBn)}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 5. Upcoming Events & Photo Gallery Preview */}
      <section className="bg-[#111111] text-white py-16">
        <div className="max-w-[1280px] mx-auto px-6 space-y-14">
          {/* Events Row */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/15 pb-5 mb-8">
              <div>
                <p className="text-xs font-mono uppercase tracking-widest text-[#E4A5AE]">
                  {t.home.upcomingEventsKicker}
                </p>
                <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-white mt-1">
                  {t.home.upcomingEventsTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('events')}
                className="text-sm font-semibold text-[#E4A5AE] hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <span>{t.home.viewAllEvents}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {publishedEvents.map((evt) => (
                <article
                  key={evt.id}
                  onClick={() => onNavigate('events')}
                  className="bg-[#1B1718] border border-white/10 p-6 flex flex-col justify-between space-y-4 hover:border-[#8B1E2B] transition-colors cursor-pointer"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-mono text-[#E4A5AE] tabular-nums">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{evt.eventDate}</span>
                      {evt.eventTime && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{evt.eventTime}</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-lg font-bold text-white leading-snug">
                      {pickText(lang, evt.titleEn, evt.titleBn)}
                    </h3>
                    <p className="text-xs text-white/75 leading-relaxed line-clamp-3">
                      {pickText(lang, evt.descriptionEn, evt.descriptionBn)}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-white/65">
                    <span className="truncate">
                      {pickText(lang, evt.venueEn, evt.venueBn)}
                    </span>
                    {evt.videoUrl && (
                      <PlayCircle className="w-4 h-4 text-[#E4A5AE] shrink-0" />
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* Gallery Strip */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/15 pb-5 mb-8">
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-white">
                {t.home.galleryPreviewTitle}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('gallery')}
                className="text-sm font-semibold text-[#E4A5AE] hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <span>{t.home.viewFullGallery}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {publishedGallery.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate('gallery')}
                  className="group relative aspect-[4/3] overflow-hidden bg-[#1D1819] border border-white/10 text-left cursor-pointer"
                >
                  <ResilientImage
                    src={item.imageUrl}
                    alt={pickText(lang, item.titleEn, item.titleBn)}
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                  <div className="absolute bottom-3 left-3 right-3">
                    <p className="text-xs font-medium text-white line-clamp-1">
                      {pickText(lang, item.titleEn, item.titleBn)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
