import { describe, expect, it } from 'vitest'
import { buildWeightTrendView } from './weightChartData'

describe('buildWeightTrendView', () => {
  it('memakai start_weight_kg dari profil sebagai cadangan saat belum ada entri (0 entri)', () => {
    const view = buildWeightTrendView({
      logs: [],
      profile: {
        start_weight_kg: 75,
        target_weight_kg: 68,
        target_date: '2026-12-31',
      },
      range: '30d',
    })

    expect(view.totalEntriesCount).toBe(0)
    expect(view.chartPoints).toEqual([])
    expect(view.isUsingFallbackStart).toBe(true)
    expect(view.summary.latestWeightKg).toBe(75)
    expect(view.summary.latestWeightLabel).toBe('75 kg')
    expect(view.summary.latestAvgLabel).toBe('—')
    expect(view.summary.ratePerWeekLabel).toBe('—')
    // 75 - 68 = +7 kg
    expect(view.summary.remainingToTargetKg).toBe(7)
    expect(view.summary.remainingToTargetLabel).toBe('+7 kg')
    expect(view.summary.status.label).toBe('—')
  })

  it('menangani 1 entri dan menghitung garis target serta status dengan benar', () => {
    const view = buildWeightTrendView({
      logs: [{ logged_on: '2026-11-01', weight_kg: '72.0' }],
      profile: {
        start_weight_kg: 75,
        target_weight_kg: 68,
        target_date: '2026-12-31',
      },
      range: '30d',
    })

    expect(view.totalEntriesCount).toBe(1)
    expect(view.chartPoints).toHaveLength(1)
    // Start memakai entri pertama (72 kg pada 2026-11-01)
    expect(view.chartPoints[0].expectedKg).toBe(72)
    expect(view.summary.latestWeightLabel).toBe('72 kg')
    expect(view.summary.latestAvgLabel).toBe('72 kg')
    expect(view.summary.ratePerWeekLabel).toBe('—')
    expect(view.summary.remainingToTargetLabel).toBe('+4 kg')
    expect(view.summary.status).toEqual({
      code: 'on_track',
      label: 'Sesuai target',
      tone: 'success',
    })
  })

  it('menyaring titik grafik berdasarkan rentang 30d dan 90d namun tetap mempertahankan start entri pertama', () => {
    const logs = [
      { logged_on: '2026-08-01', weight_kg: 76 },
      { logged_on: '2026-10-15', weight_kg: 72 },
      { logged_on: '2026-11-01', weight_kg: 71 },
    ]
    const profile = {
      target_weight_kg: 68,
      target_date: '2026-12-31',
    }

    const view30 = buildWeightTrendView({ logs, profile, range: '30d' })
    const viewAll = buildWeightTrendView({ logs, profile, range: 'all' })

    // Pada 30d dari 2026-11-01, 2026-08-01 tidak ikut ditampilkan di chartPoints
    expect(view30.chartPoints.map((p) => p.date)).toEqual([
      '2026-10-15',
      '2026-11-01',
    ])
    expect(viewAll.chartPoints).toHaveLength(3)
    // Expected weight pada 2026-11-01 tetap dihitung dari entri pertama (2026-08-01, 76 kg)
    expect(view30.chartPoints[1].expectedKg).toBe(
      viewAll.chartPoints[2].expectedKg
    )
  })
})
