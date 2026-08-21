import { useAuth } from '@/lib/AuthContext';
import { useLocation, useNavigate } from 'react-router-dom';
import { Home, Moon, Store, Shield, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function BottomNav() {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const items = [
    { path: '/', icon: Home, label: 'Inicio' },
    { path: '/guardia', icon: Moon, label: 'Guardia' },
    { path: '/publica', icon: Plus, label: 'Publicar', cta: true },
  ];

  const isPharmacyUser = isAuthenticated && (user?.pharmacy_id || user?.data?.pharmacy_id || user?.role === 'admin');
  if (isPharmacyUser) items.push({ path: '/mi-farmacia', icon: Store, label: 'Mi Farmacia' });
  if (user?.role === 'admin') items.push({ path: '/admin/farmacias', icon: Shield, label: 'Admin' });

  const isActive = (path) => (path === '/' ? location.pathname === '/' : location.pathname.startsWith(path));

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur border-t border-border safe-area-bottom">
      <div className="max-w-lg mx-auto flex items-center justify-around h-16 px-2">
        {items.map((item) => {
          const active = isActive(item.path);
          const Icon = item.icon;
          if (item.cta) {
            return (
              <button key={item.path} onClick={() => navigate(item.path)} className="flex flex-col items-center justify-center gap-0.5 w-full h-full">
                <div className="flex items-center justify-center w-12 h-9 rounded-xl bg-gradient-to-br from-teal-300 to-emerald-400 shadow-lg shadow-teal-500/30">
                  <Icon className="h-5 w-5 text-slate-900" />
                </div>
                <span className="text-[10px] font-semibold text-teal-300">{item.label}</span>
              </button>
            );
          }
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 w-full h-full py-1 rounded-xl transition-colors',
                active ? 'text-teal-300' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <div className={cn('flex items-center justify-center w-10 h-8 rounded-lg transition-all', active && 'bg-teal-500/10')}>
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