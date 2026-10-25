export function Spinner({ size = 'md', className = '' }) {
  const sizeClasses =
    {
      sm: 'h-4 w-4 border-2',
      md: 'h-8 w-8 border-2',
      lg: 'h-12 w-12 border-[3px]',
    }[size] || 'h-8 w-8 border-2'

  return (
    <div
      role="status"
      aria-label="Memuat..."
      className={`inline-block animate-spin rounded-full border-border border-t-accent ${sizeClasses} ${className}`}
    />
  )
}

export function FullScreenSpinner({ message = 'Memeriksa sesi...' }) {
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-bg p-4 text-text">
      <Spinner size="lg" />
      {message && <p className="mt-4 text-sm text-muted">{message}</p>}
    </div>
  )
}

