import { describe, expect, it } from 'vitest'
import {
  buildExerciseProgressChartData,
  summarizeExerciseProgress,
} from './exerciseProgressStats'

describe('summarizeExerciseProgress', () => {
  it('menangani 0 sesi dengan nilai kosong yang aman', () => {
    expect(summarizeExerciseProgress([])).toEqual({
      sessionCount: 0,
      maxWeightKg: null,
      maxE1rm: null,
      maxWeightLabel: '—',
      maxE1rmLabel: '—',
    })
  })

  it('menghitung ringkasan untuk 1 sesi maupun multi-sesi dengan format koma Indonesia', () => {
    const singleSession = [
      {
        session_id: 's1',
        session_date: '2026-11-01',
        top_weight_kg: '60.0',
        best_e1rm: '76.0',
        total_volume: '1440',
      },
    ]

    expect(summarizeExerciseProgress(singleSession)).toEqual({
      sessionCount: 1,
      maxWeightKg: 60,
      maxE1rm: 76,
      maxWeightLabel: '60 kg',
      maxE1rmLabel: '76 kg',
    })

    const multiSessions = [
      ...singleSession,
      {
        session_id: 's2',
        session_date: '2026-11-03',
        top_weight_kg: '62.50',
        best_e1rm: '79.2',
        total_volume: '1500',
      },
    ]

    expect(summarizeExerciseProgress(multiSessions)).toEqual({
      sessionCount: 2,
      maxWeightKg: 62.5,
      maxE1rm: 79.2,
      maxWeightLabel: '62,5 kg',
      maxE1rmLabel: '79,2 kg',
    })
  })

  it('tetap aman jika best_e1rm bernilai null (mis. semua set > 12 reps)', () => {
    const highRepSession = [
      {
        session_id: 's1',
        session_date: '2026-11-02',
        top_weight_kg: 20,
        best_e1rm: null,
        total_volume: 900,
      },
    ]

    expect(summarizeExerciseProgress(highRepSession)).toEqual({
      sessionCount: 1,
      maxWeightKg: 20,
      maxE1rm: null,
      maxWeightLabel: '20 kg',
      maxE1rmLabel: '—',
    })
  })
})

describe('buildExerciseProgressChartData', () => {
  it('mengubah string numeric dari RPC menjadi angka siap pakai untuk Recharts', () => {
    const refDate = new Date('2026-11-03T12:00:00')
    const raw = [
      {
        session_id: 'abc',
        session_date: '2026-11-02',
        top_weight_kg: '62.5',
        best_e1rm: '79.2',
        total_volume: '1500',
      },
    ]

    const result = buildExerciseProgressChartData(raw, refDate)

    expect(result).toHaveLength(1)
    expect(result[0].pointIndex).toBe(0)
    expect(result[0].top_weight_kg).toBe(62.5)
    expect(result[0].best_e1rm).toBe(79.2)
    expect(result[0].axisLabel).toBeTruthy()
    expect(result[0].fullDateLabel).toContain('2026')
  })
})

