import {
  ActivityRecord,
  CategoryRecord,
  EventRecord,
  ExamResultRecord,
  ExamRoutineRecord,
  GalleryItemRecord,
  NoticeRecord,
  SchoolInfo,
} from '../types/school';

export const SCHOOL_PHOTOS = {
  mainGate:
    '/assets/aistudio/IMG_d0b8ff53-23ae-412e-864f-a2da476806e9_8eff8ed3.jpg',
  academicBuilding:
    '/assets/aistudio/IMG_521f89c4-c56f-4abd-bc1c-7ebf28de8c5e_b8ad4b6c.jpg',
  prizeCeremony:
    '/assets/aistudio/IMG_b6935834-6441-439d-834f-b0c0ec06dab7_37ca3876.jpg',
  feb21Tribute:
    '/assets/aistudio/IMG_9a4087d6-87c9-4c45-8e13-e8a5cbc9d80a_8d4614f6.jpg',
  march26Rally:
    '/assets/aistudio/IMG_3c20f837-13fb-4fdd-b77c-92e0f14b80f4_f537dc1f.jpg',
  headteacher:
    '/assets/aistudio/FB_IMG_1796230986678_0e7b9a9e.jpg',
  discussionAssembly:
    '/assets/aistudio/FB_IMG_1796231038134_dd8ceeed.jpg',
  facultyExcursion:
    '/assets/aistudio/FB_IMG_1796230710835_34779156.jpg',
  morningAssembly:
    '/assets/aistudio/FB_IMG_1796230793636_8ffb3026.jpg',
  cricketTeam:
    '/assets/aistudio/FB_IMG_1796230855743_cce7c21d.jpg',
  cricketMatch:
    '/assets/aistudio/FB_IMG_1796230999791_b779cac9.jpg',
  meritoriousStudents:
    '/assets/aistudio/FB_IMG_1796230817537_1597954a.jpg',
  teachersTourMazar:
    '/assets/aistudio/FB_IMG_1796232379737_4b23cb9d.jpg',
  teachersTourRiver:
    '/assets/aistudio/FB_IMG_1796232364181_104412d3.jpg',
  teachersTourTeaHill:
    '/assets/aistudio/FB_IMG_1796232411101_6ddbbe10.jpg',
  teachersTourTeaGardenGroup:
    '/assets/aistudio/FB_IMG_1796232397661_26900ffb.jpg',
};

export function replaceLegacyImageUrl(url?: string): string {
  if (!url) return '';
  if (url.includes('school_campus_hero')) return SCHOOL_PHOTOS.mainGate;
  if (url.includes('school_science_lab')) return SCHOOL_PHOTOS.academicBuilding;
  if (url.includes('school_national_celebration')) return SCHOOL_PHOTOS.feb21Tribute;
  if (url.includes('school_cultural_program')) return SCHOOL_PHOTOS.prizeCeremony;
  if (url.includes('school_sports_day')) return SCHOOL_PHOTOS.march26Rally;
  if (url.includes('headteacher_portrait')) return SCHOOL_PHOTOS.headteacher;
  return url;
}

export const DEFAULT_LOGO_URL =
  '/assets/aistudio/IMG_6837f44b-628d-466f-8dd6-13a911decc55_809ebde0.jpg';

