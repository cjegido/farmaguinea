import { useCallback, useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';

// Suscripcion del usuario a una farmacia. Requiere sesion; sin conexion no se puede cambiar.
export function useSubscription(pharmacyId) {
  const { user, isAuthenticated, navigateToLogin } = useAuth();
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!pharmacyId || !isAuthenticated || !user?.email) { setSubscription(null); setLoading(false); return; }
    setLoading(true);
    base44.entities.PharmacySubscription.filter({ pharmacy_id: pharmacyId, user_email: user.email })
      .then(list => setSubscription(list[0] || null))
      .catch(() => setSubscription(null))
      .finally(() => setLoading(false));
  }, [pharmacyId, isAuthenticated, user?.email]);

  const subscribe = useCallback(async () => {
    if (!isAuthenticated) { navigateToLogin(); return; }
    setSaving(true);
    try {
      const created = await base44.entities.PharmacySubscription.create({
        pharmacy_id: pharmacyId,
        user_email: user.email,
        user_name: user.full_name || '',
        notify_new_medicines: true,
      });
      setSubscription(created);
    } finally {
      setSaving(false);
    }
  }, [isAuthenticated, navigateToLogin, pharmacyId, user]);

  const unsubscribe = useCallback(async () => {
    if (!subscription) return;
    setSaving(true);
    try {
      await base44.entities.PharmacySubscription.delete(subscription.id);
      setSubscription(null);
    } finally {
      setSaving(false);
    }
  }, [subscription]);

  // El farmaceutico de la farmacia y los administradores ven su inventario sin suscribirse
  const isOwner = !!user && ((user.data?.pharmacy_id || user.pharmacy_id) === pharmacyId || user.role === 'admin');

  return {
    isAuthenticated,
    isSubscribed: !!subscription,
    hasAccess: !!subscription || isOwner,
    loading,
    saving,
    subscribe,
    unsubscribe,
  };
}

export async function countSubscribers(pharmacyId) {
  const list = await base44.entities.PharmacySubscription.filter({ pharmacy_id: pharmacyId });
  return list.length;
}
