import React, { useState } from 'react';
import { Menu, ShieldCheck, X } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { UI_COPY, pickText } from '../../i18n/translations';
import { SchoolCrest } from '../SchoolCrest';

export type PublicRoute =
  | 'home'
  | 'about'
  | 'activities'
  | 'notices'
  | 'events'
  | 'gallery'
  | 'contact';

interface PublicNavbarProps {
  currentRoute: PublicRoute;
  onNavigate: (route: PublicRoute) => void;
  onOpenAdmin: () => void;
}

export const PublicNavbar: React.FC<PublicNavbarProps> = ({
  currentRoute,
  onNavigate,
  onOpenAdmin,
}) => {
  const { lang, toggleLang, schoolInfo } = useSchool();
  const t = UI_COPY[lang];
  const [mobileOpen, setMobileOpen] = useState(false);

  const primaryLinks: { id: PublicRoute; label: string }[] = [
    { id: 'about', label: t.nav.about },
    { id: 'activities', label: t.nav.activities },
    { id: 'notices', label: t.nav.notices },
    { id: 'gallery', label: t.nav.gallery },
    { id: 'contact', label: t.nav.contact },
  ];

  const handleNav = (route: PublicRoute) => {
    onNavigate(route);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      {/* Non-sticky institutional utility ribbon */}
      <div className="hidden md:block bg-[#0F294D] text-white/80 text-xs border-b border-white/10">
        <div className="max-w-[1280px] mx-auto px-6 py-2 flex items-center justify-between">
          <div className="flex items-center gap-3 font-mono tabular-nums">
            <span>
              {t.estBadge} ({schoolInfo.establishedYear})
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {t.eiinLabel}: {schoolInfo.eiin}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate max-w-sm">
              {pickText(lang, schoolInfo.mottoEn, schoolInfo.mottoBn)}
            </span>
          </div>
          <div className="flex items-center gap-5 shrink-0">
            <button
              type="button"
              onClick={() => handleNav('events')}
              className="hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              {t.nav.events}
            </button>
            <span aria-hidden="true" className="text-white/30">
              |
            </span>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-1.5 text-white hover:text-[#F5D0D5] transition-colors whitespace-nowrap cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{t.nav.admin}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Sticky 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#DBEAFE]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 md:h-[72px] flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="flex items-center gap-3 text-left shrink-0 group cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
          >
            <SchoolCrest logoUrl={schoolInfo.logoUrl} size={38} />
            <span className="font-editorial font-bold text-base sm:text-lg lg:text-xl tracking-tight text-[#0F294D] group-hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0">
              {t.brandShort}
            </span>
          </button>

          {/* Zone 2: 5 concise single-line navigation links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-neutral-700"
          >
            {primaryLinks.map((link) => {
              const active = currentRoute === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => handleNav(link.id)}
                  className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#1D4ED8] border-[#1D4ED8] font-semibold'
                      : 'border-transparent hover:text-[#0F294D] hover:border-neutral-300'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action + Mobile Menu Trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              className="px-4 py-2 text-xs sm:text-sm font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Toggle Bengali or English language"
            >
              {t.switchLang}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="lg:hidden p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center text-[#0F294D] border border-[#DBEAFE] hover:bg-[#F2ECEB] transition-colors cursor-pointer"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden bg-white border-t border-[#DBEAFE] px-4 py-4 space-y-1">
            {(
              [
                { id: 'home', label: t.nav.home },
                { id: 'about', label: t.nav.about },
                { id: 'activities', label: t.nav.activities },
                { id: 'notices', label: t.nav.notices },
                { id: 'events', label: t.nav.events },
                { id: 'gallery', label: t.nav.gallery },
                { id: 'contact', label: t.nav.contact },
              ] as { id: PublicRoute; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full text-left px-3 py-3 text-sm font-medium border-b border-[#F2ECEB] transition-colors cursor-pointer ${
                  currentRoute === item.id
                    ? 'text-[#1D4ED8] font-semibold bg-[#F8FBFF]'
                    : 'text-[#0F294D] hover:bg-[#F8FBFF]'
                }`}
              >
                {item.label}
              </button>
            ))}

            <div className="pt-3 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAdmin();
                }}
                className="w-full px-4 py-3 bg-[#0F294D] text-white text-sm font-medium flex items-center justify-center gap-2 hover:bg-[#1E40AF] transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{t.nav.admin}</span>
              </button>
            </div>
          </div>
        )}
      </header>
    </>
  );
};
