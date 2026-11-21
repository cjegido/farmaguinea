import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Icono from '@/components/icons/Icono';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { timeAgo } from '@/lib/stockStatus';

const POLL_MS = 2 * 60 * 1000;

// Avisos del usuario (p. ej. medicamento nuevo en una farmacia a la que esta suscrito)
export default function NotificationsBell() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);

  const load = useCallback(() => {
    if (!user?.email || !navigator.onLine) return;
    base44.entities.Notification.filter({ user_email: user.email }, '-created_date', 30)
      .then(list => setItems(list || []))
      .catch(() => {});
  }, [user?.email]);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    load();
    const t = setInterval(load, POLL_MS);
    return () => clearInterval(t);
  }, [isAuthenticated, load, location.pathname]);

  if (!isAuthenticated) return null;

  const unread = items.filter(n => !n.read);

  const markRead = async (ids) => {
    setItems(prev => prev.map(n => (ids.includes(n.id) ? { ...n, read: true } : n)));
    await Promise.all(ids.map(id => base44.entities.Notification.update(id, { read: true }).catch(() => {})));
  };

  const openItem = (n) => {
    if (!n.read) markRead([n.id]);
    setOpen(false);
    if (n.link) navigate(n.link);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          className="relative flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
          aria-label={unread.length ? `Avisos, ${unread.length} sin leer` : 'Avisos'}
        >
          <Icono nombre="bell" size={22} />
          {unread.length > 0 && (
            <span className="absolute -right-0.5 -top-0.5 min-w-[18px] rounded-full bg-primary px-1 text-center text-[10px] font-semibold leading-[18px] text-primary-foreground ring-2 ring-background">
              {unread.length > 9 ? '9+' : unread.length}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <p className="text-sm font-semibold text-foreground">Avisos</p>
          {unread.length > 0 && (
            <button onClick={() => markRead(unread.map(n => n.id))} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
              <Icono nombre="checks" size={16} /> Marcar como leídos
            </button>
          )}
        </div>
        {items.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">
            No tienes avisos. Suscríbete a una farmacia para saber cuándo incorpora medicamentos nuevos.
          </p>
        ) : (
          <ul className="max-h-96 divide-y divide-border overflow-y-auto">
            {items.map(n => (
              <li key={n.id}>
                <button onClick={() => openItem(n)} className={`flex w-full gap-3 px-4 py-3 text-left hover:bg-muted/60 ${n.read ? '' : 'bg-emerald-50/50'}`}>
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10">
                    <Icono nombre="pill" size={18} className="text-primary" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm ${n.read ? 'text-foreground' : 'font-semibold text-foreground'}`}>{n.title}</span>
                    {n.body && <span className="mt-0.5 block text-xs text-muted-foreground">{n.body}</span>}
                    <span className="mt-1 block text-[11px] text-muted-foreground">{timeAgo(n.created_date)}</span>
                  </span>
                  {!n.read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary" />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}