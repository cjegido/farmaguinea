import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Moon, ShieldCheck } from 'lucide-react';
import { loadPublicData } from '@/lib/catalogo';
import { openStatus, currentDuty } from '@/lib/openingHours';
import { useZona } from '@/hooks/useZona';
import { usePageMeta } from '@/lib/seo';
import CityPicker from '@/components/search/CityPicker';
import PharmacyListItem from '@/components/pharmacy/PharmacyListItem';
import InvitaFarmacia from '@/components/invitaciones/InvitaFarmacia';
import ServicioChips from '@/components/servicios/ServicioChips';
import { cargarServicios, cargarServiciosFarmacias, mapaServicios, servicioDe, serviciosDeFarmacia } from '@/lib/servicios';

export default function Farmacias() {
  const [params, setParams] = useSearchParams();
  const guardia = params.get('guardia') === '1';
  const servicioId = params.get('servicio') || '';
  const [pharmacies, setPharmacies] = useState([]);
  const [servicios, setServicios] = useState([]);
  const [registros, setRegistros] = useState([]);
  const [cargando, setCargando] = useState(true);
  const { zona, setZona, gpsStatus, useMyLocation } = useZona(pharmacies);

  const seleccionado = servicioDe(servicios, servicioId);

  usePageMeta({
    title: seleccionado
      ? `${seleccionado.nombre} en farmacias de Guinea Ecuatorial | FarmaGuinea`
      : 'Farmacias en Guinea Ecuatorial | FarmaGuinea',
    description: seleccionado
      ? `Farmacias que ofrecen ${seleccionado.nombre.toLowerCase()} en Malabo, Bata y toda Guinea Ecuatorial: teléfono, WhatsApp y precio.`
      : 'Farmacias verificadas de Malabo, Bata y toda Guinea Ecuatorial: teléfono, WhatsApp, horario y farmacias de guardia.',
  });

  useEffect(() => {
    loadPublicData()
      .then(({ pharmacies: p }) => setPharmacies(p))
      .catch(() => {})
      .finally(() => setCargando(false));
    cargarServicios().then(setServicios).catch(() => {});
    cargarServiciosFarmacias().then(setRegistros).catch(() => {});
  }, []);

  const ciudades = useMemo(
    () => [...new Set(pharmacies.map((p) => p.city).filter(Boolean))].sort(),
    [pharmacies]
  );

  const porFarmacia = useMemo(() => mapaServicios(registros), [registros]);

  const lista = useMemo(() => pharmacies
    .filter((p) => !zona.city || p.city === zona.city)
    .filter((p) => !zona.barrio || p.street === zona.barrio)
    .filter((p) => !guardia || !!currentDuty(p))
    .filter((p) => !servicioId || (porFarmacia[p.id] || []).some((r) => r.servicio_id === servicioId))
    .sort((a, b) => (openStatus(b).status === 'open' ? 1 : 0) - (openStatus(a).status === 'open' ? 1 : 0)),
  [pharmacies, zona, guardia, servicioId, porFarmacia]);

  const cambiarServicio = (id) => {
    const next = {};
    if (guardia) next.guardia = '1';
    if (id) next.servicio = id;
    setParams(next);
  };

  return (
    <div className="mx-auto max-w-[720px] px-4 pb-6 pt-4 lg:px-0">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-[26px] font-bold leading-[1.2] tracking-tight text-foreground">
          {seleccionado ? 'Farmacias con servicio' : 'Farmacias'}
        </h1>
        <CityPicker
          ciudades={ciudades}
          zona={zona}
          onSelect={setZona}
          onUseMyLocation={useMyLocation}
          gpsStatus={gpsStatus}
        />
      </div>

      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          aria-pressed={guardia}
          onClick={() => {
            const next = {};
            if (servicioId) next.servicio = servicioId;
            if (!guardia) next.guardia = '1';
            setParams(next);
          }}
          className="chip"
        >
          De guardia
        </button>
        <span className="text-[13px] text-muted-foreground">Solo farmacias verificadas</span>
      </div>

      <ServicioChips servicios={servicios} activo={servicioId} onSelect={cambiarServicio} />

      {seleccionado && (
        <p className="mt-3 text-sm font-semibold text-foreground">
          Farmacias que hacen {seleccionado.nombre.toLowerCase()}
          {zona.city ? ` en ${zona.city}` : ''}
        </p>
      )}

      {cargando ? (
        <div className="mt-4 space-y-2" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-24 animate-pulse rounded-xl bg-muted" />)}
        </div>
      ) : lista.length === 0 ? (
        seleccionado ? (
          <p className="mt-8 text-center text-sm text-muted-foreground">
            Aún no tenemos farmacias con {seleccionado.nombre.toLowerCase()}
            {zona.city ? ` en ${zona.city}` : ''}. Prueba en otra ciudad o quita el filtro.
          </p>
        ) : guardia ? (
          <p className="mt-8 text-center text-sm text-muted-foreground">
            No hay farmacias de guardia en esta zona ahora mismo.
          </p>
        ) : (
          <InvitaFarmacia ciudad={zona.city} />
        )
      ) : (
        <>
          <p className="num mt-4 text-[13px] text-muted-foreground">
            {lista.length} farmacia{lista.length === 1 ? '' : 's'}{zona.city ? ` en ${zona.city}` : ''}
          </p>
          <div className="mt-1">
            {lista.map((p) => (
              <PharmacyListItem
                key={p.id}
                pharmacy={p}
                servicios={serviciosDeFarmacia(registros, servicios, p.id)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}