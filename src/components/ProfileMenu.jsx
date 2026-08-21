import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent,
  DropdownMenuItem, DropdownMenuSeparator, DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import { User, Store, Shield, Plus, LogIn } from 'lucide-react';

export default function ProfileMenu() {
  const { user, isAuthenticated, navigateToLogin } = useAuth();
  const navigate = useNavigate();
  const pharmacyId = user?.data?.pharmacy_id || user?.pharmacy_id;
  const isAdmin = user?.role === 'admin';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center hover:border-teal-400/60 transition shrink-0">
          <User className="h-5 w-5 text-muted-foreground" />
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
        {pharmacyId && (
          <DropdownMenuItem onClick={() => navigate('/mi-farmacia')} className="text-foreground">
            <Store className="h-4 w-4 text-teal-400" /> Mi Farmacia
          </DropdownMenuItem>
        )}
        {isAdmin && (
          <DropdownMenuItem onClick={() => navigate('/admin/farmacias')} className="text-foreground">
            <Shield className="h-4 w-4 text-teal-400" /> Administración
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => navigate('/publica')} className="text-foreground">
          <Plus className="h-4 w-4 text-teal-400" /> Publicar farmacia
        </DropdownMenuItem>
        {!isAuthenticated && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={navigateToLogin} className="text-foreground">
              <LogIn className="h-4 w-4 text-teal-400" /> Iniciar sesión
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}