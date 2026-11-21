import { useEffect, useState } from 'react';
import { Search, TrendingUp, EyeOff } from '@/components/icons/IconosPanel';
import { base44 } from '@/api/base44Client';

// Estadísticas de servicios: qué se busca en la ciudad de la farmacia y qué
// servicios le buscan sin que los ofrezca.
export default function EstadisticasServicios() {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    base44.functions.invoke('estadisticasServicios', {})
      .then((res) => {
        const data = res?.data || res;
        if (data?.error) { setError(data.error); return; }
        setDatos(data);
      })
      .catch(() => setError('No pudimos cargar las estadísticas'));
  }, []);

  if (error) {
    return <p className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">{error}</p>;
  }

  if (!datos) {
    return <div className="h-32 animate-pulse rounded-xl bg-muted" aria-hidden="true" />;
  }

  const filas = datos.filas || [];
  const noOfreces = datos.noOfreces || [];

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">
            Lo que se busca en {datos.ciudad || 'tu ciudad'}
          </h2>
        </div>
        {filas.length === 0 ? (
          <p className="mt-2 text-xs text-muted-foreground">Todavía no hay búsquedas de servicios en tu ciudad.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {filas.map((f) => (
              <li key={f.servicio_id} className="flex items-center gap-2 text-sm">
                <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate text-foreground">{f.nombre}</span>
                <span className="shrink-0 text-xs font-semibold tabular-nums text-foreground">{f.busquedas}</span>
                {f.ofreces && <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">Lo ofreces</span>}
              </li>
            ))}
          </ul>
        )}
      </div>

      {noOfreces.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-center gap-2">
            <EyeOff className="h-4 w-4 text-amber-700" />
            <h2 className="text-sm font-semibold text-amber-900">Te buscaron y no lo ofreces</h2>
          </div>
          <ul className="mt-2 space-y-1.5">
            {noOfreces.map((f) => (
              <li key={f.servicio_id} className="flex items-center gap-2 text-sm text-amber-900">
                <span className="min-w-0 flex-1 truncate">{f.nombre}</span>
                <span className="shrink-0 text-xs font-semibold tabular-nums">{f.busquedas} búsquedas</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[11px] leading-snug text-amber-800">
            Actívalos en «Mis servicios» para aparecer cuando alguien los busque.
          </p>
        </div>
      )}

      {(datos.dolencias || []).length > 0 && (
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">Dolencias buscadas esta semana</h2>
          </div>
          <ul className="mt-2 space-y-1.5">
            {datos.dolencias.map((d) => (
              <li key={d.dolencia_id} className="flex items-center gap-2 text-sm">
                <span className="min-w-0 flex-1 text-foreground">
                  {d.busquedas} persona{d.busquedas === 1 ? '' : 's'} buscaron sobre {d.nombre.toLowerCase()}
                </span>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                    d.ofrece_test ? 'bg-primary/10 text-primary' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {d.ofrece_test ? 'Ofreces el test' : 'No ofreces el test'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}