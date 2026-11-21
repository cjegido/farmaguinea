import { Link, NavLink } from 'react-router-dom';
import Logo from '@/components/Logo';
import ProfileMenu from '@/components/ProfileMenu';
import NotificationsBell from '@/components/NotificationsBell';
import { cn } from '@/lib/utils';

// Menu de escritorio: enlaces de texto, sin pastillas.
const LINKS = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/medicamentos', label: 'Medicamentos' },
  { to: '/farmacias', label: 'Farmacias' },
  { to: '/dolencias', label: 'Dolencias' },
  { to: '/como-funciona', label: 'Cómo funciona' },
  { to: '/publica', label: 'Para farmacias' },
];

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      <div className="mx-auto flex h-14 max-w-[1100px] items-center justify-between gap-6 px-4 lg:h-16 lg:px-6">
        <Link to="/" aria-label="FarmaGuinea, inicio">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                cn(
                  'text-[15px] transition-colors duration-150',
                  isActive ? 'font-semibold text-foreground' : 'text-muted-foreground hover:text-foreground'
                )
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <NotificationsBell />
          <ProfileMenu />
        </div>
      </div>
    </header>
  );
}