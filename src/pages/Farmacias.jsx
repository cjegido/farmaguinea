import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Moon, ShieldCheck, Loader2 } from 'lucide-react';
import { loadPublicData } from '@/lib/catalogo';
import { openStatus, currentDuty } from '@/lib/openingHours';
import { useZona } from '@/hooks/useZona';
import { usePageMeta } from '@/lib/seo';
import CityPicker from '@/components/search/CityPicker';
import PharmacyListItem from '@/components/pharmacy/PharmacyListItem';
import CaptacionCard from '@/components/search/CaptacionCard';

export default function Farmacias() {
  const [params, setParams] = useSearchParams();
  const guardia = params.get('guardia') === '1';
  const [pharmacies, setPharmacies] = useState([]);
  const [cargando, setCargando] = useState(true);
  const { zona, setZona, gpsStatus, useMyLocation } = useZona(pharmacies);

  usePageMeta({
    title: 'Farmacias en Guinea Ecuatorial | FarmaGuinea',
    description: 'Farmacias verificadas de Malabo, Bata y toda Guinea Ecuatorial: teléfono, WhatsApp, horario y farmacias de guardia.',
  });

  useEffect(() => {
    loadPublicData()
      .then(({ pharmacies: p }) => setPharmacies(p))
      .catch(() => {})
      .finally(() => setCargando(false));
  }, []);

  const ciudades = useMemo(
    () => [...new Set(pharmacies.map((p) => p.city).filter(Boolean))].sort(),
    [pharmacies]
  );

  const lista = useMemo(() => pharmacies
    .filter((p) => !zona.city || p.city === zona.city)
    .filter((p) => !zona.barrio || p.street === zona.barrio)
    .filter((p) => !guardia || !!currentDuty(p))
    .sort((a, b) => (openStatus(b).status === 'open' ? 1 : 0) - (openStatus(a).status === 'open' ? 1 : 0)),
  [pharmacies, zona, guardia]);

  return (
    <div className="mx-auto max-w-2xl px-4 pb-6 pt-4 lg:px-8">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold tracking-tight text-foreground">Farmacias</h1>
        <CityPicker
          ciudades={ciudades}
          zona={zona}
          onSelect={setZona}
          onUseMyLocation={useMyLocation}
          gpsStatus={gpsStatus}
        />
      </div>

      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => setParams(guardia ? {} : { guardia: '1' })}
          className={`inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border text-sm font-medium ${
            guardia ? 'border-amber-300 bg-amber-50 text-amber-900' : 'border-border bg-background text-foreground'
          }`}
        >
          <Moon className="h-4 w-4" /> De guardia
        </button>
        <span className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-border px-3 text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 text-primary" /> Verificadas
        </span>
      </div>

      {cargando ? (
        <div className="mt-4 space-y-2" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-24 animate-pulse rounded-xl bg-muted" />)}
        </div>
      ) : lista.length === 0 ? (
        guardia ? (
          <p className="mt-8 text-center text-sm text-muted-foreground">
            No hay farmacias de guardia en esta zona ahora mismo.
          </p>
        ) : (
          <CaptacionCard ciudad={zona.city} total={0} />
        )
      ) : (
        <>
          <p className="mt-4 text-xs text-muted-foreground">
            {lista.length} farmacia{lista.length === 1 ? '' : 's'}{zona.city ? ` en ${zona.city}` : ''}
          </p>
          <div className="mt-2 space-y-2">
            {lista.map((p) => <PharmacyListItem key={p.id} pharmacy={p} />)}
          </div>
        </>
      )}
    </div>
  );
}