export const DEFAULT_SCHOOL_INFO: SchoolInfo = {
  schoolNameEn: 'HALSA SECONDARY SCHOOL',
  schoolNameBn: 'হালসা মাধ্যমিক বিদ্যালয়',
  establishedYear: '1970',
  eiin: '115482',
  mottoEn: 'Knowledge · Discipline · Character Since 1970',
  mottoBn: 'জ্ঞান · শৃঙ্খলা · চরিত্র — স্থাপিত ১৯৭০',
  logoUrl: DEFAULT_LOGO_URL,
  heroImageUrl: SCHOOL_PHOTOS.mainGate,
  heroSubtitleEn:
    'Educating generations across Science, Humanities, and Business Studies with moral rigor, civic pride, and academic distinction for over five decades.',
  heroSubtitleBn:
    '১৯৭০ সাল থেকে বিজ্ঞান, মানবিক ও ব্যবসায় শিক্ষা শাখায় নৈতিকতা, শৃঙ্খলা এবং একাডেমিক উৎকর্ষতার সাথে প্রজন্মের পর প্রজন্মকে আলোকিত করে চলেছে।',
  welcomeTitleEn: 'A Legacy of Rigorous Learning & Civic Integrity',
  welcomeTitleBn: 'জ্ঞানচর্চা ও নৈতিক উৎকর্ষের অর্ধশতাব্দীর ঐতিহ্য',
  welcomeMessageEn:
    'Welcome to Halsa Secondary School. Since our founding in 1970, our mission has been steadfast: to nurture curious minds, build disciplined character, and empower every student from our community to excel in higher education and responsible citizenship. Our dedicated faculty combine time-tested academic foundations with laboratory inquiry, debate, athletics, and national cultural expression.',
  welcomeMessageBn:
    'হালসা মাধ্যমিক বিদ্যালয়ে আপনাকে স্বাগতম। ১৯৭০ সালে প্রতিষ্ঠার পর থেকেই আমাদের লক্ষ্য অটুট: শিক্ষার্থীদের কৌতূহলী মনন গঠন, সুশৃঙ্খল চরিত্র নির্মাণ এবং উচ্চশিক্ষা ও সুনাগরিক হিসেবে গড়ে ওঠার জন্য প্রস্তুত করা। আমাদের নিবেদিতপ্রাণ শিক্ষকমণ্ডলী পাঠ্যবইয়ের পাশাপাশি বিজ্ঞানাগার, বিতর্ক, ক্রীড়া ও জাতীয় সাংস্কৃতিক চর্চার মাধ্যমে শিক্ষার্থীদের পূর্ণাঙ্গ বিকাশ নিশ্চিত করেন।',
  headteacherNameEn: 'Md. Abdus Salam',
  headteacherNameBn: 'মোঃ আব্দুছ ছালাম',
  headteacherTitleEn: 'Headteacher, Halsa Secondary School',
  headteacherTitleBn: 'প্রধান শিক্ষক, হালসা মাধ্যমিক বিদ্যালয়',
  headteacherPhotoUrl: SCHOOL_PHOTOS.headteacher,
  aboutEn:
    'Established in 1970 at Halsa Bazar, Mirpur, Kushtia, Halsa Secondary School stands as a pillar of secondary education in the region. Affiliated with the Board of Intermediate and Secondary Education, the institution offers structured instruction from Grade VI through Grade X across Science, Humanities, and Business Studies. Our campus features dedicated classrooms, science facilities, scouting, and active national and cultural programs.',
  aboutBn:
    '১৯৭০ সালে কুষ্টিয়া জেলার মিরপুর উপজেলার হালসা বাজারে প্রতিষ্ঠিত হালসা মাধ্যমিক বিদ্যালয় অত্র অঞ্চলের অন্যতম ঐতিহ্যবাহী ও স্বনামধন্য বিদ্যাপীঠ। মাধ্যমিক ও উচ্চ মাধ্যমিক শিক্ষা বোর্ডের অধিভুক্ত এই প্রতিষ্ঠানে ষষ্ঠ থেকে দশম শ্রেণি পর্যন্ত বিজ্ঞান, মানবিক ও ব্যবসায় শিক্ষা শাখায় পাঠদান করা হয়। আমাদের ক্যাম্পাসে সুশৃঙ্খল শ্রেণিকক্ষ, স্কাউটিং, বিজ্ঞানাগার ও নিয়মিত জাতীয় ও সাংস্কৃতিক কার্যক্রম পরিচালিত হয়।',
  historyIntroEn:
    'Founded in 1970 by visionary educators and community elders of Halsa Bazar, Mirpur, Kushtia, the school began with modest classrooms and a resolute commitment to rural enlightenment. Over 56 years, alumni have risen to serve as physicians, engineers, educators, civil servants, and community leaders.',
  historyIntroBn:
    '১৯৭০ সালে মিরপুর, কুষ্টিয়ার হালসা বাজারের শিক্ষানুরাগী ব্যক্তিত্ব ও গণ্যমান্য প্রবীণদের ঐকান্তিক প্রচেষ্টায় এই বিদ্যালয়ের যাত্রা শুরু হয়। বিগত পাঁচ দশকের বেশি সময়ে এই বিদ্যাপীঠের অসংখ্য প্রাক্তন শিক্ষার্থী চিকিৎসক, প্রকৌশলী, শিক্ষক, সরকারি কর্মকর্তা এবং সমাজের বিভিন্ন স্তরে নেতৃত্ব দিয়ে বিদ্যালয়ের মুখ উজ্জ্বল করেছেন।',
  historyMilestones: [
    {
      year: '1970',
      titleEn: 'Foundation of Halsa Secondary School',
      titleBn: 'হালসা মাধ্যমিক বিদ্যালয়ের ভিত্তিপ্রস্তর স্থাপন',
      detailEn:
        'Community founders and local educators established the school in Halsa Bazar, Mirpur, Kushtia to bring quality secondary education to the region.',
      detailBn:
        'স্থানীয় শিক্ষানুরাগী ও সমাজসেবীদের উদ্যোগে হালসা বাজার, মিরপুর, কুষ্টিয়ায় বিদ্যালয়টি প্রতিষ্ঠিত হয়।',
    },
    {
      year: '1978',
      titleEn: 'Board Recognition & Science Stream',
      titleBn: 'শিক্ষা বোর্ডের স্বীকৃতি ও বিজ্ঞান শাখা চালু',
      detailEn:
        'Received permanent secondary board affiliation and inaugurated the dedicated Science Wing with physics and chemistry apparatus.',
      detailBn:
        'মাধ্যমিক শিক্ষা বোর্ডের স্থায়ী স্বীকৃতি লাভ এবং পদার্থ ও রসায়ন যন্ত্রপাতিসহ বিজ্ঞান শাখার আনুষ্ঠানিক যাত্রা শুরু।',
    },
    {
      year: '1998',
      titleEn: 'Two-Story Academic Building Expansion',
      titleBn: 'দ্বিতল একাডেমিক ভবন সম্প্রসারণ',
      detailEn:
        'Expanded the campus with a two-story academic block and dedicated central assembly courtyard.',
      detailBn:
        'শিক্ষার্থীদের ক্রমবর্ধমান চাহিদা পূরণে দ্বিতল একাডেমিক ভবন এবং প্রাত্যহিক সমাবেশ প্রাঙ্গণ নির্মাণ।',
    },
    {
      year: '2016',
      titleEn: 'Digital Classroom & ICT Integration',
      titleBn: 'ডিজিটাল শ্রেণিকক্ষ ও আইসিটি শিক্ষা',
      detailEn:
        'Equipped multimedia classrooms and scouting/co-curricular programs to modernize student development.',
      detailBn:
        'মাল্টিমিডিয়া শ্রেণিকক্ষ, স্কাউটিং ও সহশিক্ষা কার্যক্রম জোরদার করার মাধ্যমে আধুনিক শিক্ষার প্রসার।',
    },
    {
      year: '2026',
      titleEn: '56 Years of Academic Excellence',
      titleBn: 'গৌরবময় ৫৬ বছর পূর্তি ও আধুনিকায়ন',
      detailEn:
        'Celebrating over half a century of strong SSC results, national observances, and community leadership in Kushtia.',
      detailBn:
        'এসএসসি পরীক্ষায় ধারাবাহিক সাফল্য, জাতীয় দিবস উদযাপন ও সামাজিক নেতৃত্বের অর্ধশতাব্দীর বেশি সময়ের পথচলা।',
    },
  ],
  addressEn: 'Halsa Bazar, Mirpur, Kushtia, Bangladesh',
  addressBn: 'হালসা বাজার, মিরপুর, কুষ্টিয়া, বাংলাদেশ',
  phone: '+880 1711-001970',
  email: 'office@halsasecondary.edu.bd',
  officeHoursEn: 'Sunday – Thursday · 09:00 AM – 04:00 PM',
  officeHoursBn: 'রবিবার – বৃহস্পতিবার · সকাল ০৯:০০ – বিকাল ০৪:০০',
  statsStudents: '940+',
  statsTeachers: '32',
  statsPassRate: '98.4%',
  statsFoundedYear: '1970',
};

