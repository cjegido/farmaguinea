import { useState, useEffect, useCallback, useRef } from 'react';

const QUEUE_KEY = 'farmaguinea_pending_stock';
const MEDICINE_CACHE_KEY = 'farmaguinea_medicine_cache';
const MAX_CACHE_SIZE = 200;

export function useOfflineSync() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const syncCallbackRef = useRef(null);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    updatePendingCount();
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const updatePendingCount = () => {
    try {
      const queue = JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
      setPendingCount(queue.length);
    } catch {
      setPendingCount(0);
    }
  };

  const addToQueue = useCallback((stockItem) => {
    try {
      const queue = JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
      queue.push({
        ...stockItem,
        queued_at: new Date().toISOString(),
        synced: false
      });
      localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
      setPendingCount(queue.length);
      return true;
    } catch {
      return false;
    }
  }, []);

  const getQueue = useCallback(() => {
    try {
      return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
    } catch {
      return [];
    }
  }, []);

  const removeFromQueue = useCallback((index) => {
    try {
      const queue = JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
      queue.splice(index, 1);
      localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
      setPendingCount(queue.length);
    } catch {}
  }, []);

  const clearQueue = useCallback(() => {
    localStorage.removeItem(QUEUE_KEY);
    setPendingCount(0);
  }, []);

  const setSyncCallback = useCallback((cb) => {
    syncCallbackRef.current = cb;
  }, []);

  useEffect(() => {
    if (isOnline && pendingCount > 0 && syncCallbackRef.current && !isSyncing) {
      setIsSyncing(true);
      syncCallbackRef.current().finally(() => {
        setIsSyncing(false);
        updatePendingCount();
      });
    }
  }, [isOnline, pendingCount, isSyncing]);

  const cacheMedicine = useCallback((medicine) => {
    try {
      const cache = JSON.parse(localStorage.getItem(MEDICINE_CACHE_KEY) || '{}');
      cache[medicine.barcode] = medicine;
      const keys = Object.keys(cache);
      if (keys.length > MAX_CACHE_SIZE) {
        const oldestKey = keys[0];
        delete cache[oldestKey];
      }
      localStorage.setItem(MEDICINE_CACHE_KEY, JSON.stringify(cache));
    } catch {}
  }, []);

  const getCachedMedicine = useCallback((barcode) => {
    try {
      const cache = JSON.parse(localStorage.getItem(MEDICINE_CACHE_KEY) || '{}');
      return cache[barcode] || null;
    } catch {
      return null;
    }
  }, []);

  return {
    isOnline,
    pendingCount,
    isSyncing,
    addToQueue,
    getQueue,
    removeFromQueue,
    clearQueue,
    setSyncCallback,
    cacheMedicine,
    getCachedMedicine,
    updatePendingCount
  };
}