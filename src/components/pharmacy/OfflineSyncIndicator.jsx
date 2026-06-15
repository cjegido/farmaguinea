import { Wifi, WifiOff, CloudUpload, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function OfflineSyncIndicator({ isOnline, pendingCount, isSyncing }) {
  if (isOnline && pendingCount === 0 && !isSyncing) {
    return (
      <div className="flex items-center gap-1.5 text-xs text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-full">
        <Wifi className="h-3.5 w-3.5" />
        <span>Conectado</span>
      </div>
    );
  }

  if (isSyncing) {
    return (
      <div className="flex items-center gap-1.5 text-xs text-amber-600 bg-amber-50 px-3 py-1.5 rounded-full animate-pulse">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        <span>Sincronizando {pendingCount}...</span>
      </div>
    );
  }

  if (!isOnline) {
    return (
      <div className="flex items-center gap-1.5 text-xs text-orange-600 bg-orange-50 px-3 py-1.5 rounded-full">
        <WifiOff className="h-3.5 w-3.5" />
        <span>Sin conexion</span>
      </div>
    );
  }

  if (pendingCount > 0) {
    return (
      <div className="flex items-center gap-1.5 text-xs text-blue-600 bg-blue-50 px-3 py-1.5 rounded-full">
        <CloudUpload className="h-3.5 w-3.5" />
        <span>{pendingCount} pendiente{pendingCount !== 1 ? 's' : ''}</span>
      </div>
    );
  }

  return null;
}