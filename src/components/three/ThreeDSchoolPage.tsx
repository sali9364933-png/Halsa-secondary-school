import React, { useState } from 'react';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  Compass,
  Cpu,
  FileText,
  GraduationCap,
  Mail,
  MapPin,
  Menu,
  Palette,
  Phone,
  Pin,
  ShieldCheck,
  Trophy,
  X,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { SCHOOL_PHOTOS } from '../../data/defaultSchoolData';
import { useResolvedMediaUrl } from '../../lib/firebase';
import { EventRecord, NoticeRecord } from '../../types/school';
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

interface TimelineNewsItem {
  id: string;
  date: string;
  category: string;
  title: string;
  summary: string;
  venue: string;
  imageUrl?: string;
  sourceEvent?: EventRecord;
  sourceNotice?: NoticeRecord;
}

export const ThreeDSchoolPage: React.FC<ThreeDSchoolPageProps> = ({
  onOpenAdmin,
  onSelectNotice,
}) => {
  const { schoolInfo, events, notices } = useSchool();
  const resolvedLogoUrl = useResolvedMediaUrl(schoolInfo.logoUrl);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [emblemFocus, setEmblemFocus] = useState<EmblemFocus>('overview');
  const [tourOpen, setTourOpen] = useState(false);
  const [portalOpen, setPortalOpen] = useState(false);
  const [activeTimelineItem, setActiveTimelineItem] =
    useState<TimelineNewsItem | null>(null);

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const target = document.getElementById(id.replace('#', ''));
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const publishedNotices = notices.filter((n) => n.isPublished).slice(0, 6);

  // Combine published events and notices into a clean horizontal timeline row
  const timelineItems: TimelineNewsItem[] = [
    ...events
      .filter((e) => e.isPublished)
      .slice(0, 3)
      .map((evt) => ({
        id: `evt-${evt.id}`,
        date: evt.eventDate,
        category: evt.category,
        title: evt.titleEn,
        summary: evt.descriptionEn,
        venue: evt.venueEn || 'School Campus',
        imageUrl: evt.imageUrl,
        sourceEvent: evt,
      })),
    ...notices
      .filter((n) => n.isPublished)
      .slice(0, 2)
      .map((ntc) => ({
        id: `ntc-${ntc.id}`,
        date: ntc.publishedDate,
        category: ntc.category,
        title: ntc.titleEn,
        summary: ntc.summaryEn || ntc.contentEn || '',
        venue: 'Academic Notice Board',
        imageUrl:
          ntc.attachmentType === 'image' ? ntc.attachmentUrl : undefined,
        sourceNotice: ntc,
      })),
  ].slice(0, 5);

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
              src={resolvedLogoUrl || schoolInfo.logoUrl}
              alt={`${schoolInfo.schoolNameEn} Logo`}
              className="h-10 w-10 rounded-full object-cover ring-2 ring-[#1D4ED8]/35 transition-transform duration-300 group-hover:scale-105"
            />
            <div className="leading-tight">
              <div className="text-sm sm:text-base font-bold tracking-tight text-[#0F294D]">
                HALSA SECONDARY SCHOOL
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
          className="border-b border-blue-200/75 bg-[#EFF6FF] py-8 sm:py-10"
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
                  onClick={() => setPortalOpen(true)}
                  className="inline-flex items-center gap-2 rounded-lg border border-blue-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#1E3A8A] transition-colors hover:border-[#1D4ED8] hover:bg-blue-50"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[#1D4ED8]" />
                  <span>সকল নোটিশ দেখুন ({notices.filter((n) => n.isPublished).length})</span>
                </button>
              </div>
            </div>

            {publishedNotices.length === 0 ? (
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
          className="relative overflow-hidden bg-gradient-to-b from-white via-[#F0F7FF] to-[#DBEAFE]/65 min-h-[calc(100vh-4rem)] flex items-center"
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

              {/* Clean inline emblem inspection controls */}
              <div className="mt-10 border-t border-blue-200/80 pt-5">
                <div className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
                  Interactive 3D Emblem Focus
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'overview', label: 'Full Crest' },
                      { id: 'globe', label: 'Global Vision' },
                      { id: 'cap', label: 'Graduation' },
                      { id: 'book', label: 'Scholarship' },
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
                <AcademicEmblemCanvas focusTarget={emblemFocus} />
              </div>
              <p className="mt-2 text-center font-mono text-[11px] text-slate-500">
                Move cursor to tilt · Scroll to explore campus sections
              </p>
            </div>
          </div>
        </section>

        {/* 3. Exam Routines & Results Section */}
        <ExamsAndResultsSection />

        {/* 4. About & Heritage Section */}
        <section
          id="about"
          className="border-t border-blue-100 bg-[#EFF6FF] py-20 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6">
                <div className="font-mono text-xs uppercase tracking-[0.16em] text-[#1D4ED8]">
                  Academic Prestige · Since 1970
                </div>
                <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-[#0F294D]">
                  Rooted in Tradition, Built for the Future
                </h2>
                <p className="mt-5 text-base leading-relaxed text-slate-700">
                  {schoolInfo.aboutEn}
                </p>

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
                      {schoolInfo.headteacherNameBn} · {schoolInfo.headteacherTitleEn}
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

              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="overflow-hidden rounded-2xl border border-blue-200 bg-white shadow-sm">
                  <div className="aspect-[4/3]">
                    <ResilientImage
                      src={SCHOOL_PHOTOS.mainGate}
                      alt="Halsa Secondary School Historic Main Gate"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="p-4">
                    <div className="font-mono text-[11px] text-[#1D4ED8]">
                      Est. 1970 · Entrance
                    </div>
                    <div className="mt-1 text-sm font-semibold text-[#0F294D]">
                      Historic Main Gate
                    </div>
                  </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-blue-200 bg-white shadow-sm sm:translate-y-6">
                  <div className="aspect-[4/3]">
                    <ResilientImage
                      src={SCHOOL_PHOTOS.academicBuilding}
                      alt="Two-Story Academic Wing"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="p-4">
                    <div className="font-mono text-[11px] text-[#1D4ED8]">
                      Grades VI–X · Campus Wing
                    </div>
                    <div className="mt-1 text-sm font-semibold text-[#0F294D]">
                      Academic Building
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Academics & Programs (CSS 3D Perspective Tilt Cards) */}
        <section
          id="academics"
          className="border-t border-blue-100 bg-white py-20 sm:py-24"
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
          className="relative border-t border-blue-100 bg-[#EFF6FF] py-20 sm:py-24 overflow-hidden"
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
                className="self-start inline-flex items-center gap-2 text-sm font-semibold text-[#1D4ED8] hover:text-[#1E40AF]"
              >
                Explore Campus Archive in Portal
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            {/* Animated Stat Cards */}
            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
              <AnimatedStatCard
                target={98}
                suffix="%"
                label="Graduation Rate"
                sublabel="Consistent SSC board examination distinction across Science, Humanities, and Business Studies."
              />
              <AnimatedStatCard
                target={25}
                suffix="+"
                label="AP & Honors Courses"
                sublabel="Accelerated STEM electives, literature seminars, and ICT workshops tailored for ambitious scholars."
              />
              <AnimatedStatCard
                target={40}
                suffix="+"
                label="Clubs & Societies"
                sublabel="Scouting brigades, debate unions, science societies, and inter-house athletic teams."
              />
            </div>

            {/* Meritorious Scholars Spotlight */}
            <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 items-center gap-6 overflow-hidden rounded-2xl border border-blue-200 bg-white p-5 sm:p-6 shadow-sm">
              <div className="lg:col-span-5 overflow-hidden rounded-xl border border-blue-100 bg-[#F8FBFF]">
                <div className="aspect-[16/10]">
                  <ResilientImage
                    src={SCHOOL_PHOTOS.meritoriousStudents}
                    alt="Meritorious Students Honors — Halsa Secondary School"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
              </div>
              <div className="lg:col-span-7 space-y-3">
                <div className="font-mono text-xs uppercase tracking-[0.16em] text-[#1D4ED8]">
                  Academic Distinction · মেধাবী শিক্ষার্থী সংবর্ধনা
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold text-[#0F294D] leading-snug">
                  Honoring Our Meritorious Scholars
                </h3>
                <p className="text-sm sm:text-base leading-relaxed text-slate-600">
                  Every year Halsa Secondary School celebrates top board examinees and outstanding scholars on stage alongside our Headteacher, faculty, and community elders—inspiring excellence across Science, Humanities, and Business Studies.
                </p>
                <div className="pt-1 font-mono text-xs text-[#1E3A8A]">
                  SSC Board Merit · Scholarship Felicitation · Kushtia District
                </div>
              </div>
            </div>

            {/* Campus Photography Grid */}
            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  img: SCHOOL_PHOTOS.morningAssembly,
                  tag: 'Daily Assembly · 09:30 AM',
                  title: 'Morning Assembly & National Oath',
                },
                {
                  img: SCHOOL_PHOTOS.discussionAssembly,
                  tag: '7 November · Discussion Seminar',
                  title: 'National Solidarity & Civic Assembly',
                },
                {
                  img: SCHOOL_PHOTOS.cricketTeam,
                  tag: 'Athletics · School Squad',
                  title: 'School Cricket Team & Faculty Portrait',
                },
                {
                  img: SCHOOL_PHOTOS.cricketMatch,
                  tag: 'Campus Playground · Sports',
                  title: 'Friendly Cricket Match by Shaheed Minar',
                },
                {
                  img: SCHOOL_PHOTOS.facultyExcursion,
                  tag: 'Faculty · Fellowship',
                  title: 'Teachers Annual Excursion & Fellowship',
                },
                {
                  img: SCHOOL_PHOTOS.feb21Tribute,
                  tag: '21 February · Civic Tribute',
                  title: 'International Mother Language Day Procession',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="group overflow-hidden rounded-2xl border border-blue-200 bg-white shadow-sm transition-all hover:border-[#1D4ED8]"
                >
                  <div className="aspect-[16/10] overflow-hidden">
                    <ResilientImage
                      src={item.img}
                      alt={item.title}
                      className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-4">
                    <div className="font-mono text-xs text-[#1D4ED8]">
                      {item.tag}
                    </div>
                    <h3 className="mt-1 text-base font-semibold text-[#0F294D]">
                      {item.title}
                    </h3>
                  </div>
                </div>
              ))}
            </div>

            {/* Teachers' Excursion & Fellowship Gallery (শিক্ষকদের ভ্রমন) */}
            <div className="mt-14 rounded-2xl border border-blue-200 bg-white p-6 sm:p-8 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <div className="font-mono text-xs uppercase tracking-[0.16em] text-[#1D4ED8]">
                    Faculty Retreat · শিক্ষকদের ভ্রমণ
                  </div>
                  <h3 className="mt-2 text-2xl sm:text-3xl font-bold text-[#0F294D]">
                    Teachers&apos; Educational &amp; Cultural Tour
                  </h3>
                  <p className="mt-2 max-w-2xl text-sm text-slate-600">
                    শ্রদ্ধেয় শিক্ষকদের একসঙ্গে ভ্রমণ, আনন্দ ভাগাভাগি ও স্মৃতির পাতায় ধরে রাখা সুন্দর মুহূর্ত—সিলেটের চা বাগান, হযরত শাহপরাণ (রঃ) মাজার শরীফ এবং পাহাড়ি নদী প্রাঙ্গণ।
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {[
                  {
                    img: SCHOOL_PHOTOS.teachersTourTeaGardenGroup,
                    tag: 'Tea Estate · দলবদ্ধ ছবি',
                    title: 'Faculty in Sylhet Tea Gardens',
                  },
                  {
                    img: SCHOOL_PHOTOS.teachersTourMazar,
                    tag: 'Heritage · মাজার শরীফ',
                    title: 'Hazrat Shah Paran (R.) Visit',
                  },
                  {
                    img: SCHOOL_PHOTOS.teachersTourTeaHill,
                    tag: 'Hilltop View · চা বাগান',
                    title: 'Green Valley Overlook',
                  },
                  {
                    img: SCHOOL_PHOTOS.teachersTourRiver,
                    tag: 'River Excursion · ভ্রমণ',
                    title: 'Crystal River Stop',
                  },
                ].map((tour) => (
                  <div
                    key={tour.title}
                    className="group overflow-hidden rounded-xl border border-blue-200 bg-[#F8FBFF] transition-all hover:border-[#1D4ED8]"
                  >
                    <div className="aspect-[4/3] overflow-hidden">
                      <ResilientImage
                        src={tour.img}
                        alt={tour.title}
                        className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-4">
                      <div className="font-mono text-[11px] text-[#1D4ED8]">
                        {tour.tag}
                      </div>
                      <div className="mt-1 text-sm font-semibold text-[#0F294D]">
                        {tour.title}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 6. Upcoming Events & News (Horizontal Timeline / Card Row) */}
        <section
          id="events"
          className="border-t border-blue-100 bg-white py-20 sm:py-24"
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

            <div className="timeline-scroll mt-10 flex gap-5 overflow-x-auto pb-4 snap-x snap-mandatory">
              {timelineItems.map((item) => (
                <article
                  key={item.id}
                  className="snap-start shrink-0 w-[85vw] sm:w-[340px] flex flex-col justify-between rounded-2xl border border-blue-200 bg-[#F8FBFF] p-6 shadow-sm transition-all hover:border-[#1D4ED8] hover:bg-white"
                >
                  <div>
                    <div className="flex items-center gap-2 font-mono text-xs text-[#1D4ED8] tabular-nums">
                      <Calendar className="h-3.5 w-3.5" />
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

                  <div className="mt-6 flex items-center justify-between border-t border-blue-100 pt-4">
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
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#1D4ED8] hover:text-[#1E40AF]"
                    >
                      Read More
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 7. Online Admission Form & Instructions */}
        <section
          id="admissions"
          className="border-t border-blue-100 bg-[#EFF6FF] py-20 sm:py-24"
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
        className="border-t border-blue-900 bg-[#0F294D] text-blue-100"
      >
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-5">
              <div className="flex items-center gap-3">
                <img
                  src={resolvedLogoUrl || schoolInfo.logoUrl}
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
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-200 hover:text-white"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Administrator Console
                </button>
              </div>
            </div>
          </div>

          <div className="mt-10 border-t border-white/15 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-xs text-blue-200/80">
            <span>
              © {new Date().getFullYear()} {schoolInfo.schoolNameEn}. All rights reserved.
            </span>
            <span>EIIN {schoolInfo.eiin} · Established 1970</span>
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
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-blue-200 bg-white text-[#0F294D] shadow-2xl"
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
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {activeTimelineItem.summary}
              </p>
              <div className="mt-5 border-t border-blue-100 pt-4 font-mono text-xs text-slate-500">
                Location: {activeTimelineItem.venue}
              </div>
            </div>
          </div>
        </div>
      )}
      <WelcomeLogo3DOverlay
        logoUrl={resolvedLogoUrl}
        schoolNameBn={schoolInfo.schoolNameBn}
        schoolNameEn={schoolInfo.schoolNameEn}
        establishedYear={schoolInfo.establishedYear}
      />
      <FloatingQuranHadithBanner
        suppressed={tourOpen || portalOpen || Boolean(activeTimelineItem)}
      />
      <FallingStationeryEffect
        suppressed={tourOpen || portalOpen || Boolean(activeTimelineItem)}
      />
    </div>
  );
};
