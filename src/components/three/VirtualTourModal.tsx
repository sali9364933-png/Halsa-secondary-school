import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Compass, MapPin, X } from 'lucide-react';
import { SCHOOL_PHOTOS } from '../../data/defaultSchoolData';
import { ResilientImage } from '../ResilientImage';
import { AcademicEmblemCanvas, EmblemFocus } from './AcademicEmblemCanvas';

interface VirtualTourModalProps {
  open: boolean;
  onClose: () => void;
  onApplyNow: () => void;
}

const TOUR_STOPS: {
  id: string;
  title: string;
  location: string;
  caption: string;
  image: string;
  focus: EmblemFocus;
}[] = [
  {
    id: 'gate',
    title: 'Historic Main Gate & Assembly Courtyard',
    location: 'Halsa Bazar Entrance · Est. 1970',
    caption:
      'Welcoming students since 1970, the brick-arched gateway leads straight into our central courtyard for morning assembly and national ceremonies.',
    image: SCHOOL_PHOTOS.mainGate,
    focus: 'overview',
  },
  {
    id: 'academic',
    title: 'Two-Story Academic Wing & Science Labs',
    location: 'Grades VI–X · Science, Humanities & Commerce',
    caption:
      'Bright, ventilated classrooms alongside physics, chemistry, and ICT learning rooms designed for inquiry-based secondary education.',
    image: SCHOOL_PHOTOS.academicBuilding,
    focus: 'book',
  },
  {
    id: 'civic',
    title: 'Civic Pride & Cultural Expression',
    location: 'Student Scouts · Annual Ceremonies',
    caption:
      'From International Mother Language Day tributes to Independence Day rallies and prize-giving celebrations, campus life builds principled leaders.',
    image: SCHOOL_PHOTOS.march26Rally,
    focus: 'globe',
  },
  {
    id: 'honors',
    title: 'Annual Prize Distribution & Honors Stage',
    location: 'Academic & Co-Curricular Recognition',
    caption:
      'Celebrating board exam distinction, inter-house debate champions, and athletic achievement across Mirpur Upazila.',
    image: SCHOOL_PHOTOS.prizeCeremony,
    focus: 'cap',
  },
];

export const VirtualTourModal: React.FC<VirtualTourModalProps> = ({
  open,
  onClose,
  onApplyNow,
}) => {
  const [stepIndex, setStepIndex] = useState(0);

  if (!open) return null;

  const stop = TOUR_STOPS[stepIndex];

  const prev = () =>
    setStepIndex((i) => (i - 1 + TOUR_STOPS.length) % TOUR_STOPS.length);
  const next = () => setStepIndex((i) => (i + 1) % TOUR_STOPS.length);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Virtual Campus Tour"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl overflow-hidden rounded-2xl border border-slate-500/30 bg-[#0F172A] text-[#F8FAFC] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-700/60 px-6 py-4">
          <div className="flex items-center gap-3">
            <Compass className="h-5 w-5 text-[#F59E0B]" />
            <div>
              <h2 className="text-lg font-bold tracking-tight">
                Interactive Virtual Campus Tour
              </h2>
              <p className="font-mono text-xs text-slate-400">
                Stop 0{stepIndex + 1} of 0{TOUR_STOPS.length} · Halsa Secondary School
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
            aria-label="Close virtual tour"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-7 relative aspect-[16/10] bg-[#090E1A]">
            <ResilientImage
              src={stop.image}
              alt={stop.title}
              className="h-full w-full object-cover object-top"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0F172A] via-[#0F172A]/85 to-transparent p-5">
              <div className="flex items-center gap-2 font-mono text-xs text-[#F59E0B]">
                <MapPin className="h-3.5 w-3.5" />
                <span>{stop.location}</span>
              </div>
              <h3 className="mt-1 text-xl font-bold text-[#F8FAFC]">{stop.title}</h3>
              <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
                {stop.caption}
              </p>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-slate-700/60 bg-[#0F172A] p-6">
            <div>
              <div className="font-mono text-xs uppercase tracking-wider text-slate-400">
                3D Emblem Inspection · {stop.focus}
              </div>
              <div className="mt-3 h-52 w-full overflow-hidden rounded-xl border border-slate-700/70 bg-[#090E1A]">
                <AcademicEmblemCanvas focusTarget={stop.focus} compact />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                {TOUR_STOPS.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setStepIndex(idx)}
                    className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                      idx === stepIndex
                        ? 'border-[#F59E0B] bg-[#F59E0B]/15 text-[#F8FAFC] font-semibold'
                        : 'border-slate-700/70 bg-[#334155]/30 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <span className="font-mono text-[#F59E0B] mr-1.5">
                      0{idx + 1}
                    </span>
                    {item.title.split(' & ')[0]}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-700/60 pt-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={prev}
                  className="inline-flex items-center justify-center rounded-lg border border-slate-600 px-3 py-2 text-xs font-medium text-slate-200 hover:border-[#F59E0B] hover:text-white"
                  aria-label="Previous stop"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={next}
                  className="inline-flex items-center justify-center rounded-lg border border-slate-600 px-3 py-2 text-xs font-medium text-slate-200 hover:border-[#F59E0B] hover:text-white"
                  aria-label="Next stop"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onApplyNow();
                }}
                className="rounded-lg bg-[#F59E0B] px-4 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-[#FBBF24]"
              >
                Apply for Admission
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
