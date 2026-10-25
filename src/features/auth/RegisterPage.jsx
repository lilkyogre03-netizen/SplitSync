import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { registerSchema } from '../../schemas/auth'
import { useAuth } from './hooks/useAuth'
import { getAuthErrorMessage } from './api/authApi'

export function RegisterPage({ onSwitchToLogin }) {
  const { signUp } = useAuth()
  const [apiError, setApiError] = useState(null)
  const [successMessage, setSuccessMessage] = useState(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
    },
  })

  const onSubmit = async (values) => {
    setApiError(null)
    setSuccessMessage(null)

    const { data, error } = await signUp({
      email: values.email,
      password: values.password,
    })

    if (error) {
      setApiError(getAuthErrorMessage(error))
      return
    }

    if (!data?.session) {
      setSuccessMessage(
        'Pendaftaran berhasil! Silakan periksa kotak masuk email Anda untuk verifikasi akun.'
      )
    }
  }

  return (
    <div className="flex min-h-screen w-full flex-col justify-between bg-bg px-4 py-8 text-text">
      <div className="mx-auto w-full max-w-sm">
        <header className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-text">SplitSync</h1>
          <p className="mt-2 text-sm text-muted">Buat akun untuk mulai mencatat progres</p>
        </header>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {apiError && (
            <div
              role="alert"
              className="rounded-sm border border-danger/40 bg-surface-2 p-3 text-sm text-danger"
            >
              {apiError}
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="rounded-sm border border-success/40 bg-surface-2 p-3 text-sm text-success"
            >
              {successMessage}
            </div>
          )}

          <div className="space-y-1.5 text-left">
            <label htmlFor="reg-email" className="block text-xs font-medium text-muted">
              Email
            </label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              placeholder="nama@email.com"
              {...register('email')}
              className="h-12 w-full rounded-sm border border-border bg-surface-2 px-3 text-sm text-text placeholder:text-muted focus:border-accent focus:outline-none"
            />
            {errors.email && (
              <p className="text-xs text-danger">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-1.5 text-left">
            <label htmlFor="reg-password" className="block text-xs font-medium text-muted">
              Kata Sandi
            </label>
            <input
              id="reg-password"
              type="password"
              autoComplete="new-password"
              placeholder="Minimal 8 karakter"
              {...register('password')}
              className="h-12 w-full rounded-sm border border-border bg-surface-2 px-3 text-sm text-text placeholder:text-muted focus:border-accent focus:outline-none"
            />
            {errors.password && (
              <p className="text-xs text-danger">{errors.password.message}</p>
            )}
          </div>

          <div className="space-y-1.5 text-left">
            <label htmlFor="reg-confirm-password" className="block text-xs font-medium text-muted">
              Konfirmasi Kata Sandi
            </label>
            <input
              id="reg-confirm-password"
              type="password"
              autoComplete="new-password"
              placeholder="Ulangi kata sandi"
              {...register('confirmPassword')}
              className="h-12 w-full rounded-sm border border-border bg-surface-2 px-3 text-sm text-text placeholder:text-muted focus:border-accent focus:outline-none"
            />
            {errors.confirmPassword && (
              <p className="text-xs text-danger">{errors.confirmPassword.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-6 flex h-[52px] w-full items-center justify-center rounded-sm bg-accent font-semibold text-on-accent transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? 'Memproses...' : 'Daftar Akun'}
          </button>
        </form>
      </div>

      <footer className="mt-8 text-center text-sm text-muted">
        Sudah punya akun?{' '}
        <button
          type="button"
          onClick={onSwitchToLogin}
          className="font-medium text-accent-ink hover:underline focus:outline-none"
        >
          Masuk
        </button>
      </footer>
    </div>
  )
}

