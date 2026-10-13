import { useLocation, useNavigate } from 'react-router-dom';
import { Home, Store } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();

  const items = [
    { path: '/', icon: Home, label: 'Inicio' },
    { path: '/publica', icon: Store, label: 'Registrar farmacia' },
  ];

  const isActive = (path) => (path === '/' ? location.pathname === '/' : location.pathname.startsWith(path));

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-background/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-lg items-stretch px-4">
        {items.map((item) => {
          const active = isActive(item.path);
          const Icon = item.icon;
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={cn(
                'relative flex w-full flex-col items-center justify-center gap-1 h-16 transition-colors',
                active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {active && <span className="absolute top-0 h-[2px] w-10 rounded-full bg-primary" />}
              <Icon className="h-[18px] w-[18px]" />
              <span className={cn('text-[10px] tracking-wide', active ? 'font-semibold' : 'font-medium')}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}