export const DEFAULT_CATEGORIES: CategoryRecord[] = [
  { id: 'cat_notice_academic', nameEn: 'Academic', nameBn: 'একাডেমিক', slug: 'academic', scope: 'notice', createdBy: 'system' },
  { id: 'cat_notice_exam', nameEn: 'Examination', nameBn: 'পরীক্ষা', slug: 'examination', scope: 'notice', createdBy: 'system' },
  { id: 'cat_notice_admission', nameEn: 'Admission', nameBn: 'ভর্তি', slug: 'admission', scope: 'notice', createdBy: 'system' },
  { id: 'cat_notice_holiday', nameEn: 'Holiday & Circular', nameBn: 'ছুটি ও বিজ্ঞপ্তি', slug: 'holiday', scope: 'notice', createdBy: 'system' },
  { id: 'cat_activity_stem', nameEn: 'STEM & Lab', nameBn: 'বিজ্ঞান ও ল্যাব', slug: 'stem-lab', scope: 'activity', createdBy: 'system' },
  { id: 'cat_activity_routine', nameEn: 'Daily Schedule', nameBn: 'দৈনন্দিন সূচি', slug: 'daily-schedule', scope: 'activity', createdBy: 'system' },
  { id: 'cat_activity_civic', nameEn: 'Civic & National', nameBn: 'জাতীয় ও নাগরিক', slug: 'civic-national', scope: 'activity', createdBy: 'system' },
  { id: 'cat_activity_arts', nameEn: 'Arts & Culture', nameBn: 'শিল্প ও সংস্কৃতি', slug: 'arts-culture', scope: 'activity', createdBy: 'system' },
  { id: 'cat_activity_athletics', nameEn: 'Athletics & Scouts', nameBn: 'ক্রীড়া ও স্কাউটস', slug: 'athletics', scope: 'activity', createdBy: 'system' },
  { id: 'cat_activity_honors', nameEn: 'Honors & Awards', nameBn: 'সম্মাননা ও পুরস্কার', slug: 'honors', scope: 'activity', createdBy: 'system' },
  { id: 'cat_gallery_campus', nameEn: 'Campus Life', nameBn: 'ক্যাম্পাস জীবন', slug: 'campus-life', scope: 'gallery', createdBy: 'system' },
  { id: 'cat_gallery_events', nameEn: 'Events & Programs', nameBn: 'অনুষ্ঠান ও কর্মসূচি', slug: 'events-programs', scope: 'gallery', createdBy: 'system' },
  { id: 'cat_gallery_national', nameEn: 'National Observances', nameBn: 'জাতীয় দিবস', slug: 'national-observances', scope: 'gallery', createdBy: 'system' },
];

export const DEFAULT_NOTICES: NoticeRecord[] = [
  {
    id: 'notice_ssc_2027_prep',
    titleEn: 'SSC 2027 Model Test Routine & Practical Schedule Published',
    titleBn: 'এসএসসি ২০২৭ মডেল টেস্ট রুটিন ও ব্যবহারিক পরীক্ষার সময়সূচি প্রকাশিত',
    summaryEn:
      'All Grade X examinees in Science, Humanities, and Business Studies are advised to collect their admit slips from the academic office.',
    summaryBn:
      'বিজ্ঞান, মানবিক ও ব্যবসায় শিক্ষা শাখার দশম শ্রেণির সকল পরীক্ষার্থীদের একাডেমিক অফিস থেকে প্রবেশপত্র সংগ্রহের নির্দেশ দেওয়া হলো।',
    contentEn:
      'The Academic Council of Halsa Secondary School has finalized the Model Test examination timetable beginning 15 January 2027. Morning assembly starts at 09:30 AM and examinations commence at 10:00 AM sharp. Practical notebooks must be signed by respective subject teachers before 10 January.',
    contentBn:
      'হালসা মাধ্যমিক বিদ্যালয়ের একাডেমিক কাউন্সিল ২০২৭ সালের ১৫ জানুয়ারি থেকে শুরু হতে যাওয়া মডেল টেস্টের চূড়ান্ত সময়সূচি নির্ধারণ করেছে। সকাল ০৯:৩০ মিনিটে প্রাত্যহিক সমাবেশ এবং সকাল ১০:০০ টায় পরীক্ষা শুরু হবে। ব্যবহারিক খাতা ১০ জানুয়ারির মধ্যে সংশ্লিষ্ট বিষয় শিক্ষকের নিকট স্বাক্ষর করিয়ে নিতে হবে।',
    category: 'Examination',
    publishedDate: '2026-12-01',
    attachmentUrl: '',
    attachmentName: '',
    attachmentType: 'none',
    isPinned: true,
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'notice_victory_day_2026',
    titleEn: 'Celebration of Great Victory Day — 16 December 2026 Program Circular',
    titleBn: 'মহান বিজয় দিবস ১৬ ডিসেম্বর ২০২৬ উদযাপন সংক্রান্ত বিজ্ঞপ্তি',
    summaryEn:
      'Flag hoisting at sunrise, Shaheed Minar floral tribute, art competition, and discussion assembly in the school courtyard.',
    summaryBn:
      'সূর্যোদয়ের সাথে সাথে জাতীয় পতাকা উত্তোলন, শহিদ মিনারে পুষ্পস্তবক অর্পণ, চিত্রাঙ্কন প্রতিযোগিতা ও আলোচনা সভা অনুষ্ঠিত হবে।',
    contentEn:
      'All students, teachers, and Guardians Committee members are cordially invited to attend the Great Victory Day observance on 16 December 2026 at 07:30 AM in full school uniform.',
    contentBn:
      'আগামী ১৬ ডিসেম্বর ২০২৬ মহান বিজয় দিবস যথাযোগ্য মর্যাদায় উদযাপন উপলক্ষে সকাল ০৭:৩০ মিনিটে বিদ্যালয় প্রাঙ্গণে সকল শিক্ষার্থী, শিক্ষক ও অভিভাবকদের উপস্থিত থাকার জন্য অনুরোধ করা হলো।',
    category: 'Holiday & Circular',
    publishedDate: '2026-11-28',
    attachmentUrl: SCHOOL_PHOTOS.feb21Tribute,
    attachmentName: 'School_National_Observance.jpg',
    attachmentType: 'image',
    isPinned: true,
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'notice_admission_2027',
    titleEn: 'New Academic Session 2027 Admission Notice (Grades VI – IX)',
    titleBn: 'নতুন শিক্ষাবর্ষ ২০২৭ ভর্তি বিজ্ঞপ্তি (ষষ্ঠ – নবম শ্রেণি)',
    summaryEn:
      'Admission forms for the 2027 academic session are available at the main office Sunday through Thursday between 09:00 AM and 03:00 PM.',
    summaryBn:
      '২০২৭ শিক্ষাবর্ষে ষষ্ঠ থেকে নবম শ্রেণিতে ভর্তির আবেদন ফরম রবিবার থেকে বৃহস্পতিবার সকাল ০৯:০০ থেকে বিকাল ০৩:০০ পর্যন্ত অফিস থেকে সংগ্রহ করা যাবে।',
    contentEn:
      'Prospective students must submit two passport photographs, birth registration copy, and previous school transfer certificate/transcript along with the completed admission form.',
    contentBn:
      'আগ্রহী শিক্ষার্থীদের পূরণকৃত ভর্তি ফরমের সাথে দুই কপি পাসপোর্ট সাইজের ছবি, জন্ম নিবন্ধন সনদের ফটোকপি ও পূর্ববর্তী বিদ্যালয়ের প্রত্যয়নপত্র জমা দিতে হবে।',
    category: 'Admission',
    publishedDate: '2026-11-20',
    attachmentUrl: '',
    attachmentName: '',
    attachmentType: 'none',
    isPinned: false,
    isPublished: true,
    authorId: 'system',
  },
];

