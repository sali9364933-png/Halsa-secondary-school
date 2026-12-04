import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { UI_COPY, pickText } from '../../i18n/translations';
import { SchoolCrest } from '../SchoolCrest';
import { PublicRoute } from './PublicNavbar';

interface PublicFooterProps {
  onNavigate: (route: PublicRoute, section?: string) => void;
  onOpenAdmin: () => void;
}

export const PublicFooter: React.FC<PublicFooterProps> = ({
  onNavigate,
  onOpenAdmin,
}) => {
  const { lang, toggleLang, schoolInfo } = useSchool();
  const t = UI_COPY[lang];

  const handleGo = (route: PublicRoute, section?: string) => {
    onNavigate(route, section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-[#0F294D] text-white border-t-4 border-[#1D4ED8]">
      <div className="max-w-[1280px] mx-auto px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/15">
          {/* Column 1: Crest & Identity */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <SchoolCrest
                logoUrl={schoolInfo.logoUrl}
                size={46}
                inverted
              />
              <div>
                <h3 className="font-editorial text-lg font-bold tracking-tight text-white">
                  {pickText(lang, schoolInfo.schoolNameEn, schoolInfo.schoolNameBn)}
                </h3>
                <p className="text-xs font-mono text-white/70 tabular-nums">
                  {t.estBadge} ({schoolInfo.establishedYear}) · {t.eiinLabel}: {schoolInfo.eiin}
                </p>
              </div>
            </div>
            <p className="text-sm text-white/75 leading-relaxed">
              {pickText(lang, schoolInfo.mottoEn, schoolInfo.mottoBn)}
            </p>
            <button
              type="button"
              onClick={toggleLang}
              className="px-4 py-2 text-xs font-semibold border border-white/30 text-white hover:bg-[#1D4ED8] hover:border-[#1D4ED8] transition-colors cursor-pointer"
            >
              {lang === 'en' ? 'বাংলা সংস্করণ দেখুন' : 'Switch to English'}
            </button>
          </div>

          {/* Column 2: Directory */}
          <div>
            <h4 className="text-xs font-mono uppercase tracking-widest text-[#93C5FD] mb-4">
              {t.footer.quickLinks}
            </h4>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li>
                <button
                  type="button"
                  onClick={() => handleGo('home')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.nav.home}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleGo('about', 'about')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.about.aboutTab}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleGo('about', 'history')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.about.historyTab}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleGo('notices')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.nav.notices}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleGo('gallery')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.nav.gallery}
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: School Programs */}
          <div>
            <h4 className="text-xs font-mono uppercase tracking-widest text-[#93C5FD] mb-4">
              {t.footer.programs}
            </h4>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li>
                <button
                  type="button"
                  onClick={() => handleGo('activities', 'educational')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.activities.sections.educational}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleGo('activities', 'daily')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.activities.sections.daily}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleGo('activities', 'national')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.activities.sections.national}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleGo('activities', 'cultural')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.activities.sections.cultural}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleGo('activities', 'sports')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.activities.sections.sports}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleGo('events')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.nav.events}
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: Office & Admin */}
          <div className="space-y-3">
            <h4 className="text-xs font-mono uppercase tracking-widest text-[#93C5FD] mb-4">
              {t.footer.officeInfo}
            </h4>
            <p className="text-sm text-white/80 leading-relaxed">
              {pickText(lang, schoolInfo.addressEn, schoolInfo.addressBn)}
            </p>
            {schoolInfo.phone && (
              <p className="text-sm font-mono text-white/85 tabular-nums">
                <a
                  href={`tel:${schoolInfo.phone.replace(/[^+\d]/g, '')}`}
                  className="hover:text-white hover:underline"
                >
                  {schoolInfo.phone}
                </a>
              </p>
            )}
            {schoolInfo.email && (
              <p className="text-sm text-white/80 break-all">
                <a
                  href={`mailto:${schoolInfo.email.trim()}`}
                  className="hover:text-white hover:underline"
                >
                  {schoolInfo.email}
                </a>
              </p>
            )}
            <div className="pt-2">
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#1D4ED8] hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{t.footer.adminLink}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/60">
          <p>
            © {new Date().getFullYear()}{' '}
            {pickText(lang, schoolInfo.schoolNameEn, schoolInfo.schoolNameBn)}.{' '}
            {t.footer.rights}
          </p>
          <button
            type="button"
            onClick={() => handleGo('contact')}
            className="hover:text-white transition-colors cursor-pointer"
          >
            {t.nav.contact}
          </button>
        </div>
      </div>
    </footer>
  );
};
