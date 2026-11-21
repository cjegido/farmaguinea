import { useLocation, useNavigate } from 'react-router-dom';
import Icono from '@/components/icons/Icono';
import { cn } from '@/lib/utils';

const ITEMS = [
  { path: '/', icon: 'search', label: 'Buscar' },
  { path: '/mis-listas', icon: 'list', label: 'Mis listas' },
  { path: '/farmacias', icon: 'cross', label: 'Farmacias' },
  { path: '/cuenta', icon: 'user', label: 'Cuenta' },
];

export default function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path) => (path === '/' ? location.pathname === '/' : location.pathname.startsWith(path));

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-background md:hidden">
      <div className="mx-auto flex max-w-lg items-stretch">
        {ITEMS.map((item) => {
          const active = isActive(item.path);
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              aria-label={item.label}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex h-16 w-full flex-col items-center justify-center gap-1 transition-colors',
                active ? 'text-primary' : 'text-muted-foreground'
              )}
            >
              <Icono nombre={item.icon} size={24} />
              <span className={cn('text-[11px] leading-none', active ? 'font-semibold' : 'font-medium')}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}