export const DEFAULT_ACTIVITIES: ActivityRecord[] = [
  {
    id: 'act_edu_science',
    section: 'educational',
    category: 'STEM & Lab',
    titleEn: 'Structured Secondary Academics & Classroom Learning',
    titleBn: 'নিয়মিত মাধ্যমিক পাঠদান ও শ্রেণিকক্ষ শিক্ষা কার্যক্রম',
    descriptionEn:
      'Comprehensive classroom instruction from Grade VI to Grade X in Science, Humanities, and Business Studies in our main two-story academic building.',
    descriptionBn:
      'মূল দ্বিতল একাডেমিক ভবনে ষষ্ঠ থেকে দশম শ্রেণি পর্যন্ত বিজ্ঞান, মানবিক ও ব্যবসায় শিক্ষা শাখায় সুশৃঙ্খল ও মানসম্মত পাঠদান।',
    activityDate: '2026-11-18',
    imageUrl: SCHOOL_PHOTOS.academicBuilding,
    badgeTextEn: 'Academic Block',
    badgeTextBn: 'একাডেমিক ভবন',
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'act_edu_debate',
    section: 'educational',
    category: 'Academic',
    titleEn: 'Inter-House Bengali & English Debate Club',
    titleBn: 'আন্তঃহাউস বাংলা ও ইংরেজি বিতর্ক ক্লাব',
    descriptionEn:
      'Structured parliamentary and traditional debate training every Thursday afternoon to sharpen critical reasoning and public speaking.',
    descriptionBn:
      'শিক্ষার্থীদের যুক্তিবোধ ও বাগ্মিতা বিকাশের লক্ষ্যে প্রতি বৃহস্পতিবার বিকালে বাংলা ও ইংরেজি বিতর্ক অনুশীলন অনুষ্ঠিত হয়।',
    activityDate: '2026-11-10',
    imageUrl: SCHOOL_PHOTOS.mainGate,
    badgeTextEn: 'Weekly Club',
    badgeTextBn: 'সাপ্তাহিক ক্লাব',
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'act_daily_assembly',
    section: 'daily',
    category: 'Daily Schedule',
    titleEn: 'Morning Assembly & National Oath',
    titleBn: 'প্রাত্যহিক সমাবেশ ও শপথ পাঠ',
    descriptionEn:
      'All students gather in the central courtyard for recitation from holy scriptures, national anthem, physical drill, and daily announcements.',
    descriptionBn:
      'বিদ্যালয় প্রাঙ্গণে পবিত্র ধর্মগ্রন্থ থেকে পাঠ, জাতীয় সংগীত, শপথ বাক্য পাঠ ও শরীরচর্চার মাধ্যমে দিনের কার্যক্রম শুরু হয়।',
    timeSlot: '09:30 AM – 09:55 AM',
    imageUrl: SCHOOL_PHOTOS.morningAssembly,
    badgeTextEn: 'Sun – Thu',
    badgeTextBn: 'রবি – বৃহঃ',
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'act_daily_classes',
    section: 'daily',
    category: 'Daily Schedule',
    titleEn: 'Core Academic Periods & Laboratory Hours',
    titleBn: 'নিয়মিত শ্রেণি পাঠদান ও ল্যাবরেটরি সেশন',
    descriptionEn:
      'Six structured 45-minute academic periods covering Mathematics, Sciences, Bangla, English, ICT, and Social Studies with midday tiffin break.',
    descriptionBn:
      'গণিত, বিজ্ঞান, বাংলা, ইংরেজি, আইসিটি ও সমাজবিজ্ঞান বিষয়ের নির্ধারিত ৬টি পিরিয়ড ও মধ্যবর্তী টিফিন বিরতিসহ পাঠদান।',
    timeSlot: '10:00 AM – 03:30 PM',
    badgeTextEn: '6 Periods',
    badgeTextBn: '৬টি পিরিয়ড',
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'act_national_shaheed',
    section: 'national',
    category: 'Civic & National',
    titleEn: '21st February International Mother Language Day Tribute',
    titleBn: 'মহান ২১শে ফেব্রুয়ারি শহিদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবস',
    descriptionEn:
      'Students, scouts, and teachers march in solemn morning procession from the school gate with floral wreaths to honor the 1952 Language Martyrs.',
    descriptionBn:
      'বিদ্যালয়ের প্রধান ফটক থেকে প্রভাতফেরি ও পুষ্পস্তবক অর্পণের মাধ্যমে ১৯৫২ সালের ভাষা শহিদদের প্রতি গভীর শ্রদ্ধা নিবেদন।',
    activityDate: '2026-02-21',
    imageUrl: SCHOOL_PHOTOS.feb21Tribute,
    badgeTextEn: '21 February',
    badgeTextBn: '২১শে ফেব্রুয়ারি',
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'act_national_independence',
    section: 'national',
    category: 'Civic & National',
    titleEn: '26th March Independence & National Day Rally',
    titleBn: '২৬শে মার্চ মহান স্বাধীনতা ও জাতীয় দিবস র‍্যালি ও আলোচনা',
    descriptionEn:
      'Independence Day discussion, colorful rally led by school scouts, faculty, and local freedom fighters, followed by art and essay competitions.',
    descriptionBn:
      'মহান স্বাধীনতা ও জাতীয় দিবস উপলক্ষে স্কাউট দল, শিক্ষকবৃন্দ ও বীর মুক্তিযোদ্ধাদের অংশগ্রহণে বর্ণাঢ্য র‍্যালি, আলোচনা ও চিত্রাঙ্কন প্রতিযোগিতা।',
    activityDate: '2026-03-26',
    imageUrl: SCHOOL_PHOTOS.march26Rally,
    badgeTextEn: '26 March',
    badgeTextBn: '২৬শে মার্চ',
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'act_national_nov7',
    section: 'national',
    category: 'Civic & National',
    titleEn: '7th November National Solidarity Discussion Assembly',
    titleBn: '৭ই নভেম্বর জাতীয় বিপ্লব ও সংহতি দিবস আলোচনা সভা',
    descriptionEn:
      'Teachers, alumni, and students convened in the main hall for civic reflections and speeches marking National Revolution & Solidarity Day.',
    descriptionBn:
      'বিদ্যালয়ের শিক্ষকবৃন্দ ও শিক্ষার্থীদের অংশগ্রহণে ৭ই নভেম্বর জাতীয় বিপ্লব ও সংহতি দিবস উপলক্ষে আলোচনা সভা।',
    activityDate: '2026-11-07',
    imageUrl: SCHOOL_PHOTOS.discussionAssembly,
    badgeTextEn: '7 November',
    badgeTextBn: '৭ই নভেম্বর',
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'act_cultural_annual',
    section: 'cultural',
    category: 'Arts & Culture',
    titleEn: 'Annual Cultural & Prize Distribution Ceremony',
    titleBn: 'বার্ষিক সাংস্কৃতিক ও পুরস্কার বিতরণী অনুষ্ঠান',
    descriptionEn:
      'Honoring talented students with awards and trophies in poetry recitation, debate, drawing, and cultural performances in the presence of community guests.',
    descriptionBn:
      'অতিথি ও শিক্ষকমণ্ডলীর উপস্থিতিতে কবিতা আবৃত্তি, চিত্রাঙ্কন, বিতর্ক ও সাংস্কৃতিক প্রতিযোগিতায় বিজয়ী শিক্ষার্থীদের মাঝে পুরস্কার বিতরণ।',
    activityDate: '2026-03-26',
    imageUrl: SCHOOL_PHOTOS.prizeCeremony,
    badgeTextEn: 'Prize Giving',
    badgeTextBn: 'পুরস্কার বিতরণ',
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'act_cultural_faculty_fellowship',
    section: 'cultural',
    category: 'Arts & Culture',
    titleEn: 'Faculty Fellowship & Educational Excursion',
    titleBn: 'শিক্ষকমণ্ডলীর সৌহার্দ্যপূর্ণ মিলনমেলা ও শিক্ষা সফর',
    descriptionEn:
      'Annual teachers fellowship outing strengthening camaraderie, mentorship culture, and shared commitment across academic departments.',
    descriptionBn:
      'বিদ্যালয়ের শিক্ষকদের মধ্যে পারস্পরিক সৌহার্দ্য ও শিক্ষামূলক অভিজ্ঞতা বিনিময়ের লক্ষ্যে বার্ষিক শিক্ষা সফর ও মিলনমেলা।',
    activityDate: '2026-10-24',
    imageUrl: SCHOOL_PHOTOS.facultyExcursion,
    badgeTextEn: 'Faculty',
    badgeTextBn: 'শিক্ষকমণ্ডলী',
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'act_cultural_teachers_sylhet_tour',
    section: 'cultural',
    category: 'Arts & Culture',
    titleEn: 'Teachers Educational Tour — Sylhet Tea Gardens & Heritage Sites',
    titleBn: 'শিক্ষকদের আনন্দ ভ্রমণ — সিলেট চা বাগান ও ঐতিহাসিক স্থান',
    descriptionEn:
      'Faculty members of Halsa Secondary School exploring Sylhet tea estates, Hazrat Shah Paran (R.) Mazar Sharif, and natural river valleys during the annual teachers retreat.',
    descriptionBn:
      'হালসা মাধ্যমিক বিদ্যালয়ের শিক্ষকমণ্ডলীর সিলেট চা বাগান, হযরত শাহপরাণ (রঃ) মাজার শরীফ এবং পাহাড়ি নদী ভ্রমণের আনন্দঘন মুহূর্ত।',
    activityDate: '2026-11-12',
    imageUrl: SCHOOL_PHOTOS.teachersTourTeaGardenGroup,
    badgeTextEn: 'Teachers Tour',
    badgeTextBn: 'শিক্ষকদের ভ্রমণ',
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'act_sports_annual',
    section: 'sports',
    category: 'Athletics & Scouts',
    titleEn: 'School Cricket Squad & Friendly Tournament',
    titleBn: 'বিদ্যালয় ক্রিকেট দল ও প্রীতি ক্রিকেট টুর্নামেন্ট',
    descriptionEn:
      'Student cricketers alongside faculty and guests celebrating sportsmanship at the school playground cricket tournament.',
    descriptionBn:
      'শিক্ষকমণ্ডলী ও অতিথিদের উপস্থিতিতে বিদ্যালয়ের নিজস্ব ক্রিকেট দলের অংশগ্রহণে প্রীতি ক্রিকেট ম্যাচ ও ক্রীড়া উৎসব।',
    activityDate: '2026-11-08',
    imageUrl: SCHOOL_PHOTOS.cricketTeam,
    badgeTextEn: 'Cricket Team',
    badgeTextBn: 'ক্রিকেট দল',
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'act_sports_cricket_match',
    section: 'sports',
    category: 'Athletics & Scouts',
    titleEn: 'Friendly Cricket Match on School Playground',
    titleBn: 'শহিদ মিনার প্রাঙ্গণে প্রীতি ক্রিকেট ম্যাচ',
    descriptionEn:
      'Inter-house and faculty-student friendly cricket match held on the main Halsa Secondary School field.',
    descriptionBn:
      'হালসা মাধ্যমিক বিদ্যালয়ের খেলার মাঠে শহিদ মিনার সংলগ্ন পিচে উত্তেজনাপূর্ণ প্রীতি ক্রিকেট ম্যাচ।',
    activityDate: '2026-11-08',
    imageUrl: SCHOOL_PHOTOS.cricketMatch,
    badgeTextEn: 'Playground',
    badgeTextBn: 'খেলার মাঠ',
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'act_ach_ssc',
    section: 'achievement',
    category: 'Honors & Awards',
    titleEn: '98.4% SSC Pass Rate & Meritorious Prize Winners',
    titleBn: 'এসএসসি পরীক্ষায় ৯৮.৪% পাশ ও মেধাবী শিক্ষার্থীদের সম্মাননা',
    descriptionEn:
      'Halsa Secondary School continues its proud record of board examination excellence and co-curricular awards across Mirpur Upazila, Kushtia.',
    descriptionBn:
      'মিরপুর উপজেলা, কুষ্টিয়ায় বোর্ড পরীক্ষার ফলাফল এবং সহশিক্ষা প্রতিযোগিতায় ধারাবাহিক সাফল্য ও কৃতিত্ব অর্জন।',
    activityDate: '2026-05-14',
    imageUrl: SCHOOL_PHOTOS.meritoriousStudents,
    badgeTextEn: 'Board Merit',
    badgeTextBn: 'বোর্ড মেধাতালিকা',
    isPublished: true,
    authorId: 'system',
  },
];

