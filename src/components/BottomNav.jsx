import { useLocation, useNavigate } from 'react-router-dom';
import { Search, ListChecks, Store, UserRound } from 'lucide-react';
import { cn } from '@/lib/utils';

const ITEMS = [
  { path: '/', icon: Search, label: 'Buscar' },
  { path: '/mis-listas', icon: ListChecks, label: 'Mis listas' },
  { path: '/farmacias', icon: Store, label: 'Farmacias' },
  { path: '/cuenta', icon: UserRound, label: 'Cuenta' },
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
          const Icon = item.icon;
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
              <Icon className="h-6 w-6" strokeWidth={active ? 2.4 : 2} />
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