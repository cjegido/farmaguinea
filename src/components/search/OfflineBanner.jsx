import { useEffect, useState } from 'react';
import { CloudOff, RefreshCw, AlertTriangle, CloudUpload } from 'lucide-react';
import { useOfflineSync } from '@/hooks/useOfflineSync';
import { fechaCache } from '@/lib/catalogCache';

const SHELL = 'mb-5 flex items-start gap-3 rounded-lg border border-border bg-card px-4 py-3';

export default function OfflineBanner() {
  const { isOnline, isSyncing, pendingCount, lastSync, isStale } = useOfflineSync();
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(i);
  }, []);

  if (isOnline && !isSyncing && pendingCount === 0) return null;

  const formatted = lastSync
    ? lastSync.toLocaleString('es-ES', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
    : '—';

  if (isSyncing) {
    return (
      <div className={SHELL}>
        <RefreshCw className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
        <p className="text-xs leading-relaxed text-muted-foreground">Sincronizando datos locales con el servidor…</p>
      </div>
    );
  }

  if (isOnline && pendingCount > 0) {
    return (
      <div className={SHELL}>
        <CloudUpload className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
        <p className="text-xs leading-relaxed text-muted-foreground">Subiendo {pendingCount} cambio(s) pendiente(s)…</p>
      </div>
    );
  }

  // offline
  if (isStale) {
    return (
      <div className={SHELL}>
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" strokeWidth={1.75} aria-hidden="true" />
        <p className="text-xs leading-relaxed text-muted-foreground">
          Sin conexión · Datos de hace más de 72h (desactualizados). Reconecta para refrescar. Última actualización: {formatted}.
        </p>
      </div>
    );
  }

  return (
    <div className={SHELL}>
      <CloudOff className="mt-0.5 h-5 w-5 shrink-0 text-warning" strokeWidth={1.75} aria-hidden="true" />
      <p className="text-xs leading-relaxed text-muted-foreground">
        Sin conexión – datos del {fechaCache() || formatted}. Puedes buscar en el catálogo guardado
        y llamar o escribir a las farmacias.
      </p>
    </div>
  );
}