export const DEFAULT_EVENTS: EventRecord[] = [
  {
    id: 'evt_victory_day_2026',
    titleEn: 'Great Victory Day Commemoration & Cultural Assembly',
    titleBn: 'মহান বিজয় দিবস স্মরণ ও সাংস্কৃতিক অনুষ্ঠান',
    descriptionEn:
      'Full-day tribute featuring sunrise flag hoisting, freedom fighter felicitation, student essay competition, and patriotic chorus.',
    descriptionBn:
      'সূর্যোদয়ে জাতীয় পতাকা উত্তোলন, বীর মুক্তিযোদ্ধা সংবর্ধনা, রচনা প্রতিযোগিতা ও দেশাত্মবোধক সাংস্কৃতিক পরিবেশনা।',
    eventDate: '2026-12-16',
    eventTime: '07:30 AM – 01:00 PM',
    venueEn: 'Halsa Secondary School Campus',
    venueBn: 'হালসা মাধ্যমিক বিদ্যালয় প্রাঙ্গণ',
    category: 'National Observance',
    imageUrl: SCHOOL_PHOTOS.feb21Tribute,
    isFeatured: true,
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'evt_independence_day_2027',
    titleEn: '26 March Independence Day Rally, Drawing & Prize Ceremony',
    titleBn: '২৬শে মার্চ স্বাধীনতা দিবস র‍্যালি, চিত্রাঙ্কন ও পুরস্কার বিতরণী',
    descriptionEn:
      'School-wide morning rally through Halsa Bazar followed by art competition and prize distribution led by faculty and invited guests.',
    descriptionBn:
      'হালসা বাজারে বর্ণাঢ্য র‍্যালি এবং বিদ্যালয় প্রাঙ্গণে চিত্রাঙ্কন প্রতিযোগিতা ও পুরস্কার বিতরণী অনুষ্ঠান।',
    eventDate: '2027-03-26',
    eventTime: '08:30 AM – 01:30 PM',
    venueEn: 'School Courtyard & Halsa Bazar',
    venueBn: 'বিদ্যালয় প্রাঙ্গণ ও হালসা বাজার',
    category: 'National Observance',
    imageUrl: SCHOOL_PHOTOS.march26Rally,
    isFeatured: true,
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'evt_annual_prize_2027',
    titleEn: 'Annual Academic & Co-Curricular Prize Giving Ceremony',
    titleBn: 'বার্ষিক মেধা ও সহশিক্ষা পুরস্কার বিতরণী অনুষ্ঠান',
    descriptionEn:
      'Awarding trophies and certificates to top board examinees, cultural performers, and inter-house champions.',
    descriptionBn:
      'মেধাবী শিক্ষার্থী, সাংস্কৃতিক ও ক্রীড়া প্রতিযোগিতায় বিজয়ীদের মাঝে সম্মাননা ও পুরস্কার প্রদান।',
    eventDate: '2027-02-14',
    eventTime: '10:00 AM – 02:30 PM',
    venueEn: 'Main School Courtyard',
    venueBn: 'প্রধান বিদ্যালয় প্রাঙ্গণ',
    category: 'Prize Ceremony',
    imageUrl: SCHOOL_PHOTOS.prizeCeremony,
    isFeatured: false,
    isPublished: true,
    authorId: 'system',
  },
];

