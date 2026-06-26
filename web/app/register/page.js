'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Loader2, ChevronRight, Mail, Phone } from 'lucide-react';
import Link from 'next/link';

import { registerSchema } from '@/lib/validations/auth';
import { authService } from '@/lib/api';
import OtpModal from '@/components/auth/OtpModal';

export default function RegisterPage() {
  const router = useRouter();
  const [identifierType, setIdentifierType] = useState('email');
  const [showPw, setShowPw] = useState(false);
  const [showCpw, setShowCpw] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [otpOpen, setOtpOpen] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpError, setOtpError] = useState('');
  const [registeredIdentifier, setRegisteredIdentifier] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      identifierType: 'email',
      identifier: '',
      password: '',
      confirmPassword: '',
      agreeTerms: false,
    },
  });

  const switchType = (type) => {
    setIdentifierType(type);
    setValue('identifierType', type);
    setValue('identifier', '');
  };

  const onSubmit = async (data) => {
    setIsSubmitting(true);
    try {
      await authService.register({
        name: data.name,
        password: data.password,
        identifier: data.identifier,
      });
      setRegisteredIdentifier(data.identifier);
      setOtpOpen(true);
    } catch (err) {
      // Show inline error
      const msg = err?.response?.data?.message || 'Pendaftaran gagal. Coba lagi.';
      alert(msg); // Replace with toast if needed
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = useCallback(async (code) => {
    setOtpLoading(true);
    setOtpError('');
    try {
      await authService.verifyOtp(registeredIdentifier, code);
      setOtpOpen(false);
      router.push('/login?registered=1');
    } catch (err) {
      const msg = err?.response?.data?.message || 'Kode salah atau kedaluwarsa.';
      setOtpError(msg);
    } finally {
      setOtpLoading(false);
    }
  }, [registeredIdentifier, router]);

  const pw = watch('password');

  // Password strength
  const strength = (() => {
    if (!pw) return 0;
    let s = 0;
    if (pw.length >= 6) s++;
    if (pw.length >= 10) s++;
    if (/[A-Z]/.test(pw)) s++;
    if (/[0-9]/.test(pw)) s++;
    if (/[^A-Za-z0-9]/.test(pw)) s++;
    return s;
  })();

  const strengthLabel = ['', 'Lemah', 'Kurang kuat', 'Cukup', 'Kuat', 'Sangat kuat'][strength];
  const strengthColor = ['', '#ef4444', '#f97316', '#eab308', '#22c55e', '#16a34a'][strength];

  return (
    <>
      <OtpModal
        isOpen={otpOpen}
        onClose={() => setOtpOpen(false)}
        onVerify={handleVerifyOtp}
        identifier={registeredIdentifier}
        identifierType={identifierType}
        isLoading={otpLoading}
        error={otpError}
      />

      <div className="min-h-screen bg-[#0f0f0f] flex">
        {/* ── LEFT PANEL ── */}
        <div className="hidden lg:flex lg:w-[52%] flex-col justify-between p-12 relative overflow-hidden">
          {/* Big food photo background feel via CSS */}
          <div
            className="absolute inset-0"
            style={{
              background: 'radial-gradient(ellipse at 30% 60%, #FF8A0022 0%, transparent 60%), radial-gradient(ellipse at 80% 20%, #FF8A0011 0%, transparent 50%)',
            }}
          />

          {/* Grid texture */}
          <div
            className="absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)',
              backgroundSize: '40px 40px',
            }}
          />

          {/* Logo */}
          <div className="relative z-10 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-orange-500 flex items-center justify-center text-lg">🍔</div>
            <span className="text-white font-bold text-lg tracking-tight">Foodzzy</span>
          </div>

          {/* Center content */}
          <div className="relative z-10 flex-1 flex flex-col justify-center">
            {/* Big number / stat as hero */}
            <div className="mb-10">
              <div className="text-orange-500 font-mono text-sm tracking-widest uppercase mb-4 opacity-70">
                Bergabung dengan
              </div>
              <div className="text-white font-black leading-none mb-2" style={{ fontSize: 'clamp(48px, 6vw, 72px)' }}>
                50.000+
              </div>
              <div className="text-gray-400 text-xl font-light">pecinta kuliner</div>
            </div>

            {/* Feature list — plain, no bullets */}
            <div className="flex flex-col gap-4">
              {[
                { emoji: '⚡', text: 'Pesan dalam 30 detik' },
                { emoji: '📍', text: 'Antar ke depan pintu' },
                { emoji: '💸', text: 'Promo eksklusif tiap hari' },
              ].map(({ emoji, text }) => (
                <div key={text} className="flex items-center gap-3">
                  <span className="text-lg">{emoji}</span>
                  <span className="text-gray-300 text-sm">{text}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom quote */}
          <div className="relative z-10">
            <div className="w-8 h-[2px] bg-orange-500 mb-3" />
            <p className="text-gray-500 text-xs leading-relaxed max-w-xs">
              "Dari nasi goreng pagi sampai boba malem — semua ada di sini."
            </p>
          </div>
        </div>

        {/* ── RIGHT PANEL ── */}
        <div className="flex-1 flex flex-col bg-white">
          {/* Top bar */}
          <div className="flex items-center justify-between px-8 pt-7 pb-0">
            {/* Mobile logo */}
            <div className="flex lg:hidden items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-orange-500 flex items-center justify-center text-sm">🍔</div>
              <span className="font-bold text-gray-900">Foodzzy</span>
            </div>
            <div className="hidden lg:block" />

            <p className="text-sm text-gray-500">
              Sudah punya akun?{' '}
              <Link href="/login" className="text-orange-500 font-semibold hover:underline">
                Masuk
              </Link>
            </p>
          </div>

          {/* Form container */}
          <div className="flex-1 flex items-center justify-center px-8 py-10">
            <div className="w-full max-w-[400px]">
              <h1 className="text-3xl font-black text-gray-900 leading-tight mb-1">
                Buat akun
              </h1>
              <p className="text-gray-400 text-sm mb-8">
                Gratis. Tidak perlu kartu kredit.
              </p>

              <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
                {/* Name */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
                    Nama lengkap
                  </label>
                  <input
                    {...register('name')}
                    placeholder="Nama kamu"
                    className={inputCls(errors.name)}
                  />
                  {errors.name && <Err msg={errors.name.message} />}
                </div>

                {/* Identifier toggle + input */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
                    Daftar menggunakan
                  </label>
                  {/* Toggle pill */}
                  <div className="flex bg-gray-100 rounded-xl p-1 mb-2.5 gap-1">
                    <ToggleBtn
                      active={identifierType === 'email'}
                      onClick={() => switchType('email')}
                      icon={<Mail size={13} />}
                      label="Email"
                    />
                    <ToggleBtn
                      active={identifierType === 'phone'}
                      onClick={() => switchType('phone')}
                      icon={<Phone size={13} />}
                      label="No. Telepon"
                    />
                  </div>
                  <div className="relative">
                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                      {identifierType === 'email' ? <Mail size={15} /> : <Phone size={15} />}
                    </div>
                    <input
                      {...register('identifier')}
                      type={identifierType === 'email' ? 'email' : 'tel'}
                      placeholder={identifierType === 'email' ? 'kamu@email.com' : '08xxxxxxxxxx'}
                      className={`${inputCls(errors.identifier)} pl-9`}
                      autoComplete={identifierType === 'email' ? 'email' : 'tel'}
                    />
                  </div>
                  {errors.identifier && <Err msg={errors.identifier.message} />}
                </div>

                {/* Password */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      {...register('password')}
                      type={showPw ? 'text' : 'password'}
                      placeholder="Minimal 6 karakter"
                      className={`${inputCls(errors.password)} pr-10`}
                    />
                    <EyeToggle show={showPw} toggle={() => setShowPw((v) => !v)} />
                  </div>
                  {/* Strength bar */}
                  {pw && (
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex-1 h-1 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${(strength / 5) * 100}%`, backgroundColor: strengthColor }}
                        />
                      </div>
                      <span className="text-xs" style={{ color: strengthColor }}>{strengthLabel}</span>
                    </div>
                  )}
                  {errors.password && <Err msg={errors.password.message} />}
                </div>

                {/* Confirm Password */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
                    Ulangi password
                  </label>
                  <div className="relative">
                    <input
                      {...register('confirmPassword')}
                      type={showCpw ? 'text' : 'password'}
                      placeholder="Sama seperti di atas"
                      className={`${inputCls(errors.confirmPassword)} pr-10`}
                    />
                    <EyeToggle show={showCpw} toggle={() => setShowCpw((v) => !v)} />
                  </div>
                  {errors.confirmPassword && <Err msg={errors.confirmPassword.message} />}
                </div>

                {/* Terms */}
                <label className="flex items-start gap-2.5 cursor-pointer group">
                  <div className="relative mt-0.5 shrink-0">
                    <input
                      type="checkbox"
                      {...register('agreeTerms')}
                      className="peer sr-only"
                    />
                    <div className="w-4.5 h-4.5 rounded-md border-2 border-gray-300 peer-checked:border-orange-500 peer-checked:bg-orange-500 transition-all w-[18px] h-[18px] flex items-center justify-center">
                      <svg className="hidden peer-checked:block w-2.5 h-2.5 text-white absolute" fill="none" viewBox="0 0 10 10">
                        <path d="M1.5 5l2.5 2.5 4.5-4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    {/* CSS-driven checkmark since peer can't cross elements */}
                    <CheckOverlay />
                  </div>
                  <span className="text-xs text-gray-500 leading-relaxed">
                    Saya setuju dengan{' '}
                    <a href="#" className="text-gray-800 font-semibold underline underline-offset-2">Syarat & Ketentuan</a>
                    {' '}dan{' '}
                    <a href="#" className="text-gray-800 font-semibold underline underline-offset-2">Kebijakan Privasi</a>
                  </span>
                </label>
                {errors.agreeTerms && <Err msg={errors.agreeTerms.message} />}

                {/* Submit */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="
                    w-full mt-1 py-3.5 bg-orange-500 hover:bg-orange-600
                    disabled:bg-orange-300 disabled:cursor-not-allowed
                    text-white font-bold text-sm rounded-2xl
                    transition-all duration-150 active:scale-[0.99]
                    flex items-center justify-center gap-2
                  "
                >
                  {isSubmitting ? (
                    <><Loader2 size={15} className="animate-spin" /> Mendaftar...</>
                  ) : (
                    <>Daftar sekarang <ChevronRight size={15} /></>
                  )}
                </button>

                {/* Divider */}
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-px bg-gray-100" />
                  <span className="text-xs text-gray-300 font-medium">atau</span>
                  <div className="flex-1 h-px bg-gray-100" />
                </div>

                {/* Google */}
                <button
                  type="button"
                  className="
                    w-full py-3.5 border border-gray-200 hover:border-gray-300
                    hover:bg-gray-50 rounded-2xl text-sm font-medium text-gray-700
                    flex items-center justify-center gap-2.5
                    transition-all duration-150 active:scale-[0.99]
                  "
                >
                  <GoogleIcon />
                  Daftar dengan Google
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// ── Micro components ──────────────────────────────

function inputCls(err) {
  return `
    w-full rounded-xl border px-4 py-3 text-sm text-gray-900 outline-none
    placeholder:text-gray-300 bg-white transition-all duration-150
    ${err
      ? 'border-red-300 focus:border-red-400 focus:ring-2 focus:ring-red-100'
      : 'border-gray-200 hover:border-gray-300 focus:border-orange-400 focus:ring-2 focus:ring-orange-100'
    }
  `;
}

function Err({ msg }) {
  return <p className="mt-1 text-xs text-red-500">{msg}</p>;
}

function EyeToggle({ show, toggle }) {
  return (
    <button
      type="button"
      tabIndex={-1}
      onClick={toggle}
      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
    >
      {show ? <EyeOff size={15} /> : <Eye size={15} />}
    </button>
  );
}

function ToggleBtn({ active, onClick, icon, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`
        flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold
        transition-all duration-150
        ${active
          ? 'bg-white text-gray-900 shadow-sm'
          : 'text-gray-500 hover:text-gray-700'
        }
      `}
    >
      {icon}
      {label}
    </button>
  );
}

function CheckOverlay() {
  // Rendered on top of checkbox — always visible over the peer element
  return (
    <svg
      className="w-[10px] h-[10px] text-white absolute top-[4px] left-[4px] pointer-events-none"
      fill="none"
      viewBox="0 0 10 10"
    >
      <path
        d="M1.5 5l2.5 2.5 4.5-4.5"
        stroke="white"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 18 18" fill="none">
      <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4" />
      <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.909-2.259c-.805.54-1.836.86-3.047.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 009 18z" fill="#34A853" />
      <path d="M3.964 10.71A5.41 5.41 0 013.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 000 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05" />
      <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 00.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335" />
    </svg>
  );
}
