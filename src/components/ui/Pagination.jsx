import { ChevronLeft, ChevronRight } from 'lucide-react'
import { getPaginationItems } from '../../lib/pagination'

/**
 * Mobile-first pagination bar with 48px tap targets and compact page numbers.
 */
export function Pagination({
  currentPage,
  totalPages,
  totalItems,
  startItem,
  endItem,
  onPageChange,
  isPending = false,
  ariaLabel = 'Navigasi halaman',
}) {
  if (totalPages <= 1) {
    return null
  }

  const pageItems = getPaginationItems(currentPage, totalPages)
  const canGoPrev = currentPage > 1 && !isPending
  const canGoNext = currentPage < totalPages && !isPending

  return (
    <nav aria-label={ariaLabel} className="mt-4 space-y-2.5">
      <div className="flex items-center justify-between text-xs text-muted tabular-nums">
        <span>
          Menampilkan {startItem}–{endItem} dari {totalItems}
        </span>
        <span>
          Hal {currentPage}/{totalPages}
        </span>
      </div>

      <div className="flex items-center justify-between gap-1">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={!canGoPrev}
          aria-label="Halaman sebelumnya"
          className="flex h-12 min-w-[48px] shrink-0 items-center justify-center rounded-sm border border-border bg-surface text-text transition hover:border-accent active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </button>

        <div className="flex items-center justify-center gap-1">
          {pageItems.map((item) => {
            if (typeof item === 'string') {
              return (
                <span
                  key={item}
                  aria-hidden="true"
                  className="flex h-12 w-4 items-center justify-center text-xs text-muted"
                >
                  …
                </span>
              )
            }

            const isActive = item === currentPage

            return (
              <button
                key={item}
                type="button"
                disabled={isPending}
                onClick={() => onPageChange(item)}
                aria-label={`Halaman ${item}`}
                aria-current={isActive ? 'page' : undefined}
                className={`flex h-12 min-w-[48px] items-center justify-center rounded-sm border px-2 text-xs tabular-nums transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 ${
                  isActive
                    ? 'border-accent bg-accent font-bold text-on-accent'
                    : 'border-border bg-surface font-semibold text-text hover:border-accent'
                }`}
              >
                {item}
              </button>
            )
          })}
        </div>

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={!canGoNext}
          aria-label="Halaman berikutnya"
          className="flex h-12 min-w-[48px] shrink-0 items-center justify-center rounded-sm border border-border bg-surface text-text transition hover:border-accent active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>
    </nav>
  )
}
