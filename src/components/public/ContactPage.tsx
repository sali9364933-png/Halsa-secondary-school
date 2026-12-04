import React, { useState } from 'react';
import { Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useSchool } from '../../context/SchoolContext';
import { UI_COPY, pickText } from '../../i18n/translations';
import {
  OperationType,
  db,
  generateSafeId,
  handleFirestoreError,
} from '../../lib/firebase';
import { FIELD_LIMITS } from '../../types/school';

export const ContactPage: React.FC = () => {
  const { lang, schoolInfo } = useSchool();
  const t = UI_COPY[lang];

  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const nameTrim = senderName.trim();
    const emailTrim = senderEmail.trim();
    const phoneTrim = senderPhone.trim();
    const subjTrim = subject.trim();
    const msgTrim = message.trim();

    if (
      nameTrim.length < 2 ||
      emailTrim.length < 5 ||
      !emailTrim.includes('@') ||
      subjTrim.length < 2 ||
      msgTrim.length < 5
    ) {
      setFeedback({ type: 'error', text: t.contact.errorMsg });
      return;
    }

    setSubmitting(true);
    const id = generateSafeId('msg');
    try {
      await setDoc(doc(db, 'contactMessages', id), {
        senderName: nameTrim.slice(0, FIELD_LIMITS.nameMax),
        senderEmail: emailTrim.slice(0, FIELD_LIMITS.emailMax),
        senderPhone: phoneTrim.slice(0, FIELD_LIMITS.phoneMax),
        subject: subjTrim.slice(0, FIELD_LIMITS.subjectMax),
        message: msgTrim.slice(0, FIELD_LIMITS.messageMax),
        status: 'unread',
        createdAt: serverTimestamp(),
      });
      setSenderName('');
      setSenderEmail('');
      setSenderPhone('');
      setSubject('');
      setMessage('');
      setFeedback({ type: 'success', text: t.contact.successMsg });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `contactMessages/${id}`);
      setFeedback({ type: 'error', text: t.contact.errorMsg });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-6 py-12 lg:py-16 space-y-12">
      <div className="border-b border-[#DBEAFE] pb-8">
        <p className="text-xs font-mono uppercase tracking-widest text-[#1D4ED8]">
          {t.nav.contact}
        </p>
        <h1 className="font-editorial text-3xl sm:text-5xl font-bold text-[#0F294D] mt-1">
          {t.contact.title}
        </h1>
        <p className="text-base text-neutral-600 mt-3 max-w-2xl">
          {t.contact.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* School Contact Information */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-[#DBEAFE] p-6 space-y-5">
            <div className="flex items-start gap-4">
              <MapPin className="w-5 h-5 text-[#1D4ED8] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-xs font-mono uppercase tracking-wider text-neutral-500">
                  {t.contact.addressLabel}
                </h2>
                <p className="text-sm font-medium text-[#0F294D] mt-1">
                  {pickText(lang, schoolInfo.addressEn, schoolInfo.addressBn)}
                </p>
              </div>
            </div>

            <div className="border-t border-[#EFF6FF] pt-4 flex items-start gap-4">
              <Phone className="w-5 h-5 text-[#1D4ED8] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-xs font-mono uppercase tracking-wider text-neutral-500">
                  {t.contact.phoneLabel}
                </h2>
                <p className="text-sm font-mono font-medium text-[#0F294D] tabular-nums mt-1">
                  {schoolInfo.phone ? (
                    <a
                      href={`tel:${schoolInfo.phone.replace(/[^+\d]/g, '')}`}
                      className="hover:text-[#1D4ED8] hover:underline"
                    >
                      {schoolInfo.phone}
                    </a>
                  ) : (
                    '—'
                  )}
                </p>
              </div>
            </div>

            <div className="border-t border-[#EFF6FF] pt-4 flex items-start gap-4">
              <Mail className="w-5 h-5 text-[#1D4ED8] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-xs font-mono uppercase tracking-wider text-neutral-500">
                  {t.contact.emailLabel}
                </h2>
                <p className="text-sm font-medium text-[#0F294D] mt-1 break-all">
                  {schoolInfo.email ? (
                    <a
                      href={`mailto:${schoolInfo.email.trim()}`}
                      className="hover:text-[#1D4ED8] hover:underline"
                    >
                      {schoolInfo.email}
                    </a>
                  ) : (
                    '—'
                  )}
                </p>
              </div>
            </div>

            <div className="border-t border-[#EFF6FF] pt-4 flex items-start gap-4">
              <Clock className="w-5 h-5 text-[#1D4ED8] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-xs font-mono uppercase tracking-wider text-neutral-500">
                  {t.contact.hoursLabel}
                </h2>
                <p className="text-sm font-medium text-[#0F294D] mt-1">
                  {pickText(
                    lang,
                    schoolInfo.officeHoursEn,
                    schoolInfo.officeHoursBn
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Contact Inquiry Form */}
        <div className="lg:col-span-7 bg-white border border-[#DBEAFE] p-6 sm:p-8">
          <h2 className="font-editorial text-2xl font-bold text-[#0F294D] mb-6">
            {t.contact.formTitle}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  {t.contact.nameLabel} *
                </label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.nameMax}
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#DBEAFE] text-sm focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  {t.contact.emailInputLabel} *
                </label>
                <input
                  type="email"
                  required
                  maxLength={FIELD_LIMITS.emailMax}
                  value={senderEmail}
                  onChange={(e) => setSenderEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#DBEAFE] text-sm focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  {t.contact.phoneInputLabel}
                </label>
                <input
                  type="tel"
                  maxLength={FIELD_LIMITS.phoneMax}
                  value={senderPhone}
                  onChange={(e) => setSenderPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#DBEAFE] text-sm focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  {t.contact.subjectLabel} *
                </label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.subjectMax}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#DBEAFE] text-sm focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                {t.contact.messageLabel} *
              </label>
              <textarea
                rows={5}
                required
                maxLength={FIELD_LIMITS.messageMax}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#DBEAFE] text-sm focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            {feedback && (
              <div
                className={`p-3.5 text-sm border ${
                  feedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-red-50 border-red-200 text-red-900'
                }`}
              >
                {feedback.text}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? t.contact.submitting : t.contact.submitBtn}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
