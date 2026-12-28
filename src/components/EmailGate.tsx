import { useState } from 'react';
import { ArrowLeft, KeyRound, Lock, Mail, RefreshCw, ShieldCheck } from 'lucide-react';

interface EmailGateProps {
  onVerified: (email: string) => void;
  onBackToShop: () => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function generateOtpCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function EmailGate({ onVerified, onBackToShop }: EmailGateProps) {
  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [email, setEmail] = useState('');
  const [expectedCode, setExpectedCode] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [error, setError] = useState('');

  function handleSendCode(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(cleaned)) {
      setError('Enter a valid email address (for example, name@domain.com).');
      return;
    }
    setError('');
    setEmail(cleaned);
    setExpectedCode(generateOtpCode());
    setCodeInput('');
    setStep('otp');
  }

  function handleVerifyCode(e: React.FormEvent) {
    e.preventDefault();
    const digits = codeInput.replace(/\D/g, '');
    if (digits.length !== 6) {
      setError('Enter the 6-digit verification code.');
      return;
    }
    if (digits !== expectedCode) {
      setError('Verification code does not match. Check the code and try again.');
      return;
    }
    setError('');
    onVerified(email);
  }

  function handleResend() {
    setExpectedCode(generateOtpCode());
    setCodeInput('');
    setError('');
  }

  return (
    <div className="max-w-md mx-auto py-8 sm:py-14">
      <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm">
        <div className="w-12 h-12 rounded-xl bg-red-50 text-[#DC2626] flex items-center justify-center mb-5">
          {step === 'email' ? <Lock className="w-6 h-6" /> : <KeyRound className="w-6 h-6" />}
        </div>

        <h1 className="font-display text-2xl font-bold text-gray-900 mb-2">
          {step === 'email' ? 'Verify your email to sell' : 'Enter verification code'}
        </h1>
        <p className="text-sm text-gray-600 leading-relaxed mb-6">
          {step === 'email'
            ? 'Selling tools and the Seller Dashboard stay locked until your email address is verified.'
            : `We generated a 6-digit code for ${email}. Confirm it below to unlock selling.`}
        </p>

        {step === 'email' ? (
          <form onSubmit={handleSendCode} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="seller-email" className="text-xs font-semibold text-gray-700">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="seller-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="you@example.com"
                  className="w-full h-11 pl-10 pr-3 rounded-lg border border-gray-300 text-sm focus:border-[#DC2626] focus:outline-none"
                />
              </div>
            </div>

            {error && <p className="text-xs font-medium text-red-600">{error}</p>}

            <button
              type="submit"
              className="w-full h-11 rounded-lg bg-[#DC2626] text-white text-sm font-semibold hover:bg-[#B91C1C] transition-colors cursor-pointer"
            >
              Send Verification Code
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyCode} className="space-y-4">
            <div className="rounded-lg bg-[#FAFAFA] border border-gray-200 px-3.5 py-2.5 flex items-center justify-between gap-3">
              <span className="text-xs text-gray-600">Verification code</span>
              <span className="font-mono text-base font-bold tracking-[0.2em] text-gray-900 tabular-nums">
                {expectedCode}
              </span>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="seller-otp" className="text-xs font-semibold text-gray-700">
                6-Digit Code
              </label>
              <input
                id="seller-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={codeInput}
                onChange={(e) => {
                  setCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                  if (error) setError('');
                }}
                placeholder="000000"
                className="w-full h-12 px-4 rounded-lg border border-gray-300 text-center font-mono text-lg font-bold tracking-[0.35em] focus:border-[#DC2626] focus:outline-none tabular-nums"
              />
            </div>

            {error && <p className="text-xs font-medium text-red-600">{error}</p>}

            <button
              type="submit"
              className="w-full h-11 rounded-lg bg-[#DC2626] text-white text-sm font-semibold hover:bg-[#B91C1C] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Verify & Unlock Selling</span>
            </button>

            <div className="flex items-center justify-between pt-1 text-xs">
              <button
                type="button"
                onClick={() => {
                  setStep('email');
                  setError('');
                }}
                className="text-gray-600 hover:text-gray-900 inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Change email
              </button>
              <button
                type="button"
                onClick={handleResend}
                className="text-[#DC2626] font-semibold hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                New code
              </button>
            </div>
          </form>
        )}

        <div className="mt-6 pt-5 border-t border-gray-100 text-center">
          <button
            type="button"
            onClick={onBackToShop}
            className="text-xs font-medium text-gray-500 hover:text-gray-900 cursor-pointer"
          >
            Return to marketplace
          </button>
        </div>
      </div>
    </div>
  );
}
