import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { store } from '@/lib/dataStore';
import { alertCounts } from '@/lib/stockStatus';
import { useAuth } from '@/lib/AuthContext';
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent,
  DropdownMenuItem, DropdownMenuSeparator, DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import Icono from '@/components/icons/Icono';

function initials(user) {
  const base = (user?.full_name || user?.email || '?').trim();
  const parts = base.split(/[\s@._-]+/).filter(Boolean);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || '?';
}

export default function ProfileMenu() {
  const { user, isAuthenticated, navigateToLogin, logout } = useAuth();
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

  if (!isAuthenticated) {
    return (
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={() => navigateToLogin()}>Iniciar sesión</Button>
        <Button size="sm" className="hidden sm:inline-flex" onClick={() => navigateToLogin('registro')}>Crear cuenta</Button>
      </div>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground transition hover:opacity-90"
          aria-label={alerts ? `Cuenta, ${alerts} avisos de inventario` : 'Cuenta'}
        >
          {initials(user)}
          {alerts > 0 && (
            <span className="absolute -right-1 -top-1 min-w-[18px] rounded-full bg-red-600 px-1 text-center text-[10px] font-semibold leading-[18px] text-white ring-2 ring-background">
              {alerts > 9 ? '9+' : alerts}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="font-normal">
          {user?.full_name && <p className="truncate text-sm font-semibold text-foreground">{user.full_name}</p>}
          <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {pharmacyId || isAdmin ? (
          <DropdownMenuItem onClick={() => navigate('/mi-farmacia')}>
            <Icono nombre="store" size={18} className="text-muted-foreground" /> Mi farmacia
            {alerts > 0 && <span className="ml-auto rounded-full bg-red-50 px-1.5 text-[11px] font-semibold text-red-700">{alerts}</span>}
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem onClick={() => navigate('/publica')}>
            <Icono nombre="plus" size={18} className="text-muted-foreground" /> Registrar mi farmacia
          </DropdownMenuItem>
        )}
        {isAdmin && (
          <DropdownMenuItem onClick={() => navigate('/admin/farmacias')}>
            <Icono nombre="shield" size={18} className="text-muted-foreground" /> Administración
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => logout()} className="text-red-700 focus:text-red-700">
          <Icono nombre="logout" size={18} /> Cerrar sesión
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}