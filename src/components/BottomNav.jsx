import { useAuth } from '@/lib/AuthContext';
import { useLocation, useNavigate } from 'react-router-dom';
import { Home, Search, Store, User } from 'lucide-react';
import { cn } from '@/lib/utils';

const tabs = [
  { path: '/', icon: Home, label: 'Inicio' },
  { path: '/buscar', icon: Search, label: 'Buscar' },
];

export default function BottomNav() {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [...tabs];

  const isPharmacyUser = isAuthenticated && (user?.pharmacy_id || user?.data?.pharmacy_id || user?.role === 'admin');
  if (isPharmacyUser) {
    navItems.push({ path: '/mi-farmacia', icon: Store, label: 'Mi Farmacia' });
  }

  const isAdmin = user?.role === 'admin';
  if (isAdmin) {
    navItems.push({ path: '/admin/farmacias', icon: User, label: 'Admin' });
  }

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-slate-200 safe-area-bottom">
      <div className="max-w-lg mx-auto flex items-center justify-around h-16 px-2">
        {navItems.map((item) => {
          const active = isActive(item.path);
          const Icon = item.icon;
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 w-full h-full transition-colors',
                'py-1 rounded-xl',
                active
                  ? 'text-emerald-600'
                  : 'text-slate-400 hover:text-slate-600'
              )}
            >
              <div
                className={cn(
                  'flex items-center justify-center w-10 h-8 rounded-lg transition-all',
                  active && 'bg-emerald-50'
                )}
              >
                <Icon className={cn('h-5 w-5', active && 'scale-110 transition-transform')} />
              </div>
              <span className={cn('text-[10px] font-medium', active && 'font-semibold')}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}