import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  Compass,
  Cpu,
  ExternalLink,
  FileText,
  GraduationCap,
  Image as ImageIcon,
  Mail,
  MapPin,
  Menu,
  Palette,
  Phone,
  Pin,
  PlayCircle,
  Trophy,
  X,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { DEFAULT_LOGO_URL } from '../../data/defaultSchoolData';
import { useResolvedMediaUrl } from '../../lib/firebase';
import {
  ActivitySection,
  EventRecord,
  GalleryItemRecord,
  NoticeRecord,
  getEmbedVideoUrl,
  getNormalizedImageKey,
  isSafeHttpUrl,
} from '../../types/school';
import { ResilientImage } from '../ResilientImage';
import { AcademicEmblemCanvas, EmblemFocus } from './AcademicEmblemCanvas';
import { AdmissionFormCard } from './AdmissionFormCard';
import { AnimatedStatCard } from './AnimatedStatCard';
import { ExamsAndResultsSection } from './ExamsAndResultsSection';
import { FallingStationeryEffect } from './FallingStationeryEffect';
import { FloatingQuranHadithBanner } from './FloatingQuranHadithBanner';
import { StudentPortalModal } from './StudentPortalModal';
import { TiltCard3D } from './TiltCard3D';
import { VirtualTourModal } from './VirtualTourModal';
import { WelcomeLogo3DOverlay } from './WelcomeLogo3DOverlay';

interface ThreeDSchoolPageProps {
  onOpenAdmin: () => void;
  onSelectNotice: (notice: NoticeRecord) => void;
}

const NAV_LINKS = [
  { href: '#notices', label: 'নোটিশ বোর্ড' },
  { href: '#exams-results', label: 'পরীক্ষা ও রেজাল্ট' },
  { href: '#about', label: 'About' },
  { href: '#academics', label: 'Academics' },
  { href: '#campus-life', label: 'Campus Life' },
  { href: '#admissions', label: 'Admissions' },
  { href: '#contact', label: 'Contact' },
];

const ACADEMIC_PROGRAMS = [
  {
    id: 'stem',
    tag: 'Science & Technology',
    title: 'STEM & Robotics',
    description:
      'Hands-on physics, chemistry, higher mathematics, and ICT computing laboratories engineered to cultivate analytical rigor and competitive problem-solving.',
    highlights: 'Applied Labs · Coding & Logic · Olympiad Prep',
    icon: Cpu,
  },
  {
    id: 'arts',
    tag: 'Literature & Culture',
    title: 'Arts & Humanities',
    description:
      'Bilingual mastery in Bengali and English literature, civic history, debate forums, and expressive arts rooted in our five-decade scholarly tradition.',
    highlights: 'Parliamentary Debate · Fine Arts · Civic Studies',
    icon: Palette,
  },
  {
    id: 'athletics',
    tag: 'Leadership & Discipline',
    title: 'Athletics',
    description:
      'Structured Scouting corps, inter-house cricket, football, and track athletics that forge resilience, teamwork, and upright character on and off the field.',
    highlights: 'Scouts Parade · Inter-House Cups · Track & Field',
    icon: Trophy,
  },
];

const ACTIVITY_SECTION_LABELS: Record<ActivitySection, string> = {
  educational: 'শিক্ষা কার্যক্রম',
  daily: 'দৈনন্দিন সূচি',
  national: 'জাতীয় দিবস',
  cultural: 'সাংস্কৃতিক ও ভ্রমণ',
  sports: 'ক্রীড়া ও স্কাউটস',
  achievement: 'অর্জন ও সম্মাননা',
};

interface TimelineNewsItem {
  id: string;
  date: string;
  category: string;
  title: string;
  summary: string;
  venue: string;
  imageUrl?: string;
  videoUrl?: string;
  sourceEvent?: EventRecord;
  sourceNotice?: NoticeRecord;
}

function parseStatValue(
  raw: string | undefined,
  fallbackTarget: number,
  fallbackSuffix: string
): { target: number; suffix: string } {
  if (!raw) return { target: fallbackTarget, suffix: fallbackSuffix };
  const match = raw.trim().match(/^(\d+(?:\.\d+)?)(.*)$/);
  if (!match) return { target: fallbackTarget, suffix: fallbackSuffix };
  const num = Math.round(Number(match[1]));
  if (!Number.isFinite(num) || num <= 0) {
    return { target: fallbackTarget, suffix: fallbackSuffix };
  }
  return { target: num, suffix: match[2] || '' };
}

