import { describe, expect, it } from 'vitest'
import { fitWithin } from './image'

describe('fitWithin', () => {
  it('does not enlarge images that are already smaller than maxSide', () => {
    expect(fitWithin(800, 600, 1024)).toEqual({ width: 800, height: 600 })
    expect(fitWithin(480, 720, 1024)).toEqual({ width: 480, height: 720 })
  })

  it('keeps exact dimensions when longest side equals maxSide', () => {
    expect(fitWithin(1024, 768, 1024)).toEqual({ width: 1024, height: 768 })
    expect(fitWithin(768, 1024, 1024)).toEqual({ width: 768, height: 1024 })
    expect(fitWithin(1024, 1024, 1024)).toEqual({ width: 1024, height: 1024 })
  })

  it('scales down landscape images while preserving aspect ratio', () => {
    expect(fitWithin(4000, 3000, 1024)).toEqual({ width: 1024, height: 768 })
    expect(fitWithin(1920, 1080, 1024)).toEqual({ width: 1024, height: 576 })
  })

  it('scales down portrait images while preserving aspect ratio', () => {
    expect(fitWithin(3000, 4000, 1024)).toEqual({ width: 768, height: 1024 })
    expect(fitWithin(1080, 1920, 1024)).toEqual({ width: 576, height: 1024 })
  })

  it('scales down square images larger than maxSide', () => {
    expect(fitWithin(2048, 2048, 1024)).toEqual({ width: 1024, height: 1024 })
  })

  it('clamps extreme aspect ratios to at least 1px on the shorter side', () => {
    expect(fitWithin(5000, 1, 1024)).toEqual({ width: 1024, height: 1 })
    expect(fitWithin(1, 5000, 1024)).toEqual({ width: 1, height: 1024 })
  })

  it('throws RangeError for non-positive or non-finite inputs', () => {
    expect(() => fitWithin(0, 500, 1024)).toThrow(RangeError)
    expect(() => fitWithin(500, -10, 1024)).toThrow(RangeError)
    expect(() => fitWithin(500, 500, 0)).toThrow(RangeError)
    expect(() => fitWithin(Number.NaN, 500, 1024)).toThrow(RangeError)
  })
})
