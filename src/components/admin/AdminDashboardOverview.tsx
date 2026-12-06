import React, { useState } from 'react';
import {
  Activity,
  Award,
  Calendar,
  CalendarClock,
  ClipboardList,
  Database,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Mail,
  Phone,
  Plus,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { UI_COPY } from '../../i18n/translations';

export type AdminTab =
  | 'dashboard'
  | 'notices'
  | 'examRoutines'
  | 'examResults'
  | 'activities'
  | 'events'
  | 'gallery'
  | 'categories'
  | 'schoolInfo'
  | 'admissions'
  | 'messages'
  | 'admins';

interface AdminDashboardOverviewProps {
  onSelectTab: (tab: AdminTab) => void;
}

export const AdminDashboardOverview: React.FC<AdminDashboardOverviewProps> = ({
  onSelectTab,
}) => {
  const {
    lang,
    notices,
    examRoutines,
    examResults,
    activities,
    events,
    gallery,
    categories,
    contactMessages,
    admissionApplications,
    isSuperAdmin,
    schoolInfo,
    schoolInfoExistsInDb,
    seedDefaultDataToFirestore,
  } = useSchool();
  const t = UI_COPY[lang];

  const [seeding, setSeeding] = useState(false);
  const [seedFeedback, setSeedFeedback] = useState<string | null>(null);

  const publishedNotices = notices.filter((n) => n.isPublished).length;
  const documentsCount =
    notices.filter((n) => n.attachmentType !== 'none' && !!n.attachmentUrl)
      .length +
    examRoutines.filter(
      (r) => r.attachmentType !== 'none' && !!r.attachmentUrl
    ).length +
    examResults.filter(
      (r) => r.attachmentType !== 'none' && !!r.attachmentUrl
    ).length;
  const pendingAdmissions = admissionApplications.filter(
    (a) => a.status === 'pending'
  ).length;
  const unreadMessages = contactMessages.filter(
    (m) => m.status === 'unread'
  ).length;

  const stats = [
    {
      label: t.admin.noticesTab,
      value: notices.length,
      sub: `${publishedNotices} ${t.admin.published}`,
      icon: FileText,
      tab: 'notices' as AdminTab,
    },
    {
      label: t.admin.examRoutinesTab,
      value: examRoutines.length,
      sub: `${examRoutines.filter((r) => r.isPublished).length} ${t.admin.published}`,
      icon: CalendarClock,
      tab: 'examRoutines' as AdminTab,
    },
    {
      label: t.admin.examResultsTab,
      value: examResults.length,
      sub: `${examResults.filter((r) => r.isPublished).length} ${t.admin.published}`,
      icon: Award,
      tab: 'examResults' as AdminTab,
    },
    {
      label: t.admin.activitiesTab,
      value: activities.length,
      sub: `${activities.filter((a) => a.isPublished).length} ${t.admin.published}`,
      icon: Activity,
      tab: 'activities' as AdminTab,
    },
    {
      label: t.admin.eventsTab,
      value: events.length,
      sub: `${events.filter((e) => e.isPublished).length} ${t.admin.published}`,
      icon: Calendar,
      tab: 'events' as AdminTab,
    },
    {
      label: t.admin.galleryTab,
      value: gallery.length,
      sub: `${gallery.filter((g) => g.isPublished).length} ${t.admin.published}`,
      icon: ImageIcon,
      tab: 'gallery' as AdminTab,
    },
    {
      label: lang === 'bn' ? 'সংযুক্ত নথি / পিডিএফ' : 'Attached Documents',
      value: documentsCount,
      sub: 'PDF / Image',
      icon: FolderOpen,
      tab: 'notices' as AdminTab,
    },
    {
      label: t.admin.categoriesTab,
      value: categories.length,
      sub: 'Notice · Activity · Gallery',
      icon: Database,
      tab: 'categories' as AdminTab,
    },
    ...(isSuperAdmin
      ? [
          {
            label: t.admin.admissionsTab,
            value: admissionApplications.length,
            sub: `${pendingAdmissions} Pending`,
            icon: ClipboardList,
            tab: 'admissions' as AdminTab,
          },
          {
            label: t.admin.messagesTab,
            value: contactMessages.length,
            sub: `${unreadMessages} Unread`,
            icon: Mail,
            tab: 'messages' as AdminTab,
          },
        ]
      : []),
  ];

  const handleSeed = async () => {
    setSeeding(true);
    setSeedFeedback(null);
    try {
      await seedDefaultDataToFirestore();
      setSeedFeedback(
        lang === 'bn'
          ? 'প্রাথমিক তথ্য সফলভাবে ডাটাবেজে সংরক্ষিত হয়েছে।'
          : 'Default school profile and heritage records synced to Cloud Firestore.'
      );
    } catch (err) {
      setSeedFeedback(
        err instanceof Error ? err.message : 'Failed to sync default data.'
      );
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Database Bootstrap Banner if not yet seeded */}
      {!schoolInfoExistsInDb && (
        <div className="bg-[#1E40AF] text-white p-6 border border-[#1D4ED8] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold">
              {lang === 'bn'
                ? 'ফায়ারস্টোর ডাটাবেজ এখনো প্রাথমিক তথ্য দিয়ে সংযুক্ত হয়নি'
                : 'Initialize Cloud Firestore with Heritage School Content'}
            </h2>
            <p className="text-xs text-white/80 max-w-2xl leading-relaxed">
              {lang === 'bn'
                ? 'বর্তমানে ওয়েবসাইটে প্রদর্শিত প্রাথমিক তথ্যগুলো সরাসরি ডাটাবেজে সংরক্ষণ করতে নিচের বাটনে ক্লিক করুন।'
                : 'Click below to write the 1970 school profile, categories, sample notices, activities, events, and gallery items into Firestore so you can edit or unpublish them directly.'}
            </p>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeed}
            className="px-5 py-2.5 bg-white text-[#0F294D] hover:bg-[#EFF6FF] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            {seeding ? t.admin.seeding : t.admin.seedBtn}
          </button>
        </div>
      )}

      {seedFeedback && (
        <div className="p-4 bg-white border border-[#1D4ED8] text-sm text-[#0F294D]">
          {seedFeedback}
        </div>
      )}

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <button
              key={stat.label}
              type="button"
              onClick={() => onSelectTab(stat.tab)}
              className="bg-white border border-[#DBEAFE] p-5 text-left hover:border-[#1D4ED8] transition-colors cursor-pointer space-y-3"
            >
              <div className="flex items-center justify-between text-neutral-500">
                <span className="text-xs font-medium">{stat.label}</span>
                <Icon className="w-4 h-4 text-[#1D4ED8]" />
              </div>
              <div className="text-3xl font-bold font-mono tabular-nums text-[#0F294D]">
                {stat.value}
              </div>
              <div className="text-xs text-neutral-500 font-mono tabular-nums">
                {stat.sub}
              </div>
            </button>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="bg-white border border-[#DBEAFE] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EFF6FF] pb-4">
          <h3 className="text-base font-bold text-[#0F294D]">
            {lang === 'bn' ? 'দ্রুত কার্যক্রম' : 'Quick Management Actions'}
          </h3>
          {schoolInfoExistsInDb && (
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeed}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
            >
              {seeding ? t.admin.seeding : t.admin.seedBtn}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => onSelectTab('notices')}
            className="px-4 py-3 bg-[#F8FBFF] border border-[#DBEAFE] hover:border-[#1D4ED8] text-left text-sm font-semibold text-[#0F294D] flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#1D4ED8]" />
            <span>{t.admin.noticesTab}</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('examRoutines')}
            className="px-4 py-3 bg-[#F8FBFF] border border-[#DBEAFE] hover:border-[#1D4ED8] text-left text-sm font-semibold text-[#0F294D] flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#1D4ED8]" />
            <span>{t.admin.examRoutinesTab}</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('examResults')}
            className="px-4 py-3 bg-[#F8FBFF] border border-[#DBEAFE] hover:border-[#1D4ED8] text-left text-sm font-semibold text-[#0F294D] flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#1D4ED8]" />
            <span>{t.admin.examResultsTab}</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('activities')}
            className="px-4 py-3 bg-[#F8FBFF] border border-[#DBEAFE] hover:border-[#1D4ED8] text-left text-sm font-semibold text-[#0F294D] flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#1D4ED8]" />
            <span>{t.admin.activitiesTab}</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('events')}
            className="px-4 py-3 bg-[#F8FBFF] border border-[#DBEAFE] hover:border-[#1D4ED8] text-left text-sm font-semibold text-[#0F294D] flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#1D4ED8]" />
            <span>{t.admin.eventsTab}</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('gallery')}
            className="px-4 py-3 bg-[#F8FBFF] border border-[#DBEAFE] hover:border-[#1D4ED8] text-left text-sm font-semibold text-[#0F294D] flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#1D4ED8]" />
            <span>{t.admin.galleryTab}</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('schoolInfo')}
            className="px-4 py-3 bg-[#EFF6FF] border border-[#93C5FD] hover:border-[#1D4ED8] text-left text-sm font-semibold text-[#0F294D] flex items-center gap-2 cursor-pointer sm:col-span-2 lg:col-span-3"
          >
            <Phone className="w-4 h-4 text-[#1D4ED8] shrink-0" />
            <span>
              {lang === 'bn'
                ? 'মোবাইল নাম্বার, ইমেইল ও বিদ্যালয়ের তথ্য পরিবর্তন করুন'
                : 'Edit Website Mobile Number, Email & School Info'}
            </span>
            <span className="ml-auto hidden sm:inline-flex items-center gap-3 text-xs font-mono text-[#1E3A8A]">
              <span>{schoolInfo.phone}</span>
              <span>·</span>
              <span>{schoolInfo.email}</span>
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
