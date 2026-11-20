export const SESSION_EXPIRED_MESSAGE = 'Sesi berakhir, silakan masuk lagi'

const SESSION_EXPIRED_CODES = new Set([
  'PGRST301',
  'PGRST302',
  'PGRST303',
  'unauthorized',
  'invalid_jwt',
  'bad_jwt',
  'session_expired',
])

const SESSION_EXPIRED_MESSAGE_PATTERNS = [
  'jwt expired',
  'invalid jwt',
  'token is expired',
  'session from session_id claim in jwt does not exist',
  'invalid claim: missing sub claim',
]

/**
 * Checks whether an error indicates an invalid or expired auth session token.
 * Normal Postgres RLS permission denials (`42501`) return false unless HTTP status is 401.
 *
 * @param {unknown} error
 * @returns {boolean}
 */
export function isSessionExpiredError(error) {
  if (!error || typeof error !== 'object') {
    return false
  }

  const rawStatus =
    error.status ?? error.statusCode ?? error.context?.status ?? null
  const status = rawStatus !== null ? Number(rawStatus) : NaN

  if (status === 401) {
    return true
  }

  const code = typeof error.code === 'string' ? error.code : ''
  if (code === '42501') {
    return false
  }

  if (code && SESSION_EXPIRED_CODES.has(code)) {
    return true
  }

  if (error.name === 'AuthSessionMissingError') {
    return true
  }

  const message =
    typeof error.message === 'string' ? error.message.toLowerCase() : ''
  if (
    message &&
    SESSION_EXPIRED_MESSAGE_PATTERNS.some((pattern) =>
      message.includes(pattern)
    )
  ) {
    return true
  }

  return false
}
