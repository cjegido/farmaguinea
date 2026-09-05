import { useEffect, useState } from 'react';
import { CloudOff, RefreshCw, AlertTriangle, CloudUpload } from 'lucide-react';
import { useOfflineSync } from '@/hooks/useOfflineSync';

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
      <div className="mb-4 rounded-2xl p-3 border border-teal-400/30 bg-teal-400/5 flex items-center gap-2.5">
        <RefreshCw className="h-4 w-4 text-teal-400 shrink-0 animate-spin" />
        <p className="text-xs text-teal-200/90">Sincronizando datos locales con el servidor…</p>
      </div>
    );
  }

  if (isOnline && pendingCount > 0) {
    return (
      <div className="mb-4 rounded-2xl p-3 border border-blue-400/30 bg-blue-400/5 flex items-center gap-2.5">
        <CloudUpload className="h-4 w-4 text-blue-400 shrink-0" />
        <p className="text-xs text-blue-200/90">Subiendo {pendingCount} cambio(s) pendiente(s)…</p>
      </div>
    );
  }

  // offline
  if (isStale) {
    return (
      <div className="mb-4 rounded-2xl p-3 border border-red-400/30 bg-red-400/5 flex items-start gap-2.5">
        <AlertTriangle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
        <p className="text-xs text-red-200/90">
          Sin conexión · Datos de hace más de 72h (desactualizados). Reconecta para refrescar. Última actualización: {formatted}.
        </p>
      </div>
    );
  }

  return (
    <div className="mb-4 rounded-2xl p-3 border border-amber-400/30 bg-amber-400/5 flex items-center gap-2.5">
      <CloudOff className="h-4 w-4 text-amber-400 shrink-0" />
      <p className="text-xs text-amber-200/90">
        Sin conexión · Datos guardados localmente. Última actualización: {formatted}.
      </p>
    </div>
  );
}