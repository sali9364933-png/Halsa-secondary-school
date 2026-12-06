import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  MapPin,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { SCHOOL_PHOTOS } from '../../data/defaultSchoolData';
import { getNormalizedImageKey } from '../../types/school';
import { ResilientImage } from '../ResilientImage';

interface VirtualTourModalProps {
  open: boolean;
  onClose: () => void;
  onApplyNow: () => void;
}

interface TourHotspot {
  id: string;
  xPct: number;
  yPct: number;
  labelBn: string;
  labelEn: string;
  detail: string;
}

interface TourStop {
  id: string;
  titleEn: string;
  titleBn: string;
  location: string;
  captionBn: string;
  captionEn: string;
  image: string;
  zoneLabel: string;
  hotspots: TourHotspot[];
}

const BASE_TOUR_STOPS: TourStop[] = [
  {
    id: 'gate',
    titleEn: 'Historic Main Gate & Entrance',
    titleBn: 'ঐতিহাসিক প্রধান ফটক (স্থাপিত ১৯৭০)',
    location: 'Halsa Bazar Main Road · Est. 1970',
    captionBn:
      '১৯৭০ সালে প্রতিষ্ঠিত হালসা মাধ্যমিক বিদ্যালয়ের প্রধান প্রবেশদ্বার। এই ফটক দিয়ে প্রবেশ করলেই সামনে বিস্তৃত সবুজ প্রাঙ্গণ ও একাডেমিক ভবন।',
    captionEn:
      'Welcoming generations since 1970, our main entrance gateway opens into the central assembly courtyard and academic blocks.',
    image: SCHOOL_PHOTOS.mainGate,
    zoneLabel: 'Zone 01 · Main Entrance',
    hotspots: [
      {
        id: 'gate-arch',
        xPct: 50,
        yPct: 32,
        labelBn: 'বিদ্যালয়ের নামফলক',
        labelEn: 'Heritage Archway (1970)',
        detail: 'হালসা মাধ্যমিক বিদ্যালয় — স্থাপিত ১৯৭০ সাল, মিরপুর, কুষ্টিয়া।',
      },
      {
        id: 'gate-court',
        xPct: 54,
        yPct: 72,
        labelBn: 'মূল প্রবেশ পথ',
        labelEn: 'Campus Courtyard Path',
        detail: 'শিক্ষার্থী ও শিক্ষকদের দৈনন্দিন আগমন ও প্রাত্যহিক সমাবেশে যাওয়ার পথ।',
      },
    ],
  },
  {
    id: 'academic',
    titleEn: 'Two-Story Academic Building & Classrooms',
    titleBn: 'দ্বিতল একাডেমিক ভবন ও শ্রেণিকক্ষ',
    location: 'Grades VI–X · Science, Humanities & Business',
    captionBn:
      'ষষ্ঠ থেকে দশম শ্রেণির সুসজ্জিত শ্রেণিকক্ষ, বিজ্ঞানাগার, লাইব্রেরি এবং মাল্টিমিডিয়া আইসিটি কক্ষসমূহ এই ভবনে অবস্থিত।',
    captionEn:
      'Spacious, well-ventilated classrooms for Grades VI–X alongside science apparatus rooms and ICT multimedia learning spaces.',
    image: SCHOOL_PHOTOS.academicBuilding,
    zoneLabel: 'Zone 02 · Academic Wing',
    hotspots: [
      {
        id: 'acad-rooms',
        xPct: 48,
        yPct: 45,
        labelBn: 'শ্রেণিকক্ষ ও বিজ্ঞানাগার',
        labelEn: 'Grades VI–X & Science Rooms',
        detail: 'বিজ্ঞান, মানবিক ও ব্যবসায় শিক্ষা শাখার নিয়মিত পাঠদান ও ব্যবহারিক ক্লাস।',
      },
      {
        id: 'acad-lawn',
        xPct: 26,
        yPct: 74,
        labelBn: 'সবুজ ক্যাম্পাস প্রাঙ্গণ',
        labelEn: 'Palm Avenue & Courtyard',
        detail: 'শান্ত ও মনোরম শিক্ষাবান্ধব পরিবেশ।',
      },
    ],
  },
  {
    id: 'assembly',
    titleEn: 'Morning Assembly & Oath Courtyard',
    titleBn: 'প্রাত্যহিক সমাবেশ ও শপথ প্রাঙ্গণ',
    location: 'Central Courtyard · 09:30 AM Daily',
    captionBn:
      'প্রতিদিন সকাল ৯:৩০ মিনিটে ধর্মগ্রন্থ পাঠ, জাতীয় সংগীত, শপথ বাক্য ও শারীরিক কসরতের মাধ্যমে শৃঙ্খলাবদ্ধ দিন শুরু হয়।',
    captionEn:
      'Students gather daily in full uniform for scripture recitation, the national anthem, oath, and morning physical drill.',
    image: SCHOOL_PHOTOS.morningAssembly,
    zoneLabel: 'Zone 03 · Central Courtyard',
    hotspots: [
      {
        id: 'asm-students',
        xPct: 50,
        yPct: 56,
        labelBn: 'শৃঙ্খলাবদ্ধ সমাবেশ',
        labelEn: 'Student Lines & Drill',
        detail: 'ষষ্ঠ থেকে দশম শ্রেণির শিক্ষার্থীদের প্রাত্যহিক শপথ ও পিটি অনুশীলন।',
      },
    ],
  },
  {
    id: 'shaheed',
    titleEn: '21st February Shaheed Minar Tribute',
    titleBn: 'শহিদ মিনার ও ২১শে ফেব্রুয়ারি শ্রদ্ধাঞ্জলি',
    location: 'Campus Memorial · International Mother Language Day',
    captionBn:
      'মহান ২১শে ফেব্রুয়ারি আন্তর্জাতিক মাতৃভাষা দিবস ও জাতীয় দিবসসমূহে শিক্ষক-শিক্ষার্থীরা পুষ্পস্তবক অর্পণের মাধ্যমে শ্রদ্ধা নিবেদন করেন।',
    captionEn:
      'Students, scouts, and faculty lead dawn processions with floral wreaths honoring the 1952 Language Martyrs.',
    image: SCHOOL_PHOTOS.feb21Tribute,
    zoneLabel: 'Zone 04 · Shaheed Minar',
    hotspots: [
      {
        id: 'sh-wreath',
        xPct: 48,
        yPct: 52,
        labelBn: 'পুষ্পস্তবক অর্পণ',
        labelEn: 'Floral Tribute Procession',
        detail: 'ভাষা শহিদদের স্মরণে প্রভাতফেরি ও শ্রদ্ধা নিবেদন।',
      },
    ],
  },
  {
    id: 'independence',
    titleEn: '26 March Independence Day Scouts Rally',
    titleBn: '২৬শে মার্চ স্বাধীনতা দিবস ও স্কাউট র‍্যালি',
    location: 'Campus & Halsa Bazar · National Observance',
    captionBn:
      'মহান স্বাধীনতা ও বিজয় দিবসে বীর মুক্তিযোদ্ধা, প্রধান শিক্ষক, স্কাউট দল ও শিক্ষার্থীদের বর্ণাঢ্য র‍্যালি অনুষ্ঠিত হয়।',
    captionEn:
      'Scouts, teachers, and local freedom fighters marching together during Independence Day and Victory Day observances.',
    image: SCHOOL_PHOTOS.march26Rally,
    zoneLabel: 'Zone 05 · Civic & Scouts',
    hotspots: [
      {
        id: 'ind-rally',
        xPct: 52,
        yPct: 48,
        labelBn: 'বর্ণাঢ্য র‍্যালি ও স্কাউট দল',
        labelEn: 'Scouts & Faculty March',
        detail: 'জাতীয় চেতনা ও নেতৃত্ব বিকাশে স্কাউট ও শিক্ষার্থীদের অংশগ্রহণ।',
      },
    ],
  },
  {
    id: 'honors',
    titleEn: 'Annual Prize Giving & Cultural Stage',
    titleBn: 'বার্ষিক পুরস্কার বিতরণ ও সাংস্কৃতিক মঞ্চ',
    location: 'Main Courtyard Stage · Academic & Cultural Awards',
    captionBn:
      'বোর্ড পরীক্ষার কৃতী শিক্ষার্থী এবং বিতর্ক, আবৃত্তি ও ক্রীড়া প্রতিযোগিতায় বিজয়ীদের মাঝে প্রতিবছর পুরস্কার ও সম্মাননা প্রদান করা হয়।',
    captionEn:
      'Celebrating top SSC scholars, debaters, and cultural performers with trophies in the presence of community guests.',
    image: SCHOOL_PHOTOS.prizeCeremony,
    zoneLabel: 'Zone 06 · Honors Stage',
    hotspots: [
      {
        id: 'hon-stage',
        xPct: 46,
        yPct: 44,
        labelBn: 'সম্মাননা ও ট্রফি প্রদান',
        labelEn: 'Award Presentation',
        detail: 'মেধাবী ও বিজয়ী শিক্ষার্থীদের হাতে পুরস্কার তুলে দিচ্ছেন অতিথিবৃন্দ।',
      },
    ],
  },
  {
    id: 'playground',
    titleEn: 'School Playground & Cricket Matches',
    titleBn: 'বিদ্যালয়ের খেলার মাঠ ও ক্রীড়া প্রাঙ্গণ',
    location: 'Campus Sports Ground · Inter-House Athletics',
    captionBn:
      'সুস্থ দেহ ও মন গঠনের লক্ষ্যে বিদ্যালয়ের নিজস্ব খেলার মাঠে নিয়মিত ক্রিকেট, ফুটবল ও বার্ষিক ক্রীড়া প্রতিযোগিতা অনুষ্ঠিত হয়।',
    captionEn:
      'Our open school field hosts inter-house cricket tournaments, football matches, and annual athletics championships.',
    image: SCHOOL_PHOTOS.cricketMatch,
    zoneLabel: 'Zone 07 · Sports Field',
    hotspots: [
      {
        id: 'play-pitch',
        xPct: 52,
        yPct: 60,
        labelBn: 'ক্রিকেট ও ক্রীড়া মাঠ',
        labelEn: 'Cricket Pitch & Field',
        detail: 'আন্তঃহাউস ক্রিকেট ও বার্ষিক ক্রীড়া উৎসবের কেন্দ্রস্থল।',
      },
    ],
  },
  {
    id: 'faculty',
    titleEn: 'Dedicated Faculty & Campus Community',
    titleBn: 'শ্রদ্ধেয় শিক্ষকমণ্ডলী ও সৌহার্দ্য',
    location: 'Teachers Fellowship & Mentorship Culture',
    captionBn:
      'অভিজ্ঞ ও নিবেদিতপ্রাণ শিক্ষকমণ্ডলীর পারস্পরিক শ্রদ্ধা, ভালোবাসা এবং শিক্ষার্থীদের প্রতি আন্তরিক দিকনির্দেশনাই আমাদের মূল শক্তি।',
    captionEn:
      'Our dedicated faculty foster mutual respect, teamwork, and warm mentorship inside and beyond the classroom.',
    image: SCHOOL_PHOTOS.facultyExcursion,
    zoneLabel: 'Zone 08 · Faculty',
    hotspots: [
      {
        id: 'fac-group',
        xPct: 50,
        yPct: 42,
        labelBn: 'শিক্ষকমণ্ডলীর ঐক্য',
        labelEn: 'Halsa Faculty Team',
        detail: 'পাঠ্যবইয়ের শিক্ষার পাশাপাশি নৈতিকতা ও মানবিক মূল্যবোধের শিক্ষা।',
      },
    ],
  },
];

