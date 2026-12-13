import { Link, NavLink } from 'react-router-dom';
import Logo from '@/components/Logo';
import ProfileMenu from '@/components/ProfileMenu';
import NotificationsBell from '@/components/NotificationsBell';
import { cn } from '@/lib/utils';

const LINKS = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/medicamentos', label: 'Medicamentos' },
  { to: '/publica', label: 'Para farmacias' },
];

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 lg:px-8">
        <Link to="/" aria-label="FarmaGuinea, inicio">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                cn(
                  'rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  isActive ? 'text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          <NotificationsBell />
          <ProfileMenu />
        </div>
      </div>
    </header>
  );
}
