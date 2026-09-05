import { useEffect, useState } from 'react';
import { CloudOff } from 'lucide-react';
import { useOfflineSync } from '@/hooks/useOfflineSync';

const LAST_SYNC_KEY = 'farmaguinea_last_sync';

export default function OfflineBanner() {
  const { isOnline } = useOfflineSync();
  const [lastSync, setLastSync] = useState(null);

  useEffect(() => {
    const update = () => {
      const v = localStorage.getItem(LAST_SYNC_KEY);
      setLastSync(v ? new Date(v) : null);
    };
    update();
    const i = setInterval(update, 30000);
    return () => clearInterval(i);
  }, []);

  // registrar timestamp de sincronización cuando hay conexión
  useEffect(() => {
    if (isOnline) {
      localStorage.setItem(LAST_SYNC_KEY, new Date().toISOString());
      setLastSync(new Date());
    }
  }, [isOnline]);

  if (isOnline) return null;

  const formatted = lastSync
    ? lastSync.toLocaleString('es-ES', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
    : '—';

  return (
    <div className="mb-4 rounded-2xl p-3 border border-amber-400/30 bg-amber-400/5 flex items-center gap-2.5">
      <CloudOff className="h-4 w-4 text-amber-400 shrink-0" />
      <p className="text-xs text-amber-200/90">
        Datos guardados localmente. Última actualización general: {formatted}
      </p>
    </div>
  );
}