import { z } from 'zod';

export const registerSchema = z.object({
  name: z
    .string()
    .min(2, 'Nama minimal 2 karakter')
    .max(50, 'Nama terlalu panjang'),
  identifierType: z.enum(['email', 'phone']),
  identifier: z.string().min(1, 'Wajib diisi'),
  password: z
    .string()
    .min(6, 'Password minimal 6 karakter'),
  confirmPassword: z.string().min(1, 'Konfirmasi password wajib diisi'),
  agreeTerms: z
    .boolean()
    .refine((v) => v === true, { message: 'Setujui syarat & ketentuan' }),
})
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Password tidak cocok',
    path: ['confirmPassword'],
  })
  .refine(
    (d) => {
      if (d.identifierType === 'email') {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.identifier);
      }
      return /^(\+62|62|0)[0-9]{8,12}$/.test(d.identifier);
    },
    (d) => ({
      message:
        d.identifierType === 'email'
          ? 'Format email tidak valid'
          : 'Format nomor telepon tidak valid',
      path: ['identifier'],
    })
  );

export const otpSchema = z.object({
  otp: z
    .string()
    .length(6, 'Kode OTP harus 6 digit')
    .regex(/^\d+$/, 'OTP hanya berisi angka'),
});