export const ThreeDSchoolPage: React.FC<ThreeDSchoolPageProps> = ({
  onOpenAdmin,
  onSelectNotice,
}) => {
  const { schoolInfo, events, notices, activities, gallery } = useSchool();
  const resolvedLogoUrl = useResolvedMediaUrl(schoolInfo.logoUrl);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [emblemFocus, setEmblemFocus] = useState<EmblemFocus>('overview');
  const [tourOpen, setTourOpen] = useState(false);
  const [portalOpen, setPortalOpen] = useState(false);
  const [showAllNotices, setShowAllNotices] = useState(false);
  const [galleryCategory, setGalleryCategory] = useState<string>('ALL');
  const [activityFilter, setActivityFilter] = useState<'all' | ActivitySection>('all');
  const [activeGalleryItem, setActiveGalleryItem] =
    useState<GalleryItemRecord | null>(null);
  const [activeTimelineItem, setActiveTimelineItem] =
    useState<TimelineNewsItem | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (activeGalleryItem) {
        setActiveGalleryItem(null);
      } else if (activeTimelineItem) {
        setActiveTimelineItem(null);
      } else if (mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeGalleryItem, activeTimelineItem, mobileMenuOpen]);

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const target = document.getElementById(id.replace('#', ''));
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const allPublishedNotices = notices.filter((n) => n.isPublished);
  const publishedNotices = showAllNotices
    ? allPublishedNotices
    : allPublishedNotices.slice(0, 6);
  const publishedEvents = events.filter((e) => e.isPublished);
  const publishedActivities = activities.filter((a) => a.isPublished);

  // Deduplicate gallery items so the exact same photo never appears twice
  const publishedGallery: GalleryItemRecord[] = [];
  const seenGalleryKeys = new Set<string>();
  for (const item of gallery) {
    if (!item.isPublished || !item.imageUrl) continue;
    const key = getNormalizedImageKey(item.imageUrl);
    if (key && seenGalleryKeys.has(key)) continue;
    if (key) seenGalleryKeys.add(key);
    publishedGallery.push(item);
  }

  const galleryCategories = Array.from(
    new Set(publishedGallery.map((g) => g.category).filter(Boolean))
  );
  const effectiveGalleryCategory =
    galleryCategory === 'ALL' || galleryCategories.includes(galleryCategory)
      ? galleryCategory
      : 'ALL';
  const visibleGallery =
    effectiveGalleryCategory === 'ALL'
      ? publishedGallery
      : publishedGallery.filter((g) => g.category === effectiveGalleryCategory);

  const filteredActivities =
    activityFilter === 'all'
      ? publishedActivities
      : publishedActivities.filter((a) => a.section === activityFilter);

  const spotlightActivity =
    publishedActivities.find((a) => a.section === 'achievement') ||
    publishedActivities[0] ||
    null;

  // Enforce one-photo-one-place across all remaining sections on the page
  const pageUsedImageKeys = new Set<string>(seenGalleryKeys);
  const logoKey = getNormalizedImageKey(resolvedLogoUrl || schoolInfo.logoUrl);
  if (logoKey) pageUsedImageKeys.add(logoKey);
  const headteacherKey = getNormalizedImageKey(schoolInfo.headteacherPhotoUrl);
  if (headteacherKey) pageUsedImageKeys.add(headteacherKey);

  const claimUniquePageImage = (url?: string): string | undefined => {
    if (!url || !url.trim()) return undefined;
    const key = getNormalizedImageKey(url);
    if (!key || pageUsedImageKeys.has(key)) return undefined;
    pageUsedImageKeys.add(key);
    return url;
  };

  const spotlightUniqueImageUrl = spotlightActivity
    ? claimUniquePageImage(spotlightActivity.imageUrl)
    : undefined;

  // Combine all published events (without truncating newly created events) + latest notices
  const timelineItems: TimelineNewsItem[] = [
    ...publishedEvents.map((evt) => ({
      id: `evt-${evt.id}`,
      date: evt.eventDate,
      category: evt.category,
      title: evt.titleBn || evt.titleEn,
      summary: evt.descriptionBn || evt.descriptionEn,
      venue: evt.venueBn || evt.venueEn || 'School Campus',
      imageUrl: claimUniquePageImage(evt.imageUrl),
      videoUrl: evt.videoUrl,
      sourceEvent: evt,
    })),
    ...allPublishedNotices.slice(0, 4).map((ntc) => ({
      id: `ntc-${ntc.id}`,
      date: ntc.publishedDate,
      category: ntc.category,
      title: ntc.titleBn || ntc.titleEn,
      summary: ntc.summaryBn || ntc.summaryEn || ntc.contentBn || ntc.contentEn || '',
      venue: 'অফিশিয়াল নোটিশ বোর্ড',
      imageUrl:
        ntc.attachmentType === 'image'
          ? claimUniquePageImage(ntc.attachmentUrl)
          : undefined,
      sourceNotice: ntc,
    })),
  ];

  return (
    <div className="min-h-screen bg-white text-[#0F294D] flex flex-col">
      {/* 1. Sticky Navigation Bar (3-Zone Contract) */}
      <header className="sticky top-0 z-40 border-b border-blue-100 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Zone 1: School Logo & Wordmark */}
          <a
            href="#hero"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('hero');
            }}
            className="flex items-center gap-3 shrink-0 group"
          >
            <img
              src={resolvedLogoUrl || DEFAULT_LOGO_URL}
              alt={`${schoolInfo.schoolNameEn} Logo`}
              className="h-10 w-10 rounded-full object-cover ring-2 ring-[#1D4ED8]/35 transition-transform duration-300 group-hover:scale-105"
            />
            <div className="leading-tight">
              <div className="text-sm sm:text-base font-bold tracking-tight text-[#0F294D]">
                {schoolInfo.schoolNameEn}
              </div>
              <div className="font-mono text-[11px] tracking-wider text-[#1D4ED8]">
                EST. {schoolInfo.establishedYear} · MIRPUR, KUSHTIA
              </div>
            </div>
          </a>

          {/* Zone 2: Center Navigation Links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-7"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(link.href);
                }}
                className="text-sm font-medium text-[#1E3A8A]/85 transition-colors hover:text-[#1D4ED8] whitespace-nowrap shrink-0"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: Student Portal Highlight Button & Mobile Toggle */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPortalOpen(true)}
              className="hidden sm:inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-bold tracking-wide text-white shadow-md shadow-blue-600/20 transition-all hover:bg-[#1E40AF] hover:-translate-y-0.5 whitespace-nowrap shrink-0"
            >
              <GraduationCap className="h-4 w-4" />
              Student Portal
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex md:hidden items-center justify-center rounded-lg border border-blue-200 p-2 text-[#1E3A8A] hover:border-[#1D4ED8]"
              aria-label="Toggle Menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-blue-100 bg-white px-4 py-4 space-y-2">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(link.href);
                }}
                className="block rounded-lg px-3 py-2 text-sm font-medium text-[#1E3A8A] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setPortalOpen(true);
              }}
              className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2.5 text-sm font-bold text-white"
            >
              <GraduationCap className="h-4 w-4" />
              Student Portal
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* 1. Official Notice Board (First Section at Top) */}
        <section
          id="notices"
          className="scroll-mt-20 border-b border-blue-200/75 bg-[#EFF6FF] py-8 sm:py-10"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-blue-200/80 pb-4">
              <div>
                <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-[#1D4ED8]">
                  <Bell className="h-3.5 w-3.5" />
                  <span>অফিশিয়াল নোটিশ বোর্ড · Official Notice Board</span>
                </div>
                <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-[#0F294D]">
                  সর্বশেষ বিজ্ঞপ্তি ও জরুরি নোটিশ
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => scrollToSection('exams-results')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#1E40AF]"
                >
                  <GraduationCap className="h-3.5 w-3.5" />
                  <span>পরীক্ষার রুটিন ও রেজাল্ট</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (allPublishedNotices.length > 6) {
                      setShowAllNotices((prev) => !prev);
                    } else {
                      setPortalOpen(true);
                    }
                  }}
                  className="inline-flex items-center gap-2 rounded-lg border border-blue-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#1E3A8A] transition-colors hover:border-[#1D4ED8] hover:bg-blue-50"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[#1D4ED8]" />
                  <span>
                    {allPublishedNotices.length > 6
                      ? showAllNotices
                        ? 'সংক্ষিপ্ত দেখুন'
                        : `সকল নোটিশ দেখুন (${allPublishedNotices.length})`
                      : `সকল নোটিশ দেখুন (${allPublishedNotices.length})`}
                  </span>
                </button>
              </div>
            </div>

            {allPublishedNotices.length === 0 ? (
              <div className="mt-6 rounded-xl border border-blue-200 bg-white p-6 text-center text-sm text-slate-600">
                বর্তমানে কোনো প্রকাশিত নোটিশ নেই।
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {publishedNotices.map((notice) => (
                  <button
                    key={notice.id}
                    type="button"
                    onClick={() => onSelectNotice(notice)}
                    className="group text-left flex flex-col justify-between rounded-xl border border-blue-200/90 bg-white p-5 shadow-sm transition-all hover:border-[#1D4ED8] hover:shadow-md"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-500 tabular-nums">
                        {notice.isPinned && (
                          <>
                            <span className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8]">
                              <Pin className="h-3 w-3" />
                              পিনকৃত
                            </span>
                            <span>·</span>
                          </>
                        )}
                        <span className="font-semibold text-[#1D4ED8]">
                          {notice.category}
                        </span>
                        <span>·</span>
                        <span>{notice.publishedDate}</span>
                      </div>

                      <h3 className="mt-2.5 text-base font-bold text-[#0F294D] leading-snug group-hover:text-[#1D4ED8] transition-colors line-clamp-2">
                        {notice.titleBn || notice.titleEn}
                      </h3>
                      {notice.titleBn && notice.titleEn && notice.titleBn !== notice.titleEn && (
                        <p className="mt-1 text-xs font-medium text-slate-500 line-clamp-1">
                          {notice.titleEn}
                        </p>
                      )}
                      {(notice.summaryBn || notice.summaryEn) && (
                        <p className="mt-2 text-xs leading-relaxed text-slate-600 line-clamp-2">
                          {notice.summaryBn || notice.summaryEn}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-blue-100 pt-3 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-500">
                        {notice.attachmentType !== 'none' && notice.attachmentUrl ? (
                          <>
                            <FileText className="h-3.5 w-3.5 text-[#1D4ED8]" />
                            <span>{notice.attachmentType.toUpperCase()} সংযুক্ত</span>
                          </>
                        ) : (
                          <span>অফিশিয়াল বিজ্ঞপ্তি</span>
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] group-hover:translate-x-0.5 transition-transform">
                        বিস্তারিত পড়ুন
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 2. Interactive 3D Hero Section */}
        <section
          id="hero"
          className="scroll-mt-16 relative overflow-hidden bg-gradient-to-b from-white via-[#F0F7FF] to-[#DBEAFE]/65 min-h-[calc(100vh-4rem)] flex items-center"
        >
          {/* Ambient radial gradient behind 3D stage (no backdrop-blur over WebGL) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-[-8%] top-1/2 -translate-y-1/2 h-[540px] w-[540px] rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.14)_0%,rgba(191,219,254,0.22)_45%,transparent_72%)]"
          />

          <div className="mx-auto grid w-full max-w-7xl grid-cols-1 lg:grid-cols-12 items-center gap-8 px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
            {/* Left Copy & CTAs */}
            <div className="lg:col-span-6 relative z-10">
              <div className="font-mono text-xs uppercase tracking-[0.18em] text-[#1D4ED8]">
                Halsa Secondary School · Est. {schoolInfo.establishedYear} · হালসা মাধ্যমিক বিদ্যালয়
              </div>

              <h1 className="mt-4 text-3xl sm:text-5xl lg:text-[3.25rem] font-extrabold tracking-tight text-[#0F294D] leading-[1.12]">
                শ্রদ্ধা, ঐক্য ও ভালোবাসার এক অনন্য বিদ্যাপীঠ
              </h1>

              <div className="mt-5 max-w-xl space-y-3 rounded-2xl border border-blue-200 bg-white/95 p-4 sm:p-5 text-sm sm:text-[15px] leading-relaxed text-slate-700 shadow-sm">
                <p>
                  আমাদের শ্রদ্ধেয় শিক্ষকদের মধ্যে কখনো কখনো মতের অমিল কিংবা ছোটখাটো মনোমালিন্য দেখা দিলেও তাঁদের পারস্পরিক শ্রদ্ধা, ভালোবাসা ও সৌহার্দ্য সত্যিই প্রশংসনীয়। তাঁরা একসঙ্গে কাজ করেন, একসঙ্গে ভ্রমণ করেন, আনন্দ ভাগাভাগি করেন এবং সুন্দর মুহূর্তগুলো স্মৃতির পাতায় ধরে রাখেন।
                </p>
                <p>
                  শিক্ষকদের এই বন্ধন আমাদের জন্য এক অনন্য শিক্ষা। কারণ প্রকৃত সুন্দর সম্পর্ক মানে কখনো মতের অমিল হবে না, তা নয়; বরং সবকিছুর ঊর্ধ্বে উঠে একে অপরকে সম্মান করা, পাশে থাকা এবং একসঙ্গে এগিয়ে চলাই হলো প্রকৃত সৌন্দর্য।
                </p>
                <p className="font-semibold text-[#1D4ED8]">
                  আপনাদের এই ঐক্য, আন্তরিকতা ও সুন্দর সম্পর্ক সবসময় অটুট থাকুক। আপনাদের কাছ থেকেই আমরা শুধু পাঠ্যবইয়ের শিক্ষা নয়, জীবনের সুন্দর সম্পর্ক গড়ে তোলার শিক্ষাও পাই। ❤️
                </p>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => scrollToSection('admissions')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1D4ED8] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition-all hover:bg-[#1E40AF] hover:-translate-y-0.5"
                >
                  Apply Now
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setTourOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl border border-blue-300 bg-white px-6 py-3.5 text-sm font-semibold text-[#1E3A8A] shadow-sm transition-all hover:border-[#1D4ED8] hover:bg-[#EFF6FF]"
                >
                  <Compass className="h-4 w-4 text-[#1D4ED8]" />
                  Virtual Tour
                </button>
              </div>

              {/* Clean inline 3D stream inspection controls */}
              <div className="mt-10 border-t border-blue-200/80 pt-5">
                <div className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
                  Interactive 3D Streams · বিজ্ঞান · মানবিক · ব্যবসায় শিক্ষা
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'overview', label: 'সকল বিভাগ (All)' },
                      { id: 'science', label: 'সাইন্স (Science)' },
                      { id: 'arts', label: 'আর্টস (Arts)' },
                      { id: 'commerce', label: 'কমার্স (Commerce)' },
                    ] as { id: EmblemFocus; label: string }[]
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setEmblemFocus(item.id)}
                      className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
                        emblemFocus === item.id
                          ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white shadow-sm'
                          : 'border-blue-200 bg-white text-[#1E3A8A] hover:border-[#1D4ED8]/60'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Interactive Three.js WebGL Stage */}
            <div className="lg:col-span-6 relative">
              <div className="relative h-[360px] sm:h-[440px] lg:h-[540px] w-full">
                <AcademicEmblemCanvas
                  focusTarget={emblemFocus}
                  onSelectFocus={setEmblemFocus}
                />
              </div>
              <p className="mt-2 text-center font-mono text-[11px] text-slate-500">
                বিভাগ বেছে নিতে ৩ডি মডেলে ক্লিক করুন · Science · Arts · Commerce
              </p>
            </div>
          </div>
        </section>

        {/* 3. Exam Routines & Results Section */}
        <ExamsAndResultsSection />

        {/* 4. About & Heritage Section */}
        <section
          id="about"
          className="scroll-mt-20 border-t border-blue-100 bg-[#EFF6FF] py-20 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6">
                <div className="font-mono text-xs uppercase tracking-[0.16em] text-[#1D4ED8]">
                  Academic Prestige · Since {schoolInfo.establishedYear}
                </div>
                <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-[#0F294D]">
                  {schoolInfo.welcomeTitleEn || 'Rooted in Tradition, Built for the Future'}
                </h2>
                <p className="mt-5 text-base leading-relaxed text-slate-700">
                  {schoolInfo.aboutEn}
                </p>
                {schoolInfo.aboutBn && (
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    {schoolInfo.aboutBn}
                  </p>
                )}

                <div className="mt-6 flex items-center gap-4 rounded-2xl border border-blue-200 bg-white p-4 shadow-sm">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-blue-200 bg-[#EFF6FF]">
                    <ResilientImage
                      src={schoolInfo.headteacherPhotoUrl}
                      alt={schoolInfo.headteacherNameEn}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="font-mono text-[11px] uppercase tracking-wider text-[#1D4ED8]">
                      Current Headteacher · বর্তমান প্রধান শিক্ষক
                    </div>
                    <div className="mt-0.5 text-base font-bold text-[#0F294D]">
                      {schoolInfo.headteacherNameEn}
                    </div>
                    <div className="text-xs text-slate-600">
                      {schoolInfo.headteacherNameBn} ·{' '}
                      {schoolInfo.headteacherTitleBn || schoolInfo.headteacherTitleEn}
                    </div>
                  </div>
                </div>

                <div className="mt-7 flex flex-wrap items-center gap-6 border-t border-blue-200 pt-6 font-mono text-xs text-[#1E3A8A]">
                  <span>EIIN {schoolInfo.eiin}</span>
                  <span>·</span>
                  <span>{schoolInfo.statsStudents} Active Scholars</span>
                  <span>·</span>
                  <span>{schoolInfo.statsTeachers} Dedicated Faculty</span>
                </div>
              </div>

              <div className="lg:col-span-6 space-y-3">
                <div className="rounded-2xl border border-blue-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-blue-100 pb-3">
                    <div>
                      <div className="font-mono text-[11px] uppercase tracking-wider text-[#1D4ED8]">
                        গৌরবময় পথচলা · Institutional Milestones
                      </div>
                      <h3 className="mt-0.5 text-lg font-bold text-[#0F294D]">
                        {schoolInfo.schoolNameBn} ({schoolInfo.establishedYear}–{new Date().getFullYear()})
                      </h3>
                    </div>
                    <span className="font-mono text-xs font-bold text-[#1D4ED8] bg-[#EFF6FF] border border-blue-200 rounded-lg px-2.5 py-1">
                      EIIN {schoolInfo.eiin}
                    </span>
                  </div>

                  {schoolInfo.historyMilestones && schoolInfo.historyMilestones.length > 0 ? (
                    <div className="space-y-3">
                      {schoolInfo.historyMilestones.slice(0, 5).map((m, idx) => (
                        <div
                          key={`${m.year}-${idx}`}
                          className="flex items-start gap-3.5 rounded-xl border border-blue-100 bg-[#F8FBFF] p-3.5"
                        >
                          <div className="shrink-0 rounded-lg bg-[#1D4ED8] px-2.5 py-1 font-mono text-xs font-bold text-white tabular-nums">
                            {m.year}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-[#0F294D]">
                              {m.titleBn || m.titleEn}
                            </div>
                            {(m.detailBn || m.detailEn) && (
                              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                                {m.detailBn || m.detailEn}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm leading-relaxed text-slate-600">
                      {schoolInfo.historyIntroBn || schoolInfo.historyIntroEn}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Academics & Programs (CSS 3D Perspective Tilt Cards) */}
        <section
          id="academics"
          className="scroll-mt-20 border-t border-blue-100 bg-white py-20 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <div className="font-mono text-xs uppercase tracking-[0.16em] text-[#1D4ED8]">
                Academics &amp; Programs
              </div>
              <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-[#0F294D]">
                Three Pillars of Holistic Secondary Education
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Hover each pathway to inspect our interdisciplinary curriculum across science, humanities, and leadership.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
              {ACADEMIC_PROGRAMS.map((program) => {
                const Icon = program.icon;
                return (
                  <TiltCard3D key={program.id}>
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-blue-200 bg-[#EFF6FF] text-[#1D4ED8]">
                      <Icon className="h-6 w-6" />
                    </div>
                    <div className="mt-6 font-mono text-xs uppercase tracking-wider text-[#1D4ED8]">
                      {program.tag}
                    </div>
                    <h3 className="mt-2 text-2xl font-bold text-[#0F294D]">
                      {program.title}
                    </h3>
                    <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-600">
                      {program.description}
                    </p>
                    <div className="mt-6 border-t border-blue-100 pt-4 font-mono text-xs text-[#1E3A8A]">
                      {program.highlights}
                    </div>
                  </TiltCard3D>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. Interactive Campus Highlights & Animated Stats */}
        <section
          id="campus-life"
          className="scroll-mt-20 relative border-t border-blue-100 bg-[#EFF6FF] py-20 sm:py-24 overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(29,78,216,0.08),transparent_55%)]"
          />

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <div className="font-mono text-xs uppercase tracking-[0.16em] text-[#1D4ED8]">
                  Campus Life &amp; Impact
                </div>
                <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-[#0F294D]">
                  Measured by Student Achievement
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPortalOpen(true)}
                className="self-start inline-flex items-center gap-2 text-sm font-semibold text-[#1D4ED8] hover:text-[#1E40AF] cursor-pointer"
              >
                Explore Campus Archive in Portal
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            {/* Animated Stat Cards synced with SchoolInfo */}
            {(() => {
              const passStat = parseStatValue(schoolInfo.statsPassRate, 98, '%');
              const studentStat = parseStatValue(schoolInfo.statsStudents, 940, '+');
              const teacherStat = parseStatValue(schoolInfo.statsTeachers, 32, '');
              return (
                <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
                  <AnimatedStatCard
                    target={passStat.target}
                    suffix={passStat.suffix}
                    label="SSC Pass Rate"
                    sublabel="Consistent SSC board examination distinction across Science, Humanities, and Business Studies."
                  />
                  <AnimatedStatCard
                    target={studentStat.target}
                    suffix={studentStat.suffix}
                    label="Active Scholars"
                    sublabel="Engaged learners across Grades VI–X supported by laboratory sessions, library study, and ICT classes."
                  />
                  <AnimatedStatCard
                    target={teacherStat.target}
                    suffix={teacherStat.suffix}
                    label="Dedicated Faculty"
                    sublabel="Experienced mentors guiding academics, Scouting brigades, debate unions, and athletics."
                  />
                </div>
              );
            })()}

            {/* Live Spotlight Activity (from Admin Activities) */}
            {spotlightActivity && (
              <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 items-center gap-6 overflow-hidden rounded-2xl border border-blue-200 bg-white p-5 sm:p-6 shadow-sm">
                {spotlightUniqueImageUrl && (
                  <div className="lg:col-span-5 overflow-hidden rounded-xl border border-blue-100 bg-[#F8FBFF]">
                    <div className="aspect-[16/10]">
                      <ResilientImage
                        src={spotlightUniqueImageUrl}
                        alt={spotlightActivity.titleBn || spotlightActivity.titleEn}
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                  </div>
                )}
                <div
                  className={`${
                    spotlightUniqueImageUrl ? 'lg:col-span-7' : 'lg:col-span-12'
                  } space-y-3`}
                >
                  <div className="font-mono text-xs uppercase tracking-[0.16em] text-[#1D4ED8]">
                    {spotlightActivity.badgeTextBn ||
                      spotlightActivity.badgeTextEn ||
                      spotlightActivity.category}
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-bold text-[#0F294D] leading-snug">
                    {spotlightActivity.titleBn || spotlightActivity.titleEn}
                  </h3>
                  <p className="text-sm sm:text-base leading-relaxed text-slate-600">
                    {spotlightActivity.descriptionBn || spotlightActivity.descriptionEn}
                  </p>
                  <div className="pt-1 font-mono text-xs text-[#1E3A8A]">
                    {spotlightActivity.activityDate || spotlightActivity.timeSlot || spotlightActivity.category}
                  </div>
                </div>
              </div>
            )}

            {/* Live Campus Photo Gallery (synced with Admin Gallery Manager) */}
            <div id="gallery" className="scroll-mt-20 mt-12 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-[#1D4ED8]">
                    <ImageIcon className="h-3.5 w-3.5" />
                    <span>ছবির গ্যালারি · Campus Photo Gallery</span>
                  </div>
                  <h3 className="mt-1.5 text-2xl sm:text-3xl font-bold text-[#0F294D]">
                    ক্যাম্পাসের ছবি ও স্মরণীয় মুহূর্ত ({publishedGallery.length})
                  </h3>
                </div>

                {galleryCategories.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setGalleryCategory('ALL')}
                      className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer ${
                        effectiveGalleryCategory === 'ALL'
                          ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                          : 'border-blue-200 bg-white text-[#1E3A8A] hover:border-[#1D4ED8]'
                      }`}
                    >
                      সকল ছবি ({publishedGallery.length})
                    </button>
                    {galleryCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setGalleryCategory(cat)}
                        className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer ${
                          effectiveGalleryCategory === cat
                            ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                            : 'border-blue-200 bg-white text-[#1E3A8A] hover:border-[#1D4ED8]'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {visibleGallery.length === 0 ? (
                <div className="rounded-2xl border border-blue-200 bg-white p-8 text-center text-sm text-slate-600">
                  বর্তমানে গ্যালারিতে কোনো প্রকাশিত ছবি নেই।
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {visibleGallery.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveGalleryItem(item)}
                      className="group text-left overflow-hidden rounded-2xl border border-blue-200 bg-white shadow-sm transition-all hover:border-[#1D4ED8] hover:shadow-md cursor-pointer flex flex-col"
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F8FBFF]">
                        <ResilientImage
                          src={item.imageUrl}
                          alt={item.titleBn || item.titleEn}
                          className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                        />
                        {item.videoUrl && (
                          <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-lg bg-[#0F294D]/85 px-2.5 py-1 font-mono text-[11px] font-semibold text-white">
                            <PlayCircle className="h-3.5 w-3.5 text-[#93C5FD]" />
                            VIDEO
                          </span>
                        )}
                      </div>
                      <div className="p-4 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="font-mono text-xs text-[#1D4ED8] tabular-nums">
                            {item.category} · {item.eventDate}
                          </div>
                          <h4 className="mt-1 text-base font-semibold text-[#0F294D] line-clamp-2 group-hover:text-[#1D4ED8] transition-colors">
                            {item.titleBn || item.titleEn}
                          </h4>
                        </div>
                        {(item.descriptionBn || item.descriptionEn) && (
                          <p className="mt-2 text-xs text-slate-600 line-clamp-2">
                            {item.descriptionBn || item.descriptionEn}
                          </p>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Live Activities & Daily Programs (synced with Admin Activities Manager) */}
            <div className="mt-14 rounded-2xl border border-blue-200 bg-white p-6 sm:p-8 shadow-sm">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-blue-100 pb-5">
                <div>
                  <div className="font-mono text-xs uppercase tracking-[0.16em] text-[#1D4ED8]">
                    Co-Curricular &amp; Daily Routine · বিদ্যালয়ের কার্যক্রম
                  </div>
                  <h3 className="mt-2 text-2xl sm:text-3xl font-bold text-[#0F294D]">
                    কার্যক্রম, ভ্রমণ ও সহশিক্ষা কর্মসূচি ({publishedActivities.length})
                  </h3>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActivityFilter('all')}
                    className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer ${
                      activityFilter === 'all'
                        ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                        : 'border-blue-200 bg-[#F8FBFF] text-[#1E3A8A] hover:border-[#1D4ED8]'
                    }`}
                  >
                    সকল ({publishedActivities.length})
                  </button>
                  {(Object.keys(ACTIVITY_SECTION_LABELS) as ActivitySection[]).map(
                    (sec) => {
                      const count = publishedActivities.filter(
                        (a) => a.section === sec
                      ).length;
                      if (count === 0) return null;
                      return (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => setActivityFilter(sec)}
                          className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer ${
                            activityFilter === sec
                              ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                              : 'border-blue-200 bg-[#F8FBFF] text-[#1E3A8A] hover:border-[#1D4ED8]'
                          }`}
                        >
                          {ACTIVITY_SECTION_LABELS[sec]} ({count})
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              {filteredActivities.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-600">
                  বর্তমানে এই বিভাগে কোনো প্রকাশিত কার্যক্রম নেই।
                </div>
              ) : (
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredActivities.map((act) => {
                    const uniqueActivityImage = claimUniquePageImage(act.imageUrl);
                    return (
                      <div
                        key={act.id}
                        className="group overflow-hidden rounded-xl border border-blue-200 bg-[#F8FBFF] transition-all hover:border-[#1D4ED8] flex flex-col"
                      >
                        {uniqueActivityImage && (
                          <div className="aspect-[16/10] overflow-hidden bg-white">
                            <ResilientImage
                              src={uniqueActivityImage}
                              alt={act.titleBn || act.titleEn}
                              className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                            />
                          </div>
                        )}
                      <div className="p-4 flex-1 flex flex-col justify-between space-y-2.5">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-[#1D4ED8]">
                            <span>{ACTIVITY_SECTION_LABELS[act.section]}</span>
                            {(act.badgeTextBn || act.badgeTextEn || act.timeSlot || act.activityDate) && (
                              <>
                                <span>·</span>
                                <span className="text-slate-600">
                                  {act.badgeTextBn ||
                                    act.badgeTextEn ||
                                    act.timeSlot ||
                                    act.activityDate}
                                </span>
                              </>
                            )}
                          </div>
                          <h4 className="mt-1 text-base font-bold text-[#0F294D] leading-snug">
                            {act.titleBn || act.titleEn}
                          </h4>
                          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 line-clamp-3">
                            {act.descriptionBn || act.descriptionEn}
                          </p>
                        </div>

                        {act.videoUrl && isSafeHttpUrl(act.videoUrl) && (
                          <div className="pt-2 border-t border-blue-100">
                            <a
                              href={act.videoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:underline"
                            >
                              <PlayCircle className="h-3.5 w-3.5" />
                              <span>ভিডিও দেখুন</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 6. Upcoming Events & News (Horizontal Timeline / Card Row) */}
        <section
          id="events"
          className="scroll-mt-20 border-t border-blue-100 bg-white py-20 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <div className="font-mono text-xs uppercase tracking-[0.16em] text-[#1D4ED8]">
                  Upcoming Events &amp; News
                </div>
                <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-[#0F294D]">
                  Campus Calendar &amp; Official Dispatches
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPortalOpen(true)}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#1E3A8A] hover:text-[#1D4ED8]"
              >
                <BookOpen className="h-4 w-4 text-[#1D4ED8]" />
                All Notice Circulars
              </button>
            </div>

            {timelineItems.length === 0 ? (
              <div className="mt-10 rounded-2xl border border-blue-200 bg-[#F8FBFF] p-8 text-center text-sm text-slate-600">
                বর্তমানে কোনো প্রকাশিত ইভেন্ট বা সংবাদ নেই।
              </div>
            ) : (
              <div className="timeline-scroll mt-10 flex gap-5 overflow-x-auto pb-4 snap-x snap-mandatory">
                {timelineItems.map((item) => (
                  <article
                    key={item.id}
                    className="snap-start shrink-0 w-[85vw] sm:w-[340px] flex flex-col justify-between overflow-hidden rounded-2xl border border-blue-200 bg-[#F8FBFF] shadow-sm transition-all hover:border-[#1D4ED8] hover:bg-white"
                  >
                    <div>
                      {item.imageUrl && (
                        <div className="aspect-[16/9] w-full overflow-hidden bg-blue-50 border-b border-blue-100">
                          <ResilientImage
                            src={item.imageUrl}
                            alt={item.title}
                            className="h-full w-full object-cover object-top"
                          />
                        </div>
                      )}
                      <div className="p-6 pb-3">
                        <div className="flex items-center gap-2 font-mono text-xs text-[#1D4ED8] tabular-nums">
                          <Calendar className="h-3.5 w-3.5 shrink-0" />
                          <span>{item.date}</span>
                          <span>·</span>
                          <span className="truncate text-slate-600">
                            {item.category}
                          </span>
                        </div>
                        <h3 className="mt-3 text-lg font-bold text-[#0F294D] leading-snug">
                          {item.title}
                        </h3>
                        <p className="mt-2.5 text-sm leading-relaxed text-slate-600 line-clamp-3">
                          {item.summary}
                        </p>
                      </div>
                    </div>

                    <div className="mx-6 mb-6 mt-3 flex items-center justify-between border-t border-blue-100 pt-4">
                      <span className="font-mono text-[11px] text-slate-500 truncate max-w-[180px]">
                        {item.venue}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (item.sourceNotice) {
                            onSelectNotice(item.sourceNotice);
                          } else {
                            setActiveTimelineItem(item);
                          }
                        }}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#1D4ED8] hover:text-[#1E40AF] cursor-pointer"
                      >
                        Read More
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 7. Online Admission Form & Instructions */}
        <section
          id="admissions"
          className="scroll-mt-20 border-t border-blue-100 bg-[#EFF6FF] py-20 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 rounded-3xl bg-gradient-to-br from-[#1E3A8A] via-[#1D4ED8] to-[#1E40AF] p-6 sm:p-10 text-white shadow-xl">
              <div className="lg:col-span-4 flex flex-col justify-between space-y-6">
                <div>
                  <div className="font-mono text-xs uppercase tracking-[0.16em] text-[#BFDBFE]">
                    Admissions 2027 Session · ভর্তি চলছে
                  </div>
                  <h2 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-white">
                    Begin Your Journey at Halsa Secondary School
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-blue-100">
                    ষষ্ঠ থেকে নবম শ্রেণিতে (বিজ্ঞান, মানবিক ও ব্যবসায় শিক্ষা) অনলাইন ভর্তি ফরম পূরণ করুন। ফরম জমা দেওয়ার পর আবেদন নম্বর সংরক্ষণ করুন।
                  </p>

                  <div className="mt-6 rounded-2xl border border-white/20 bg-white/10 p-4 space-y-2.5 text-xs text-blue-50">
                    <div className="font-bold uppercase tracking-wider text-[#BFDBFE]">
                      ভর্তির জন্য প্রয়োজনীয় কাগজপত্র:
                    </div>
                    <ul className="space-y-1.5 list-disc list-inside leading-relaxed">
                      <li>শিক্ষার্থীর ২ কপি পাসপোর্ট সাইজের রঙিন ছবি</li>
                      <li>অনলাইন জন্ম নিবন্ধন সনদের ফটোকপি</li>
                      <li>পূর্ববর্তী শ্রেণির বার্ষিক পরীক্ষার নম্বরপত্র / প্রত্যয়নপত্র</li>
                      <li>ছাড়পত্র / টিসি (প্রযোজ্য ক্ষেত্রে)</li>
                      <li>পিতা-মাতার জাতীয় পরিচয়পত্রের ফটোকপি</li>
                    </ul>
                  </div>
                </div>

                <div className="space-y-3 border-t border-white/20 pt-5 text-sm text-blue-100">
                  <div className="flex items-center gap-3">
                    <MapPin className="h-4 w-4 text-[#93C5FD] shrink-0" />
                    <span>{schoolInfo.addressEn}</span>
                  </div>
                  {schoolInfo.phone && (
                    <div className="flex items-center gap-3">
                      <Phone className="h-4 w-4 text-[#93C5FD] shrink-0" />
                      <a
                        href={`tel:${schoolInfo.phone.replace(/[^+\d]/g, '')}`}
                        className="font-mono hover:text-white underline-offset-4 hover:underline"
                      >
                        {schoolInfo.phone}
                      </a>
                    </div>
                  )}
                  {schoolInfo.email && (
                    <div className="flex items-center gap-3">
                      <Mail className="h-4 w-4 text-[#93C5FD] shrink-0" />
                      <a
                        href={`mailto:${schoolInfo.email.trim()}`}
                        className="font-mono break-all hover:text-white underline-offset-4 hover:underline"
                      >
                        {schoolInfo.email}
                      </a>
                    </div>
                  )}
                </div>
              </div>

              <div className="lg:col-span-8">
                <AdmissionFormCard />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer & Contact Info */}
      <footer
        id="contact"
        className="scroll-mt-16 border-t border-blue-900 bg-[#0F294D] text-blue-100"
      >
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-5">
              <div className="flex items-center gap-3">
                <img
                  src={resolvedLogoUrl || DEFAULT_LOGO_URL}
                  alt="Halsa Secondary School Logo"
                  className="h-11 w-11 rounded-full object-cover ring-2 ring-[#93C5FD]/50"
                />
                <div>
                  <div className="text-base font-bold text-white">
                    {schoolInfo.schoolNameEn}
                  </div>
                  <div className="text-xs text-blue-200">
                    {schoolInfo.schoolNameBn} · Est. {schoolInfo.establishedYear}
                  </div>
                </div>
              </div>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-blue-200">
                {schoolInfo.mottoEn}. Dedicated to disciplined learning, scientific discovery, and community service in Kushtia.
              </p>
            </div>

            <div className="md:col-span-3 space-y-2 text-sm">
              <div className="font-mono text-xs uppercase tracking-wider text-[#93C5FD]">
                Explore
              </div>
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection(link.href);
                  }}
                  className="block text-blue-100 hover:text-white"
                >
                  {link.label}
                </a>
              ))}
            </div>

            <div className="md:col-span-4 space-y-2.5 text-sm">
              <div className="font-mono text-xs uppercase tracking-wider text-[#93C5FD]">
                Campus Office
              </div>
              <p className="text-blue-100">{schoolInfo.addressEn}</p>
              <p className="font-mono text-xs text-blue-200">
                {schoolInfo.officeHoursEn}
              </p>
              <p className="font-mono text-xs text-blue-100 flex flex-wrap items-center gap-x-2 gap-y-1">
                {schoolInfo.phone && (
                  <a
                    href={`tel:${schoolInfo.phone.replace(/[^+\d]/g, '')}`}
                    className="hover:text-white hover:underline"
                  >
                    {schoolInfo.phone}
                  </a>
                )}
                {schoolInfo.phone && schoolInfo.email && <span>·</span>}
                {schoolInfo.email && (
                  <a
                    href={`mailto:${schoolInfo.email.trim()}`}
                    className="break-all hover:text-white hover:underline"
                  >
                    {schoolInfo.email}
                  </a>
                )}
              </p>
            </div>
          </div>

          <div className="mt-10 border-t border-white/15 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-xs text-blue-200/80">
            <span>
              © {new Date().getFullYear()} {schoolInfo.schoolNameEn}. All rights reserved.
            </span>
            <span>EIIN {schoolInfo.eiin} · Established 1970</span>
          </div>

          <div className="mt-6 border-t border-white/15 pt-6 text-center">
            <p className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-white">
              This Website made by Safiul Islam
            </p>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <VirtualTourModal
        open={tourOpen}
        onClose={() => setTourOpen(false)}
        onApplyNow={() => scrollToSection('admissions')}
      />

      <StudentPortalModal
        open={portalOpen}
        onClose={() => setPortalOpen(false)}
        onOpenAdmin={onOpenAdmin}
        onSelectNotice={(notice) => {
          setPortalOpen(false);
          onSelectNotice(notice);
        }}
      />

      {activeTimelineItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F294D]/65 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveTimelineItem(null)}
        >
          <div
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-blue-200 bg-white text-[#0F294D] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {activeTimelineItem.imageUrl && (
              <div className="aspect-[16/9] bg-[#EFF6FF]">
                <ResilientImage
                  src={activeTimelineItem.imageUrl}
                  alt={activeTimelineItem.title}
                  className="h-full w-full object-cover object-top"
                />
              </div>
            )}
            <div className="p-6">
              <div className="flex items-center justify-between gap-4">
                <div className="font-mono text-xs text-[#1D4ED8]">
                  {activeTimelineItem.date} · {activeTimelineItem.category}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTimelineItem(null)}
                  className="rounded-lg p-1.5 text-[#1E3A8A] hover:bg-blue-100 hover:text-[#0F294D]"
                  aria-label="Close event details"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <h3 className="mt-2 text-2xl font-bold text-[#0F294D]">
                {activeTimelineItem.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 whitespace-pre-line">
                {activeTimelineItem.summary}
              </p>
              {activeTimelineItem.videoUrl &&
                (getEmbedVideoUrl(activeTimelineItem.videoUrl) ? (
                  <div className="mt-4 aspect-video overflow-hidden rounded-xl border border-blue-200 bg-black">
                    <iframe
                      src={getEmbedVideoUrl(activeTimelineItem.videoUrl) || undefined}
                      title={activeTimelineItem.title}
                      className="h-full w-full"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  isSafeHttpUrl(activeTimelineItem.videoUrl) && (
                    <a
                      href={activeTimelineItem.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
                    >
                      <PlayCircle className="h-4 w-4" />
                      <span>ভিডিও দেখুন</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )
                ))}
              <div className="mt-5 border-t border-blue-100 pt-4 font-mono text-xs text-slate-500">
                Location: {activeTimelineItem.venue}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeGalleryItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F294D]/75 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveGalleryItem(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-blue-200 bg-white text-[#0F294D] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-blue-100 bg-[#EFF6FF] px-5 py-3.5">
              <div className="font-mono text-xs text-[#1D4ED8]">
                {activeGalleryItem.category} · {activeGalleryItem.eventDate}
              </div>
              <button
                type="button"
                onClick={() => setActiveGalleryItem(null)}
                className="rounded-lg p-1.5 text-[#1E3A8A] hover:bg-blue-100 hover:text-[#0F294D] cursor-pointer"
                aria-label="Close photo"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="bg-[#0F294D]/5 max-h-[60vh] overflow-hidden flex items-center justify-center">
              <ResilientImage
                src={activeGalleryItem.imageUrl}
                alt={activeGalleryItem.titleBn || activeGalleryItem.titleEn}
                className="max-h-[60vh] w-full object-contain"
              />
            </div>
            <div className="p-6 space-y-3">
              <h3 className="text-xl font-bold text-[#0F294D]">
                {activeGalleryItem.titleBn || activeGalleryItem.titleEn}
              </h3>
              {activeGalleryItem.titleBn &&
                activeGalleryItem.titleEn &&
                activeGalleryItem.titleBn !== activeGalleryItem.titleEn && (
                  <p className="text-xs font-medium text-slate-500">
                    {activeGalleryItem.titleEn}
                  </p>
                )}
              {(activeGalleryItem.descriptionBn || activeGalleryItem.descriptionEn) && (
                <p className="text-sm leading-relaxed text-slate-700">
                  {activeGalleryItem.descriptionBn || activeGalleryItem.descriptionEn}
                </p>
              )}
              {activeGalleryItem.videoUrl &&
                (getEmbedVideoUrl(activeGalleryItem.videoUrl) ? (
                  <div className="pt-2 aspect-video overflow-hidden rounded-xl border border-blue-200 bg-black">
                    <iframe
                      src={getEmbedVideoUrl(activeGalleryItem.videoUrl) || undefined}
                      title={activeGalleryItem.titleEn}
                      className="h-full w-full"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  isSafeHttpUrl(activeGalleryItem.videoUrl) && (
                    <a
                      href={activeGalleryItem.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
                    >
                      <PlayCircle className="h-4 w-4" />
                      <span>ভিডিও দেখুন</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )
                ))}
            </div>
          </div>
        </div>
      )}

      <WelcomeLogo3DOverlay
        logoUrl={resolvedLogoUrl || DEFAULT_LOGO_URL}
        schoolNameBn={schoolInfo.schoolNameBn}
        schoolNameEn={schoolInfo.schoolNameEn}
        establishedYear={schoolInfo.establishedYear}
      />
      <FloatingQuranHadithBanner
        suppressed={
          tourOpen ||
          portalOpen ||
          Boolean(activeTimelineItem) ||
          Boolean(activeGalleryItem)
        }
      />
      <FallingStationeryEffect
        suppressed={
          tourOpen ||
          portalOpen ||
          Boolean(activeTimelineItem) ||
          Boolean(activeGalleryItem)
        }
      />
    </div>
  );
};
