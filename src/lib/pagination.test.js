import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PAGE_SIZE,
  getPaginationItems,
  getPaginationMeta,
  paginateItems,
  parsePositivePage,
} from './pagination'

describe('parsePositivePage', () => {
  it('menerima angka atau string integer positif dan menolak nilai tidak valid', () => {
    expect(parsePositivePage(2)).toBe(2)
    expect(parsePositivePage('3')).toBe(3)
    expect(parsePositivePage('0')).toBe(1)
    expect(parsePositivePage('-2')).toBe(1)
    expect(parsePositivePage('abc')).toBe(1)
    expect(parsePositivePage('1.5')).toBe(1)
    expect(parsePositivePage(null, 4)).toBe(4)
  })
})

describe('getPaginationMeta', () => {
  it('menangani daftar kosong dengan aman', () => {
    expect(
      getPaginationMeta({ page: 1, pageSize: DEFAULT_PAGE_SIZE, totalItems: 0 })
    ).toEqual({
      currentPage: 1,
      pageSize: 10,
      totalItems: 0,
      totalPages: 1,
      from: 0,
      to: 9,
      startItem: 0,
      endItem: 0,
      hasPrev: false,
      hasNext: false,
    })
  })

  it('menghitung rentang 10 entri per halaman dan melakukan clamp halaman berlebih', () => {
    expect(getPaginationMeta({ page: 2, totalItems: 25 })).toEqual({
      currentPage: 2,
      pageSize: 10,
      totalItems: 25,
      totalPages: 3,
      from: 10,
      to: 19,
      startItem: 11,
      endItem: 20,
      hasPrev: true,
      hasNext: true,
    })

    const clamped = getPaginationMeta({ page: 99, totalItems: 25 })
    expect(clamped.currentPage).toBe(3)
    expect(clamped.from).toBe(20)
    expect(clamped.to).toBe(29)
    expect(clamped.startItem).toBe(21)
    expect(clamped.endItem).toBe(25)
    expect(clamped.hasNext).toBe(false)
  })
})

describe('getPaginationItems', () => {
  it('menghasilkan maksimal 3 tombol angka dan elipsis untuk layar 360px', () => {
    expect(getPaginationItems(1, 2)).toEqual([1, 2])
    expect(getPaginationItems(2, 3)).toEqual([1, 2, 3])
    expect(getPaginationItems(1, 6)).toEqual([1, 2, 'ellipsis-end', 6])
    expect(getPaginationItems(3, 6)).toEqual([
      1,
      'ellipsis-start',
      3,
      'ellipsis-end',
      6,
    ])
    expect(getPaginationItems(6, 6)).toEqual([1, 'ellipsis-start', 5, 6])
  })
})

describe('paginateItems', () => {
  it('memotong array tepat 10 entri per halaman', () => {
    const source = Array.from({ length: 23 }, (_, idx) => idx + 1)

    const page1 = paginateItems(source, 1)
    expect(page1.items).toHaveLength(10)
    expect(page1.items[0]).toBe(1)
    expect(page1.items[9]).toBe(10)

    const page3 = paginateItems(source, 3)
    expect(page3.items).toEqual([21, 22, 23])
    expect(page3.meta.totalPages).toBe(3)
  })
})
