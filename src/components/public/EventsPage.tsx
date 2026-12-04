import React, { useState } from 'react';
import { Calendar, ExternalLink, MapPin, PlayCircle, X } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { UI_COPY, pickText } from '../../i18n/translations';
import {
  EventRecord,
  getEmbedVideoUrl,
  isSafeHttpUrl,
} from '../../types/school';
import { ResilientImage } from '../ResilientImage';

export const EventsPage: React.FC = () => {
  const { lang, events } = useSchool();
  const t = UI_COPY[lang];
  const [activeVideoEvent, setActiveVideoEvent] = useState<EventRecord | null>(
    null
  );

  const publishedEvents = events.filter((e) => e.isPublished);

  return (
    <div className="max-w-[1280px] mx-auto px-6 py-12 lg:py-16 space-y-10">
      <div className="border-b border-[#DBEAFE] pb-8">
        <p className="text-xs font-mono uppercase tracking-widest text-[#1D4ED8]">
          {t.home.upcomingEventsKicker}
        </p>
        <h1 className="font-editorial text-3xl sm:text-5xl font-bold text-[#0F294D] mt-1">
          {t.events.title}
        </h1>
        <p className="text-base text-neutral-600 mt-3 max-w-2xl">
          {t.events.subtitle}
        </p>
      </div>

      {publishedEvents.length === 0 ? (
        <div className="bg-white border border-[#DBEAFE] p-12 text-center text-neutral-500">
          {t.events.empty}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {publishedEvents.map((evt) => (
            <article
              key={evt.id}
              className="bg-white border border-[#DBEAFE] overflow-hidden flex flex-col"
            >
              <div className="aspect-[16/10] bg-[#F2ECEB]">
                <ResilientImage
                  src={evt.imageUrl}
                  alt={pickText(lang, evt.titleEn, evt.titleBn)}
                  fallbackLabel={evt.category}
                  className="w-full h-full object-cover object-top"
                />
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-neutral-500 tabular-nums">
                    {evt.isFeatured && (
                      <span className="text-[#1D4ED8] font-semibold">
                        {t.events.featured}
                      </span>
                    )}
                    {evt.isFeatured && <span aria-hidden="true">·</span>}
                    <span>{evt.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {evt.eventDate}
                    </span>
                  </div>

                  <h2 className="text-xl font-bold text-[#0F294D]">
                    {pickText(lang, evt.titleEn, evt.titleBn)}
                  </h2>

                  <p className="text-sm text-neutral-600 leading-relaxed">
                    {pickText(lang, evt.descriptionEn, evt.descriptionBn)}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#EFF6FF] space-y-2 text-xs text-neutral-600">
                  {(evt.venueEn || evt.venueBn) && (
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                      <span>
                        {t.events.venue}:{' '}
                        {pickText(lang, evt.venueEn, evt.venueBn)}
                      </span>
                    </div>
                  )}
                  {evt.eventTime && (
                    <div className="font-mono tabular-nums text-neutral-500">
                      {evt.eventTime}
                    </div>
                  )}
                  {evt.videoUrl && isSafeHttpUrl(evt.videoUrl) && (
                    <button
                      type="button"
                      onClick={() => setActiveVideoEvent(evt)}
                      className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:text-[#1E40AF] cursor-pointer"
                    >
                      <PlayCircle className="w-4 h-4" />
                      <span>{t.events.watchVideo}</span>
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Event Video Modal */}
      {activeVideoEvent && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setActiveVideoEvent(null)}
        >
          <div
            className="bg-[#0F294D] text-white max-w-3xl w-full border border-white/15 p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4">
              <h3 className="font-bold text-lg">
                {pickText(lang, activeVideoEvent.titleEn, activeVideoEvent.titleBn)}
              </h3>
              <button
                type="button"
                onClick={() => setActiveVideoEvent(null)}
                className="p-1.5 text-white/75 hover:text-white cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {getEmbedVideoUrl(activeVideoEvent.videoUrl) ? (
              <div className="aspect-video bg-black">
                <iframe
                  src={getEmbedVideoUrl(activeVideoEvent.videoUrl)!}
                  title={activeVideoEvent.titleEn}
                  className="w-full h-full"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className="py-6">
                <a
                  href={activeVideoEvent.videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1D4ED8] text-white text-sm font-semibold"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>{t.events.watchVideo}</span>
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
