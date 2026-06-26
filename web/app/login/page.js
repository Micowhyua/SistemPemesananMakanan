'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Loader2, ChevronRight, Mail, Phone, CheckCircle, X, KeyRound, Lock } from 'lucide-react';
import Link from 'next/link';

import api from '../../lib/api';

// ── Validation ──────────────────────────────────────────
const loginSchema = z.object({
  identifierType: z.enum(['email', 'phone']),
  identifier: z.string().min(1, 'Wajib diisi'),
  password: z.string().min(1, 'Password wajib diisi'),
}).refine(
  (data) => {
    if (data.identifierType === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.identifier);
    return /^(\+62|62|0)[0-9]{8,12}$/.test(data.identifier);
  },
  (data) => ({
    message: data.identifierType === 'email' ? 'Format email tidak valid' : 'Format nomor telepon tidak valid',
    path: ['identifier'],
  })
);

const forgotPasswordSchema = z.object({
  forgotType: z.enum(['email', 'phone']),
  forgotIdentifier: z.string().min(1, 'Wajib diisi'),
}).refine(
  (data) => {
    if (data.forgotType === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.forgotIdentifier);
    return /^(\+62|62|0)[0-9]{8,12}$/.test(data.forgotIdentifier);
  },
  (data) => ({
    message: data.forgotType === 'email' ? 'Format email tidak valid' : 'Format nomor telepon tidak valid',
    path: ['forgotIdentifier'],
  })
);

const otpSchema = z.object({
  otp: z.string().min(6, 'OTP harus 6 digit').max(6, 'OTP harus 6 digit'),
});

const passwordResetSchema = z.object({
  newPassword: z.string().min(6, 'Password baru minimal 6 karakter'),
  confirmPassword: z.string().min(1, 'Konfirmasi password wajib diisi'),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'Konfirmasi password tidak cocok',
  path: ['confirmPassword'],
});

