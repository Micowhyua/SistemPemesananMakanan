'use client';

import { useRef, useState, useEffect, useCallback } from 'react';
import { X, Loader2, RotateCcw } from 'lucide-react';

export default function OtpModal({ isOpen, onClose, onVerify, identifier, identifierType, isLoading, error }) {
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [countdown, setCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const refs = useRef([]);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setDigits(['', '', '', '', '', '']);
      setCountdown(60);
      setCanResend(false);
      setTimeout(() => refs.current[0]?.focus(), 100);
    }
  }, [isOpen]);

  // Countdown timer
  useEffect(() => {
    if (!isOpen) return;
    if (countdown === 0) { setCanResend(true); return; }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [isOpen, countdown]);

  const handleChange = useCallback((index, value) => {
    // Allow only single digit
    const digit = value.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[index] = digit;
    setDigits(next);

    if (digit && index < 5) {
      refs.current[index + 1]?.focus();
    }

    // Auto-submit when all filled
    if (digit && index === 5) {
      const code = [...next.slice(0, 5), digit].join('');
      if (code.length === 6) {
        onVerify(code);
      }
    }
  }, [digits, onVerify]);

  const handleKeyDown = useCallback((index, e) => {
    if (e.key === 'Backspace') {
      if (digits[index]) {
        const next = [...digits];
        next[index] = '';
        setDigits(next);
      } else if (index > 0) {
        refs.current[index - 1]?.focus();
      }
    }
    if (e.key === 'ArrowLeft' && index > 0) refs.current[index - 1]?.focus();
    if (e.key === 'ArrowRight' && index < 5) refs.current[index + 1]?.focus();
  }, [digits]);

  const handlePaste = useCallback((e) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (text.length === 6) {
      setDigits(text.split(''));
      refs.current[5]?.focus();
      onVerify(text);
    }
  }, [onVerify]);

  const handleResend = useCallback(() => {
    setCountdown(60);
    setCanResend(false);
    setDigits(['', '', '', '', '', '']);
    refs.current[0]?.focus();
    // Trigger resend from parent
  }, []);

  const handleSubmit = () => {
    const code = digits.join('');
    if (code.length === 6) onVerify(code);
  };

  if (!isOpen) return null;

  const maskedIdentifier = identifierType === 'email'
    ? identifier.replace(/(.{2})(.*)(@.*)/, (_, a, b, c) => a + '*'.repeat(b.length) + c)
    : identifier.replace(/(\d{4})(\d+)(\d{3})/, (_, a, b, c) => a + '*'.repeat(b.length) + c);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" />

      {/* Sheet / Modal */}
      <div className="relative w-full sm:max-w-sm bg-white sm:rounded-3xl rounded-t-3xl px-6 pt-6 pb-8 shadow-2xl">
        {/* Handle bar (mobile) */}
        <div className="sm:hidden w-10 h-1 bg-gray-200 rounded-full mx-auto mb-5" />

        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 transition-colors"
        >
          <X size={15} />
        </button>

        {/* Icon */}
        <div className="w-14 h-14 rounded-2xl bg-orange-50 flex items-center justify-center mb-4">
          <span className="text-2xl">{identifierType === 'email' ? '📧' : '💬'}</span>
        </div>

        <h2 className="text-xl font-bold text-gray-900 mb-1">Masukkan kode OTP</h2>
        <p className="text-sm text-gray-500 mb-6 leading-relaxed">
          Kode 6 digit dikirim ke{' '}
          <span className="font-medium text-gray-700">{maskedIdentifier}</span>
          {' '}via {identifierType === 'email' ? 'email' : 'WhatsApp'}
        </p>

        {/* OTP Input boxes */}
        <div className="flex gap-2 justify-between mb-2" onPaste={handlePaste}>
          {digits.map((digit, i) => (
            <input
              key={i}
              ref={(el) => (refs.current[i] = el)}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              className={`
                w-11 h-13 text-center text-xl font-bold rounded-xl border-2 outline-none
                transition-all duration-150 bg-gray-50
                ${digit ? 'border-orange-500 bg-orange-50 text-orange-600' : 'border-gray-200 text-gray-900'}
                focus:border-orange-400 focus:bg-white focus:shadow-[0_0_0_3px_rgba(255,138,0,0.12)]
                ${error ? 'border-red-400 bg-red-50' : ''}
              `}
              style={{ height: '52px' }}
              disabled={isLoading}
              autoComplete="one-time-code"
            />
          ))}
        </div>

        {/* Error */}
        {error && (
          <p className="text-xs text-red-500 mb-3 text-center font-medium">{error}</p>
        )}

        {/* Resend */}
        <div className="text-center mb-5 mt-3">
          {canResend ? (
            <button
              onClick={handleResend}
              className="text-sm text-orange-500 font-medium flex items-center gap-1.5 mx-auto hover:text-orange-600 transition-colors"
            >
              <RotateCcw size={13} /> Kirim ulang kode
            </button>
          ) : (
            <span className="text-sm text-gray-400">
              Kirim ulang dalam{' '}
              <span className="font-semibold text-gray-600 tabular-nums">{countdown}s</span>
            </span>
          )}
        </div>

        {/* Verify button */}
        <button
          onClick={handleSubmit}
          disabled={isLoading || digits.join('').length < 6}
          className="
            w-full py-3.5 rounded-2xl font-semibold text-sm text-white
            bg-orange-500 hover:bg-orange-600 active:scale-[0.99]
            disabled:bg-orange-200 disabled:cursor-not-allowed
            transition-all duration-150 flex items-center justify-center gap-2
          "
        >
          {isLoading ? (
            <><Loader2 size={16} className="animate-spin" /> Memverifikasi...</>
          ) : (
            'Verifikasi & Masuk'
          )}
        </button>
      </div>
    </div>
  );
}
