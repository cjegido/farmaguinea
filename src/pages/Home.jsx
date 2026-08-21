import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Store, Moon, Plus, Loader2 } from 'lucide-react';
import BrandHeader from '@/components/BrandHeader';
import PharmacyListItem from '@/components/pharmacy/PharmacyListItem';
import NearbySection from '@/components/pharmacy/NearbySection';
import { haversineKm } from '@/lib/geo';

export default function Home() {
  const [pharmacies, setPharmacies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [guardiaOnly, setGuardiaOnly] = useState(false);
  const [userPos, setUserPos] = useState(null);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    base44.entities.Pharmacy.list()
      .then(setPharmacies)
      .catch(() => setPharmacies([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserPos({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        setLocating(false);
      },
      () => setLocating(false),
      { timeout: 10000, enableHighAccuracy: true }
    );
  }, []);

  const withDistance = userPos
    ? pharmacies
        .filter(p => typeof p.latitude === 'number' && typeof p.longitude === 'number')
        .map(p => ({ ...p, _distanceKm: haversineKm(userPos.lat, userPos.lon, p.latitude, p.longitude) }))
        .sort((a, b) => a._distanceKm - b._distanceKm)
    : [];

  const filtered = guardiaOnly ? pharmacies.filter(p => p.is_24h) : pharmacies;
  const nearby = (guardiaOnly ? withDistance.filter(p => p.is_24h) : withDistance).slice(0, 3);

  const inCity = (p, city) => (p.city || '').toLowerCase().includes(city);
  const malabo = filtered.filter(p => inCity(p, 'malabo'));
  const bata = filtered.filter(p => inCity(p, 'bata'));
  const other = filtered.filter(p => !inCity(p, 'malabo') && !inCity(p, 'bata'));

  return (
    <div className="app-gradient-bg min-h-screen">
      <div className="max-w-lg mx-auto px-4 py-6">
        <BrandHeader subtitle="Farmacias cerca de ti" />

        <Link
          to="/publica"
          className="flex items-center gap-3 rounded-2xl p-4 mb-5 glow-card glow-card-hover"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-400 to-emerald-400 flex items-center justify-center shrink-0 glow-logo">
            <Plus className="h-5 w-5 text-slate-900" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-foreground text-sm">Publica tu farmacia</p>
            <p className="text-xs text-muted-foreground">Registra tu farmacia para aparecer en el buscador</p>
          </div>
          <span className="text-xs text-teal-300 font-medium shrink-0 px-2.5 py-1 rounded-full bg-teal-400/15 border border-teal-400/30">Gratis</span>
        </Link>

        {locating && (
          <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground mb-4">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-400" /> Detectando tu ubicación…
          </p>
        )}

        {nearby.length > 0 && <NearbySection items={nearby} />}

        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-foreground">{guardiaOnly ? 'Farmacias de guardia' : 'Todas las farmacias'}</h2>
          <button
            onClick={() => setGuardiaOnly(v => !v)}
            className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full border transition ${
              guardiaOnly
                ? 'bg-teal-400 text-slate-900 border-teal-400 glow-pill'
                : 'bg-card/60 text-muted-foreground border-border hover:border-teal-400/60'
            }`}
          >
            <Moon className="h-3.5 w-3.5" /> Guardia 24h
          </button>
        </div>

        {loading ? (
          <p className="text-muted-foreground text-sm text-center py-8">Cargando farmacias...</p>
        ) : filtered.length === 0 ? (
          <div className="text-center py-10">
            <Store className="h-10 w-10 text-muted-foreground/40 mx-auto mb-2" />
            <p className="text-muted-foreground text-sm">
              {guardiaOnly ? 'No hay farmacias de guardia ahora mismo.' : 'No hay farmacias registradas.'}
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {malabo.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-teal-400/70 uppercase tracking-wide mb-2">Malabo (Isla de Bioko)</h3>
                <div className="space-y-3">{malabo.map(p => <PharmacyListItem key={p.id} pharmacy={p} />)}</div>
              </div>
            )}
            {bata.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-teal-400/70 uppercase tracking-wide mb-2">Bata (Región Continental)</h3>
                <div className="space-y-3">{bata.map(p => <PharmacyListItem key={p.id} pharmacy={p} />)}</div>
              </div>
            )}
            {other.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-teal-400/70 uppercase tracking-wide mb-2">Otras</h3>
                <div className="space-y-3">{other.map(p => <PharmacyListItem key={p.id} pharmacy={p} />)}</div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}