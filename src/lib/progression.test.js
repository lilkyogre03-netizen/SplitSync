import { describe, expect, it } from 'vitest'
import { getProgressionSuggestion } from './progression'

describe('getProgressionSuggestion', () => {
  it('mengembalikan type first jika lastSets kosong', () => {
    const result = getProgressionSuggestion({
      lastSets: [],
      targetSets: 3,
      repsMin: 6,
      repsMax: 10,
      muscleGroup: 'chest',
    })

    expect(result.type).toBe('first')
    expect(result.weightKg).toBeNull()
    expect(result.repsTarget).toBe(6)
    expect(result.message).toContain('Sesi pertama')
  })

  it('menyarankan increase_weight (+2,5 kg) saat semua set kerja mencapai repsMax dan memenuhi targetSets', () => {
    const result = getProgressionSuggestion({
      lastSets: [
        { weight_kg: 60, reps: 10 },
        { weight_kg: '60.0', reps: 10 },
        { weight_kg: 60, reps: 10 },
      ],
      targetSets: 3,
      repsMin: 6,
      repsMax: 10,
      muscleGroup: 'chest',
    })

    expect(result).toEqual({
      type: 'increase_weight',
      weightKg: 62.5,
      repsTarget: 6,
      message: 'Naikkan ke 62,5 kg, mulai dari 6 reps',
    })
  })

  it('menyarankan add_reps jika ada satu set kerja yang kurang dari repsMax', () => {
    const result = getProgressionSuggestion({
      lastSets: [
        { weight_kg: 60, reps: 10 },
        { weight_kg: 60, reps: 10 },
        { weight_kg: 60, reps: 8 },
      ],
      targetSets: 3,
      repsMin: 6,
      repsMax: 10,
      muscleGroup: 'chest',
    })

    expect(result.type).toBe('add_reps')
    expect(result.weightKg).toBe(60)
    expect(result.repsTarget).toBe(9)
    expect(result.message).toContain('60 kg')
    expect(result.message).toContain('9 reps')
  })

  it('menyarankan add_reps jika jumlah set di beban kerja kurang dari targetSets walau semua reps >= repsMax', () => {
    const result = getProgressionSuggestion({
      lastSets: [
        { weight_kg: 60, reps: 10 },
        { weight_kg: 60, reps: 10 },
      ],
      targetSets: 3,
      repsMin: 6,
      repsMax: 10,
      muscleGroup: 'back',
    })

    expect(result.type).toBe('add_reps')
    expect(result.weightKg).toBe(60)
    expect(result.repsTarget).toBe(10)
    expect(result.message).toContain('60 kg')
  })

  it('mengambil beban tertinggi sebagai beban kerja ketika beban bervariasi antar set', () => {
    // 1 warm-up set at 40 kg + 2 working sets at 60 kg (< targetSets 3) -> stays at 60 kg (add_reps)
    const incompleteTopSets = getProgressionSuggestion({
      lastSets: [
        { weight_kg: 40, reps: 10 },
        { weight_kg: 60, reps: 10 },
        { weight_kg: 60, reps: 10 },
      ],
      targetSets: 3,
      repsMin: 6,
      repsMax: 10,
      muscleGroup: 'chest',
    })

    expect(incompleteTopSets.type).toBe('add_reps')
    expect(incompleteTopSets.weightKg).toBe(60)
    expect(incompleteTopSets.repsTarget).toBe(10)

    // 1 warm-up set at 40 kg (fewer reps) + 3 full working sets at 60 kg hitting repsMax -> increase_weight
    const completeTopSets = getProgressionSuggestion({
      lastSets: [
        { weight_kg: 40, reps: 5 },
        { weight_kg: 60, reps: 10 },
        { weight_kg: 60, reps: 10 },
        { weight_kg: 60, reps: 10 },
      ],
      targetSets: 3,
      repsMin: 6,
      repsMax: 10,
      muscleGroup: 'chest',
    })

    expect(completeTopSets.type).toBe('increase_weight')
    expect(completeTopSets.weightKg).toBe(62.5)
    expect(completeTopSets.repsTarget).toBe(6)
  })

  it('tidak pernah mengembalikan increase_weight jika beban kerja 0 kg', () => {
    const result = getProgressionSuggestion({
      lastSets: [
        { weight_kg: 0, reps: 12 },
        { weight_kg: 0, reps: 12 },
        { weight_kg: 0, reps: 12 },
      ],
      targetSets: 3,
      repsMin: 8,
      repsMax: 12,
      muscleGroup: 'chest',
    })

    expect(result.type).toBe('add_reps')
    expect(result.weightKg).toBe(0)
    expect(result.repsTarget).toBe(12)
  })

  it('membedakan kenaikan +5 kg untuk otot kaki (quads, hamstrings, glutes, calves) vs +2,5 kg untuk bahu', () => {
    const baseInput = {
      lastSets: [
        { weight_kg: 80, reps: 8 },
        { weight_kg: 80, reps: 8 },
        { weight_kg: 80, reps: 8 },
      ],
      targetSets: 3,
      repsMin: 6,
      repsMax: 8,
    }

    for (const lowerGroup of ['quads', 'hamstrings', 'glutes', 'calves']) {
      const lowerResult = getProgressionSuggestion({
        ...baseInput,
        muscleGroup: lowerGroup,
      })
      expect(lowerResult.type).toBe('increase_weight')
      expect(lowerResult.weightKg).toBe(85)
      expect(lowerResult.message).toBe('Naikkan ke 85 kg, mulai dari 6 reps')
    }

    const shouldersResult = getProgressionSuggestion({
      ...baseInput,
      muscleGroup: 'shoulders',
    })
    expect(shouldersResult.type).toBe('increase_weight')
    expect(shouldersResult.weightKg).toBe(82.5)
    expect(shouldersResult.message).toBe(
      'Naikkan ke 82,5 kg, mulai dari 6 reps'
    )
  })

  it('menangani kasus reps melebihi repsMax baik untuk increase_weight maupun batas atas add_reps', () => {
    // Enough sets with reps > repsMax -> triggers increase_weight
    const readyToIncrease = getProgressionSuggestion({
      lastSets: [
        { weight_kg: 50, reps: 12 },
        { weight_kg: 50, reps: 11 },
        { weight_kg: 50, reps: 11 },
      ],
      targetSets: 3,
      repsMin: 8,
      repsMax: 10,
      muscleGroup: 'shoulders',
    })

    expect(readyToIncrease.type).toBe('increase_weight')
    expect(readyToIncrease.weightKg).toBe(52.5)
    expect(readyToIncrease.repsTarget).toBe(8)

    // Fewer sets than targetSets with reps > repsMax -> stays add_reps and caps repsTarget at repsMax
    const cappedAddReps = getProgressionSuggestion({
      lastSets: [
        { weight_kg: 50, reps: 14 },
        { weight_kg: 50, reps: 13 },
      ],
      targetSets: 3,
      repsMin: 8,
      repsMax: 10,
      muscleGroup: 'shoulders',
    })

    expect(cappedAddReps.type).toBe('add_reps')
    expect(cappedAddReps.weightKg).toBe(50)
    expect(cappedAddReps.repsTarget).toBe(10)
  })

  it('menjaga repsTarget minimal sebesar repsMin jika capaian sesi sebelumnya di bawah repsMin', () => {
    const result = getProgressionSuggestion({
      lastSets: [
        { weight_kg: 70, reps: 4 },
        { weight_kg: 70, reps: 4 },
        { weight_kg: 70, reps: 4 },
      ],
      targetSets: 3,
      repsMin: 6,
      repsMax: 10,
      muscleGroup: 'chest',
    })

    expect(result.type).toBe('add_reps')
    expect(result.weightKg).toBe(70)
    expect(result.repsTarget).toBe(6)
  })
})

