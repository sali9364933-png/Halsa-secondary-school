import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Shuffle,
  Sparkles,
  X,
} from 'lucide-react';
import quranHadithRaw from '../../data/quranHadithData.json';

export interface WisdomQuote {
  id: string;
  source: 'quran' | 'hadith';
  sourceLabelBn: string;
  arabic: string;
  bengali: string;
  referenceBn: string;
}

const WISDOM_QUOTES = quranHadithRaw as WisdomQuote[];

type SourceFilter = 'all' | 'quran' | 'hadith';

interface FloatingQuranHadithBannerProps {
  suppressed?: boolean;
}

export const FloatingQuranHadithBanner: React.FC<FloatingQuranHadithBannerProps> = ({
  suppressed = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState<SourceFilter>('all');
  const [currentIndex, setCurrentIndex] = useState(0);

  const filteredQuotes = useMemo(() => {
    if (filter === 'all') return WISDOM_QUOTES;
    return WISDOM_QUOTES.filter((q) => q.source === filter);
  }, [filter]);

  const safeIndex =
    filteredQuotes.length > 0 ? currentIndex % filteredQuotes.length : 0;
  const activeQuote = filteredQuotes[safeIndex] || WISDOM_QUOTES[0];

  const showRandomQuote = () => {
    if (filteredQuotes.length <= 1) return;
    let next = Math.floor(Math.random() * filteredQuotes.length);
    if (next === safeIndex) {
      next = (safeIndex + 1) % filteredQuotes.length;
    }
    setCurrentIndex(next);
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      } else if (e.key === 'ArrowRight') {
        setCurrentIndex((prev) => (prev + 1) % filteredQuotes.length);
      } else if (e.key === 'ArrowLeft') {
        setCurrentIndex(
          (prev) => (prev - 1 + filteredQuotes.length) % filteredQuotes.length
        );
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filteredQuotes.length]);

  if (suppressed) {
    return null;
  }

  if (!isOpen) {
    return (
      <div className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-30">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-expanded={false}
          aria-label="কুরআন ও হাদিসের বাণী"
          className="group inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-white/95 px-3 py-2 text-xs font-semibold text-[#1E3A8A] shadow-[0_8px_24px_rgba(15,41,77,0.16)] backdrop-blur-md transition-all hover:border-[#1D4ED8] hover:bg-[#1D4ED8] hover:text-white"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1D4ED8] transition-colors group-hover:bg-white/20 group-hover:text-white">
            <BookOpen className="h-3.5 w-3.5" />
          </span>
          <span>কুরআন ও হাদিস</span>
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="কুরআন ও হাদিসের বাণী"
      className="fixed bottom-4 left-3 right-3 sm:left-auto sm:bottom-5 sm:right-5 sm:w-[420px] z-30"
    >
      <div className="overflow-hidden rounded-2xl border-2 border-[#1D4ED8]/35 bg-white text-[#0F294D] shadow-[0_22px_56px_rgba(15,41,77,0.26)]">
        {/* Top Royal Blue Header */}
        <div className="flex items-center justify-between gap-2 border-b border-blue-200 bg-gradient-to-r from-[#1E3A8A] via-[#1D4ED8] to-[#2563EB] px-4 py-2.5 text-white">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/20">
              <Sparkles className="h-3.5 w-3.5 text-white" />
            </span>
            <span className="truncate text-xs sm:text-[13px] font-bold tracking-wide">
              কুরআন ও হাদিসের বাণী
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-bold text-[#1E3A8A]">
              {activeQuote.sourceLabelBn}
            </span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-lg p-1 text-blue-100 transition-colors hover:bg-white/20 hover:text-white"
              aria-label="বন্ধ করুন"
              title="বন্ধ করুন"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Source Filter Tabs */}
        <div className="flex items-center justify-between gap-2 border-b border-blue-100 bg-[#F8FBFF] px-4 py-2">
          <div className="inline-flex rounded-lg border border-blue-200 bg-white p-0.5 text-[11px] font-semibold">
            {(
              [
                { id: 'all', label: 'সব' },
                { id: 'quran', label: 'আল-কুরআন' },
                { id: 'hadith', label: 'আল-হাদিস' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setFilter(tab.id);
                  setCurrentIndex(0);
                }}
                className={`rounded-md px-2.5 py-1 transition-colors ${
                  filter === tab.id
                    ? 'bg-[#1D4ED8] text-white'
                    : 'text-[#1E3A8A] hover:bg-blue-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <span className="font-mono text-[11px] font-semibold text-slate-500 tabular-nums">
            {safeIndex + 1}/{filteredQuotes.length}
          </span>
        </div>

        {/* High-Contrast Readable Quote Body */}
        <div className="bg-white px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="max-h-[48vh] overflow-y-auto pr-0.5 space-y-2.5">
            <p
              dir="rtl"
              lang="ar"
              className="font-arabic text-right text-[18px] sm:text-[20px] font-bold leading-[1.95] text-[#0F294D]"
            >
              {activeQuote.arabic}
            </p>

            <p className="rounded-xl border border-blue-200 bg-[#EFF6FF] px-3.5 py-2.5 text-[14px] sm:text-[15px] font-semibold leading-relaxed text-[#0F294D]">
              {activeQuote.bengali}
            </p>
          </div>

          {/* Reference & Manual Navigation */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-blue-100 pt-2.5">
            <span className="truncate text-xs font-bold text-[#1D4ED8] max-w-[165px] sm:max-w-[185px]">
              — {activeQuote.referenceBn}
            </span>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={showRandomQuote}
                className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-[#EFF6FF] p-1.5 text-[11px] font-semibold text-[#1E3A8A] transition-colors hover:border-[#1D4ED8] hover:bg-[#1D4ED8] hover:text-white"
                aria-label="র‍্যান্ডম বাণী দেখুন"
                title="নতুন আরেকটি বাণী"
              >
                <Shuffle className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setCurrentIndex(
                    (safeIndex - 1 + filteredQuotes.length) %
                      filteredQuotes.length
                  )
                }
                className="inline-flex items-center gap-0.5 rounded-lg border border-blue-200 bg-[#EFF6FF] px-2 py-1 text-[11px] font-semibold text-[#1E3A8A] transition-colors hover:border-[#1D4ED8] hover:bg-[#1D4ED8] hover:text-white"
                aria-label="পূর্ববর্তী বাণী"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>পূর্ববর্তী</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setCurrentIndex((safeIndex + 1) % filteredQuotes.length)
                }
                className="inline-flex items-center gap-0.5 rounded-lg border border-blue-200 bg-[#EFF6FF] px-2 py-1 text-[11px] font-semibold text-[#1E3A8A] transition-colors hover:border-[#1D4ED8] hover:bg-[#1D4ED8] hover:text-white"
                aria-label="পরবর্তী বাণী"
              >
                <span>পরবর্তী</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};
