import { useOfflineSync } from '@/hooks/useOfflineSync';
import { fechaCache } from '@/lib/catalogCache';

// Aviso para el visitante: solo cuando no hay conexion. La sincronizacion de
// datos sigue ocurriendo en segundo plano, sin mensajes.
export default function SinConexionBar() {
  const { isOnline, lastSync } = useOfflineSync();

  if (isOnline) return null;

  const cuando = lastSync
    ? lastSync.toLocaleString('es-ES', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : fechaCache();

  return (
    <div className="border-b border-border bg-muted px-4 py-1.5 text-center text-xs text-muted-foreground">
      Sin conexión · mostrando datos guardados{cuando ? ` del ${cuando}` : ''}
    </div>
  );
}