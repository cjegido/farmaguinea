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
  const isAdmin = user?.role === 'admin';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="w-9 h-9 rounded-full bg-muted flex items-center justify-center hover:bg-slate-200 transition shrink-0">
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
        <DropdownMenuItem onClick={() => navigate('/mi-farmacia')} className="text-foreground">
          <Store className="h-4 w-4 text-muted-foreground" /> {isAuthenticated ? 'Mi Farmacia' : 'Mi Farmacia (demo)'}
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