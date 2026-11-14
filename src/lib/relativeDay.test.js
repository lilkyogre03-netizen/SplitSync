import { describe, expect, it } from 'vitest'
import {
  findLatestActiveSession,
  formatRelativeStartedAt,
  formatRoutineExerciseSummary,
  lastDoneByRoutine,
  relativeDayLabel,
} from './relativeDay'

describe('relativeDayLabel', () => {
  it('mengembalikan Hari ini, Kemarin, dan N hari lalu secara akurat', () => {
    expect(relativeDayLabel('2026-11-14', '2026-11-14')).toBe('Hari ini')
    expect(relativeDayLabel('2026-11-13', '2026-11-14')).toBe('Kemarin')
    expect(relativeDayLabel('2026-11-11', '2026-11-14')).toBe('3 hari lalu')
    expect(relativeDayLabel('2026-10-31', '2026-11-01')).toBe('Kemarin')
  })

  it('mengembalikan null untuk tanggal kosong atau tidak valid', () => {
    expect(relativeDayLabel(null, '2026-11-14')).toBeNull()
    expect(relativeDayLabel('', '2026-11-14')).toBeNull()
    expect(relativeDayLabel('2026-02-30', '2026-11-14')).toBeNull()
  })

  it('mengembalikan string tanggal apa adanya jika tanggal berada di masa depan', () => {
    expect(relativeDayLabel('2026-11-15', '2026-11-14')).toBe('2026-11-15')
  })
})

describe('lastDoneByRoutine', () => {
  it('memetakan tanggal terbaru per routine_id dan mengabaikan routine_id null', () => {
    const sessions = [
      { routine_id: 'push', session_date: '2026-11-01' },
      { routine_id: 'pull', session_date: '2026-11-05' },
      { routine_id: 'push', session_date: '2026-11-12' },
      { routine_id: null, session_date: '2026-11-14' },
      { routine_id: 'push', session_date: '2026-11-09' },
    ]

    expect(lastDoneByRoutine(sessions)).toEqual({
      push: '2026-11-12',
      pull: '2026-11-05',
    })
  })
})

describe('findLatestActiveSession & formatRelativeStartedAt', () => {
  it('memilih sesi belum selesai terbaru dalam 24 jam terakhir', () => {
    const nowMs = Date.parse('2026-11-14T10:00:00.000Z')
    const sessions = [
      {
        id: 'old-unfinished',
        finished_at: null,
        started_at: '2026-11-13T09:00:00.000Z',
      },
      {
        id: 'finished-today',
        finished_at: '2026-11-14T09:30:00.000Z',
        started_at: '2026-11-14T08:30:00.000Z',
      },
      {
        id: 'active-earlier',
        finished_at: null,
        started_at: '2026-11-14T05:00:00.000Z',
      },
      {
        id: 'active-newest',
        finished_at: null,
        started_at: '2026-11-14T09:15:00.000Z',
      },
    ]

    const found = findLatestActiveSession(sessions, nowMs)
    expect(found?.id).toBe('active-newest')
    expect(formatRelativeStartedAt(found.started_at, nowMs)).toBe('45 mnt lalu')
    expect(
      formatRelativeStartedAt('2026-11-14T09:59:30.000Z', nowMs)
    ).toBe('Baru saja')
    expect(
      formatRelativeStartedAt('2026-11-14T07:00:00.000Z', nowMs)
    ).toBe('3 jam lalu')
  })
})

describe('formatRoutineExerciseSummary', () => {
  it('menampilkan maksimal 3 gerakan pertama dan +N lainnya', () => {
    const items = [
      { master_exercises: { name: 'Bench Press' } },
      { master_exercises: { name: 'Incline DB Press' } },
      { master_exercises: { name: 'Cable Fly' } },
      { master_exercises: { name: 'Lateral Raise' } },
      { master_exercises: { name: 'Tricep Pushdown' } },
    ]

    expect(formatRoutineExerciseSummary(items)).toBe(
      'Bench Press · Incline DB Press · Cable Fly +2 lainnya'
    )
    expect(formatRoutineExerciseSummary(items.slice(0, 2))).toBe(
      'Bench Press · Incline DB Press'
    )
    expect(formatRoutineExerciseSummary([])).toBe(
      'Belum ada gerakan di rutinitas ini'
    )
  })
})
