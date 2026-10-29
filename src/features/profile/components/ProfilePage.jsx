import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ChevronRight, ClipboardList, LogOut } from 'lucide-react'
import { useAuth } from '../../auth/hooks/useAuth'
import { updateProfile } from '../api/profileApi'
import { profileSchema } from '../../../schemas/profile'

function Field({ label, id, error, children }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-medium text-muted">
        {label}
      </label>
      {children}
      {error && <p className="text-xs text-danger">{error.message}</p>}
    </div>
  )
}

function TextInput({ id, register, type = 'text', inputMode, placeholder }) {
  return (
    <input
      id={id}
      type={type}
      inputMode={inputMode}
      placeholder={placeholder}
      autoComplete="off"
      {...register}
      className="h-12 w-full rounded-sm border border-border bg-surface-2 px-3 text-sm text-text placeholder:text-muted focus:border-accent focus:outline-none"
    />
  )
}

export function ProfilePage() {
  const { user, profile, signOut, refreshProfile } = useAuth()
  const [saveStatus, setSaveStatus] = useState(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      username: profile?.username ?? '',
      height_cm: profile?.height_cm ?? '',
      start_weight_kg: profile?.start_weight_kg ?? '',
      target_weight_kg: profile?.target_weight_kg ?? '',
      target_date: profile?.target_date ?? '',
      daily_calorie_target: profile?.daily_calorie_target ?? '',
      daily_protein_target_g: profile?.daily_protein_target_g ?? '',
    },
  })

  const onSubmit = async (values) => {
    setSaveStatus(null)
    const { error } = await updateProfile(user.id, values)
    if (error) {
      setSaveStatus({ ok: false, message: 'Gagal menyimpan. Coba lagi.' })
      return
    }
    await refreshProfile()
    setSaveStatus({ ok: true, message: 'Profil berhasil disimpan.' })
  }

  return (
    <div className="min-h-screen bg-bg px-4 pb-6 pt-8 text-text">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-text">Profil</h1>
          <p className="mt-0.5 text-xs text-muted">{user?.email}</p>
        </div>
        <button
          type="button"
          aria-label="Keluar"
          onClick={() => signOut()}
          className="flex h-12 w-12 items-center justify-center rounded-sm border border-border text-muted transition hover:border-danger hover:text-danger active:scale-95"
        >
          <LogOut size={20} aria-hidden="true" />
        </button>
      </div>

      {/* Tautan akses sementara Rutinitas */}
      <div className="mb-4">
        <Link
          to="/routines"
          className="flex min-h-[48px] w-full items-center justify-between rounded-md border border-border bg-surface px-4 py-3 text-sm font-semibold text-text transition hover:border-accent active:scale-[0.98]"
        >
          <span className="flex items-center gap-2.5">
            <ClipboardList size={18} className="text-accent-ink" aria-hidden="true" />
            <span>Rutinitas</span>
          </span>
          <ChevronRight size={18} className="text-muted" aria-hidden="true" />
        </Link>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {/* Status banner */}
        {saveStatus && (
          <div
            role={saveStatus.ok ? 'status' : 'alert'}
            className={[
              'rounded-sm border p-3 text-sm',
              saveStatus.ok
                ? 'border-success/40 bg-surface-2 text-success'
                : 'border-danger/40 bg-surface-2 text-danger',
            ].join(' ')}
          >
            {saveStatus.message}
          </div>
        )}

        {/* ─── Data dasar ─── */}
        <div className="rounded-md border border-border bg-surface p-4 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted">
            Data Dasar
          </p>

          <Field label="Username" id="username" error={errors.username}>
            <TextInput
              id="username"
              register={register('username')}
              placeholder="Nama panggilan"
            />
          </Field>

          <Field label="Tinggi Badan (cm)" id="height_cm" error={errors.height_cm}>
            <TextInput
              id="height_cm"
              register={register('height_cm')}
              inputMode="decimal"
              placeholder="mis. 175"
            />
          </Field>
        </div>

        {/* ─── Target berat ─── */}
        <div className="rounded-md border border-border bg-surface p-4 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted">
            Target Berat
          </p>

          <Field label="Berat Awal (kg)" id="start_weight_kg" error={errors.start_weight_kg}>
            <TextInput
              id="start_weight_kg"
              register={register('start_weight_kg')}
              inputMode="decimal"
              placeholder="mis. 80"
            />
          </Field>

          <Field label="Berat Target (kg)" id="target_weight_kg" error={errors.target_weight_kg}>
            <TextInput
              id="target_weight_kg"
              register={register('target_weight_kg')}
              inputMode="decimal"
              placeholder="mis. 72"
            />
          </Field>

          <Field label="Tanggal Target" id="target_date" error={errors.target_date}>
            <input
              id="target_date"
              type="date"
              {...register('target_date')}
              className="h-12 w-full rounded-sm border border-border bg-surface-2 px-3 text-sm text-text placeholder:text-muted focus:border-accent focus:outline-none"
            />
          </Field>
        </div>

        {/* ─── Target nutrisi ─── */}
        <div className="rounded-md border border-border bg-surface p-4 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted">
            Target Nutrisi Harian
          </p>

          <Field
            label="Target Kalori (kkal)"
            id="daily_calorie_target"
            error={errors.daily_calorie_target}
          >
            <TextInput
              id="daily_calorie_target"
              register={register('daily_calorie_target')}
              inputMode="numeric"
              placeholder="mis. 2200"
            />
          </Field>

          <Field
            label="Target Protein (g)"
            id="daily_protein_target_g"
            error={errors.daily_protein_target_g}
          >
            <TextInput
              id="daily_protein_target_g"
              register={register('daily_protein_target_g')}
              inputMode="numeric"
              placeholder="mis. 160"
            />
          </Field>
        </div>

        {/* ─── Submit ─── */}
        <button
          type="submit"
          disabled={isSubmitting || !isDirty}
          className="flex h-[52px] w-full items-center justify-center rounded-sm bg-accent font-semibold text-on-accent transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? 'Menyimpan...' : 'Simpan Profil'}
        </button>
      </form>
    </div>
  )
}
