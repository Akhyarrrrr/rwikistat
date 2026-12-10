const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: 'Email atau password salah.',
  EMAIL_NOT_VERIFIED: 'Email belum diverifikasi. Buka link di email yang kami kirim.',
  USER_ALREADY_EXISTS: 'Email ini sudah terdaftar. Silakan masuk.',
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'Email ini sudah terdaftar. Silakan masuk.',
  PASSWORD_TOO_SHORT: 'Password minimal 8 karakter.',
  INVALID_EMAIL: 'Format email tidak valid.',
  INVALID_TOKEN: 'Link sudah tidak berlaku. Minta link baru.',
  BANNED_USER: 'Akun ini diblokir oleh admin.',
};

/** Better Auth answers in English; students see Indonesian. */
export function authMessage(error: { code?: string; message?: string; status?: number }): string {
  if (error.status === 429) return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.';
  return (error.code && MESSAGES[error.code]) || error.message || 'Terjadi kesalahan. Coba lagi.';
}
