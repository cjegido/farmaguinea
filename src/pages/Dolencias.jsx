import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { cargarDolencias, iconoDolencia } from '@/lib/dolencias';
import { usePageMeta } from '@/lib/seo';

export default function Dolencias() {
  const [dolencias, setDolencias] = useState([]);
  const [cargando, setCargando] = useState(true);

  usePageMeta({
    title: 'Dolencias frecuentes: tests y farmacias | FarmaGuinea',
    description:
      'Paludismo, fiebre tifoidea, brucelosis y otras dolencias frecuentes: síntomas, dónde hacerte el test, medicamentos para aliviar y señales de alarma.',
  });

  useEffect(() => {
    cargarDolencias().then(setDolencias).catch(() => {}).finally(() => setCargando(false));
  }, []);

  return (
    <div className="mx-auto max-w-2xl px-4 pb-8 pt-4">
      <h1 className="text-xl font-bold tracking-tight text-foreground">Dolencias frecuentes</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Qué es, cómo se detecta y qué hacer. Orientativo: confirma siempre con tu farmacéutico o médico.
      </p>

      {cargando ? (
        <div className="mt-4 space-y-2" aria-hidden="true">
          {[0, 1, 2].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-muted" />)}
        </div>
      ) : (
        <div className="mt-4 space-y-2">
          {dolencias.map((d) => {
            const Icono = iconoDolencia(d.icono);
            return (
              <Link
                key={d.id}
                to={`/dolencias/${d.id}`}
                className="surface surface-hover flex items-center gap-3 p-3.5"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                  <Icono className="h-5 w-5 text-primary" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-foreground">{d.nombre}</span>
                  {d.descripcion_corta && (
                    <span className="mt-0.5 block truncate text-xs text-muted-foreground">{d.descripcion_corta}</span>
                  )}
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}