export const DEFAULT_GALLERY: GalleryItemRecord[] = [
  {
    id: 'gal_main_gate',
    titleEn: 'Main Entrance Gate — Halsa Secondary School (Est. 1970)',
    titleBn: 'হালসা মাধ্যমিক বিদ্যালয়ের প্রধান ফটক (স্থাপিত ১৯৭০)',
    descriptionEn:
      'Students and faculty gathering at the historic main gate of Halsa Secondary School, Mirpur, Kushtia.',
    descriptionBn:
      'কুষ্টিয়ার মিরপুর উপজেলার ঐতিহ্যবাহী হালসা মাধ্যমিক বিদ্যালয়ের প্রধান ফটকে শিক্ষার্থী ও শিক্ষকমণ্ডলী।',
    category: 'Campus Life',
    eventDate: '2026-02-21',
    imageUrl: SCHOOL_PHOTOS.mainGate,
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'gal_academic_building',
    titleEn: 'Two-Story Academic Building & Palm Avenue',
    titleBn: 'দ্বিতল একাডেমিক ভবন ও প্রাঙ্গণ',
    descriptionEn:
      'Main academic wing housing Grades VI–X classrooms along Halsa Bazar road.',
    descriptionBn:
      'হালসা বাজার সড়কের পাশে অবস্থিত বিদ্যালয়ের সুসজ্জিত দ্বিতল একাডেমিক ভবন।',
    category: 'Campus Life',
    eventDate: '2026-10-15',
    imageUrl: SCHOOL_PHOTOS.academicBuilding,
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'gal_feb21_tribute',
    titleEn: '21st February Shaheed Dibosh Morning Procession',
    titleBn: 'মহান ২১শে ফেব্রুয়ারি শহিদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবস শ্রদ্ধাঞ্জলি',
    descriptionEn:
      'Students carrying floral wreaths and banners during the International Mother Language Day observance.',
    descriptionBn:
      'আন্তর্জাতিক মাতৃভাষা দিবস উপলক্ষে পুষ্পস্তবক ও ব্যানারসহ শিক্ষার্থীদের প্রভাতফেরি।',
    category: 'National Observances',
    eventDate: '2026-02-21',
    imageUrl: SCHOOL_PHOTOS.feb21Tribute,
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'gal_march26_rally',
    titleEn: '26 March Independence Day Rally with Scouts & Guests',
    titleBn: '২৬শে মার্চ মহান স্বাধীনতা ও জাতীয় দিবস র‍্যালি',
    descriptionEn:
      'Scouts, teachers, and distinguished local freedom fighters leading the 26 March rally.',
    descriptionBn:
      'বীর মুক্তিযোদ্ধা, প্রধান শিক্ষক, স্কাউট দল ও শিক্ষার্থীদের অংশগ্রহণে স্বাধীনতা দিবসের র‍্যালি।',
    category: 'National Observances',
    eventDate: '2026-03-26',
    imageUrl: SCHOOL_PHOTOS.march26Rally,
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'gal_prize_ceremony',
    titleEn: 'Annual Prize Distribution to Meritorious Students',
    titleBn: 'বিজয়ী ও মেধাবী শিক্ষার্থীদের মাঝে পুরস্কার বিতরণ',
    descriptionEn:
      'Distinguished guests and faculty presenting trophies and awards to winning students on campus.',
    descriptionBn:
      'বিদ্যালয় প্রাঙ্গণে অতিথি ও শিক্ষকবৃন্দের হাত থেকে বিজয়ী শিক্ষার্থীর পুরস্কার গ্রহণ।',
    category: 'Events & Programs',
    eventDate: '2026-03-26',
    imageUrl: SCHOOL_PHOTOS.prizeCeremony,
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'gal_morning_assembly',
    titleEn: 'Morning Assembly & Oath in the School Courtyard',
    titleBn: 'বিদ্যালয় প্রাঙ্গণে প্রাত্যহিক সমাবেশ ও শপথ পাঠ',
    descriptionEn:
      'Hundreds of uniformed students lined up during morning assembly in front of the academic wing.',
    descriptionBn:
      'একাডেমিক ভবনের সামনে শৃঙ্খলাবদ্ধভাবে শিক্ষার্থীদের প্রাত্যহিক সমাবেশ ও পিটি অনুশীলন।',
    category: 'Campus Life',
    eventDate: '2026-08-31',
    imageUrl: SCHOOL_PHOTOS.morningAssembly,
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'gal_discussion_assembly',
    titleEn: '7th November Discussion Seminar in School Hall',
    titleBn: '৭ই নভেম্বর আলোচনা সভা — হালসা মাধ্যমিক বিদ্যালয়',
    descriptionEn:
      'Teachers and students participating in the civic discussion assembly inside the school hall.',
    descriptionBn:
      'বিদ্যালয়ের হলরুমে শিক্ষকমণ্ডলী ও শিক্ষার্থীদের অংশগ্রহণে আলোচনা সভা।',
    category: 'Events & Programs',
    eventDate: '2026-11-07',
    imageUrl: SCHOOL_PHOTOS.discussionAssembly,
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'gal_cricket_team',
    titleEn: 'School Cricket Team & Teachers Group Portrait',
    titleBn: 'বিদ্যালয় ক্রিকেট দল ও শিক্ষকমণ্ডলী',
    descriptionEn:
      'School cricket team posing with faculty members and organizers before the friendly match.',
    descriptionBn:
      'প্রীতি ক্রিকেট ম্যাচের পূর্বে শিক্ষক ও অতিথিদের সাথে বিদ্যালয়ের ক্রিকেট দল।',
    category: 'Campus Life',
    eventDate: '2026-11-08',
    imageUrl: SCHOOL_PHOTOS.cricketTeam,
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'gal_cricket_match',
    titleEn: 'Friendly Cricket Match by the Campus Shaheed Minar',
    titleBn: 'বিদ্যালয় মাঠে প্রীতি ক্রিকেট ম্যাচ',
    descriptionEn:
      'Action from the friendly cricket match played on the school grounds with the Shaheed Minar in view.',
    descriptionBn:
      'বিদ্যালয়ের শহিদ মিনার প্রাঙ্গণে আয়োজিত প্রীতি ক্রিকেট ম্যাচের মুহূর্ত।',
    category: 'Campus Life',
    eventDate: '2026-11-08',
    imageUrl: SCHOOL_PHOTOS.cricketMatch,
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'gal_faculty_excursion',
    titleEn: 'Faculty Fellowship & Annual Study Excursion',
    titleBn: 'শিক্ষকমণ্ডলীর সৌহার্দ্যপূর্ণ মিলনমেলা ও ভ্রমণ',
    descriptionEn:
      'Faculty members sharing a warm moment together during the annual educational excursion.',
    descriptionBn:
      'বার্ষিক শিক্ষা সফরে বিদ্যালয়ের শিক্ষকমণ্ডলীর আনন্দঘন মুহূর্ত।',
    category: 'Campus Life',
    eventDate: '2026-10-24',
    imageUrl: SCHOOL_PHOTOS.facultyExcursion,
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'gal_meritorious_honors',
    titleEn: 'Honoring Meritorious SSC Scholars on Campus',
    titleBn: 'মেধাবী শিক্ষার্থীদের সম্মাননা ও সংবর্ধনা অনুষ্ঠান',
    descriptionEn:
      'Meritorious graduates and top academic achievers honored on stage by the Headteacher, faculty, and distinguished guests.',
    descriptionBn:
      'বিদ্যালয়ের প্রধান শিক্ষক, শিক্ষকমণ্ডলী ও অতিথিদের উপস্থিতিতে কৃতী ও মেধাবী শিক্ষার্থীদের সংবর্ধনা প্রদান।',
    category: 'Events & Programs',
    eventDate: '2026-05-14',
    imageUrl: SCHOOL_PHOTOS.meritoriousStudents,
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'gal_teachers_tour_tea_group',
    titleEn: 'Teachers Group Portrait Amid Sylhet Tea Gardens',
    titleBn: 'সিলেটের সবুজ চা বাগানে শিক্ষকমণ্ডলীর দলবদ্ধ ছবি',
    descriptionEn:
      'Halsa Secondary School faculty members standing together among lush tea estates during the teachers educational excursion.',
    descriptionBn:
      'শিক্ষকদের বার্ষিক ভ্রমণে সিলেটের সবুজ চা বাগানে হালসা মাধ্যমিক বিদ্যালয়ের শিক্ষকবৃন্দ।',
    category: 'Campus Life',
    eventDate: '2026-11-12',
    imageUrl: SCHOOL_PHOTOS.teachersTourTeaGardenGroup,
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'gal_teachers_tour_mazar',
    titleEn: 'Teachers Visit to Hazrat Shah Paran (R.) Mazar Sharif',
    titleBn: 'হযরত শাহপরাণ (রঃ) মাজার শরীফ প্রাঙ্গণে শিক্ষকবৃন্দ',
    descriptionEn:
      'Teachers visiting the historic Hazrat Shah Paran (R.) Mazar Sharif in Sylhet during the faculty excursion.',
    descriptionBn:
      'সিলেট ভ্রমণকালে হযরত শাহপরাণ (রঃ) মাজার শরীফের সামনে বিদ্যালয়ের শিক্ষকবৃন্দ।',
    category: 'Campus Life',
    eventDate: '2026-11-12',
    imageUrl: SCHOOL_PHOTOS.teachersTourMazar,
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'gal_teachers_tour_tea_hill',
    titleEn: 'Overlooking the Green Hills of Sylhet Tea Estate',
    titleBn: 'সবুজ পাহাড় ও চা বাগানের নৈসর্গিক দৃশ্যে শিক্ষক ভ্রমণ',
    descriptionEn:
      'Taking in the panoramic tea garden hills during the annual teachers study tour.',
    descriptionBn:
      'শিক্ষকদের আনন্দ ভ্রমণে সিলেটের পাহাড়ি চা বাগানের মনোমুগ্ধকর দৃশ্য উপভোগের মুহূর্ত।',
    category: 'Campus Life',
    eventDate: '2026-11-12',
    imageUrl: SCHOOL_PHOTOS.teachersTourTeaHill,
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'gal_teachers_tour_river',
    titleEn: 'Refreshing River Stop on Teachers Excursion',
    titleBn: 'পাহাড়ি স্বচ্ছ জলে শিক্ষকদের ভ্রমণ মুহূর্ত',
    descriptionEn:
      'Faculty excursion stop at the crystal-clear river waters of Sylhet.',
    descriptionBn:
      'ভ্রমণকালে স্বচ্ছ পাহাড়ি নদীর জলে বিদ্যালয়ের শিক্ষকের আনন্দঘন মুহূর্ত।',
    category: 'Campus Life',
    eventDate: '2026-11-12',
    imageUrl: SCHOOL_PHOTOS.teachersTourRiver,
    isPublished: true,
    authorId: 'system',
  },
];

