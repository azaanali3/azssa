import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Clock,
  FileText,
  Trash2,
} from 'lucide-react';
import { applyImageFallback, compressImageFile } from '../data/catalog';
import { formatDutyWindow, type SickReport, type TeamMember } from '../types/team';

interface SickReportFormProps {
  teamMembers: TeamMember[];
  defaultMember?: TeamMember | null;
  defaultEmail?: string | null;
  onSubmitReport: (report: Omit<SickReport, 'id' | 'status' | 'submittedAt'>) => void;
}

export function SickReportForm({
  teamMembers,
  defaultMember = null,
  defaultEmail = null,
  onSubmitReport,
}: SickReportFormProps) {
  const [name, setName] = useState(defaultMember?.name || '');
  const [email, setEmail] = useState(defaultMember?.email || defaultEmail || '');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [issueText, setIssueText] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (defaultMember) {
      setName((prev) => prev || defaultMember.name);
      setEmail((prev) => prev || defaultMember.email);
    }
  }, [defaultMember]);

  const matchedMember = useMemo(() => {
    const clean = email.trim().toLowerCase();
    if (!clean) return defaultMember || null;
    return (
      teamMembers.find((m) => m.email.toLowerCase() === clean) ||
      defaultMember ||
      null
    );
  }, [email, teamMembers, defaultMember]);

  const resolvedDutyTime = matchedMember
    ? formatDutyWindow(matchedMember)
    : 'Not matched yet (enter assigned email)';

  async function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file for the proof photo.');
      return;
    }
    try {
      const compressed = await compressImageFile(file, 720, 0.72);
      setPhotoDataUrl(compressed);
      setError('');
    } catch {
      setError('Could not process the selected image. Please try another photo.');
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();
    const cleanAddress = address.trim();
    const cleanIssue = issueText.trim();

    if (cleanName.length < 2) {
      setError('Please enter your Name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid Email address.');
      return;
    }
    if (cleanPhone.length < 6) {
      setError('Please enter your Phone Number.');
      return;
    }
    if (cleanAddress.length < 3) {
      setError('Please enter your Address.');
      return;
    }
    if (cleanIssue.length < 3) {
      setError('Please write your issue in the Report File (رپورٹ فائل).');
      return;
    }

    onSubmitReport({
      memberId: matchedMember ? matchedMember.id : null,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      address: cleanAddress,
      dutyTime: matchedMember ? formatDutyWindow(matchedMember) : 'Unscheduled Shift',
      issueText: cleanIssue,
      photoDataUrl,
    });

    setIssueText('');
    setPhone('');
    setAddress('');
    setPhotoDataUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setError('');
  }

  return (
    <form
      onSubmit={handleSubmit}
      data-testid="sick-report-form"
      className="bg-white rounded-2xl border border-red-200 overflow-hidden shadow-xs"
    >
      {/* White & Red Header Strip */}
      <div className="px-5 py-3.5 bg-[#DC2626] text-white flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 shrink-0" />
          <span className="font-display text-sm sm:text-base font-bold">
            You are sick? — Report File
          </span>
          <span dir="rtl" className="text-sm font-bold text-red-100">
            (رپورٹ فائل)
          </span>
        </div>
        <span className="text-[11px] font-semibold bg-white/15 px-2.5 py-0.5 rounded">
          Notifies Owner for Baba AI (بابا)
        </span>
      </div>

      <div className="p-5 space-y-4">
        {/* Duty Time Auto-Display */}
        <div className="rounded-xl bg-red-50/70 border border-red-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-red-900">
            <Clock className="w-4 h-4 text-[#DC2626]" />
            Assigned Duty Time
          </span>
          <span className="font-bold text-gray-900 tabular-nums">
            {resolvedDutyTime}
            {matchedMember && ` · ${matchedMember.name} (${matchedMember.roleLabel})`}
          </span>
        </div>

        {/* Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="space-y-1">
            <label htmlFor="sr-name" className="text-xs font-semibold text-gray-800 block">
              Name
            </label>
            <input
              id="sr-name"
              data-testid="sick-name-input"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g., Azan / Ali / Abbas"
              className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:border-[#DC2626] focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="sr-email" className="text-xs font-semibold text-gray-800 block">
              Email
            </label>
            <input
              id="sr-email"
              data-testid="sick-email-input"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError('');
              }}
              placeholder="azan@bigbazaar.pk"
              className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:border-[#DC2626] focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="sr-phone" className="text-xs font-semibold text-gray-800 block">
              Phone Number
            </label>
            <input
              id="sr-phone"
              data-testid="sick-phone-input"
              type="tel"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (error) setError('');
              }}
              placeholder="0300-1234567"
              className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:border-[#DC2626] focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="sr-address" className="text-xs font-semibold text-gray-800 block">
              Address
            </label>
            <input
              id="sr-address"
              data-testid="sick-address-input"
              type="text"
              value={address}
              onChange={(e) => {
                setAddress(e.target.value);
                if (error) setError('');
              }}
              placeholder="House / Street / City"
              className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:border-[#DC2626] focus:outline-none"
            />
          </div>
        </div>

        {/* Urdu Heading + Report File Textarea */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <label htmlFor="sr-issue" className="text-xs font-bold text-gray-900">
              Report File (رپورٹ فائل)
            </label>
            <span
              dir="rtl"
              className="text-base sm:text-lg font-extrabold text-[#DC2626]"
            >
              کیا مسئلہ ہے؟
            </span>
          </div>
          <textarea
            id="sr-issue"
            data-testid="sick-issue-input"
            rows={4}
            dir="auto"
            value={issueText}
            onChange={(e) => {
              setIssueText(e.target.value);
              if (error) setError('');
            }}
            placeholder="Write the full reason here (e.g., I have fever / I am sick / sleeping due to unwell condition) — اردو یا انگریزی میں لکھیں..."
            className="w-full rounded-xl border border-gray-300 bg-[#FAFAFA] px-3.5 py-3 text-sm text-gray-900 focus:bg-white focus:border-[#DC2626] focus:outline-none resize-y"
          />
        </div>

        {/* Photo Upload with Live Preview */}
        <div className="space-y-2">
          <span className="text-xs font-semibold text-gray-800 block">
            Attach Photo Proof (Live Preview)
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border-2 border-dashed border-red-300 bg-red-50/40 hover:bg-red-50 text-[#DC2626] text-xs font-bold cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>{photoDataUrl ? 'Change Photo' : 'Upload Photo'}</span>
            </button>

            {photoDataUrl && (
              <div className="relative w-20 h-20 rounded-xl overflow-hidden border border-gray-200 shadow-xs shrink-0">
                <img
                  src={photoDataUrl}
                  alt="Sick report proof preview"
                  onError={applyImageFallback}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  aria-label="Remove proof photo"
                  onClick={() => {
                    setPhotoDataUrl(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-[#DC2626] cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        </div>

        {error && <p className="text-xs font-semibold text-[#DC2626]">{error}</p>}

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            data-testid="sick-submit-button"
            className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-bold transition-colors cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>OK — Submit Report File</span>
          </button>
        </div>
      </div>
    </form>
  );
}
