import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { store } from '@/lib/dataStore';
import { alertCounts } from '@/lib/stockStatus';
import { useAuth } from '@/lib/AuthContext';
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent,
  DropdownMenuItem, DropdownMenuSeparator, DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import { User, Store, Shield, Plus, LogIn } from 'lucide-react';

export default function ProfileMenu() {
  const { user, isAuthenticated, navigateToLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isAdmin = user?.role === 'admin';
  const pharmacyId = user?.data?.pharmacy_id || user?.pharmacy_id;
  const [alerts, setAlerts] = useState(0);

  // Avisos de inventario del farmaceutico, visibles desde cualquier pagina
  useEffect(() => {
    if (!pharmacyId) { setAlerts(0); return; }
    store.StockItem.filter({ pharmacy_id: pharmacyId })
      .then(items => setAlerts(alertCounts(items).total))
      .catch(() => {});
  }, [pharmacyId, location.pathname]);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="relative w-9 h-9 rounded-full bg-muted flex items-center justify-center hover:bg-slate-200 transition shrink-0"
          aria-label={alerts ? `Cuenta, ${alerts} avisos de inventario` : 'Cuenta'}
        >
          <User className="h-5 w-5 text-muted-foreground" />
          {alerts > 0 && (
            <span className="absolute -right-1 -top-1 min-w-[18px] rounded-full bg-red-600 px-1 text-center text-[10px] font-semibold leading-[18px] text-white ring-2 ring-background">
              {alerts > 9 ? '9+' : alerts}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 bg-popover border-border">
        {isAuthenticated && user && (
          <>
            <DropdownMenuLabel className="text-muted-foreground font-normal truncate">
              {user.email || user.full_name || 'Cuenta'}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuItem onClick={() => navigate('/mi-farmacia')} className="text-foreground">
          <Store className="h-4 w-4 text-muted-foreground" /> {isAuthenticated ? 'Mi farmacia' : 'Mi farmacia (demo)'}
          {alerts > 0 && <span className="ml-auto rounded-full bg-red-50 px-1.5 text-[11px] font-semibold text-red-700">{alerts}</span>}
        </DropdownMenuItem>
        {isAdmin && (
          <DropdownMenuItem onClick={() => navigate('/admin/farmacias')} className="text-foreground">
            <Shield className="h-4 w-4 text-muted-foreground" /> Administración
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => navigate('/publica')} className="text-foreground">
          <Plus className="h-4 w-4 text-muted-foreground" /> Publicar farmacia
        </DropdownMenuItem>
        {!isAuthenticated && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={navigateToLogin} className="text-foreground">
              <LogIn className="h-4 w-4 text-muted-foreground" /> Iniciar sesión
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}