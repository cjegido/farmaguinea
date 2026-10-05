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
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card/90 backdrop-blur-xl border-t border-teal-400/15">
      <div className="max-w-lg mx-auto flex items-center justify-around h-16 px-2">
        {items.map((item) => {
          const active = isActive(item.path);
          const Icon = item.icon;
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 w-full h-full py-1 rounded-xl transition-colors',
                active ? 'text-slate-900' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <div className={cn('flex items-center justify-center w-12 h-8 rounded-lg transition-all', active ? 'bg-teal-400 glow-pill' : 'bg-transparent')}>
                <Icon className={cn('h-5 w-5', active && 'scale-110 transition-transform')} />
              </div>
              <span className={cn('text-[10px] font-medium', active && 'font-semibold')}>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}