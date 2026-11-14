export const DEFAULT_PAGE_SIZE = 10

/**
 * Parses a page parameter into a positive integer >= 1.
 *
 * @param {string|number|null|undefined} value
 * @param {number} [fallback=1]
 * @returns {number}
 */
export function parsePositivePage(value, fallback = 1) {
  const safeFallback =
    Number.isInteger(fallback) && fallback >= 1 ? fallback : 1

  if (value === null || value === undefined || value === '') {
    return safeFallback
  }

  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed < 1) {
    return safeFallback
  }

  return parsed
}

/**
 * Computes normalized pagination metadata, clamped page index, and 0-based range bounds.
 *
 * @param {Object} params
 * @param {string|number} [params.page=1]
 * @param {number} [params.pageSize=10]
 * @param {number} [params.totalItems=0]
 */
export function getPaginationMeta({
  page = 1,
  pageSize = DEFAULT_PAGE_SIZE,
  totalItems = 0,
} = {}) {
  const safePageSize = Math.max(
    1,
    Math.floor(Number(pageSize) || DEFAULT_PAGE_SIZE)
  )
  const safeTotalItems = Math.max(0, Math.floor(Number(totalItems) || 0))
  const totalPages = Math.max(1, Math.ceil(safeTotalItems / safePageSize))

  const requestedPage = parsePositivePage(page, 1)
  const currentPage = Math.min(requestedPage, totalPages)

  const from = (currentPage - 1) * safePageSize
  const to = from + safePageSize - 1
  const startItem = safeTotalItems === 0 ? 0 : from + 1
  const endItem =
    safeTotalItems === 0 ? 0 : Math.min(to + 1, safeTotalItems)

  return {
    currentPage,
    pageSize: safePageSize,
    totalItems: safeTotalItems,
    totalPages,
    from,
    to,
    startItem,
    endItem,
    hasPrev: currentPage > 1,
    hasNext: currentPage < totalPages,
  }
}

/**
 * Builds a compact page-button sequence (max 3 numbers + optional ellipses)
 * so pagination controls stay single-row without horizontal overflow at 360px.
 *
 * @param {number} currentPage
 * @param {number} totalPages
 * @returns {Array<number|'ellipsis-start'|'ellipsis-end'>}
 */
export function getPaginationItems(currentPage, totalPages) {
  const safeTotal = Math.max(1, Math.floor(Number(totalPages) || 1))
  const safeCurrent = Math.min(
    Math.max(1, Math.floor(Number(currentPage) || 1)),
    safeTotal
  )

  if (safeTotal <= 3) {
    return Array.from({ length: safeTotal }, (_, index) => index + 1)
  }

  if (safeCurrent <= 2) {
    return [1, 2, 'ellipsis-end', safeTotal]
  }

  if (safeCurrent >= safeTotal - 1) {
    return [1, 'ellipsis-start', safeTotal - 1, safeTotal]
  }

  return [1, 'ellipsis-start', safeCurrent, 'ellipsis-end', safeTotal]
}

/**
 * Returns the sliced items for the requested page alongside pagination metadata.
 *
 * @template T
 * @param {T[]} items
 * @param {string|number} [page=1]
 * @param {number} [pageSize=10]
 * @returns {{ items: T[], meta: ReturnType<typeof getPaginationMeta> }}
 */
export function paginateItems(
  items = [],
  page = 1,
  pageSize = DEFAULT_PAGE_SIZE
) {
  const safeList = Array.isArray(items) ? items : []
  const meta = getPaginationMeta({
    page,
    pageSize,
    totalItems: safeList.length,
  })

  return {
    items: safeList.slice(meta.from, meta.to + 1),
    meta,
  }
}