export const DEFAULT_EXAM_ROUTINES: ExamRoutineRecord[] = [
  {
    id: 'routine_annual_2026_ix',
    titleEn: 'Annual Examination 2026 Routine — Class IX',
    titleBn: 'বার্ষিক পরীক্ষা ২০২৬ সময়সূচি — নবম শ্রেণি',
    examName: 'Annual Examination 2026',
    classLevel: 'Class IX',
    academicYear: '2026',
    publishedDate: '2026-11-25',
    instructionsEn:
      'Examinees must enter the exam hall 20 minutes before start time with their admit card and school ID.',
    instructionsBn:
      'পরীক্ষার্থীদের পরীক্ষা শুরুর ২০ মিনিট পূর্বে প্রবেশপত্র ও আইডি কার্ডসহ পরীক্ষার কক্ষে প্রবেশ করতে হবে।',
    scheduleRows: [
      {
        examDate: '2026-12-08',
        day: 'মঙ্গলবার / Tue',
        timeSlot: '10:00 AM – 01:00 PM',
        subject: 'বাংলা ১ম পত্র (Bangla 1st Paper)',
        subjectCode: '101',
        roomOrShift: 'হল ০১–০৩',
      },
      {
        examDate: '2026-12-10',
        day: 'বৃহস্পতিবার / Thu',
        timeSlot: '10:00 AM – 01:00 PM',
        subject: 'ইংরেজি ১ম পত্র (English 1st Paper)',
        subjectCode: '107',
        roomOrShift: 'হল ০১–০৩',
      },
      {
        examDate: '2026-12-13',
        day: 'রবিবার / Sun',
        timeSlot: '10:00 AM – 01:00 PM',
        subject: 'গণিত (Mathematics)',
        subjectCode: '109',
        roomOrShift: 'হল ০১–০৩',
      },
      {
        examDate: '2026-12-15',
        day: 'মঙ্গলবার / Tue',
        timeSlot: '10:00 AM – 01:00 PM',
        subject: 'পদার্থবিজ্ঞান / ইতিহাস (Physics / History)',
        subjectCode: '136 / 153',
        roomOrShift: 'বিজ্ঞান ও মানবিক',
      },
    ],
    attachmentUrl: '',
    attachmentName: '',
    attachmentType: 'none',
    isPublished: true,
    authorId: 'system',
  },
  {
    id: 'routine_ssc_model_2027_x',
    titleEn: 'SSC 2027 Model Test Routine — Class X',
    titleBn: 'এসএসসি ২০২৭ মডেল টেস্ট রুটিন — দশম শ্রেণি',
    examName: 'SSC Model Test 2027',
    classLevel: 'Class X',
    academicYear: '2027',
    publishedDate: '2026-12-01',
    instructionsEn:
      'Practical schedules will be announced by respective department teachers after written exams.',
    instructionsBn:
      'লিখিত পরীক্ষা শেষে সংশ্লিষ্ট বিষয় শিক্ষকগণ ব্যবহারিক পরীক্ষার সময়সূচি ঘোষণা করবেন।',
    scheduleRows: [
      {
        examDate: '2027-01-15',
        day: 'বৃহস্পতিবার / Thu',
        timeSlot: '10:00 AM – 01:00 PM',
        subject: 'বাংলা (Abbreviated Model)',
        subjectCode: '101',
        roomOrShift: 'একাডেমিক ভবন',
      },
      {
        examDate: '2027-01-18',
        day: 'রবিবার / Sun',
        timeSlot: '10:00 AM – 01:00 PM',
        subject: 'ইংরেজি (English)',
        subjectCode: '107',
        roomOrShift: 'একাডেমিক ভবন',
      },
      {
        examDate: '2027-01-21',
        day: 'বুধবার / Wed',
        timeSlot: '10:00 AM – 01:00 PM',
        subject: 'সাধারণ গণিত (General Mathematics)',
        subjectCode: '109',
        roomOrShift: 'একাডেমিক ভবন',
      },
    ],
    attachmentUrl: '',
    attachmentName: '',
    attachmentType: 'none',
    isPublished: true,
    authorId: 'system',
  },
];

