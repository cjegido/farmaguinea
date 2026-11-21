import { useEffect, useState } from 'react';
import { CloudOff, RefreshCw } from '@/components/icons/IconosPanel';
import { getPending, subscribe, flushStock } from '@/lib/stockSync';

export default function SyncStatusBar() {
  const [pendientes, setPendientes] = useState(getPending().length);
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  const [sincronizando, setSincronizando] = useState(false);

  useEffect(() => subscribe((lista) => setPendientes(lista.length)), []);

  const sincronizar = async () => {
    if (!getPending().length) return;
    setSincronizando(true);
    await flushStock();
    setSincronizando(false);
  };

  useEffect(() => {
    const alVolver = () => { setOnline(true); sincronizar(); };
    const alCaer = () => setOnline(false);
    window.addEventListener('online', alVolver);
    window.addEventListener('offline', alCaer);
    return () => {
      window.removeEventListener('online', alVolver);
      window.removeEventListener('offline', alCaer);
    };
  }, []);

  if (pendientes === 0 && online) return null;

  return (
    <div className={`mt-3 flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
      online ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-border bg-muted text-muted-foreground'
    }`}>
      {sincronizando ? <RefreshCw className="h-4 w-4 shrink-0 animate-spin" /> : <CloudOff className="h-4 w-4 shrink-0" />}
      <span className="min-w-0 flex-1">
        {sincronizando
          ? 'Sincronizando cambios…'
          : pendientes > 0
            ? `Pendiente de sincronizar (${pendientes} cambio${pendientes === 1 ? '' : 's'})`
            : 'Sin conexión: los cambios se guardan en el dispositivo'}
      </span>
      {pendientes > 0 && online && !sincronizando && (
        <button type="button" onClick={sincronizar} className="shrink-0 font-semibold underline underline-offset-2">
          Reintentar
        </button>
      )}
    </div>
  );
}