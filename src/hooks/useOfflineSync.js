import { useState, useEffect } from 'react';
import { prefetchAll, getStaleEntities, getLastSync } from '@/lib/dataStore';
import * as writeQueue from '@/lib/writeQueue';

let syncInProgress = false;
const syncListeners = new Set();

async function syncNow() {
  if (syncInProgress) return;
  syncInProgress = true;
  syncListeners.forEach(l => l({ isSyncing: true }));
  // 1. vaciar la cola de escrituras pendientes
  await writeQueue.flush();
  // 2. refrescar el caché con los datos del servidor
  await prefetchAll();
  syncInProgress = false;
  const lastSync = await getLastSync();
  const pending = writeQueue.getQueue().length;
  syncListeners.forEach(l => l({ isSyncing: false, pendingCount: pending, lastSync }));
}

export function useOfflineSync() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [pendingCount, setPendingCount] = useState(writeQueue.getQueue().length);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSync, setLastSync] = useState(null);
  const [staleEntities, setStaleEntities] = useState([]);

  useEffect(() => {
    const update = (s) => {
      if (s.isSyncing !== undefined) setIsSyncing(s.isSyncing);
      if (s.pendingCount !== undefined) setPendingCount(s.pendingCount);
      if (s.lastSync !== undefined) setLastSync(s.lastSync);
    };
    syncListeners.add(update);
    return () => syncListeners.delete(update);
  }, []);

  useEffect(() => {
    const handleOnline = () => { setIsOnline(true); syncNow(); };
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    setPendingCount(writeQueue.getQueue().length);
    getLastSync().then(setLastSync);
    getStaleEntities().then(setStaleEntities);
    if (navigator.onLine) syncNow();
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // refrescar estado de caducidad y pendientes periodicamente
  useEffect(() => {
    const i = setInterval(() => {
      getStaleEntities().then(setStaleEntities);
      setPendingCount(writeQueue.getQueue().length);
    }, 30000);
    return () => clearInterval(i);
  }, []);

  return {
    isOnline,
    pendingCount,
    isSyncing,
    lastSync,
    isStale: staleEntities.length > 0,
    staleEntities,
    syncNow,
    // compatibilidad con usos anteriores
    addToQueue: (item) => writeQueue.enqueue({ entity: 'StockItem', op: 'create', data: item, tempId: item.id }),
    getQueue: writeQueue.getQueue,
    removeFromQueue: writeQueue.removeAt,
    clearQueue: writeQueue.clearQueue,
    updatePendingCount: () => setPendingCount(writeQueue.getQueue().length),
  };
}