export const DEFAULT_EXAM_RESULTS: ExamResultRecord[] = [
  {
    id: 'result_half_yearly_2026_ix',
    titleEn: 'Half-Yearly Examination 2026 Result — Class IX',
    titleBn: 'অর্ধবার্ষিক পরীক্ষা ২০২৬ ফলাফল — নবম শ্রেণি',
    examName: 'Half-Yearly Examination 2026',
    classLevel: 'Class IX',
    academicYear: '2026',
    publishedDate: '2026-08-18',
    passRate: '97.8%',
    summaryEn:
      'Merit list and GPA summary for Class IX Science, Humanities, and Business Studies sections.',
    summaryBn:
      'নবম শ্রেণির বিজ্ঞান, মানবিক ও ব্যবসায় শিক্ষা শাখার অর্ধবার্ষিক পরীক্ষার মেধা তালিকা ও জিপিএ বিবরণী।',
    studentRows: [
      {
        roll: '101',
        studentName: 'তানভীর হাসান (Tanvir Hasan)',
        group: 'Science',
        totalMarks: '886',
        gpa: '5.00',
        grade: 'A+',
        status: 'Merit 1st',
      },
      {
        roll: '102',
        studentName: 'নুসরাত জাহান (Nusrat Jahan)',
        group: 'Science',
        totalMarks: '864',
        gpa: '5.00',
        grade: 'A+',
        status: 'Merit 2nd',
      },
      {
        roll: '103',
        studentName: 'রাফি আহমেদ (Rafi Ahmed)',
        group: 'Science',
        totalMarks: '812',
        gpa: '4.75',
        grade: 'A',
        status: 'Passed',
      },
      {
        roll: '201',
        studentName: 'মাহমুদুল ইসলাম (Mahmudul Islam)',
        group: 'Humanities',
        totalMarks: '790',
        gpa: '4.50',
        grade: 'A',
        status: 'Passed',
      },
    ],
    attachmentUrl: '',
    attachmentName: '',
    attachmentType: 'none',
    isPublished: true,
    authorId: 'system',
  },
];

