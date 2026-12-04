import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileCheck2,
  MapPin,
  Printer,
  RotateCcw,
  User,
  Users,
} from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  OperationType,
  db,
  generateSafeId,
  handleFirestoreError,
} from '../../lib/firebase';
import { FIELD_LIMITS } from '../../types/school';

interface SubmittedReceipt {
  applicationNo: string;
  academicYear: string;
  gradeLevel: string;
  studentNameEn: string;
  studentNameBn: string;
  dateOfBirth: string;
  gender: 'Male' | 'Female' | 'Other';
  religion: string;
  bloodGroup: string;
  birthRegNo: string;
  fatherName: string;
  motherName: string;
  guardianPhone: string;
  parentEmail: string;
  presentAddress: string;
  permanentAddress: string;
  previousSchool: string;
}

function generateApplicationNo(year: string): string {
  const rand = Math.floor(1000 + Math.random() * 9000);
  const cleanYear = year.replace(/[^0-9]/g, '').slice(0, 4) || '2027';
  return `HSS-${cleanYear}-${rand}`;
}

export const AdmissionFormCard: React.FC = () => {
  // 1. Student Information
  const [studentNameEn, setStudentNameEn] = useState('');
  const [studentNameBn, setStudentNameBn] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [religion, setReligion] = useState('Islam');
  const [bloodGroup, setBloodGroup] = useState('');
  const [birthRegNo, setBirthRegNo] = useState('');
  const [nationality, setNationality] = useState('Bangladeshi');

  // 2. Parents & Guardian Information
  const [fatherName, setFatherName] = useState('');
  const [fatherOccupation, setFatherOccupation] = useState('');
  const [motherName, setMotherName] = useState('');
  const [motherOccupation, setMotherOccupation] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [localGuardian, setLocalGuardian] = useState('');

  // 3. Address Details
  const [presentAddress, setPresentAddress] = useState('');
  const [permanentAddress, setPermanentAddress] = useState('');
  const [sameAsPresent, setSameAsPresent] = useState(false);

  // 4. Academic & Admission Details
  const [academicYear, setAcademicYear] = useState('2027');
  const [gradeLevel, setGradeLevel] = useState('Class VI');
  const [previousSchool, setPreviousSchool] = useState('');
  const [previousClass, setPreviousClass] = useState('');
  const [previousResult, setPreviousResult] = useState('');
  const [tcNumber, setTcNumber] = useState('');
  const [quota, setQuota] = useState('General');
  const [notes, setNotes] = useState('');

  // 5. Declaration & Submission State
  const [declarationAccepted, setDeclarationAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<SubmittedReceipt | null>(null);

  const handleSameAddressToggle = (checked: boolean) => {
    setSameAsPresent(checked);
    if (checked) {
      setPermanentAddress(presentAddress);
    }
  };

  const handlePresentAddressChange = (val: string) => {
    setPresentAddress(val);
    if (sameAsPresent) {
      setPermanentAddress(val);
    }
  };

  const resetForm = () => {
    setStudentNameEn('');
    setStudentNameBn('');
    setDateOfBirth('');
    setGender('Male');
    setReligion('Islam');
    setBloodGroup('');
    setBirthRegNo('');
    setNationality('Bangladeshi');
    setFatherName('');
    setFatherOccupation('');
    setMotherName('');
    setMotherOccupation('');
    setGuardianPhone('');
    setParentEmail('');
    setLocalGuardian('');
    setPresentAddress('');
    setPermanentAddress('');
    setSameAsPresent(false);
    setAcademicYear('2027');
    setGradeLevel('Class VI');
    setPreviousSchool('');
    setPreviousClass('');
    setPreviousResult('');
    setTcNumber('');
    setQuota('General');
    setNotes('');
    setDeclarationAccepted(false);
    setErrorMsg(null);
    setReceipt(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanStudentEn = studentNameEn.trim().slice(0, FIELD_LIMITS.nameMax);
    const cleanStudentBn = studentNameBn.trim().slice(0, FIELD_LIMITS.nameMax);
    const cleanDob = dateOfBirth.trim().slice(0, FIELD_LIMITS.dateMax);
    const cleanFather = fatherName.trim().slice(0, FIELD_LIMITS.nameMax);
    const cleanMother = motherName.trim().slice(0, FIELD_LIMITS.nameMax);
    const cleanPhone = guardianPhone.trim().slice(0, FIELD_LIMITS.phoneMax);
    const cleanEmail = parentEmail.trim().slice(0, FIELD_LIMITS.emailMax);
    const cleanPresent = presentAddress
      .trim()
      .slice(0, FIELD_LIMITS.addressMax);
    const cleanPermanent = (
      sameAsPresent ? presentAddress : permanentAddress
    )
      .trim()
      .slice(0, FIELD_LIMITS.addressMax);

    if (cleanStudentEn.length < 2) {
      setErrorMsg(
        'অনুগ্রহ করে শিক্ষার্থীর ইংরেজি পূর্ণ নাম লিখুন (কমপক্ষে ২ অক্ষর)। / Please enter student full name in English.'
      );
      return;
    }
    if (!cleanDob) {
      setErrorMsg(
        'অনুগ্রহ করে শিক্ষার্থীর জন্ম তারিখ নির্বাচন করুন। / Please select Date of Birth.'
      );
      return;
    }
    if (cleanFather.length < 2 || cleanMother.length < 2) {
      setErrorMsg(
        'অনুগ্রহ করে পিতা ও মাতার পূর্ণ নাম লিখুন। / Please enter both Father and Mother names.'
      );
      return;
    }
    if (cleanPhone.length < 6) {
      setErrorMsg(
        'অনুগ্রহ করে অভিভাবকের সঠিক মোবাইল নাম্বার দিন। / Please enter a valid Guardian Mobile Number.'
      );
      return;
    }
    if (cleanEmail && (!cleanEmail.includes('@') || !cleanEmail.includes('.'))) {
      setErrorMsg(
        'অভিভাবকের ইমেইল সঠিক ফরম্যাটে লিখুন অথবা খালি রাখুন। / Enter a valid email or leave blank.'
      );
      return;
    }
    if (cleanPresent.length < 3 || cleanPermanent.length < 3) {
      setErrorMsg(
        'অনুগ্রহ করে বর্তমান ও স্থায়ী ঠিকানা লিখুন। / Please enter Present and Permanent Address.'
      );
      return;
    }
    if (!declarationAccepted) {
      setErrorMsg(
        'আবেদন জমা দেওয়ার আগে অনুগ্রহ করে অঙ্গীকারনামায় টিক চিহ্ন দিন। / Please accept the declaration checkbox.'
      );
      return;
    }

    const docId = generateSafeId('adm');
    const applicationNo = generateApplicationNo(academicYear);

    const payload = {
      applicationNo,
      academicYear:
        academicYear.trim().slice(0, FIELD_LIMITS.yearMax) || '2027',
      gradeLevel:
        gradeLevel.trim().slice(0, FIELD_LIMITS.classLevelMax) || 'Class VI',
      studentNameEn: cleanStudentEn,
      studentNameBn: cleanStudentBn,
      dateOfBirth: cleanDob,
      gender,
      religion: religion.trim().slice(0, 40) || 'Islam',
      bloodGroup: bloodGroup.trim().slice(0, FIELD_LIMITS.bloodGroupMax),
      birthRegNo: birthRegNo.trim().slice(0, FIELD_LIMITS.birthRegMax),
      nationality:
        nationality.trim().slice(0, FIELD_LIMITS.nationalityMax) ||
        'Bangladeshi',
      fatherName: cleanFather,
      fatherOccupation: fatherOccupation
        .trim()
        .slice(0, FIELD_LIMITS.occupationMax),
      motherName: cleanMother,
      motherOccupation: motherOccupation
        .trim()
        .slice(0, FIELD_LIMITS.occupationMax),
      guardianPhone: cleanPhone,
      parentEmail: cleanEmail,
      localGuardian: localGuardian
        .trim()
        .slice(0, FIELD_LIMITS.localGuardianMax),
      presentAddress: cleanPresent,
      permanentAddress: cleanPermanent,
      previousSchool: previousSchool
        .trim()
        .slice(0, FIELD_LIMITS.previousSchoolMax),
      previousClass: previousClass
        .trim()
        .slice(0, FIELD_LIMITS.previousClassMax),
      previousResult: previousResult
        .trim()
        .slice(0, FIELD_LIMITS.previousResultMax),
      tcNumber: tcNumber.trim().slice(0, FIELD_LIMITS.tcMax),
      quota: quota.trim().slice(0, FIELD_LIMITS.quotaMax),
      notes: notes.trim().slice(0, FIELD_LIMITS.notesMax),
      status: 'pending' as const,
      createdAt: serverTimestamp(),
    };

    setSubmitting(true);
    try {
      await setDoc(doc(db, 'admissionApplications', docId), payload);
      setReceipt({
        applicationNo,
        academicYear: payload.academicYear,
        gradeLevel: payload.gradeLevel,
        studentNameEn: payload.studentNameEn,
        studentNameBn: payload.studentNameBn,
        dateOfBirth: payload.dateOfBirth,
        gender: payload.gender,
        religion: payload.religion,
        bloodGroup: payload.bloodGroup,
        birthRegNo: payload.birthRegNo,
        fatherName: payload.fatherName,
        motherName: payload.motherName,
        guardianPhone: payload.guardianPhone,
        parentEmail: payload.parentEmail,
        presentAddress: payload.presentAddress,
        permanentAddress: payload.permanentAddress,
        previousSchool: payload.previousSchool,
      });
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.CREATE,
        `admissionApplications/${docId}`
      );
      setErrorMsg(
        'আবেদন জমা দেওয়া সম্ভব হয়নি। অনুগ্রহ করে আবার চেষ্টা করুন অথবা বিদ্যালয় অফিসে যোগাযোগ করুন। / Could not submit application right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (receipt) {
    return (
      <div className="rounded-2xl border border-blue-200 bg-white p-6 sm:p-8 text-[#0F294D] shadow-xl space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-blue-100 pb-5">
          <div className="flex items-start gap-3">
            <div className="rounded-full bg-emerald-100 p-2 text-emerald-700 shrink-0">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <div className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-700">
                Application Submitted · আবেদন সফলভাবে গৃহীত হয়েছে
              </div>
              <h3 className="mt-1 text-xl font-bold text-[#0F294D]">
                Admission Acknowledgement Slip (ভর্তি আবেদন রশিদ)
              </h3>
            </div>
          </div>
          <div className="rounded-xl border border-blue-200 bg-[#EFF6FF] px-4 py-2 text-right">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#1E3A8A]">
              Application No
            </div>
            <div className="font-mono text-base font-bold text-[#1D4ED8]">
              {receipt.applicationNo}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-blue-100 bg-[#F8FBFF] p-5 text-sm">
          <div>
            <span className="text-xs font-semibold text-slate-500 block">
              Student Name (English / বাংলা)
            </span>
            <span className="font-bold text-[#0F294D]">
              {receipt.studentNameEn}
              {receipt.studentNameBn ? ` (${receipt.studentNameBn})` : ''}
            </span>
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500 block">
              Applying For (ভর্তিচ্ছু শ্রেণি)
            </span>
            <span className="font-bold text-[#1D4ED8]">
              {receipt.gradeLevel} · Session {receipt.academicYear}
            </span>
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500 block">
              Date of Birth & Gender (জন্ম তারিখ ও লিঙ্গ)
            </span>
            <span className="font-medium text-[#0F294D]">
              {receipt.dateOfBirth} · {receipt.gender} · {receipt.religion}
              {receipt.bloodGroup ? ` · ${receipt.bloodGroup}` : ''}
            </span>
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500 block">
              Birth Registration No. (জন্ম নিবন্ধন)
            </span>
            <span className="font-mono text-[#0F294D]">
              {receipt.birthRegNo || 'N/A'}
            </span>
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500 block">
              Father&apos;s Name (পিতার নাম)
            </span>
            <span className="font-medium text-[#0F294D]">
              {receipt.fatherName}
            </span>
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500 block">
              Mother&apos;s Name (মাতার নাম)
            </span>
            <span className="font-medium text-[#0F294D]">
              {receipt.motherName}
            </span>
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500 block">
              Guardian Mobile & Email (মোবাইল ও ইমেইল)
            </span>
            <span className="font-mono text-[#0F294D]">
              {receipt.guardianPhone}
              {receipt.parentEmail ? ` · ${receipt.parentEmail}` : ''}
            </span>
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500 block">
              Previous School (পূর্ববর্তী বিদ্যালয়)
            </span>
            <span className="font-medium text-[#0F294D]">
              {receipt.previousSchool || '—'}
            </span>
          </div>
          <div className="sm:col-span-2">
            <span className="text-xs font-semibold text-slate-500 block">
              Present Address (বর্তমান ঠিকানা)
            </span>
            <span className="text-[#0F294D]">{receipt.presentAddress}</span>
          </div>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          অনুগ্রহ করে আপনার আবেদন নম্বর (<strong>{receipt.applicationNo}</strong>)
          সংরক্ষণ করুন এবং মূল জন্ম নিবন্ধন সনদ, ২ কপি পাসপোর্ট সাইজের ছবি ও পূর্ববর্তী বিদ্যালয়ের প্রত্যয়নপত্রসহ বিদ্যালয় অফিসে যোগাযোগ করুন।
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0F294D] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1E3A8A] cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            Print Receipt · রশিদ প্রিন্ট করুন
          </button>
          <button
            type="button"
            onClick={resetForm}
            className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-white px-5 py-2.5 text-xs font-bold text-[#1D4ED8] hover:bg-[#EFF6FF] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Submit Another Application · নতুন আবেদন
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-blue-100 bg-white p-6 sm:p-8 space-y-7 text-[#0F294D] shadow-xl"
    >
      <div className="border-b border-blue-100 pb-4">
        <div className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#1D4ED8]">
          Online Admission Application Form · অনলাইন ভর্তি আবেদন ফরম
        </div>
        <h3 className="mt-1 text-2xl font-bold text-[#0F294D]">
          Student Admission Form ({academicYear})
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          (*) চিহ্নিত ঘরগুলো অবশ্যই পূরণ করুন। শিক্ষার্থী ও অভিভাবকের সঠিক তথ্য প্রদান করুন।
        </p>
      </div>

      {/* Section 1: Student Information */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 border-l-4 border-[#1D4ED8] pl-3">
          <User className="h-4 w-4 text-[#1D4ED8]" />
          <h4 className="text-sm font-bold text-[#0F294D]">
            ১. শিক্ষার্থীর ব্যক্তিগত তথ্য (Student Information)
          </h4>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="adm-student-name-en"
              className="block text-xs font-semibold text-[#1E3A8A]"
            >
              Student Full Name (English) *
            </label>
            <input
              id="adm-student-name-en"
              type="text"
              required
              maxLength={FIELD_LIMITS.nameMax}
              value={studentNameEn}
              onChange={(e) => setStudentNameEn(e.target.value)}
              placeholder="e.g. Md. Tanvir Hasan"
              className="mt-1.5 w-full rounded-xl border border-blue-200 bg-[#F8FBFF] px-3.5 py-2.5 text-sm text-[#0F294D] placeholder-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="adm-student-name-bn"
              className="block text-xs font-semibold text-[#1E3A8A]"
            >
              শিক্ষার্থীর নাম (বাংলায়)
            </label>
            <input
              id="adm-student-name-bn"
              type="text"
              maxLength={FIELD_LIMITS.nameMax}
              value={studentNameBn}
              onChange={(e) => setStudentNameBn(e.target.value)}
              placeholder="যেমন: মোঃ তানভীর হাসান"
              className="mt-1.5 w-full rounded-xl border border-blue-200 bg-[#F8FBFF] px-3.5 py-2.5 text-sm text-[#0F294D] placeholder-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="adm-dob"
              className="block text-xs font-semibold text-[#1E3A8A]"
            >
              জন্ম তারিখ (Date of Birth) *
            </label>
            <input
              id="adm-dob"
              type="date"
              required
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-blue-200 bg-[#F8FBFF] px-3.5 py-2.5 text-sm text-[#0F294D] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="adm-gender"
              className="block text-xs font-semibold text-[#1E3A8A]"
            >
              লিঙ্গ (Gender) *
            </label>
            <select
              id="adm-gender"
              value={gender}
              onChange={(e) =>
                setGender(e.target.value as 'Male' | 'Female' | 'Other')
              }
              className="mt-1.5 w-full rounded-xl border border-blue-200 bg-[#F8FBFF] px-3.5 py-2.5 text-sm text-[#0F294D] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            >
              <option value="Male">Male · ছেলে</option>
              <option value="Female">Female · মেয়ে</option>
              <option value="Other">Other · অন্যান্য</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="adm-religion"
              className="block text-xs font-semibold text-[#1E3A8A]"
            >
              ধর্ম (Religion) *
            </label>
            <select
              id="adm-religion"
              value={religion}
              onChange={(e) => setReligion(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-blue-200 bg-[#F8FBFF] px-3.5 py-2.5 text-sm text-[#0F294D] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            >
              <option value="Islam">Islam · ইসলাম</option>
              <option value="Hinduism">Hinduism · হিন্দু</option>
              <option value="Buddhism">Buddhism · বৌদ্ধ</option>
              <option value="Christianity">Christianity · খ্রিস্টান</option>
              <option value="Other">Other · অন্যান্য</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="adm-blood-group"
              className="block text-xs font-semibold text-[#1E3A8A]"
            >
              রক্তের গ্রুপ (Blood Group)
            </label>
            <select
              id="adm-blood-group"
              value={bloodGroup}
              onChange={(e) => setBloodGroup(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-blue-200 bg-[#F8FBFF] px-3.5 py-2.5 text-sm text-[#0F294D] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            >
              <option value="">জানা নেই / Not Known</option>
              <option value="A+">A+</option>
              <option value="A-">A-</option>
              <option value="B+">B+</option>
              <option value="B-">B-</option>
              <option value="AB+">AB+</option>
              <option value="AB-">AB-</option>
              <option value="O+">O+</option>
              <option value="O-">O-</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="adm-birth-reg"
              className="block text-xs font-semibold text-[#1E3A8A]"
            >
              জন্ম নিবন্ধন নম্বর (Birth Registration No.)
            </label>
            <input
              id="adm-birth-reg"
              type="text"
              maxLength={FIELD_LIMITS.birthRegMax}
              value={birthRegNo}
              onChange={(e) => setBirthRegNo(e.target.value)}
              placeholder="17-digit Birth Reg. No."
              className="mt-1.5 w-full rounded-xl border border-blue-200 bg-[#F8FBFF] px-3.5 py-2.5 text-sm font-mono text-[#0F294D] placeholder-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="adm-nationality"
              className="block text-xs font-semibold text-[#1E3A8A]"
            >
              জাতীয়তা (Nationality)
            </label>
            <input
              id="adm-nationality"
              type="text"
              maxLength={FIELD_LIMITS.nationalityMax}
              value={nationality}
              onChange={(e) => setNationality(e.target.value)}
              placeholder="Bangladeshi"
              className="mt-1.5 w-full rounded-xl border border-blue-200 bg-[#F8FBFF] px-3.5 py-2.5 text-sm text-[#0F294D] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Section 2: Parents & Guardian Information */}
      <div className="space-y-4 border-t border-blue-100 pt-5">
        <div className="flex items-center gap-2 border-l-4 border-[#1D4ED8] pl-3">
          <Users className="h-4 w-4 text-[#1D4ED8]" />
          <h4 className="text-sm font-bold text-[#0F294D]">
            ২. মাতা-পিতা ও অভিভাবকের তথ্য (Parents &amp; Guardian)
          </h4>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="adm-father-name"
              className="block text-xs font-semibold text-[#1E3A8A]"
            >
              পিতার নাম (Father&apos;s Name) *
            </label>
            <input
              id="adm-father-name"
              type="text"
              required
              maxLength={FIELD_LIMITS.nameMax}
              value={fatherName}
              onChange={(e) => setFatherName(e.target.value)}
              placeholder="Father's full name"
              className="mt-1.5 w-full rounded-xl border border-blue-200 bg-[#F8FBFF] px-3.5 py-2.5 text-sm text-[#0F294D] placeholder-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="adm-father-occ"
              className="block text-xs font-semibold text-[#1E3A8A]"
            >
              পিতার পেশা (Father&apos;s Occupation)
            </label>
            <input
              id="adm-father-occ"
              type="text"
              maxLength={FIELD_LIMITS.occupationMax}
              value={fatherOccupation}
              onChange={(e) => setFatherOccupation(e.target.value)}
              placeholder="e.g. Agriculture / Business / Service"
              className="mt-1.5 w-full rounded-xl border border-blue-200 bg-[#F8FBFF] px-3.5 py-2.5 text-sm text-[#0F294D] placeholder-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="adm-mother-name"
              className="block text-xs font-semibold text-[#1E3A8A]"
            >
              মাতার নাম (Mother&apos;s Name) *
            </label>
            <input
              id="adm-mother-name"
              type="text"
              required
              maxLength={FIELD_LIMITS.nameMax}
              value={motherName}
              onChange={(e) => setMotherName(e.target.value)}
              placeholder="Mother's full name"
              className="mt-1.5 w-full rounded-xl border border-blue-200 bg-[#F8FBFF] px-3.5 py-2.5 text-sm text-[#0F294D] placeholder-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="adm-mother-occ"
              className="block text-xs font-semibold text-[#1E3A8A]"
            >
              মাতার পেশা (Mother&apos;s Occupation)
            </label>
            <input
              id="adm-mother-occ"
              type="text"
              maxLength={FIELD_LIMITS.occupationMax}
              value={motherOccupation}
              onChange={(e) => setMotherOccupation(e.target.value)}
              placeholder="e.g. Homemaker / Teacher / Service"
              className="mt-1.5 w-full rounded-xl border border-blue-200 bg-[#F8FBFF] px-3.5 py-2.5 text-sm text-[#0F294D] placeholder-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="adm-guardian-phone"
              className="block text-xs font-semibold text-[#1E3A8A]"
            >
              অভিভাবকের মোবাইল নাম্বার (Guardian Mobile) *
            </label>
            <input
              id="adm-guardian-phone"
              type="tel"
              required
              maxLength={FIELD_LIMITS.phoneMax}
              value={guardianPhone}
              onChange={(e) => setGuardianPhone(e.target.value)}
              placeholder="017XX-XXXXXX"
              className="mt-1.5 w-full rounded-xl border border-blue-200 bg-[#F8FBFF] px-3.5 py-2.5 text-sm font-mono text-[#0F294D] placeholder-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="adm-parent-email"
              className="block text-xs font-semibold text-[#1E3A8A]"
            >
              অভিভাবকের ইমেইল (Parent Email — Optional)
            </label>
            <input
              id="adm-parent-email"
              type="email"
              maxLength={FIELD_LIMITS.emailMax}
              value={parentEmail}
              onChange={(e) => setParentEmail(e.target.value)}
              placeholder="parent@example.com"
              className="mt-1.5 w-full rounded-xl border border-blue-200 bg-[#F8FBFF] px-3.5 py-2.5 text-sm text-[#0F294D] placeholder-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="adm-local-guardian"
              className="block text-xs font-semibold text-[#1E3A8A]"
            >
              স্থানীয় অভিভাবকের নাম ও সম্পর্ক (Local Guardian Name &amp; Relation — যদি পিতা-মাতা ব্যতীত অন্য কেউ হন)
            </label>
            <input
              id="adm-local-guardian"
              type="text"
              maxLength={FIELD_LIMITS.localGuardianMax}
              value={localGuardian}
              onChange={(e) => setLocalGuardian(e.target.value)}
              placeholder="Optional — Name, Relation & Phone"
              className="mt-1.5 w-full rounded-xl border border-blue-200 bg-[#F8FBFF] px-3.5 py-2.5 text-sm text-[#0F294D] placeholder-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Section 3: Address Information */}
      <div className="space-y-4 border-t border-blue-100 pt-5">
        <div className="flex items-center gap-2 border-l-4 border-[#1D4ED8] pl-3">
          <MapPin className="h-4 w-4 text-[#1D4ED8]" />
          <h4 className="text-sm font-bold text-[#0F294D]">
            ৩. ঠিকানা (Address Information)
          </h4>
        </div>

        <div className="space-y-4">
          <div>
            <label
              htmlFor="adm-present-address"
              className="block text-xs font-semibold text-[#1E3A8A]"
            >
              বর্তমান ঠিকানা — গ্রাম/মহল্লা, ডাকঘর, উপজেলা, জেলা (Present Address) *
            </label>
            <textarea
              id="adm-present-address"
              rows={2}
              required
              maxLength={FIELD_LIMITS.addressMax}
              value={presentAddress}
              onChange={(e) => handlePresentAddressChange(e.target.value)}
              placeholder="যেমন: গ্রাম- হালসা, ডাকঘর- হালসা বাজার, উপজেলা- মিরপুর, জেলা- কুষ্টিয়া"
              className="mt-1.5 w-full rounded-xl border border-blue-200 bg-[#F8FBFF] px-3.5 py-2.5 text-sm text-[#0F294D] placeholder-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="adm-permanent-address"
                className="block text-xs font-semibold text-[#1E3A8A]"
              >
                স্থায়ী ঠিকানা (Permanent Address) *
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] cursor-pointer">
                <input
                  type="checkbox"
                  checked={sameAsPresent}
                  onChange={(e) => handleSameAddressToggle(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-blue-300 text-[#1D4ED8]"
                />
                <span>বর্তমান ঠিকানার সাথে একই (Same as Present)</span>
              </label>
            </div>
            <textarea
              id="adm-permanent-address"
              rows={2}
              required
              maxLength={FIELD_LIMITS.addressMax}
              value={sameAsPresent ? presentAddress : permanentAddress}
              disabled={sameAsPresent}
              onChange={(e) => setPermanentAddress(e.target.value)}
              placeholder="গ্রাম/মহল্লা, ডাকঘর, উপজেলা, জেলা"
              className="mt-1.5 w-full rounded-xl border border-blue-200 bg-[#F8FBFF] px-3.5 py-2.5 text-sm text-[#0F294D] placeholder-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none disabled:opacity-70"
            />
          </div>
        </div>
      </div>

      {/* Section 4: Academic & Admission Details */}
      <div className="space-y-4 border-t border-blue-100 pt-5">
        <div className="flex items-center gap-2 border-l-4 border-[#1D4ED8] pl-3">
          <BookOpen className="h-4 w-4 text-[#1D4ED8]" />
          <h4 className="text-sm font-bold text-[#0F294D]">
            ৪. ভর্তির শ্রেণি ও পূর্ববর্তী শিক্ষাগত তথ্য (Admission &amp; Previous Academic)
          </h4>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="adm-session"
              className="block text-xs font-semibold text-[#1E3A8A]"
            >
              শিক্ষাবর্ষ (Academic Session) *
            </label>
            <select
              id="adm-session"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-blue-200 bg-[#F8FBFF] px-3.5 py-2.5 text-sm font-mono text-[#0F294D] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            >
              <option value="2027">2027</option>
              <option value="2026">2026</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="adm-grade-level"
              className="block text-xs font-semibold text-[#1E3A8A]"
            >
              ভর্তিচ্ছু শ্রেণি ও শাখা (Applying Class &amp; Group) *
            </label>
            <select
              id="adm-grade-level"
              value={gradeLevel}
              onChange={(e) => setGradeLevel(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-blue-200 bg-[#F8FBFF] px-3.5 py-2.5 text-sm text-[#0F294D] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            >
              <option value="Class VI">Class VI (ষষ্ঠ শ্রেণি)</option>
              <option value="Class VII">Class VII (সপ্তম শ্রেণি)</option>
              <option value="Class VIII">Class VIII (অষ্টম শ্রেণি)</option>
              <option value="Class IX — Science">
                Class IX — Science (নবম — বিজ্ঞান)
              </option>
              <option value="Class IX — Humanities">
                Class IX — Humanities (নবম — মানবিক)
              </option>
              <option value="Class IX — Business Studies">
                Class IX — Business Studies (নবম — ব্যবসায় শিক্ষা)
              </option>
            </select>
          </div>

          <div>
            <label
              htmlFor="adm-prev-school"
              className="block text-xs font-semibold text-[#1E3A8A]"
            >
              পূর্ববর্তী বিদ্যালয়ের নাম (Previous School Name)
            </label>
            <input
              id="adm-prev-school"
              type="text"
              maxLength={FIELD_LIMITS.previousSchoolMax}
              value={previousSchool}
              onChange={(e) => setPreviousSchool(e.target.value)}
              placeholder="e.g. Halsa Govt. Primary School"
              className="mt-1.5 w-full rounded-xl border border-blue-200 bg-[#F8FBFF] px-3.5 py-2.5 text-sm text-[#0F294D] placeholder-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="adm-prev-class"
              className="block text-xs font-semibold text-[#1E3A8A]"
            >
              পূর্ববর্তী শ্রেণি (Previous Class Passed)
            </label>
            <input
              id="adm-prev-class"
              type="text"
              maxLength={FIELD_LIMITS.previousClassMax}
              value={previousClass}
              onChange={(e) => setPreviousClass(e.target.value)}
              placeholder="e.g. Class V / Class VIII"
              className="mt-1.5 w-full rounded-xl border border-blue-200 bg-[#F8FBFF] px-3.5 py-2.5 text-sm text-[#0F294D] placeholder-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="adm-prev-result"
              className="block text-xs font-semibold text-[#1E3A8A]"
            >
              সর্বশেষ পরীক্ষার ফলাফল / জিপিএ (Last Result / GPA)
            </label>
            <input
              id="adm-prev-result"
              type="text"
              maxLength={FIELD_LIMITS.previousResultMax}
              value={previousResult}
              onChange={(e) => setPreviousResult(e.target.value)}
              placeholder="e.g. GPA 5.00 / Passed (85%)"
              className="mt-1.5 w-full rounded-xl border border-blue-200 bg-[#F8FBFF] px-3.5 py-2.5 text-sm text-[#0F294D] placeholder-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="adm-tc-number"
              className="block text-xs font-semibold text-[#1E3A8A]"
            >
              ছাড়পত্র / টিসি নম্বর (TC Number — যদি থাকে)
            </label>
            <input
              id="adm-tc-number"
              type="text"
              maxLength={FIELD_LIMITS.tcMax}
              value={tcNumber}
              onChange={(e) => setTcNumber(e.target.value)}
              placeholder="Optional TC / Transfer Cert. No."
              className="mt-1.5 w-full rounded-xl border border-blue-200 bg-[#F8FBFF] px-3.5 py-2.5 text-sm font-mono text-[#0F294D] placeholder-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="adm-quota"
              className="block text-xs font-semibold text-[#1E3A8A]"
            >
              কোটা / ক্যাটাগরি (Quota / Category)
            </label>
            <select
              id="adm-quota"
              value={quota}
              onChange={(e) => setQuota(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-blue-200 bg-[#F8FBFF] px-3.5 py-2.5 text-sm text-[#0F294D] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            >
              <option value="General">General · সাধারণ</option>
              <option value="Freedom Fighter">
                Freedom Fighter · মুক্তিযোদ্ধা কোটা
              </option>
              <option value="Sibling">
                Sibling Studying Here · সহোদর কোটা
              </option>
              <option value="Scholarship / Merit">
                Scholarship / Merit · বৃত্তিপ্রাপ্ত
              </option>
              <option value="Other">Other · অন্যান্য</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="adm-notes"
              className="block text-xs font-semibold text-[#1E3A8A]"
            >
              বিশেষ তথ্য / মন্তব্য (Additional Remarks)
            </label>
            <input
              id="adm-notes"
              type="text"
              maxLength={FIELD_LIMITS.notesMax}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any health, transport, or academic note"
              className="mt-1.5 w-full rounded-xl border border-blue-200 bg-[#F8FBFF] px-3.5 py-2.5 text-sm text-[#0F294D] placeholder-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Section 5: Declaration */}
      <div className="rounded-xl border border-blue-200 bg-[#EFF6FF]/60 p-4">
        <label className="flex items-start gap-3 text-xs leading-relaxed text-[#0F294D] cursor-pointer">
          <input
            type="checkbox"
            checked={declarationAccepted}
            onChange={(e) => setDeclarationAccepted(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-blue-300 text-[#1D4ED8] shrink-0"
          />
          <span>
            <strong className="inline-flex items-center gap-1 text-[#1E3A8A]">
              <FileCheck2 className="h-3.5 w-3.5" />
              অঙ্গীকারনামা (Declaration):
            </strong>{' '}
            আমি অঙ্গীকার করছি যে, উপরে প্রদত্ত শিক্ষার্থী ও অভিভাবকের সকল তথ্য সম্পূর্ণ সত্য ও নির্ভুল। ভর্তির সময় প্রয়োজনীয় মূল কাগজপত্র (জন্ম নিবন্ধন, ছবি, প্রত্যয়নপত্র/টিসি) বিদ্যালয় অফিসে প্রদর্শন করতে বাধ্য থাকব।
          </span>
        </label>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs leading-relaxed text-rose-900">
          {errorMsg}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-6 py-4 text-sm font-bold text-white shadow-md shadow-blue-600/20 transition-all hover:bg-[#1E40AF] disabled:opacity-60 cursor-pointer"
      >
        {submitting
          ? 'আবেদন জমা হচ্ছে... / Submitting Application...'
          : 'ভর্তি আবেদন জমা দিন · Submit Admission Form'}
        <ArrowRight className="h-4 w-4" />
      </button>
    </form>
  );
};
