import React, { useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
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
import { db, useResolvedMediaUrl } from '../../lib/firebase';
import { EventRecord, NoticeRecord } from '../../types/school';
import { ResilientImage } from '../ResilientImage';
import { AcademicEmblemCanvas, EmblemFocus } from './AcademicEmblemCanvas';
import { AnimatedStatCard } from './AnimatedStatCard';
import { ExamsAndResultsSection } from './ExamsAndResultsSection';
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

  // Admissions Form State
  const [studentName, setStudentName] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [gradeLevel, setGradeLevel] = useState('Grade IX — Science');
  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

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

  const handleAdmissionsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitStatus(null);

    const trimmedName = studentName.trim();
    const trimmedEmail = parentEmail.trim();

    if (trimmedName.length < 2) {
      setSubmitStatus({
        type: 'error',
        text: 'Please enter the prospective student name (at least 2 characters).',
      });
      return;
    }

    if (trimmedEmail.length < 5 || !trimmedEmail.includes('@')) {
      setSubmitStatus({
        type: 'error',
        text: 'Please enter a valid parent or guardian email address.',
      });
      return;
    }

    setSubmitting(true);
    try {
      await addDoc(collection(db, 'contactMessages'), {
        senderName: trimmedName,
        senderEmail: trimmedEmail,
        subject: `Admissions Inquiry — ${gradeLevel}`,
        message: `Admission inquiry submitted for student ${trimmedName} applying for ${gradeLevel}. Parent contact email: ${trimmedEmail}.`,
        status: 'unread',
        createdAt: serverTimestamp(),
      });
      setStudentName('');
      setParentEmail('');
      setSubmitStatus({
        type: 'success',
        text: 'Inquiry received. Our Admissions Office will contact you within two school days.',
      });
    } catch {
      setSubmitStatus({
        type: 'error',
        text: 'Unable to submit inquiry right now. Please try again or call our office.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F172A] text-[#F8FAFC] flex flex-col">
      {/* 1. Sticky Navigation Bar (3-Zone Contract) */}
      <header className="sticky top-0 z-40 border-b border-slate-700/50 bg-[#0F172A]/90 backdrop-blur-md">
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
              className="h-10 w-10 rounded-full object-cover ring-1 ring-[#F59E0B]/60 transition-transform duration-300 group-hover:scale-105"
            />
            <div className="leading-tight">
              <div className="text-sm sm:text-base font-bold tracking-tight text-[#F8FAFC]">
                HALSA SECONDARY SCHOOL
              </div>
              <div className="font-mono text-[11px] tracking-wider text-slate-400">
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
                className="text-sm font-medium text-slate-300 transition-colors hover:text-[#F59E0B]"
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
              className="hidden sm:inline-flex items-center gap-2 rounded-lg bg-[#F59E0B] px-4 py-2 text-xs font-bold tracking-wide text-[#0F172A] shadow-lg shadow-[#F59E0B]/15 transition-all hover:bg-[#FBBF24] hover:-translate-y-0.5"
            >
              <GraduationCap className="h-4 w-4" />
              Student Portal
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex md:hidden items-center justify-center rounded-lg border border-slate-700 p-2 text-slate-200 hover:border-[#F59E0B]"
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
          <div className="md:hidden border-t border-slate-800 bg-[#0F172A] px-4 py-4 space-y-2">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(link.href);
                }}
                className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 hover:text-[#F59E0B]"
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
              className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#F59E0B] px-4 py-2.5 text-sm font-bold text-[#0F172A]"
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
          className="border-b border-slate-800/90 bg-[#0B1222] py-8 sm:py-10"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-[#F59E0B]">
                  <Bell className="h-3.5 w-3.5" />
                  <span>অফিশিয়াল নোটিশ বোর্ড · Official Notice Board</span>
                </div>
                <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC]">
                  সর্বশেষ বিজ্ঞপ্তি ও জরুরি নোটিশ
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => scrollToSection('exams-results')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#F59E0B] px-3.5 py-2 text-xs font-bold text-[#0F172A] transition-colors hover:bg-[#FBBF24]"
                >
                  <GraduationCap className="h-3.5 w-3.5" />
                  <span>পরীক্ষার রুটিন ও রেজাল্ট</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPortalOpen(true)}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#F59E0B]/40 bg-[#1E293B] px-3.5 py-2 text-xs font-semibold text-[#F59E0B] transition-colors hover:border-[#F59E0B] hover:bg-[#334155]"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>সকল নোটিশ দেখুন ({notices.filter((n) => n.isPublished).length})</span>
                </button>
              </div>
            </div>

            {publishedNotices.length === 0 ? (
              <div className="mt-6 rounded-xl border border-slate-800 bg-[#0F172A] p-6 text-center text-sm text-slate-400">
                বর্তমানে কোনো প্রকাশিত নোটিশ নেই।
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {publishedNotices.map((notice) => (
                  <button
                    key={notice.id}
                    type="button"
                    onClick={() => onSelectNotice(notice)}
                    className="group text-left flex flex-col justify-between rounded-xl border border-slate-700/70 bg-[#1E293B]/65 p-5 transition-all hover:border-[#F59E0B]/70 hover:bg-[#1E293B]"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-400 tabular-nums">
                        {notice.isPinned && (
                          <span className="inline-flex items-center gap-1 rounded bg-[#F59E0B]/20 px-2 py-0.5 font-semibold text-[#FBBF24]">
                            <Pin className="h-3 w-3" />
                            পিনকৃত
                          </span>
                        )}
                        <span className="text-[#F59E0B]">{notice.category}</span>
                        <span>·</span>
                        <span>{notice.publishedDate}</span>
                      </div>

                      <h3 className="mt-2.5 text-base font-bold text-[#F8FAFC] leading-snug group-hover:text-[#FBBF24] transition-colors line-clamp-2">
                        {notice.titleBn || notice.titleEn}
                      </h3>
                      {notice.titleBn && notice.titleEn && notice.titleBn !== notice.titleEn && (
                        <p className="mt-1 text-xs font-medium text-slate-400 line-clamp-1">
                          {notice.titleEn}
                        </p>
                      )}
                      {(notice.summaryBn || notice.summaryEn) && (
                        <p className="mt-2 text-xs leading-relaxed text-slate-300 line-clamp-2">
                          {notice.summaryBn || notice.summaryEn}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-700/50 pt-3 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-400">
                        {notice.attachmentType !== 'none' && notice.attachmentUrl ? (
                          <>
                            <FileText className="h-3.5 w-3.5 text-[#F59E0B]" />
                            <span>{notice.attachmentType.toUpperCase()} সংযুক্ত</span>
                          </>
                        ) : (
                          <span>অফিশিয়াল বিজ্ঞপ্তি</span>
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#F59E0B] group-hover:translate-x-0.5 transition-transform">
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
          className="relative overflow-hidden bg-gradient-to-b from-[#0F172A] via-[#111C35] to-[#0F172A] min-h-[calc(100vh-4rem)] flex items-center"
        >
          {/* Ambient radial gradient behind 3D stage (no backdrop-blur over WebGL) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-[-8%] top-1/2 -translate-y-1/2 h-[540px] w-[540px] rounded-full bg-[radial-gradient(circle,rgba(245,158,11,0.14)_0%,rgba(51,65,85,0.12)_45%,transparent_72%)]"
          />

          <div className="mx-auto grid w-full max-w-7xl grid-cols-1 lg:grid-cols-12 items-center gap-8 px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
            {/* Left Copy & CTAs */}
            <div className="lg:col-span-6 relative z-10">
              <div className="font-mono text-xs uppercase tracking-[0.18em] text-[#F59E0B]">
                Halsa Secondary School · Est. {schoolInfo.establishedYear} · হালসা মাধ্যমিক বিদ্যালয়
              </div>

              <h1 className="mt-4 text-3xl sm:text-5xl lg:text-[3.25rem] font-extrabold tracking-tight text-[#F8FAFC] leading-[1.12]">
                শ্রদ্ধা, ঐক্য ও ভালোবাসার এক অনন্য বিদ্যাপীঠ
              </h1>

              <div className="mt-5 max-w-xl space-y-3 rounded-2xl border border-slate-700/70 border-l-4 border-l-[#F59E0B] bg-[#1E293B]/65 p-4 sm:p-5 text-sm sm:text-[15px] leading-relaxed text-slate-200">
                <p>
                  আমাদের শ্রদ্ধেয় শিক্ষকদের মধ্যে কখনো কখনো মতের অমিল কিংবা ছোটখাটো মনোমালিন্য দেখা দিলেও তাঁদের পারস্পরিক শ্রদ্ধা, ভালোবাসা ও সৌহার্দ্য সত্যিই প্রশংসনীয়। তাঁরা একসঙ্গে কাজ করেন, একসঙ্গে ভ্রমণ করেন, আনন্দ ভাগাভাগি করেন এবং সুন্দর মুহূর্তগুলো স্মৃতির পাতায় ধরে রাখেন।
                </p>
                <p>
                  শিক্ষকদের এই বন্ধন আমাদের জন্য এক অনন্য শিক্ষা। কারণ প্রকৃত সুন্দর সম্পর্ক মানে কখনো মতের অমিল হবে না, তা নয়; বরং সবকিছুর ঊর্ধ্বে উঠে একে অপরকে সম্মান করা, পাশে থাকা এবং একসঙ্গে এগিয়ে চলাই হলো প্রকৃত সৌন্দর্য।
                </p>
                <p className="font-medium text-[#FDE68A]">
                  আপনাদের এই ঐক্য, আন্তরিকতা ও সুন্দর সম্পর্ক সবসময় অটুট থাকুক। আপনাদের কাছ থেকেই আমরা শুধু পাঠ্যবইয়ের শিক্ষা নয়, জীবনের সুন্দর সম্পর্ক গড়ে তোলার শিক্ষাও পাই। ❤️
                </p>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => scrollToSection('admissions')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#F59E0B] px-6 py-3.5 text-sm font-bold text-[#0F172A] shadow-lg shadow-[#F59E0B]/20 transition-all hover:bg-[#FBBF24] hover:-translate-y-0.5"
                >
                  Apply Now
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setTourOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-500/50 bg-[#334155]/75 px-6 py-3.5 text-sm font-semibold text-[#F8FAFC] transition-all hover:border-[#F59E0B] hover:bg-[#334155]"
                >
                  <Compass className="h-4 w-4 text-[#F59E0B]" />
                  Virtual Tour
                </button>
              </div>

              {/* Clean inline emblem inspection controls (opaque surface, zero backdrop-blur over WebGL) */}
              <div className="mt-10 border-t border-slate-700/60 pt-5">
                <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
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
                          ? 'border-[#F59E0B] bg-[#F59E0B]/20 text-[#F8FAFC]'
                          : 'border-slate-700 bg-[#1E293B] text-slate-300 hover:border-slate-500'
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
              <p className="mt-2 text-center font-mono text-[11px] text-slate-400">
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
          className="border-t border-slate-800/80 bg-[#0F172A] py-20 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6">
                <div className="font-mono text-xs uppercase tracking-[0.16em] text-[#F59E0B]">
                  Academic Prestige · Since 1970
                </div>
                <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC]">
                  Rooted in Tradition, Built for the Future
                </h2>
                <p className="mt-5 text-base leading-relaxed text-slate-300">
                  {schoolInfo.aboutEn}
                </p>

                <div className="mt-6 flex items-center gap-4 rounded-2xl border border-slate-700/60 bg-[#334155]/35 p-4">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-[#F59E0B]/50 bg-slate-900">
                    <ResilientImage
                      src={schoolInfo.headteacherPhotoUrl}
                      alt={schoolInfo.headteacherNameEn}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="font-mono text-[11px] uppercase tracking-wider text-[#F59E0B]">
                      Current Headteacher · বর্তমান প্রধান শিক্ষক
                    </div>
                    <div className="mt-0.5 text-base font-bold text-[#F8FAFC]">
                      {schoolInfo.headteacherNameEn}
                    </div>
                    <div className="text-xs text-slate-300">
                      {schoolInfo.headteacherNameBn} · {schoolInfo.headteacherTitleEn}
                    </div>
                  </div>
                </div>

                <div className="mt-7 flex flex-wrap items-center gap-6 border-t border-slate-800 pt-6 font-mono text-xs text-slate-300">
                  <span>EIIN {schoolInfo.eiin}</span>
                  <span>·</span>
                  <span>{schoolInfo.statsStudents} Active Scholars</span>
                  <span>·</span>
                  <span>{schoolInfo.statsTeachers} Dedicated Faculty</span>
                </div>
              </div>

              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="overflow-hidden rounded-2xl border border-slate-700/60 bg-[#334155]/30">
                  <div className="aspect-[4/3]">
                    <ResilientImage
                      src={SCHOOL_PHOTOS.mainGate}
                      alt="Halsa Secondary School Historic Main Gate"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="p-4">
                    <div className="font-mono text-[11px] text-[#F59E0B]">
                      Est. 1970 · Entrance
                    </div>
                    <div className="mt-1 text-sm font-semibold text-[#F8FAFC]">
                      Historic Main Gate
                    </div>
                  </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-700/60 bg-[#334155]/30 sm:translate-y-6">
                  <div className="aspect-[4/3]">
                    <ResilientImage
                      src={SCHOOL_PHOTOS.academicBuilding}
                      alt="Two-Story Academic Wing"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="p-4">
                    <div className="font-mono text-[11px] text-[#F59E0B]">
                      Grades VI–X · Campus Wing
                    </div>
                    <div className="mt-1 text-sm font-semibold text-[#F8FAFC]">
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
          className="border-t border-slate-800/80 bg-[#0B1222] py-20 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <div className="font-mono text-xs uppercase tracking-[0.16em] text-[#F59E0B]">
                Academics &amp; Programs
              </div>
              <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC]">
                Three Pillars of Holistic Secondary Education
              </h2>
              <p className="mt-3 text-base text-slate-300">
                Hover each pathway to inspect our interdisciplinary curriculum across science, humanities, and leadership.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
              {ACADEMIC_PROGRAMS.map((program) => {
                const Icon = program.icon;
                return (
                  <TiltCard3D key={program.id}>
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#F59E0B]/30 bg-[#0F172A]/80 text-[#F59E0B]">
                      <Icon className="h-6 w-6" />
                    </div>
                    <div className="mt-6 font-mono text-xs uppercase tracking-wider text-[#F59E0B]">
                      {program.tag}
                    </div>
                    <h3 className="mt-2 text-2xl font-bold text-[#F8FAFC]">
                      {program.title}
                    </h3>
                    <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-300">
                      {program.description}
                    </p>
                    <div className="mt-6 border-t border-slate-500/25 pt-4 font-mono text-xs text-slate-300">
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
          className="relative border-t border-slate-800/80 bg-[#0F172A] py-20 sm:py-24 overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(245,158,11,0.09),transparent_55%)]"
          />

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <div className="font-mono text-xs uppercase tracking-[0.16em] text-[#F59E0B]">
                  Campus Life &amp; Impact
                </div>
                <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC]">
                  Measured by Student Achievement
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPortalOpen(true)}
                className="self-start inline-flex items-center gap-2 text-sm font-semibold text-[#F59E0B] hover:text-[#FBBF24]"
              >
                Explore Campus Archive in Portal
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            {/* Animated Frosted Glass Stat Cards */}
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
            <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 items-center gap-6 overflow-hidden rounded-2xl border border-[#F59E0B]/30 bg-[#334155]/35 p-5 sm:p-6">
              <div className="lg:col-span-5 overflow-hidden rounded-xl border border-slate-600/40 bg-slate-900">
                <div className="aspect-[16/10]">
                  <ResilientImage
                    src={SCHOOL_PHOTOS.meritoriousStudents}
                    alt="Meritorious Students Honors — Halsa Secondary School"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
              </div>
              <div className="lg:col-span-7 space-y-3">
                <div className="font-mono text-xs uppercase tracking-[0.16em] text-[#F59E0B]">
                  Academic Distinction · মেধাবী শিক্ষার্থী সংবর্ধনা
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] leading-snug">
                  Honoring Our Meritorious Scholars
                </h3>
                <p className="text-sm sm:text-base leading-relaxed text-slate-300">
                  Every year Halsa Secondary School celebrates top board examinees and outstanding scholars on stage alongside our Headteacher, faculty, and community elders—inspiring excellence across Science, Humanities, and Business Studies.
                </p>
                <div className="pt-1 font-mono text-xs text-slate-400">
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
                  className="group overflow-hidden rounded-2xl border border-slate-700/60 bg-[#334155]/30 transition-all hover:border-[#F59E0B]/50"
                >
                  <div className="aspect-[16/10] overflow-hidden">
                    <ResilientImage
                      src={item.img}
                      alt={item.title}
                      className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-4">
                    <div className="font-mono text-xs text-[#F59E0B]">
                      {item.tag}
                    </div>
                    <h3 className="mt-1 text-base font-semibold text-[#F8FAFC]">
                      {item.title}
                    </h3>
                  </div>
                </div>
              ))}
            </div>

            {/* Teachers' Excursion & Fellowship Gallery (শিক্ষকদের ভ্রমন) */}
            <div className="mt-14 rounded-2xl border border-slate-700/70 bg-[#1E293B]/60 p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <div className="font-mono text-xs uppercase tracking-[0.16em] text-[#F59E0B]">
                    Faculty Retreat · শিক্ষকদের ভ্রমণ
                  </div>
                  <h3 className="mt-2 text-2xl sm:text-3xl font-bold text-[#F8FAFC]">
                    Teachers&apos; Educational &amp; Cultural Tour
                  </h3>
                  <p className="mt-2 max-w-2xl text-sm text-slate-300">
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
                    className="group overflow-hidden rounded-xl border border-slate-700/60 bg-[#0F172A]/80 transition-all hover:border-[#F59E0B]/50"
                  >
                    <div className="aspect-[4/3] overflow-hidden">
                      <ResilientImage
                        src={tour.img}
                        alt={tour.title}
                        className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-4">
                      <div className="font-mono text-[11px] text-[#F59E0B]">
                        {tour.tag}
                      </div>
                      <div className="mt-1 text-sm font-semibold text-[#F8FAFC]">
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
          className="border-t border-slate-800/80 bg-[#0B1222] py-20 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <div className="font-mono text-xs uppercase tracking-[0.16em] text-[#F59E0B]">
                  Upcoming Events &amp; News
                </div>
                <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC]">
                  Campus Calendar &amp; Official Dispatches
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPortalOpen(true)}
                className="inline-flex items-center gap-2 text-sm font-semibold text-slate-300 hover:text-[#F59E0B]"
              >
                <BookOpen className="h-4 w-4 text-[#F59E0B]" />
                All Notice Circulars
              </button>
            </div>

            <div className="timeline-scroll mt-10 flex gap-5 overflow-x-auto pb-4 snap-x snap-mandatory">
              {timelineItems.map((item) => (
                <article
                  key={item.id}
                  className="snap-start shrink-0 w-[85vw] sm:w-[340px] flex flex-col justify-between rounded-2xl border border-slate-600/30 bg-[#334155]/35 backdrop-blur-md p-6 transition-all hover:border-[#F59E0B]/60"
                >
                  <div>
                    <div className="flex items-center gap-2 font-mono text-xs text-[#F59E0B] tabular-nums">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>{item.date}</span>
                      <span>·</span>
                      <span className="truncate text-slate-300">
                        {item.category}
                      </span>
                    </div>
                    <h3 className="mt-3 text-lg font-bold text-[#F8FAFC] leading-snug">
                      {item.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-300 line-clamp-3">
                      {item.summary}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-slate-600/30 pt-4">
                    <span className="font-mono text-[11px] text-slate-400 truncate max-w-[180px]">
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
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#F59E0B] hover:text-[#FBBF24]"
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

        {/* 7. Admissions Call-to-Action & Inquiry Form */}
        <section
          id="admissions"
          className="border-t border-slate-800/80 bg-[#0F172A] py-20 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 rounded-3xl border border-slate-600/35 bg-[#334155]/35 backdrop-blur-md p-8 sm:p-12">
              <div className="lg:col-span-6 flex flex-col justify-between">
                <div>
                  <div className="font-mono text-xs uppercase tracking-[0.16em] text-[#F59E0B]">
                    Admissions 2027 Session
                  </div>
                  <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC]">
                    Begin Your Journey at Halsa Secondary School
                  </h2>
                  <p className="mt-4 text-base leading-relaxed text-slate-300">
                    We welcome curious and motivated students for Grades VI through IX across Science, Humanities, and Business Studies. Submit a quick inquiry and our Admissions Desk will guide your family through campus visits and registration.
                  </p>
                </div>

                <div className="mt-8 space-y-3 border-t border-slate-600/35 pt-6 text-sm text-slate-300">
                  <div className="flex items-center gap-3">
                    <MapPin className="h-4 w-4 text-[#F59E0B] shrink-0" />
                    <span>{schoolInfo.addressEn}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="h-4 w-4 text-[#F59E0B] shrink-0" />
                    <span className="font-mono">{schoolInfo.phone}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Mail className="h-4 w-4 text-[#F59E0B] shrink-0" />
                    <span className="font-mono">{schoolInfo.email}</span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6">
                <form
                  onSubmit={handleAdmissionsSubmit}
                  className="rounded-2xl border border-slate-600/40 bg-[#0F172A]/90 p-6 sm:p-8 space-y-5"
                >
                  <h3 className="text-xl font-bold text-[#F8FAFC]">
                    Admissions Inquiry Form
                  </h3>

                  <div>
                    <label
                      htmlFor="adm-student-name"
                      className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
                    >
                      Student Name
                    </label>
                    <input
                      id="adm-student-name"
                      type="text"
                      required
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="e.g. Tanvir Hasan"
                      className="mt-2 w-full rounded-xl border border-slate-600/60 bg-[#1E293B] px-4 py-3 text-sm text-[#F8FAFC] placeholder-slate-400 focus:border-[#F59E0B] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="adm-parent-email"
                      className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
                    >
                      Parent Email
                    </label>
                    <input
                      id="adm-parent-email"
                      type="email"
                      required
                      value={parentEmail}
                      onChange={(e) => setParentEmail(e.target.value)}
                      placeholder="parent@example.com"
                      className="mt-2 w-full rounded-xl border border-slate-600/60 bg-[#1E293B] px-4 py-3 text-sm text-[#F8FAFC] placeholder-slate-400 focus:border-[#F59E0B] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="adm-grade-level"
                      className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
                    >
                      Grade Level
                    </label>
                    <select
                      id="adm-grade-level"
                      value={gradeLevel}
                      onChange={(e) => setGradeLevel(e.target.value)}
                      className="mt-2 w-full rounded-xl border border-slate-600/60 bg-[#1E293B] px-4 py-3 text-sm text-[#F8FAFC] focus:border-[#F59E0B] focus:outline-none"
                    >
                      <option value="Grade VI">Grade VI</option>
                      <option value="Grade VII">Grade VII</option>
                      <option value="Grade VIII">Grade VIII</option>
                      <option value="Grade IX — Science">Grade IX — Science</option>
                      <option value="Grade IX — Humanities">
                        Grade IX — Humanities
                      </option>
                      <option value="Grade IX — Business Studies">
                        Grade IX — Business Studies
                      </option>
                    </select>
                  </div>

                  {submitStatus && (
                    <div
                      className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs leading-relaxed ${
                        submitStatus.type === 'success'
                          ? 'border-emerald-500/40 bg-emerald-950/50 text-emerald-200'
                          : 'border-rose-500/40 bg-rose-950/50 text-rose-200'
                      }`}
                    >
                      {submitStatus.type === 'success' && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
                      )}
                      <span>{submitStatus.text}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#F59E0B] px-6 py-3.5 text-sm font-bold text-[#0F172A] transition-all hover:bg-[#FBBF24] disabled:opacity-60"
                  >
                    {submitting ? 'Submitting Inquiry...' : 'Submit Admissions Inquiry'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer & Contact Info */}
      <footer
        id="contact"
        className="border-t border-slate-800 bg-[#090E1A] text-slate-300"
      >
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-5">
              <div className="flex items-center gap-3">
                <img
                  src={resolvedLogoUrl || schoolInfo.logoUrl}
                  alt="Halsa Secondary School Logo"
                  className="h-11 w-11 rounded-full object-cover ring-1 ring-[#F59E0B]/60"
                />
                <div>
                  <div className="text-base font-bold text-[#F8FAFC]">
                    {schoolInfo.schoolNameEn}
                  </div>
                  <div className="text-xs text-slate-400">
                    {schoolInfo.schoolNameBn} · Est. {schoolInfo.establishedYear}
                  </div>
                </div>
              </div>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
                {schoolInfo.mottoEn}. Dedicated to disciplined learning, scientific discovery, and community service in Kushtia.
              </p>
            </div>

            <div className="md:col-span-3 space-y-2 text-sm">
              <div className="font-mono text-xs uppercase tracking-wider text-[#F59E0B]">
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
                  className="block text-slate-300 hover:text-[#F59E0B]"
                >
                  {link.label}
                </a>
              ))}
            </div>

            <div className="md:col-span-4 space-y-2.5 text-sm">
              <div className="font-mono text-xs uppercase tracking-wider text-[#F59E0B]">
                Campus Office
              </div>
              <p className="text-slate-300">{schoolInfo.addressEn}</p>
              <p className="font-mono text-xs text-slate-400">
                {schoolInfo.officeHoursEn}
              </p>
              <p className="font-mono text-xs text-slate-300">
                {schoolInfo.phone} · {schoolInfo.email}
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-[#F59E0B]"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Administrator Console
                </button>
              </div>
            </div>
          </div>

          <div className="mt-10 border-t border-slate-800/80 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-xs text-slate-500">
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveTimelineItem(null)}
        >
          <div
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-600/40 bg-[#0F172A] text-[#F8FAFC] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {activeTimelineItem.imageUrl && (
              <div className="aspect-[16/9] bg-slate-900">
                <ResilientImage
                  src={activeTimelineItem.imageUrl}
                  alt={activeTimelineItem.title}
                  className="h-full w-full object-cover object-top"
                />
              </div>
            )}
            <div className="p-6">
              <div className="flex items-center justify-between gap-4">
                <div className="font-mono text-xs text-[#F59E0B]">
                  {activeTimelineItem.date} · {activeTimelineItem.category}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTimelineItem(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                  aria-label="Close event details"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <h3 className="mt-2 text-2xl font-bold text-[#F8FAFC]">
                {activeTimelineItem.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                {activeTimelineItem.summary}
              </p>
              <div className="mt-5 border-t border-slate-800 pt-4 font-mono text-xs text-slate-400">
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
    </div>
  );
};
