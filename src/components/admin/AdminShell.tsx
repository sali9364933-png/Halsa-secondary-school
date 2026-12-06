import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Award,
  Calendar,
  CalendarClock,
  ClipboardList,
  Eye,
  EyeOff,
  FileText,
  FolderTree,
  Image as ImageIcon,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  MailCheck,
  Menu,
  RefreshCw,
  Settings,
  ShieldAlert,
  ShieldCheck,
  User,
  Users,
  X,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { UI_COPY, pickText } from '../../i18n/translations';
import { ADMIN_USERNAME_DOMAIN, formatAdminIdentity } from '../../lib/firebase';
import { SchoolCrest } from '../SchoolCrest';
import { AdminActivitiesManager } from './AdminActivitiesManager';
import { AdminAdmissionsManager } from './AdminAdmissionsManager';
import { AdminCategoriesManager } from './AdminCategoriesManager';
import {
  AdminDashboardOverview,
  AdminTab,
} from './AdminDashboardOverview';
import { AdminEventsManager } from './AdminEventsManager';
import { AdminExamResultManager } from './AdminExamResultManager';
import { AdminExamRoutineManager } from './AdminExamRoutineManager';
import { AdminGalleryManager } from './AdminGalleryManager';
import {
  AdminMessagesManager,
  AdminUsersManager,
} from './AdminInboxAndAdmins';
import { AdminNoticesManager } from './AdminNoticesManager';
import { AdminSchoolInfoManager } from './AdminSchoolInfoManager';

interface AdminShellProps {
  onExitAdmin: () => void;
}

const ADMIN_TABS: AdminTab[] = [
  'dashboard',
  'notices',
  'examRoutines',
  'examResults',
  'activities',
  'events',
  'gallery',
  'categories',
  'schoolInfo',
  'admissions',
  'messages',
  'admins',
];

function parseAdminTabFromHash(): AdminTab {
  const hash = window.location.hash;
  if (hash.startsWith('#admin/')) {
    const candidate = hash.slice('#admin/'.length) as AdminTab;
    if (ADMIN_TABS.includes(candidate)) {
      return candidate;
    }
  }
  return 'dashboard';
}

