import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'

const FAB_CLASSES =
  'fixed bottom-[calc(56px+16px+env(safe-area-inset-bottom,0px))] right-4 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full border border-on-accent/20 bg-accent text-on-accent transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg'

/**
 * Floating Action Button positioned above the BottomNav in the bottom-right corner.
 *
 * @param {Object} props
 * @param {string} [props.to] Route path to navigate to using React Router Link.
 * @param {Function} [props.onClick] Click handler when rendered as a button (or alongside Link).
 * @param {string} props.ariaLabel Accessible label describing the FAB action.
 * @param {string} [props.className] Additional utility classes.
 */
export function Fab({ to, onClick, ariaLabel, className = '' }) {
  const combinedClasses = className
    ? `${FAB_CLASSES} ${className}`
    : FAB_CLASSES

  if (to) {
    return (
      <Link
        to={to}
        onClick={onClick}
        aria-label={ariaLabel}
        className={combinedClasses}
      >
        <Plus size={24} strokeWidth={2.25} aria-hidden="true" />
      </Link>
    )
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={combinedClasses}
    >
      <Plus size={24} strokeWidth={2.25} aria-hidden="true" />
    </button>
  )
}
