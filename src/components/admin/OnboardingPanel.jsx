import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Sparkles } from '@/components/icons/IconosPanel';

const FILAS = [
  { tipo: 'paso', paso: 1, label: 'Vieron el paso 1' },
  { tipo: 'paso', paso: 2, label: 'Llegaron al paso 2' },
  { tipo: 'paso', paso: 3, label: 'Llegaron al paso 3 (ubicación)' },
  { tipo: 'completado', label: 'Terminaron la bienvenida' },
  { tipo: 'saltar', label: 'Pulsaron «Saltar»' },
  { tipo: 'gps_aceptado', label: 'Aceptaron el GPS' },
  { tipo: 'gps_rechazado', label: 'Rechazaron el GPS' },
  { tipo: 'ciudad_manual', label: 'Eligieron ciudad a mano' },
  { tipo: 'sin_ubicacion', label: 'No eligieron ubicación' },
];

// Medicion anonima de la bienvenida, para mejorar los textos.
export default function OnboardingPanel() {
  const [eventos, setEventos] = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    base44.entities.OnboardingEvento.list('-created_date', 2000)
      .then((rows) => setEventos(rows || []))
      .catch(() => {})
      .finally(() => setCargando(false));
  }, []);

  const cuenta = ({ tipo, paso }) => eventos.filter(
    (e) => e.tipo === tipo && (!paso || Number(e.paso) === paso)
  ).length;

  const total = cuenta({ tipo: 'paso', paso: 1 });

  return (
    <section className="surface p-4 lg:p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
          <Sparkles className="h-5 w-5 text-primary" />
        </span>
        <div>
          <h2 className="text-sm font-semibold text-foreground">Bienvenida de 3 pasos</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Datos anónimos, sin información personal. Cada visita se cuenta una sola vez.
          </p>
        </div>
      </div>

      {cargando ? (
        <div className="mt-4 space-y-2" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-10 animate-pulse rounded-lg bg-muted" />)}
        </div>
      ) : total === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-border px-3 py-6 text-center text-xs text-muted-foreground">
          Todavía no hay visitas registradas.
        </p>
      ) : (
        <div className="mt-4 divide-y divide-border">
          {FILAS.map((fila) => {
            const n = cuenta(fila);
            const pct = total ? Math.round((n / total) * 100) : 0;
            return (
              <div key={`${fila.tipo}-${fila.paso || 0}`} className="py-2.5">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm text-foreground">{fila.label}</span>
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                    {n} · {pct}%
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}