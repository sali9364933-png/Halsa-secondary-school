import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  PlayCircle,
  X,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { UI_COPY, pickText } from '../../i18n/translations';
import { getEmbedVideoUrl, isSafeHttpUrl } from '../../types/school';
import { ResilientImage } from '../ResilientImage';

export const GalleryPage: React.FC = () => {
  const { lang, gallery, categories } = useSchool();
  const t = UI_COPY[lang];

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [showVideoInModal, setShowVideoInModal] = useState(false);

  const galleryCategories = useMemo(
    () => categories.filter((c) => c.scope === 'gallery'),
    [categories]
  );

  const publishedItems = useMemo(
    () => gallery.filter((g) => g.isPublished),
    [gallery]
  );

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'all') return publishedItems;
    return publishedItems.filter(
      (g) => g.category.toLowerCase() === selectedCategory.toLowerCase()
    );
  }, [publishedItems, selectedCategory]);

  const activeItem =
    lightboxIndex !== null ? filteredItems[lightboxIndex] ?? null : null;

  const openItem = (idx: number) => {
    setShowVideoInModal(false);
    setLightboxIndex(idx);
  };

  const goPrev = () => {
    if (lightboxIndex === null || filteredItems.length === 0) return;
    setShowVideoInModal(false);
    setLightboxIndex(
      (lightboxIndex - 1 + filteredItems.length) % filteredItems.length
    );
  };

  const goNext = () => {
    if (lightboxIndex === null || filteredItems.length === 0) return;
    setShowVideoInModal(false);
    setLightboxIndex((lightboxIndex + 1) % filteredItems.length);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-6 py-12 lg:py-16 space-y-10">
      <div className="border-b border-[#DBEAFE] pb-8 space-y-6">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-[#1D4ED8]">
            {t.nav.gallery}
          </p>
          <h1 className="font-editorial text-3xl sm:text-5xl font-bold text-[#0F294D] mt-1">
            {t.gallery.title}
          </h1>
          <p className="text-base text-neutral-600 mt-3 max-w-2xl">
            {t.gallery.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 p-1.5 bg-[#F2ECEB] border border-[#DBEAFE] w-fit">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#1D4ED8] text-white'
                : 'text-neutral-700 hover:text-[#0F294D]'
            }`}
          >
            {t.gallery.allCategories}
          </button>
          {galleryCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.nameEn)}
              className={`px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                selectedCategory.toLowerCase() === cat.nameEn.toLowerCase()
                  ? 'bg-[#1D4ED8] text-white'
                  : 'text-neutral-700 hover:text-[#0F294D]'
              }`}
            >
              {pickText(lang, cat.nameEn, cat.nameBn)}
            </button>
          ))}
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div className="bg-white border border-[#DBEAFE] p-12 text-center text-neutral-500">
          {t.gallery.empty}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item, idx) => (
            <figure
              key={item.id}
              onClick={() => openItem(idx)}
              className="bg-white border border-[#DBEAFE] overflow-hidden cursor-pointer group hover:border-[#1D4ED8] transition-colors"
            >
              <div className="relative aspect-[4/3] bg-[#F2ECEB] overflow-hidden">
                <ResilientImage
                  src={item.imageUrl}
                  alt={pickText(lang, item.titleEn, item.titleBn)}
                  className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                />
                {item.videoUrl && isSafeHttpUrl(item.videoUrl) && (
                  <div className="absolute top-3 right-3 bg-[#0F294D]/85 text-white px-2.5 py-1 text-xs font-mono inline-flex items-center gap-1">
                    <PlayCircle className="w-3.5 h-3.5 text-[#93C5FD]" />
                    <span>VIDEO</span>
                  </div>
                )}
              </div>
              <figcaption className="p-5 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-mono text-neutral-500 tabular-nums">
                  <span className="text-[#1D4ED8] font-medium">
                    {item.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{item.eventDate}</span>
                </div>
                <h2 className="text-base font-bold text-[#0F294D] group-hover:text-[#1D4ED8] transition-colors">
                  {pickText(lang, item.titleEn, item.titleBn)}
                </h2>
                {(item.descriptionEn || item.descriptionBn) && (
                  <p className="text-xs text-neutral-600 line-clamp-2 leading-relaxed">
                    {pickText(lang, item.descriptionEn, item.descriptionBn)}
                  </p>
                )}
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      {/* Full-Size Lightbox Modal */}
      {activeItem && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="bg-[#0F294D] text-white max-w-5xl w-full border border-white/15 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-white/15 flex items-center justify-between gap-4">
              <div className="text-xs font-mono text-white/70 tabular-nums">
                {activeItem.category} · {activeItem.eventDate}
              </div>
              <div className="flex items-center gap-3">
                {activeItem.videoUrl && isSafeHttpUrl(activeItem.videoUrl) && (
                  <button
                    type="button"
                    onClick={() => setShowVideoInModal((prev) => !prev)}
                    className="px-3 py-1.5 bg-[#1D4ED8] hover:bg-[#2563EB] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <PlayCircle className="w-3.5 h-3.5" />
                    <span>
                      {showVideoInModal ? 'Photo View' : t.gallery.watchVideo}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setLightboxIndex(null)}
                  className="p-1.5 text-white/75 hover:text-white cursor-pointer"
                  aria-label={t.gallery.closeModal}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="relative bg-black flex items-center justify-center min-h-[300px] max-h-[68vh]">
              {showVideoInModal &&
              activeItem.videoUrl &&
              isSafeHttpUrl(activeItem.videoUrl) ? (
                getEmbedVideoUrl(activeItem.videoUrl) ? (
                  <iframe
                    src={getEmbedVideoUrl(activeItem.videoUrl)!}
                    title={activeItem.titleEn}
                    className="w-full h-[55vh]"
                    allowFullScreen
                  />
                ) : (
                  <div className="p-10 text-center space-y-4">
                    <a
                      href={activeItem.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-3 bg-[#1D4ED8] text-white text-sm font-semibold"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>{t.gallery.watchVideo}</span>
                    </a>
                  </div>
                )
              ) : (
                <ResilientImage
                  src={activeItem.imageUrl}
                  alt={pickText(lang, activeItem.titleEn, activeItem.titleBn)}
                  className="max-h-[68vh] w-auto max-w-full object-contain"
                />
              )}

              {filteredItems.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={goPrev}
                    className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 bg-black/70 hover:bg-[#1D4ED8] text-white transition-colors cursor-pointer"
                    aria-label="Previous photo"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 bg-black/70 hover:bg-[#1D4ED8] text-white transition-colors cursor-pointer"
                    aria-label="Next photo"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            <div className="p-6 space-y-1.5 border-t border-white/15">
              <h3 className="text-lg font-bold text-white">
                {pickText(lang, activeItem.titleEn, activeItem.titleBn)}
              </h3>
              {(activeItem.descriptionEn || activeItem.descriptionBn) && (
                <p className="text-sm text-white/75 leading-relaxed">
                  {pickText(
                    lang,
                    activeItem.descriptionEn,
                    activeItem.descriptionBn
                  )}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
