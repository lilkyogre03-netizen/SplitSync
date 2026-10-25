export function getAuthErrorMessage(error) {
  if (!error) return ''

  // 1. Cek error.code terlebih dahulu
  const code = error.code || ''
  switch (code) {
    case 'invalid_credentials':
      return 'Email atau password salah.'
    case 'user_already_exists':
      return 'Email ini sudah terdaftar. Silakan masuk.'
    case 'over_email_send_rate_limit':
      return 'Terlalu banyak permintaan. Silakan tunggu beberapa saat.'
    case 'email_not_confirmed':
      return 'Email belum dikonfirmasi. Periksa kotak masuk email Anda.'
    case 'validation_failed':
      return 'Format data tidak valid.'
    default:
      break
  }

  // 2. Cek error.message sebagai cadangan
  const message = (error.message || '').toLowerCase()
  if (message.includes('invalid login credentials')) {
    return 'Email atau password salah.'
  }
  if (
    message.includes('user already registered') ||
    message.includes('already registered') ||
    message.includes('user already exists')
  ) {
    return 'Email ini sudah terdaftar. Silakan masuk.'
  }
  if (
    message.includes('rate limit') ||
    message.includes('too many requests')
  ) {
    return 'Terlalu banyak permintaan. Silakan tunggu beberapa saat.'
  }
  if (message.includes('email not confirmed')) {
    return 'Email belum dikonfirmasi. Periksa kotak masuk email Anda.'
  }
  if (message.includes('password should be at least')) {
    return 'Password minimal 8 karakter.'
  }
  if (message.includes('network') || message.includes('failed to fetch')) {
    return 'Koneksi gagal. Periksa koneksi internet Anda.'
  }

  return 'Terjadi kesalahan saat memproses permintaan. Silakan coba lagi.'
}

