import { NavLink } from 'react-router-dom'
import { Dumbbell, Home, Scale, UtensilsCrossed, User } from 'lucide-react'

const tabs = [
  { to: '/', label: 'Beranda', Icon: Home, end: true },
  { to: '/workout/start', label: 'Latihan', Icon: Dumbbell },
  { to: '/nutrition', label: 'Makanan', Icon: UtensilsCrossed },
  { to: '/weight', label: 'Berat', Icon: Scale },
  { to: '/profile', label: 'Profil', Icon: User },
]

export function BottomNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-surface">
      <ul className="mx-auto flex max-w-lg items-stretch">
        {tabs.map(({ to, label, Icon, end }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                [
                  'flex min-h-[48px] w-full flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium transition-colors',
                  isActive ? 'text-accent-ink' : 'text-muted',
                ].join(' ')
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    size={22}
                    strokeWidth={isActive ? 2.5 : 1.75}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

