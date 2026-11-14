import { NavLink, useLocation } from 'react-router-dom'
import { Dumbbell, Home, Scale, UtensilsCrossed, User } from 'lucide-react'

const WORKOUT_TAB_PREFIXES = ['/workout', '/exercises', '/history', '/routines']

function matchesAnyPrefix(pathname, prefixes) {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  )
}

const tabs = [
  { to: '/', label: 'Beranda', Icon: Home, end: true },
  {
    to: '/workout/start',
    label: 'Latihan',
    Icon: Dumbbell,
    matchPrefixes: WORKOUT_TAB_PREFIXES,
  },
  { to: '/nutrition', label: 'Makanan', Icon: UtensilsCrossed },
  { to: '/weight', label: 'Berat', Icon: Scale },
  { to: '/profile', label: 'Profil', Icon: User },
]

export function BottomNav() {
  const { pathname } = useLocation()

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-surface">
      <ul className="mx-auto flex max-w-lg items-stretch">
        {tabs.map(({ to, label, Icon, end, matchPrefixes }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) => {
                const active =
                  isActive ||
                  (matchPrefixes
                    ? matchesAnyPrefix(pathname, matchPrefixes)
                    : false)

                return [
                  'flex min-h-[48px] w-full flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium transition-colors',
                  active ? 'text-accent-ink' : 'text-muted',
                ].join(' ')
              }}
            >
              {({ isActive }) => {
                const active =
                  isActive ||
                  (matchPrefixes
                    ? matchesAnyPrefix(pathname, matchPrefixes)
                    : false)

                return (
                  <>
                    <Icon
                      size={22}
                      strokeWidth={active ? 2.5 : 1.75}
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                  </>
                )
              }}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