export const AdminShell: React.FC<AdminShellProps> = ({ onExitAdmin }) => {
  const {
    lang,
    toggleLang,
    user,
    authReady,
    isAdmin,
    isSuperAdmin,
    authError,
    authNotice,
    signInWithGoogle,
    signInWithPassword,
    resendVerificationEmail,
    refreshAuthSession,
    signOutAdmin,
    schoolInfo,
    contactMessages,
    admissionApplications,
  } = useSchool();
  const t = UI_COPY[lang];

  const [activeTab, setActiveTab] = useState<AdminTab>(() =>
    parseAdminTabFromHash()
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const onHashChange = () => {
      if (
        window.location.hash === '#admin' ||
        window.location.hash.startsWith('#admin/')
      ) {
        setActiveTab(parseAdminTabFromHash());
        setSidebarOpen(false);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authBusy) return;
    setAuthBusy(true);
    try {
      await signInWithPassword(identifier, password);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleResendVerification = async () => {
    if (authBusy) return;
    setAuthBusy(true);
    try {
      await resendVerificationEmail();
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRefreshSession = async () => {
    if (authBusy) return;
    setAuthBusy(true);
    try {
      await refreshAuthSession();
    } finally {
      setAuthBusy(false);
    }
  };

  // Loading Auth Gate
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8FBFF] flex items-center justify-center p-6">
        <div className="text-sm font-mono text-neutral-600">
          Verifying administrator session...
        </div>
      </div>
    );
  }

  // Unauthenticated Login Screen
  if (!user) {
    return (
      <div className="min-h-screen bg-[#0F294D] text-white flex flex-col justify-between p-6">
        <div className="max-w-[1280px] w-full mx-auto flex items-center justify-between">
          <button
            type="button"
            onClick={onExitAdmin}
            className="inline-flex items-center gap-2 text-xs font-semibold text-white/80 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.admin.backToPublic}</span>
          </button>
          <button
            type="button"
            onClick={toggleLang}
            className="px-3.5 py-1.5 border border-white/25 text-xs font-semibold hover:bg-[#1D4ED8] cursor-pointer"
          >
            {t.switchLang}
          </button>
        </div>

        <div className="max-w-md w-full mx-auto bg-white text-[#0F294D] border border-[#DBEAFE] p-7 sm:p-8 space-y-5 my-6">
          <div className="flex items-center gap-4 border-b border-[#EFF6FF] pb-4">
            <SchoolCrest logoUrl={schoolInfo.logoUrl} size={48} />
            <div>
              <p className="text-xs font-mono uppercase tracking-widest text-[#1D4ED8]">
                {t.admin.portalTitle}
              </p>
              <h1 className="font-editorial text-xl font-bold text-[#0F294D]">
                {pickText(
                  lang,
                  schoolInfo.schoolNameEn,
                  schoolInfo.schoolNameBn
                )}
              </h1>
            </div>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-lg font-bold text-[#0F294D]">
              {t.admin.loginHeading}
            </h2>
            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
              {t.admin.loginSub}
            </p>
          </div>

          {authError && (
            <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800 leading-relaxed">
              {authError}
            </div>
          )}

          {authNotice && (
            <div className="p-3 bg-[#EFF6FF] border border-[#93C5FD] text-xs text-[#1E3A8A] leading-relaxed">
              {authNotice}
            </div>
          )}

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-username-email"
                className="block text-xs font-semibold text-[#0F294D]"
              >
                {t.admin.usernameEmailLabel}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#1D4ED8]/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-username-email"
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={t.admin.usernameEmailPlaceholder}
                  required
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#F8FBFF] border border-[#DBEAFE] focus:border-[#1D4ED8] focus:bg-white focus:outline-none text-[#0F294D]"
                />
              </div>
              <p className="text-[11px] text-neutral-500">
                {t.admin.usernameHint}
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold text-[#0F294D]"
              >
                {t.admin.passwordLabel}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#1D4ED8]/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.admin.passwordPlaceholder}
                  required
                  minLength={6}
                  className="w-full pl-9 pr-10 py-2.5 text-sm bg-[#F8FBFF] border border-[#DBEAFE] focus:border-[#1D4ED8] focus:bg-white focus:outline-none text-[#0F294D]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-neutral-500 hover:text-[#1D4ED8] cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-3 px-5 bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>{t.admin.signInPasswordBtn}</span>
            </button>
          </form>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-[#DBEAFE]" />
            <span className="shrink mx-3 text-[11px] font-mono uppercase text-neutral-400">
              {t.admin.orDivider}
            </span>
            <div className="flex-grow border-t border-[#DBEAFE]" />
          </div>

          <button
            type="button"
            disabled={authBusy}
            onClick={() => void signInWithGoogle()}
            className="w-full py-2.5 px-5 bg-[#F8FBFF] hover:bg-[#EFF6FF] border border-[#DBEAFE] hover:border-[#1D4ED8] disabled:opacity-60 text-[#0F294D] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-[#1D4ED8]" />
            <span>{t.admin.signInGoogle}</span>
          </button>
        </div>

        <div className="text-center text-xs text-white/50 font-mono">
          {schoolInfo.schoolNameEn} · Est. {schoolInfo.establishedYear}
        </div>
      </div>
    );
  }

  // Authenticated via real email (Google/Email) without admin doc yet & email not verified
  if (
    !isAdmin &&
    !user.emailVerified &&
    !(user.email || '').endsWith(`@${ADMIN_USERNAME_DOMAIN}`)
  ) {
    return (
      <div className="min-h-screen bg-[#F8FBFF] flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white border border-[#DBEAFE] p-8 space-y-5">
          <div className="flex items-center gap-3 text-[#1D4ED8]">
            <MailCheck className="w-6 h-6 shrink-0" />
            <h1 className="text-lg font-bold text-[#0F294D]">
              {t.admin.verifyTitle}
            </h1>
          </div>
          <p className="text-sm text-neutral-600 leading-relaxed">
            {t.admin.verifyDesc}
          </p>
          <div className="bg-[#F8FBFF] border border-[#DBEAFE] p-4 space-y-1.5 text-xs font-mono">
            <div>
              <span className="text-neutral-500">Email: </span>
              <span className="text-[#0F294D] font-semibold">
                {formatAdminIdentity(user.email)}
              </span>
            </div>
            <div>
              <span className="text-neutral-500">{t.admin.yourUid}: </span>
              <span className="text-[#0F294D] break-all select-all">
                {user.uid}
              </span>
            </div>
          </div>

          {authError && (
            <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800 leading-relaxed">
              {authError}
            </div>
          )}

          {authNotice && (
            <div className="p-3 bg-[#EFF6FF] border border-[#93C5FD] text-xs text-[#1E3A8A] leading-relaxed">
              {authNotice}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void handleRefreshSession()}
              className="px-4 py-2.5 bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{t.admin.refreshVerifyBtn}</span>
            </button>
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void handleResendVerification()}
              className="px-4 py-2.5 border border-[#1D4ED8] text-[#1D4ED8] hover:bg-[#EFF6FF] disabled:opacity-60 text-xs font-semibold cursor-pointer"
            >
              {t.admin.sendVerifyBtn}
            </button>
            <button
              type="button"
              onClick={() => void signOutAdmin()}
              className="px-4 py-2.5 border border-[#DBEAFE] text-xs font-semibold text-[#0F294D] cursor-pointer"
            >
              {t.admin.signOut}
            </button>
            <button
              type="button"
              onClick={onExitAdmin}
              className="px-4 py-2.5 border border-[#DBEAFE] text-xs font-semibold text-[#0F294D] cursor-pointer"
            >
              {t.admin.backToPublic}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Authenticated but NOT authorized Admin
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#F8FBFF] flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white border border-[#DBEAFE] p-8 space-y-5">
          <div className="flex items-center gap-3 text-[#1D4ED8]">
            <ShieldAlert className="w-6 h-6 shrink-0" />
            <h1 className="text-lg font-bold text-[#0F294D]">
              {t.admin.accessDeniedTitle}
            </h1>
          </div>
          <p className="text-sm text-neutral-600 leading-relaxed">
            {t.admin.accessDeniedDesc}
          </p>
          <div className="bg-[#F8FBFF] border border-[#DBEAFE] p-4 space-y-2 text-xs font-mono">
            <div>
              <span className="text-neutral-500">Email: </span>
              <span className="text-[#0F294D] font-semibold">
                {formatAdminIdentity(user.email)}
              </span>
            </div>
            <div>
              <span className="text-neutral-500">{t.admin.yourUid}: </span>
              <span className="text-[#0F294D] break-all select-all">
                {user.uid}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => void signOutAdmin()}
              className="px-4 py-2.5 bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
            >
              {t.admin.signOut}
            </button>
            <button
              type="button"
              onClick={onExitAdmin}
              className="px-4 py-2.5 border border-[#DBEAFE] text-xs font-semibold text-[#0F294D] cursor-pointer"
            >
              {t.admin.backToPublic}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const effectiveTab: AdminTab =
    !isSuperAdmin &&
    (activeTab === 'admissions' ||
      activeTab === 'messages' ||
      activeTab === 'admins')
      ? 'dashboard'
      : activeTab;

  const unreadCount = contactMessages.filter(
    (m) => m.status === 'unread'
  ).length;
  const pendingAdmissionsCount = admissionApplications.filter(
    (a) => a.status === 'pending'
  ).length;

  const navItems: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'dashboard', label: t.admin.dashboard, icon: LayoutDashboard },
    { id: 'notices', label: t.admin.noticesTab, icon: FileText },
    { id: 'examRoutines', label: t.admin.examRoutinesTab, icon: CalendarClock },
    { id: 'examResults', label: t.admin.examResultsTab, icon: Award },
    { id: 'activities', label: t.admin.activitiesTab, icon: Activity },
    { id: 'events', label: t.admin.eventsTab, icon: Calendar },
    { id: 'gallery', label: t.admin.galleryTab, icon: ImageIcon },
    { id: 'categories', label: t.admin.categoriesTab, icon: FolderTree },
    { id: 'schoolInfo', label: t.admin.schoolInfoTab, icon: Settings },
    ...(isSuperAdmin
      ? [
          {
            id: 'admissions' as AdminTab,
            label: t.admin.admissionsTab,
            icon: ClipboardList,
            badge: pendingAdmissionsCount,
          },
          {
            id: 'messages' as AdminTab,
            label: t.admin.messagesTab,
            icon: Mail,
            badge: unreadCount,
          },
          { id: 'admins' as AdminTab, label: t.admin.adminsTab, icon: Users },
        ]
      : []),
  ];

  const handleSelectTab = (tab: AdminTab) => {
    setActiveTab(tab);
    setSidebarOpen(false);
    const targetHash = tab === 'dashboard' ? '#admin' : `#admin/${tab}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="min-h-screen bg-[#F8FBFF] text-[#0F294D] flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <div className="lg:hidden bg-[#0F294D] text-white px-4 h-14 flex items-center justify-between gap-2 border-b border-white/10">
        {effectiveTab !== 'dashboard' ? (
          <button
            type="button"
            onClick={() => handleSelectTab('dashboard')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 px-2.5 py-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>{t.admin.dashboard}</span>
          </button>
        ) : (
          <div className="flex items-center gap-2.5 min-w-0">
            <SchoolCrest logoUrl={schoolInfo.logoUrl} size={30} inverted />
            <span className="text-sm font-bold truncate">
              {t.admin.portalTitle}
            </span>
          </div>
        )}
        <button
          type="button"
          onClick={() => setSidebarOpen((p) => !p)}
          className="p-2 text-white cursor-pointer shrink-0"
          aria-label="Toggle admin menu"
        >
          {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? 'flex' : 'hidden'
        } lg:flex w-full lg:w-[270px] shrink-0 bg-[#0F294D] text-white border-r border-white/10 flex-col justify-between print:hidden`}
      >
        <div className="p-5 space-y-6">
          <div className="hidden lg:flex items-center gap-3 pb-5 border-b border-white/10">
            <SchoolCrest logoUrl={schoolInfo.logoUrl} size={40} inverted />
            <div className="min-w-0">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#93C5FD]">
                {t.admin.portalTitle}
              </div>
              <div className="text-sm font-bold truncate">
                {schoolInfo.schoolNameEn}
              </div>
            </div>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = effectiveTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={`w-full px-3.5 py-2.5 text-left text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1D4ED8] text-white'
                      : 'text-white/75 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="font-mono text-[11px] text-[#93C5FD] tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-5 border-t border-white/10 space-y-3">
          <div className="text-xs text-white/65 truncate">
            {formatAdminIdentity(user.email)}
          </div>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={onExitAdmin}
              className="w-full px-3 py-2 border border-white/20 text-xs font-semibold text-white hover:bg-white/10 flex items-center justify-center gap-2 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t.admin.backToPublic}</span>
            </button>
            <button
              type="button"
              onClick={() => void signOutAdmin()}
              className="w-full px-3 py-2 bg-[#1E40AF] hover:bg-[#1D4ED8] text-xs font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t.admin.signOut}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Viewport */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-[#DBEAFE] px-4 sm:px-6 h-16 flex items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            {effectiveTab !== 'dashboard' && (
              <button
                type="button"
                onClick={() => handleSelectTab('dashboard')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8] text-xs font-semibold shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t.admin.dashboard}</span>
              </button>
            )}
            <div className="text-xs font-mono text-neutral-500 truncate">
              <button
                type="button"
                onClick={() => handleSelectTab('dashboard')}
                className="hover:text-[#1D4ED8] cursor-pointer"
              >
                {t.admin.dashboard}
              </button>{' '}
              /{' '}
              <span className="text-[#0F294D] font-semibold">
                {navItems.find((i) => i.id === effectiveTab)?.label}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              className="px-3 py-1.5 border border-[#DBEAFE] text-xs font-semibold hover:border-[#1D4ED8] cursor-pointer"
            >
              {t.switchLang}
            </button>
            <button
              type="button"
              onClick={onExitAdmin}
              className="px-3.5 py-1.5 bg-[#0F294D] text-white text-xs font-semibold hover:bg-[#1D4ED8] cursor-pointer hidden sm:inline-flex"
            >
              {t.admin.backToPublic}
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-[1200px] w-full">
          {effectiveTab === 'dashboard' && (
            <AdminDashboardOverview onSelectTab={handleSelectTab} />
          )}
          {effectiveTab === 'notices' && <AdminNoticesManager />}
          {effectiveTab === 'examRoutines' && <AdminExamRoutineManager />}
          {effectiveTab === 'examResults' && <AdminExamResultManager />}
          {effectiveTab === 'activities' && <AdminActivitiesManager />}
          {effectiveTab === 'events' && <AdminEventsManager />}
          {effectiveTab === 'gallery' && <AdminGalleryManager />}
          {effectiveTab === 'categories' && <AdminCategoriesManager />}
          {effectiveTab === 'schoolInfo' && <AdminSchoolInfoManager />}
          {isSuperAdmin && effectiveTab === 'admissions' && (
            <AdminAdmissionsManager />
          )}
          {isSuperAdmin && effectiveTab === 'messages' && (
            <AdminMessagesManager />
          )}
          {isSuperAdmin && effectiveTab === 'admins' && <AdminUsersManager />}
        </main>
      </div>
    </div>
  );
};
