import { useEffect, useMemo, useState } from 'react';
import Icono from '@/components/icons/Icono';
import { CIUDADES, barriosDe } from '@/lib/zona';
import { useBarrios, guardarBarrio } from '@/lib/barrios';

// Selector de ubicación reutilizado por la bienvenida y por el cambio de zona.
export default function UbicacionSelector({
  zona,
  onSelect,
  onUseMyLocation,
  gpsStatus = 'idle',
  ciudades = CIUDADES,
  autoMostrarCiudades = false,
  mostrarPrivacidad = false,
}) {
  const [ciudad, setCiudad] = useState(zona?.city || '');
  const [verCiudades, setVerCiudades] = useState(!!zona?.city || autoMostrarCiudades);
  const [otra, setOtra] = useState(false);
  const [otraTexto, setOtraTexto] = useState('');
  const [buscar, setBuscar] = useState('');
  const mapaBarrios = useBarrios();
  const [otroBarrio, setOtroBarrio] = useState(false);
  const [barrioTexto, setBarrioTexto] = useState('');

  useEffect(() => {
    if (zona?.city) { setCiudad(zona.city); setVerCiudades(true); }
  }, [zona?.city]);

  useEffect(() => {
    if (autoMostrarCiudades) setVerCiudades(true);
  }, [autoMostrarCiudades]);

  // Siempre las seis ciudades conocidas, mas las que existan en los datos
  const listaCiudades = useMemo(() => [...new Set([...CIUDADES, ...(ciudades || [])])], [ciudades]);

  const barrios = useMemo(() => {
    const base = mapaBarrios?.[ciudad] || barriosDe(ciudad);
    const q = buscar.trim().toLowerCase();
    return q ? base.filter((b) => b.toLowerCase().includes(q)) : base;
  }, [ciudad, buscar, mapaBarrios]);

  const seleccionarCiudad = (c) => {
    setCiudad(c);
    setVerCiudades(true);
    setOtra(false);
    setBuscar('');
    onSelect?.({ city: c, barrio: '' });
  };

  const pidiendo = gpsStatus === 'asking';

  return (
    <div>
      {onUseMyLocation && (
        <button
          type="button"
          onClick={onUseMyLocation}
          disabled={pidiendo}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary text-[15px] font-semibold text-primary-foreground disabled:opacity-70"
        >
          {pidiendo ? <Icono nombre="spinner" size={18} className="animate-spin" /> : <Icono nombre="crosshair" size={18} />}
          {pidiendo ? 'Buscando tu ubicación…' : 'Usar mi ubicación'}
        </button>
      )}

      {!verCiudades ? (
        <button
          type="button"
          onClick={() => setVerCiudades(true)}
          className="mt-2 h-11 w-full text-sm font-medium text-primary underline underline-offset-4"
        >
          Prefiero elegir mi ciudad
        </button>
      ) : (
        <div className="mt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Tu ciudad</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {listaCiudades.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => seleccionarCiudad(c)}
                className={`h-12 rounded-lg border text-[15px] font-medium ${
                  ciudad === c ? 'border-primary bg-primary/5 text-primary' : 'border-border bg-background text-foreground'
                }`}
              >
                {c}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setOtra(true)}
              className={`h-12 rounded-lg border text-[15px] font-medium ${
                otra ? 'border-primary bg-primary/5 text-primary' : 'border-border bg-background text-foreground'
              }`}
            >
              Otra
            </button>
          </div>

          {otra && (
            <div className="mt-2 flex gap-2">
              <input
                value={otraTexto}
                onChange={(e) => setOtraTexto(e.target.value)}
                placeholder="Escribe tu ciudad"
                aria-label="Otra ciudad"
                className="h-12 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-base text-foreground"
              />
              <button
                type="button"
                onClick={() => otraTexto.trim() && seleccionarCiudad(otraTexto.trim())}
                className="h-12 shrink-0 rounded-lg border border-input px-4 text-sm font-semibold text-foreground"
              >
                Usar
              </button>
            </div>
          )}

          {ciudad && barrios.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Barrio en {ciudad} (opcional)
              </p>
              <div className="relative mt-2">
                <Icono nombre="search" size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={buscar}
                  onChange={(e) => setBuscar(e.target.value)}
                  placeholder="Buscar barrio"
                  aria-label="Buscar barrio"
                  className="h-11 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-base text-foreground"
                />
              </div>
              <div className="mt-2 flex max-h-52 flex-wrap gap-2 overflow-y-auto">
                {barrios.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => onSelect?.({ city: ciudad, barrio: b })}
                    className={`inline-flex h-10 items-center gap-1.5 rounded-full border px-3 text-sm ${
                      zona?.barrio === b ? 'border-primary bg-primary/5 font-medium text-primary' : 'border-border text-foreground'
                    }`}
                  >
                    {zona?.barrio === b && <Icono nombre="check" size={16} />}
                    {b}
                  </button>
                ))}
              </div>
              {!otroBarrio ? (
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => onSelect?.({ city: ciudad, barrio: '' })}
                    className="h-10 flex-1 rounded-lg border border-dashed border-border text-sm text-muted-foreground"
                  >
                    Omitir barrio
                  </button>
                  <button
                    type="button"
                    onClick={() => setOtroBarrio(true)}
                    className="h-10 flex-1 rounded-lg border border-dashed border-border text-sm text-muted-foreground"
                  >
                    Otro barrio
                  </button>
                </div>
              ) : (
                <div className="mt-2 flex gap-2">
                  <input
                    value={barrioTexto}
                    onChange={(e) => setBarrioTexto(e.target.value)}
                    placeholder="Escribe tu barrio"
                    aria-label="Otro barrio"
                    className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-base text-foreground"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const nombre = barrioTexto.trim();
                      if (!nombre) return;
                      guardarBarrio(ciudad, nombre);
                      onSelect?.({ city: ciudad, barrio: nombre });
                      setOtroBarrio(false);
                      setBarrioTexto('');
                    }}
                    className="h-11 shrink-0 rounded-lg border border-input px-4 text-sm font-semibold text-foreground"
                  >
                    Usar
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {mostrarPrivacidad && (
        <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
          Tu ubicación solo se usa para ordenar las farmacias. No la guardamos en nuestros servidores ni la compartimos.
        </p>
      )}
    </div>
  );
}