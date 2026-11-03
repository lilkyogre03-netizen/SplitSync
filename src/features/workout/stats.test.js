import { describe, expect, it } from 'vitest'
import {
  calculateSessionDurationSeconds,
  calculateTotalVolume,
  formatSessionDuration,
  groupLogsByExercise,
} from './stats'

describe('calculateSessionDurationSeconds', () => {
  it('returns null when session is unfinished (finishedAt is null)', () => {
    expect(
      calculateSessionDurationSeconds('2026-11-02T10:00:00.000Z', null)
    ).toBeNull()
    expect(calculateSessionDurationSeconds(null, null)).toBeNull()
  })

  it('calculates exact seconds between started_at and finished_at', () => {
    const start = '2026-11-02T10:00:00.000Z'
    const end = '2026-11-02T10:45:30.000Z'
    expect(calculateSessionDurationSeconds(start, end)).toBe(2730)
  })

  it('clamps negative duration to 0', () => {
    const start = '2026-11-02T10:05:00.000Z'
    const end = '2026-11-02T10:00:00.000Z'
    expect(calculateSessionDurationSeconds(start, end)).toBe(0)
  })
})

describe('formatSessionDuration', () => {
  it('returns null for unfinished duration', () => {
    expect(formatSessionDuration(null)).toBeNull()
    expect(formatSessionDuration(undefined)).toBeNull()
  })

  it('formats seconds, minutes, and hours clearly in Indonesian', () => {
    expect(formatSessionDuration(42)).toBe('42 dtk')
    expect(formatSessionDuration(2700)).toBe('45 mnt')
    expect(formatSessionDuration(3600)).toBe('1 jam')
    expect(formatSessionDuration(4500)).toBe('1 jam 15 mnt')
  })
})

describe('calculateTotalVolume', () => {
  it('returns 0 when logs array is empty', () => {
    expect(calculateTotalVolume([])).toBe(0)
  })

  it('calculates sum of weight_kg * reps including decimal weights and bodyweight', () => {
    const logs = [
      { weight_kg: 60, reps: 10 }, // 600
      { weight_kg: 62.5, reps: 8 }, // 500
      { weight_kg: 22.5, reps: 9 }, // 202.5
      { weight_kg: 0, reps: 12 }, // 0 (bodyweight)
    ]
    expect(calculateTotalVolume(logs)).toBe(1302.5)
  })
})

describe('groupLogsByExercise', () => {
  it('groups sets by exercise in routine position order and sorts sets by set_number', () => {
    const routineExercises = [
      {
        exercise_id: 'ex-bench',
        exercise_name: 'Bench Press',
        muscle_group: 'chest',
        position: 0,
      },
      {
        exercise_id: 'ex-tricep',
        exercise_name: 'Tricep Pushdown',
        muscle_group: 'triceps',
        position: 1,
      },
    ]

    const logs = [
      { id: '3', exercise_id: 'ex-tricep', set_number: 1, weight_kg: 25, reps: 12 },
      { id: '2', exercise_id: 'ex-bench', set_number: 2, weight_kg: 65, reps: 8 },
      { id: '1', exercise_id: 'ex-bench', set_number: 1, weight_kg: 60, reps: 10 },
    ]

    const grouped = groupLogsByExercise(logs, routineExercises)

    expect(grouped).toHaveLength(2)
    expect(grouped[0].exercise_name).toBe('Bench Press')
    expect(grouped[0].sets.map((s) => s.set_number)).toEqual([1, 2])
    expect(grouped[0].total_volume).toBe(1120)

    expect(grouped[1].exercise_name).toBe('Tricep Pushdown')
    expect(grouped[1].sets).toHaveLength(1)
    expect(grouped[1].total_volume).toBe(300)
  })
})