export const VirtualTourModal: React.FC<VirtualTourModalProps> = ({
  open,
  onClose,
  onApplyNow,
}) => {
  const { schoolInfo, gallery } = useSchool();

  const tourStops = useMemo<TourStop[]>(() => {
    const metaByImage = new Map(
      BASE_TOUR_STOPS.map((s) => [getNormalizedImageKey(s.image), s])
    );
    const seenKeys = new Set<string>();
    const publishedGallery = gallery.filter((g) => {
      if (!g.isPublished || !g.imageUrl) return false;
      const key = getNormalizedImageKey(g.imageUrl);
      if (key && seenKeys.has(key)) return false;
      if (key) seenKeys.add(key);
      return true;
    });

    if (publishedGallery.length > 0) {
      return publishedGallery.map((item, idx) => {
        const meta = metaByImage.get(getNormalizedImageKey(item.imageUrl));
        return {
          id: `gal-${item.id}`,
          titleEn: item.titleEn || meta?.titleEn || 'Campus View',
          titleBn: item.titleBn || item.titleEn || meta?.titleBn || 'ক্যাম্পাস দৃশ্য',
          location: meta?.location || `${item.category} · ${item.eventDate}`,
          captionBn:
            item.descriptionBn ||
            item.descriptionEn ||
            meta?.captionBn ||
            item.titleBn ||
            item.titleEn,
          captionEn: item.descriptionEn || meta?.captionEn || item.titleEn,
          image: item.imageUrl,
          zoneLabel: meta?.zoneLabel || `Gallery ${String(idx + 1).padStart(2, '0')}`,
          hotspots: meta?.hotspots || [],
        };
      });
    }

    return [
      {
        id: 'campus-hero',
        titleEn: schoolInfo.schoolNameEn,
        titleBn: schoolInfo.schoolNameBn,
        location: schoolInfo.addressEn,
        captionBn: schoolInfo.welcomeMessageBn || schoolInfo.mottoBn,
        captionEn: schoolInfo.welcomeMessageEn || schoolInfo.mottoEn,
        image: schoolInfo.heroImageUrl || SCHOOL_PHOTOS.mainGate,
        zoneLabel: 'Campus View',
        hotspots: [],
      },
    ];
  }, [gallery, schoolInfo]);

  const [stepIndex, setStepIndex] = useState(0);
  const [zoom, setZoom] = useState(1.06);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(null);

  const dragStartRef = useRef<{
    x: number;
    y: number;
    panX: number;
    panY: number;
  } | null>(null);

  const resetCamera = useCallback(() => {
    setZoom(1.06);
    setPan({ x: 0, y: 0 });
    setActiveHotspotId(null);
  }, []);

  const goToStop = useCallback(
    (idx: number) => {
      const safeIdx = ((idx % tourStops.length) + tourStops.length) % tourStops.length;
      setStepIndex(safeIdx);
      resetCamera();
    },
    [tourStops.length, resetCamera]
  );

  const prev = useCallback(() => {
    setAutoPlay(false);
    goToStop(stepIndex - 1);
  }, [goToStop, stepIndex]);

  const next = useCallback(() => {
    setAutoPlay(false);
    goToStop(stepIndex + 1);
  }, [goToStop, stepIndex]);

  // Reset to first stop when reopened
  useEffect(() => {
    if (open) {
      setStepIndex(0);
      resetCamera();
    } else {
      setAutoPlay(false);
    }
  }, [open, resetCamera]);

  // Keyboard navigation (Escape, Left/Right arrows)
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        prev();
      } else if (e.key === 'ArrowRight') {
        next();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose, prev, next]);

  // Auto-play tour interval
  useEffect(() => {
    if (!open || !autoPlay) return;
    const id = window.setInterval(() => {
      setStepIndex((curr) => (curr + 1) % tourStops.length);
      resetCamera();
    }, 5000);
    return () => window.clearInterval(id);
  }, [open, autoPlay, tourStops.length, resetCamera]);

  if (!open) return null;

  const safeIndex = Math.min(stepIndex, tourStops.length - 1);
  const stop = tourStops[safeIndex];
  const activeHotspot =
    stop.hotspots.find((h) => h.id === activeHotspotId) || stop.hotspots[0] || null;

  const clampPan = (nx: number, ny: number, currentZoom: number) => {
    const maxOffset = Math.max(18, (currentZoom - 1) * 180 + 24);
    return {
      x: Math.max(-maxOffset, Math.min(maxOffset, nx)),
      y: Math.max(-maxOffset, Math.min(maxOffset, ny)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    setIsDragging(true);
    setAutoPlay(false);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan(clampPan(dragStartRef.current.panX + dx, dragStartRef.current.panY + dy, zoom));
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const adjustZoom = (delta: number) => {
    setAutoPlay(false);
    setZoom((z) => {
      const nextZ = Math.max(1, Math.min(2.2, Number((z + delta).toFixed(2))));
      setPan((p) => clampPan(p.x, p.y, nextZ));
      return nextZ;
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F294D]/75 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Interactive Virtual Campus Tour"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden rounded-2xl border border-blue-200 bg-white text-[#0F294D] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-blue-100 bg-[#EFF6FF] px-4 sm:px-6 py-3.5 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1D4ED8] text-white">
              <Compass className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-lg font-bold tracking-tight text-[#0F294D] truncate">
                ভার্চুয়াল ক্যাম্পাস ট্যুর · Virtual Campus Tour
              </h2>
              <p className="font-mono text-[11px] sm:text-xs text-[#1E3A8A] truncate">
                Stop {String(safeIndex + 1).padStart(2, '0')} of{' '}
                {String(tourStops.length).padStart(2, '0')} · {schoolInfo.schoolNameEn}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAutoPlay((p) => !p)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                autoPlay
                  ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                  : 'border-blue-200 bg-white text-[#1E3A8A] hover:border-[#1D4ED8]'
              }`}
            >
              {autoPlay ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Auto Tour</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-[#1E3A8A] transition-colors hover:bg-blue-100 hover:text-[#0F294D] cursor-pointer"
              aria-label="Close virtual tour"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Interactive Pan & Zoom Campus Viewport */}
            <div className="lg:col-span-8 flex flex-col bg-[#0F294D]">
              <div
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className={`relative h-[260px] sm:h-[360px] lg:h-[430px] w-full overflow-hidden select-none touch-none ${
                  isDragging ? 'cursor-grabbing' : 'cursor-grab'
                }`}
              >
                <div
                  className="h-full w-full transition-transform duration-150 ease-out will-change-transform"
                  style={{
                    transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                  }}
                >
                  <ResilientImage
                    src={stop.image}
                    alt={stop.titleEn}
                    className="h-full w-full object-cover object-top pointer-events-none"
                  />

                  {/* Interactive Campus Hotspots */}
                  {stop.hotspots.map((spot) => {
                    const selected = activeHotspot?.id === spot.id;
                    return (
                      <button
                        key={spot.id}
                        type="button"
                        onClick={() => setActiveHotspotId(spot.id)}
                        style={{
                          left: `${spot.xPct}%`,
                          top: `${spot.yPct}%`,
                        }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold shadow-lg transition-all cursor-pointer ${
                          selected
                            ? 'border-white bg-[#1D4ED8] text-white scale-105'
                            : 'border-blue-200 bg-white/95 text-[#0F294D] hover:bg-[#EFF6FF]'
                        }`}
                      >
                        <span className="h-2 w-2 rounded-full bg-current animate-pulse" />
                        <span>{spot.labelBn}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Top Viewport Toolbar (Zone badge & Zoom controls) */}
                <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2 pointer-events-none">
                  <span className="rounded-lg bg-[#0F294D]/80 px-2.5 py-1 font-mono text-[11px] font-semibold text-white backdrop-blur-sm">
                    {stop.zoneLabel}
                  </span>

                  <div className="flex items-center gap-1 rounded-lg bg-white/95 p-1 shadow-md border border-blue-100 pointer-events-auto">
                    <button
                      type="button"
                      onClick={() => adjustZoom(-0.22)}
                      className="rounded p-1.5 text-[#1E3A8A] hover:bg-[#EFF6FF] cursor-pointer"
                      aria-label="Zoom out"
                      title="Zoom Out"
                    >
                      <ZoomOut className="h-3.5 w-3.5" />
                    </button>
                    <span className="px-1.5 font-mono text-[11px] font-bold text-[#0F294D] tabular-nums">
                      {Math.round(zoom * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => adjustZoom(0.22)}
                      className="rounded p-1.5 text-[#1E3A8A] hover:bg-[#EFF6FF] cursor-pointer"
                      aria-label="Zoom in"
                      title="Zoom In"
                    >
                      <ZoomIn className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={resetCamera}
                      className="rounded p-1.5 text-[#1E3A8A] hover:bg-[#EFF6FF] cursor-pointer"
                      aria-label="Reset camera view"
                      title="Reset View"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Bottom Drag Hint + Previous/Next Floating Arrows */}
                <button
                  type="button"
                  onClick={prev}
                  aria-label="Previous stop"
                  className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-[#0F294D] shadow-lg hover:bg-white cursor-pointer"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={next}
                  aria-label="Next stop"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-[#0F294D] shadow-lg hover:bg-white cursor-pointer"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>

                <div className="pointer-events-none absolute bottom-3 right-3 hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[#0F294D]/75 px-2.5 py-1 text-[11px] text-blue-100 backdrop-blur-sm">
                  <Maximize2 className="h-3 w-3" />
                  <span>Drag to pan · Use + / - to zoom</span>
                </div>
              </div>

              {/* Thumbnail Strip */}
              <div className="flex items-center gap-2 overflow-x-auto bg-[#0B203D] px-3 py-2.5 border-t border-white/10">
                {tourStops.map((item, idx) => {
                  const isActive = idx === safeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setAutoPlay(false);
                        goToStop(idx);
                      }}
                      className={`group relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition-all cursor-pointer ${
                        isActive
                          ? 'border-[#60A5FA] ring-2 ring-[#3B82F6]/40 scale-[1.03]'
                          : 'border-white/20 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <ResilientImage
                        src={item.image}
                        alt={item.titleEn}
                        className="h-full w-full object-cover object-top"
                      />
                      <span className="absolute bottom-0.5 right-1 rounded bg-[#0F294D]/85 px-1 font-mono text-[9px] font-bold text-white">
                        0{idx + 1}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Info & Stop Navigation Panel */}
            <div className="lg:col-span-4 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-blue-100 bg-white p-5 sm:p-6 space-y-5">
              <div className="space-y-4">
                <div>
                  <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-[#1D4ED8]">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span>{stop.location}</span>
                  </div>
                  <h3 className="mt-1.5 text-lg sm:text-xl font-bold text-[#0F294D] leading-snug">
                    {stop.titleBn}
                  </h3>
                  <p className="text-xs font-semibold text-[#1E3A8A]/80 mt-0.5">
                    {stop.titleEn}
                  </p>
                </div>

                <div className="space-y-2 text-sm text-slate-700 leading-relaxed">
                  <p>{stop.captionBn}</p>
                  <p className="text-xs text-slate-500">{stop.captionEn}</p>
                </div>

                {activeHotspot && (
                  <div className="rounded-xl border border-blue-200 bg-[#EFF6FF] p-3.5 space-y-1">
                    <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                      Landmark Focus · {activeHotspot.labelEn}
                    </div>
                    <div className="text-xs font-bold text-[#0F294D]">
                      {activeHotspot.labelBn}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {activeHotspot.detail}
                    </p>
                  </div>
                )}

                {/* Quick Stop Selector Grid */}
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-wider text-slate-500 mb-2">
                    ক্যাম্পাসের স্থান নির্বাচন করুন ({tourStops.length} Stops)
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto pr-1">
                    {tourStops.map((item, idx) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setAutoPlay(false);
                          goToStop(idx);
                        }}
                        className={`rounded-lg border px-2.5 py-2 text-left text-[11px] transition-colors cursor-pointer truncate ${
                          idx === safeIndex
                            ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#0F294D] font-bold'
                            : 'border-blue-100 bg-[#F8FBFF] text-slate-600 hover:border-[#1D4ED8]/50'
                        }`}
                        title={item.titleBn}
                      >
                        <span className="font-mono text-[#1D4ED8] mr-1">
                          0{idx + 1}
                        </span>
                        {item.titleBn}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-blue-100 pt-4">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={prev}
                    className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-[#F8FBFF] px-3 py-2 text-xs font-semibold text-[#1E3A8A] hover:border-[#1D4ED8] hover:bg-[#EFF6FF] cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    onClick={next}
                    className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-[#F8FBFF] px-3 py-2 text-xs font-semibold text-[#1E3A8A] hover:border-[#1D4ED8] hover:bg-[#EFF6FF] cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onApplyNow();
                  }}
                  className="rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#1E40AF] cursor-pointer"
                >
                  ভর্তি আবেদন · Apply Now
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
