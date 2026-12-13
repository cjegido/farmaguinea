import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icono from '@/components/icons/Icono';
import { useAuth } from '@/lib/AuthContext';
import { usePageMeta } from '@/lib/seo';
import { cargarMisInvitaciones, resumenInvitaciones } from '@/lib/invitaciones';

export default function Cuenta() {
  const { user, isAuthenticated, isLoadingAuth, navigateToLogin, logout } = useAuth();
  const pharmacyId = user?.data?.pharmacy_id || user?.pharmacy_id;
  const isAdmin = user?.role === 'admin';

  usePageMeta({ title: 'Mi cuenta | FarmaGuinea' });

  const [resumen, setResumen] = useState(null);

  useEffect(() => {
    cargarMisInvitaciones()
      .then((lista) => setResumen(resumenInvitaciones(lista)))
      .catch(() => {});
  }, []);

  const filas = [
    pharmacyId || isAdmin
      ? { to: '/mi-farmacia', icon: 'store', label: 'Mi farmacia' }
      : { to: '/publica', icon: 'plus', label: 'Registrar mi farmacia' },
    { to: '/invitar', icon: 'whatsapp', label: 'Invitar a una farmacia' },
    ...(isAdmin ? [{ to: '/admin/farmacias', icon: 'shield', label: 'Administración' }] : []),
    { to: '/instalar', icon: 'download', label: 'Instalar la app' },
  ];

  return (
    <div className="mx-auto max-w-2xl px-4 pb-6 pt-4">
      <h1 className="text-xl font-bold tracking-tight text-foreground">Mi cuenta</h1>

      {isLoadingAuth ? (
        <div className="mt-4 h-20 animate-pulse rounded-xl bg-muted" />
      ) : isAuthenticated ? (
        <div className="surface mt-4 flex items-center gap-3 p-4">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
            {(user?.full_name || user?.email || '?').slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0">
            {user?.full_name && <p className="truncate text-sm font-semibold text-foreground">{user.full_name}</p>}
            <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
          </div>
        </div>
      ) : (
        <div className="mt-4 rounded-xl border border-border bg-card p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Icono nombre="user" size={18} className="text-primary" /> No has iniciado sesión
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Entra para guardar listas y gestionar tu farmacia.</p>
          <button
            type="button"
            onClick={() => navigateToLogin()}
            className="mt-3 h-12 w-full rounded-lg bg-primary text-sm font-semibold text-primary-foreground"
          >
            Iniciar sesión
          </button>
        </div>
      )}

      <div className="mt-4 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {filas.map(({ to, icon, label }) => (
          <Link key={to} to={to} className="flex min-h-14 items-center gap-3 px-4 text-sm font-medium text-foreground">
            <Icono nombre={icon} size={18} className="text-primary" />
            <span className="flex-1">{label}</span>
            <Icono nombre="caret-right" size={18} className="text-muted-foreground" />
          </Link>
        ))}
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event('fg:ver-intro'))}
          className="flex min-h-14 w-full items-center gap-3 px-4 text-left text-sm font-medium text-foreground"
        >
          <Icono nombre="sparkle" size={18} className="text-primary" />
          <span className="flex-1">Ver introducción</span>
          <Icono nombre="caret-right" size={18} className="text-muted-foreground" />
        </button>
        {isAuthenticated && (
          <button
            type="button"
            onClick={() => logout()}
            className="flex min-h-14 w-full items-center gap-3 px-4 text-left text-sm font-medium text-red-700"
          >
            <Icono nombre="logout" size={18} /> Cerrar sesión
          </button>
        )}
      </div>

      {resumen && resumen.total > 0 && (
        <p className="mt-3 text-center text-xs text-muted-foreground">
          Farmacias que has invitado:{' '}
          <strong className="font-semibold text-foreground">{resumen.total}</strong> ({resumen.dentro} ya están en
          FarmaGuinea)
        </p>
      )}

      <p className="mt-6 text-center text-[11px] text-muted-foreground">
        FarmaGuinea · Guinea Ecuatorial
      </p>
    </div>
  );
}