// ── Page ─────────────────────────────────────────────────
export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const justRegistered = searchParams.get('registered') === '1';

  const [identifierType, setIdentifierType] = useState('email');
  const [showPw, setShowPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  // Modal State (Pecah Jadi 3 Step)
  const [isOpenForgotModal, setIsOpenForgotModal] = useState(false);
  const [forgotStep, setForgotStep] = useState(1); 
  const [savedIdentifier, setSavedIdentifier] = useState('');
  const [savedOtp, setSavedOtp] = useState(''); 
  const [forgotType, setForgotType] = useState('email'); 
  const [isForgotLoading, setIsForgotLoading] = useState(false);
  const [forgotSuccessMsg, setForgotSuccessMsg] = useState('');
  const [forgotErrorMsg, setForgotErrorMsg] = useState('');

  // Form 1: Login Utama
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifierType: 'email', identifier: '', password: '' },
  });

  // Form 2: Lupa Password Step 1 (Request OTP)
  const {
    register: registerForgot,
    handleSubmit: handleForgotSubmit,
    setValue: setForgotValue,
    reset: resetForgotForm,
    formState: { errors: forgotErrors },
  } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { forgotType: 'email', forgotIdentifier: '' },
  });

  // Form 3: Lupa Password Step 2 (Isi OTP)
  const {
    register: registerOtp,
    handleSubmit: handleOtpSubmit,
    reset: resetOtpForm,
    formState: { errors: otpErrors },
  } = useForm({
    resolver: zodResolver(otpSchema),
    defaultValues: { otp: '' },
  });

  // Form 4: Lupa Password Step 3 (Sandi Baru)
  const {
    register: registerNewPass,
    handleSubmit: handleNewPassSubmit,
    reset: resetNewPassForm,
    formState: { errors: newPassErrors },
  } = useForm({
    resolver: zodResolver(passwordResetSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  });

  const switchType = (type) => {
    setIdentifierType(type);
    setValue('identifierType', type);
    setValue('identifier', '');
    setApiError('');
  };

  const switchForgotType = (type) => {
    setForgotType(type);
    setForgotValue('forgotType', type);
    setForgotValue('forgotIdentifier', '');
    setForgotErrorMsg('');
    setForgotSuccessMsg('');
  };

  const handleCloseModal = () => {
    setIsOpenForgotModal(false);
    setForgotStep(1);
    setSavedIdentifier('');
    setSavedOtp('');
    resetForgotForm();
    resetOtpForm();
    resetNewPassForm();
    setForgotErrorMsg('');
    setForgotSuccessMsg('');
  };

 const onSubmit = async (data) => {
    setIsLoading(true);
    setApiError('');
    try {
      const res = await api.post('/api/auth/login', {
        identifier: data.identifier,
        password: data.password,
      });
      
      // 1. Simpan token dan user data ke localStorage
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      
      // 2. Cek role dari data user yang dikembalikan oleh backend
      const userRole = res.data.user?.role;

        switch (userRole) {
        case 'super_admin':
            router.push('/superadmindashboard');
            break;

        case 'admin':
            router.push('/admin-dashboard');
            break;

        case 'courier':
            router.push('/courier-dashboard');
            break;

        default:
            router.push('/home');
        }

    } catch (err) {
      const msg = err?.response?.data?.message || 'Login gagal. Coba lagi.';
      setApiError(msg);
    } finally {
      setIsLoading(false);
    }
  };
  // HANDLER STEP 1: Kirim Permintaan OTP
  const onForgotSubmit = async (data) => {
    setIsForgotLoading(true);
    setForgotErrorMsg('');
    setForgotSuccessMsg('');
    try {
      await api.post('/api/auth/forgot-password', {
        type: data.forgotType,
        identifier: data.forgotIdentifier,
      });

      setSavedIdentifier(data.forgotIdentifier);
      setForgotSuccessMsg(
        data.forgotType === 'email'
          ? 'Kode verifikasi telah dikirim ke email kamu!'
          : 'Kode OTP telah berhasil dikirim ke nomor telepon kamu!'
      );

      setTimeout(() => {
        setForgotStep(2);
        setForgotSuccessMsg('');
      }, 1200);

    } catch (err) {
      const msg = err?.response?.data?.message || 'Gagal memproses permintaan. Silakan coba lagi.';
      setForgotErrorMsg(msg);
    } finally {
      setIsForgotLoading(false);
    }
  };

  // HANDLER STEP 2: Validasi Pengisian OTP Lokal & Lanjut
  const onOtpSubmit = (data) => {
    setForgotErrorMsg('');
    setSavedOtp(data.otp);
    setForgotStep(3);
  };

  // HANDLER STEP 3: Submit Akhir OTP + Password Baru ke Backend
  const onFinalResetSubmit = async (data) => {
    setIsForgotLoading(true);
    setForgotErrorMsg('');
    setForgotSuccessMsg('');
    try {
      await api.post('/api/auth/reset-password', {
        identifier: savedIdentifier,
        otp: savedOtp,
        newPassword: data.newPassword,
      });

      setForgotSuccessMsg('Kata sandi baru berhasil diperbarui! Silakan masuk.');
      
      setTimeout(() => {
        handleCloseModal();
      }, 2000);
      
    } catch (err) {
      const msg = err?.response?.data?.message || 'Kode OTP salah, kedaluwarsa, atau terjadi kesalahan.';
      setForgotErrorMsg(msg);
    } finally {
      setIsForgotLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f0f0f] flex relative">
      {/* ── LEFT PANEL ─────────────────────────────── */}
      <div className="hidden lg:flex lg:w-[46%] flex-col justify-between p-12 relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />
        <div
          className="absolute rounded-full"
          style={{
            width: 320, height: 320,
            background: 'rgba(255,138,0,0.07)',
            filter: 'blur(70px)',
            top: '35%', left: '-60px',
          }}
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-orange-500 flex items-center justify-center text-lg">🍔</div>
          <span className="text-white font-bold text-lg tracking-tight">Foodzzy</span>
        </div>

        <div className="relative z-10">
          <div className="text-orange-500 font-mono text-xs tracking-widest uppercase mb-4 opacity-70">
            Selamat datang kembali
          </div>
          <div className="mb-10">
            <DishStack />
          </div>
          <h2
            className="text-white font-black leading-none mb-3"
            style={{ fontSize: 'clamp(42px, 5vw, 62px)', letterSpacing: '-2px' }}
          >
            Lapar lagi?
          </h2>
          <p className="text-gray-600 text-base font-light leading-relaxed max-w-xs">
            Ribuan menu siap dipesan. <br />Masuk dan langsung pesan.
          </p>
        </div>

        <div className="relative z-10">
          <div className="w-7 h-[2px] bg-orange-500 mb-3" />
          <p className="text-gray-600 text-xs">© 2025 Foodzzy</p>
        </div>
      </div>

      {/* ── RIGHT PANEL ────────────────────────────── */}
      <div className="flex-1 bg-white flex flex-col">
        <div className="flex items-center justify-between px-8 pt-7">
          <div className="flex lg:hidden items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-orange-500 flex items-center justify-center text-sm">🍔</div>
            <span className="font-bold text-gray-900">Foodzzy</span>
          </div>
          <div className="hidden lg:block" />
          <p className="text-sm text-gray-500">
            Belum punya akun?{' '}
            <Link href="/register" className="text-orange-500 font-semibold hover:underline">
              Daftar
            </Link>
          </p>
        </div>

        <div className="flex-1 flex items-center justify-center px-8 py-10">
          <div className="w-full max-w-[380px]">
            {justRegistered && (
              <div className="flex items-center gap-2.5 bg-green-50 border border-green-100 rounded-xl px-4 py-3 mb-6">
                <CheckCircle size={16} className="text-green-500 shrink-0" />
                <p className="text-sm text-green-700 font-medium">
                  Akun berhasil dibuat! Silakan masuk.
                </p>
              </div>
            )}

            <h1
              className="font-black text-gray-900 leading-tight mb-1"
              style={{ fontSize: '28px', letterSpacing: '-0.8px' }}
            >
              Masuk
            </h1>
            <p className="text-gray-400 text-sm mb-8">
              Lanjutkan dengan email atau nomor telepon.
            </p>

            <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
              <div>
                <label className={labelCls}>Masuk menggunakan</label>
                <div className="flex bg-gray-100 rounded-xl p-1 gap-1 mb-2.5">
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
                  <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-300 pointer-events-none">
                    {identifierType === 'email' ? <Mail size={15} /> : <Phone size={15} />}
                  </div>
                  <input
                    {...register('identifier')}
                    type={identifierType === 'email' ? 'email' : 'tel'}
                    placeholder={identifierType === 'email' ? 'kamu@email.com' : '08xxxxxxxxxx'}
                    className={`${inputCls(errors.identifier)} pl-9`}
                    autoComplete={identifierType === 'email' ? 'email' : 'tel'}
                    onChange={() => setApiError('')}
                  />
                </div>
                {errors.identifier && <Err msg={errors.identifier.message} />}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className={labelCls} style={{ margin: 0 }}>Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotErrorMsg('');
                      setForgotSuccessMsg('');
                      setIsOpenForgotModal(true);
                    }}
                    className="text-xs text-orange-500 font-semibold hover:underline cursor-pointer"
                  >
                    Lupa password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    {...register('password')}
                    type={showPw ? 'text' : 'password'}
                    placeholder="Password kamu"
                    className={`${inputCls(errors.password)} pr-10`}
                    autoComplete="current-password"
                    onChange={() => setApiError('')}
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowPw((v) => !v)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {errors.password && <Err msg={errors.password.message} />}
              </div>

              {apiError && (
                <div className="flex items-center gap-2 bg-red-50 border border-red-100 rounded-xl px-4 py-3 -mt-1">
                  <span className="text-red-400 text-sm">⚠</span>
                  <p className="text-sm text-red-600 font-medium">{apiError}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="
                  w-full mt-1 py-3.5 bg-orange-500 hover:bg-orange-600
                  disabled:bg-orange-300 disabled:cursor-not-allowed
                  text-white font-bold text-sm rounded-2xl
                  transition-all duration-150 active:scale-[0.99]
                  flex items-center justify-center gap-2
                "
              >
                {isLoading ? (
                  <><Loader2 size={15} className="animate-spin" /> Memverifikasi...</>
                ) : (
                  <>Masuk <ChevronRight size={15} /></>
                )}
              </button>

              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-gray-100" />
                <span className="text-xs text-gray-300 font-medium">atau</span>
                <div className="flex-1 h-px bg-gray-100" />
              </div>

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
                Masuk dengan Google
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* ── POPUP MODAL LUPA PASSWORD (DYNAMIC 3-STEPS) ────────────────────────────── */}
      {isOpenForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={handleCloseModal}
          />
          
          <div className="relative bg-[#161616] border border-white/[0.08] w-full max-w-[400px] rounded-3xl p-6 shadow-2xl z-10 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div
              className="absolute rounded-full pointer-events-none"
              style={{
                width: 140, height: 140,
                background: 'rgba(255,138,0,0.15)',
                filter: 'blur(40px)',
                top: '-20px', right: '-20px',
              }}
            />

            <div className="flex items-center justify-between mb-4 relative z-10">
              <h3 className="text-lg font-black text-white tracking-tight">
                {forgotStep === 1 && 'Atur Ulang Password'}
                {forgotStep === 2 && 'Verifikasi OTP'}
                {forgotStep === 3 && 'Buat Password Baru'}
              </h3>
              <button 
                onClick={handleCloseModal}
                className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-white/5 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {forgotSuccessMsg && (
              <div className="flex items-start gap-2.5 bg-green-500/10 border border-green-500/20 rounded-xl px-4 py-3 mb-4 relative z-10">
                <CheckCircle size={16} className="text-green-400 shrink-0 mt-0.5" />
                <p className="text-xs text-green-300 font-medium leading-relaxed">{forgotSuccessMsg}</p>
              </div>
            )}

            {forgotErrorMsg && (
              <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 mb-4 relative z-10">
                <span className="text-red-400 text-sm">⚠</span>
                <p className="text-xs text-red-300 font-medium">{forgotErrorMsg}</p>
              </div>
            )}

            {/* ── STEP 1: INPUT IDENTIFIER ── */}
            {forgotStep === 1 && (
              <form onSubmit={handleForgotSubmit(onForgotSubmit)} noValidate className="space-y-4 relative z-10">
                <p className="text-gray-400 text-xs leading-relaxed mb-5">
                  Pilih metode pemulihan dan masukkan data yang terdaftar untuk menerima kode verifikasi OTP.
                </p>

                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">Metode Pemulihan</label>
                  <div className="flex bg-zinc-900 border border-zinc-800 rounded-xl p-1 gap-1">
                    <button
                      type="button"
                      onClick={() => switchForgotType('email')}
                      className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all duration-150 ${
                        forgotType === 'email' ? 'bg-zinc-800 text-white shadow-sm' : 'text-gray-500 hover:text-gray-400'
                      }`}
                    >
                      <Mail size={13} /> Email
                    </button>
                    <button
                      type="button"
                      onClick={() => switchForgotType('phone')}
                      className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all duration-150 ${
                        forgotType === 'phone' ? 'bg-zinc-800 text-white shadow-sm' : 'text-gray-500 hover:text-gray-400'
                      }`}
                    >
                      <Phone size={13} /> No. Telepon
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                    {forgotType === 'email' ? 'Alamat Email' : 'Nomor Telepon'}
                  </label>
                  <div className="relative">
                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none">
                      {forgotType === 'email' ? <Mail size={15} /> : <Phone size={15} />}
                    </div>
                    <input
                      {...registerForgot('forgotIdentifier')}
                      type={forgotType === 'email' ? 'email' : 'tel'}
                      placeholder={forgotType === 'email' ? 'nama@email.com' : '08xxxxxxxxxx'}
                      className={`w-full rounded-xl border px-4 py-3 pl-9 text-sm text-white outline-none bg-zinc-900 placeholder:text-zinc-600 transition-all duration-150 ${
                        forgotErrors.forgotIdentifier 
                          ? 'border-red-500/50 focus:border-red-500 focus:ring-2 focus:ring-red-500/10' 
                          : 'border-zinc-800 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10'
                      }`}
                    />
                  </div>
                  {forgotErrors.forgotIdentifier && (
                    <p className="mt-1 text-xs text-red-400">{forgotErrors.forgotIdentifier.message}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isForgotLoading}
                  className="w-full py-3 bg-orange-500 hover:bg-orange-600 disabled:bg-orange-500/40 disabled:text-white/40 disabled:cursor-not-allowed text-white font-bold text-sm rounded-xl transition-all duration-150 active:scale-[0.99] flex items-center justify-center gap-2"
                >
                  {isForgotLoading ? (
                    <><Loader2 size={14} className="animate-spin" /> Mengirim...</>
                  ) : (
                    forgotType === 'email' ? 'Kirim Tautan Reset' : 'Kirim Kode OTP'
                  )}
                </button>
              </form>
            )}

            {/* ── STEP 2: INPUT OTP SAJA ── */}
            {forgotStep === 2 && (
              <form onSubmit={handleOtpSubmit(onOtpSubmit)} noValidate className="space-y-4 relative z-10">
                <p className="text-gray-400 text-xs leading-relaxed mb-4">
                  Metode: <strong className="text-orange-400">{savedIdentifier}</strong>. Masukkan 6 digit kode OTP yang telah dikirimkan.
                </p>

                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">Kode OTP (6 Digit)</label>
                  <div className="relative">
                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none">
                      <KeyRound size={15} />
                    </div>
                    <input
                      {...registerOtp('otp')}
                      type="text"
                      maxLength={6}
                      placeholder="Contoh: 123456"
                      className={`w-full rounded-xl border px-4 py-3 pl-9 text-sm text-white outline-none bg-zinc-900 placeholder:text-zinc-600 transition-all duration-150 ${
                        otpErrors.otp 
                          ? 'border-red-500/50 focus:border-red-500 focus:ring-2 focus:ring-red-500/10' 
                          : 'border-zinc-800 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10'
                      }`}
                    />
                  </div>
                  {otpErrors.otp && (
                    <p className="mt-1 text-xs text-red-400">{otpErrors.otp.message}</p>
                  )}
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setForgotStep(1);
                      setForgotErrorMsg('');
                    }}
                    className="px-4 py-3 border border-zinc-800 text-gray-400 hover:text-white text-sm font-semibold rounded-xl transition-all"
                  >
                    Kembali
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3 bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm rounded-xl transition-all duration-150 active:scale-[0.99] flex items-center justify-center"
                  >
                    Validasi OTP
                  </button>
                </div>
              </form>
            )}

            {/* ── STEP 3: INPUT PASSWORD BARU ── */}
            {forgotStep === 3 && (
              <form onSubmit={handleNewPassSubmit(onFinalResetSubmit)} noValidate className="space-y-4 relative z-10">
                <p className="text-gray-400 text-xs leading-relaxed mb-4">
                  Kode OTP tervalidasi. Silakan ketik kata sandi baru yang aman untuk akun <span className="text-orange-400">{savedIdentifier}</span>.
                </p>

                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">Kata Sandi Baru</label>
                  <div className="relative">
                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none">
                      <Lock size={15} />
                    </div>
                    <input
                      {...registerNewPass('newPassword')}
                      type={showNewPw ? 'text' : 'password'}
                      placeholder="Minimal 6 karakter"
                      className={`w-full rounded-xl border px-4 py-3 pl-9 pr-10 text-sm text-white outline-none bg-zinc-900 placeholder:text-zinc-600 transition-all duration-150 ${
                        newPassErrors.newPassword 
                          ? 'border-red-500/50 focus:border-red-500 focus:ring-2 focus:ring-red-500/10' 
                          : 'border-zinc-800 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPw(!showNewPw)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
                    >
                      {showNewPw ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  {newPassErrors.newPassword && (
                    <p className="mt-1 text-xs text-red-400">{newPassErrors.newPassword.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">Konfirmasi Kata Sandi</label>
                  <div className="relative">
                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none">
                      <Lock size={15} />
                    </div>
                    <input
                      {...registerNewPass('confirmPassword')}
                      type="password"
                      placeholder="Ulangi kata sandi baru"
                      className={`w-full rounded-xl border px-4 py-3 pl-9 text-sm text-white outline-none bg-zinc-900 placeholder:text-zinc-600 transition-all duration-150 ${
                        newPassErrors.confirmPassword 
                          ? 'border-red-500/50 focus:border-red-500 focus:ring-2 focus:ring-red-500/10' 
                          : 'border-zinc-800 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10'
                      }`}
                    />
                  </div>
                  {newPassErrors.confirmPassword && (
                    <p className="mt-1 text-xs text-red-400">{newPassErrors.confirmPassword.message}</p>
                  )}
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setForgotStep(2);
                      setForgotErrorMsg('');
                    }}
                    className="px-4 py-3 border border-zinc-800 text-gray-400 hover:text-white text-sm font-semibold rounded-xl transition-all"
                  >
                    Kembali
                  </button>
                  <button
                    type="submit"
                    disabled={isForgotLoading}
                    className="flex-1 py-3 bg-orange-500 hover:bg-orange-600 disabled:bg-orange-500/40 text-white font-bold text-sm rounded-xl transition-all duration-150 active:scale-[0.99] flex items-center justify-center gap-2"
                  >
                    {isForgotLoading ? (
                      <><Loader2 size={14} className="animate-spin" /> Menyimpan...</>
                    ) : (
                      'Perbarui Sandi'
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Micro components ──────────────────────────────────────────────────────────
const labelCls = 'block text-[10.5px] font-bold text-gray-400 uppercase tracking-wider mb-1.5';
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
function Err({ msg }) { return <p className="mt-1 text-xs text-red-500">{msg}</p>; }
function ToggleBtn({ active, onClick, icon, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`
        flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold
        transition-all duration-150
        ${active ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}
      `}
    >
      {icon}{label}
    </button>
  );
}
function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 18 18" fill="none">
      <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
      <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.909-2.259c-.805.54-1.836.86-3.047.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 009 18z" fill="#34A853"/>
      <path d="M3.964 10.71A5.41 5.41 0 013.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 000 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05"/>
      <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 00.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
    </svg>
  );
}
function DishStack() {
  return (
    <svg viewBox="0 0 260 180" width="260" height="180" fill="none">
      <ellipse cx="130" cy="168" rx="90" ry="10" fill="rgba(255,255,255,0.04)" />
      <ellipse cx="130" cy="155" rx="88" ry="14" fill="#1a1a1a" />
      <ellipse cx="130" cy="152" rx="86" ry="11" fill="#222" />
      <ellipse cx="130" cy="150" rx="82" ry="9" fill="#2a2a2a" />
      <ellipse cx="130" cy="145" rx="68" ry="11" fill="#8B5E3C" />
      <ellipse cx="130" cy="140" rx="66" ry="8" fill="#A0714F" />
      <path d="M72 133 Q82 122 96 129 Q108 117 122 125 Q134 113 148 121 Q160 110 174 118 Q183 124 184 133 Q157 139 130 138 Q103 139 72 133Z" fill="#2d5a27" />
      <ellipse cx="112" cy="126" rx="18" ry="7" fill="#c0392b" opacity="0.9"/>
      <ellipse cx="150" cy="124" rx="17" ry="7" fill="#c0392b" opacity="0.9"/>
      <path d="M75 119 L80 106 L180 106 L185 119 Q157 124 130 122 Q103 124 75 119Z" fill="#d4a017" />
      <ellipse cx="130" cy="108" rx="60" ry="10" fill="#3d2b1f" />
      <ellipse cx="130" cy="105" rx="58" ry="7" fill="#4e3628" />
      <path d="M96 102 Q103 99 110 102" stroke="#2d1f15" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M120 101 Q128 98 136 101" stroke="#2d1f15" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M150 102 Q157 99 164 102" stroke="#2d1f15" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M78 98 Q75 62 130 56 Q185 62 182 98 Q156 106 130 104 Q104 106 78 98Z" fill="#8B5E3C" />
      <path d="M82 95 Q80 66 130 61 Q180 66 178 95" fill="#A0714F" />
      <ellipse cx="108" cy="72" rx="5" ry="2.5" fill="#7a4f2e" transform="rotate(-25 108 72)"/>
      <ellipse cx="130" cy="65" rx="5" ry="2.5" fill="#7a4f2e"/>
      <ellipse cx="152" cy="71" rx="5" ry="2.5" fill="#7a4f2e" transform="rotate(20 152 71)"/>
      <ellipse cx="118" cy="83" rx="4" ry="2" fill="#7a4f2e" transform="rotate(-10 118 83)"/>
      <ellipse cx="142" cy="80" rx="4" ry="2" fill="#7a4f2e" transform="rotate(15 142 80)"/>
      <path d="M110 48 Q113 40 110 32" stroke="rgba(255,255,255,0.12)" strokeWidth="2" strokeLinecap="round" fill="none"/>
      <path d="M130 44 Q133 36 130 28" stroke="rgba(255,255,255,0.12)" strokeWidth="2" strokeLinecap="round" fill="none"/>
      <path d="M150 46 Q153 38 150 30" stroke="rgba(255,255,255,0.12)" strokeWidth="2" strokeLinecap="round" fill="none"/>
      <rect x="198" y="112" width="48" height="40" rx="5" fill="#FF8A00" opacity="0.9"/>
      <rect x="201" y="115" width="42" height="12" rx="3" fill="rgba(0,0,0,0.2)"/>
      <rect x="204" y="84" width="6" height="32" rx="3" fill="#f0c040"/>
      <rect x="213" y="80" width="6" height="36" rx="3" fill="#e8b830"/>
      <rect x="222" y="83" width="6" height="33" rx="3" fill="#f0c040"/>
      <rect x="231" y="78" width="6" height="38" rx="3" fill="#e8b830"/>
      <rect x="240" y="82" width="6" height="34" rx="3" fill="#f0c040"/>
      <path d="M20 100 L14 148 L54 148 L48 100 Z" fill="#FF8A00" opacity="0.85"/>
      <rect x="18" y="94" width="32" height="9" rx="4" fill="#e07500"/>
      <ellipse cx="34" cy="98" rx="16" ry="5" fill="#ffaa40" opacity="0.4"/>
      <rect x="40" y="60" width="4" height="42" rx="2" fill="#ff5252"/>
      <circle cx="185" cy="50" r="3" fill="#FF8A00" opacity="0.5"/>
      <circle cx="55" cy="60" r="2.5" fill="#FF8A00" opacity="0.35"/>
      <path d="M240 58 L242 53 L244 58 L249 60 L244 62 L242 67 L240 62 L235 60Z" fill="#FF8A00" opacity="0.4"/>
    </svg>
  );
}