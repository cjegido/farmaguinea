import { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { TrendingUp, MousePointerClick } from '@/components/icons/IconosPanel';

const lunes = (dia) => {
  const d = new Date(`${dia}T00:00:00`);
  const offset = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - offset);
  return d.toISOString().slice(0, 10);
};

const corta = (iso) => {
  const d = new Date(`${iso}T00:00:00`);
  return `${d.getDate()}/${d.getMonth() + 1}`;
};

// Búsquedas por dolencia y ciudad, por semana, y clics en "Dónde hacerse el test".
export default function DolenciasStats() {
  const [eventos, setEventos] = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    base44.entities.EventoDolencia
      .filter({}, { sort: '-created_date', limit: 1000 })
      .then((page) => setEventos(page?.items || []))
      .catch(() => {})
      .finally(() => setCargando(false));
  }, []);

  const { semanas, filas } = useMemo(() => {
    const semanasSet = [...new Set(eventos.map((e) => lunes(e.dia || e.created_date?.slice(0, 10) || '')))]
      .filter(Boolean)
      .sort()
      .slice(-4);

    const mapa = {};
    eventos.forEach((e) => {
      const semana = lunes(e.dia || e.created_date?.slice(0, 10) || '');
      if (!semana) return;
      const clave = `${e.dolencia_nombre || 'Dolencia'} · ${e.ciudad || 'Sin ciudad'}`;
      mapa[clave] = mapa[clave] || { busquedas: {}, clics: 0, total: 0 };
      if (e.tipo === 'clic_test') {
        mapa[clave].clics += 1;
      } else {
        mapa[clave].busquedas[semana] = (mapa[clave].busquedas[semana] || 0) + 1;
        mapa[clave].total += 1;
      }
    });

    return {
      semanas: semanasSet,
      filas: Object.entries(mapa)
        .map(([clave, datos]) => ({ clave, ...datos }))
        .sort((a, b) => b.total - a.total)
        .slice(0, 12),
    };
  }, [eventos]);

  return (
    <div className="surface p-4">
      <div className="flex items-center gap-2">
        <TrendingUp className="h-4 w-4 text-primary" />
        <h2 className="text-sm font-semibold text-foreground">Búsquedas por dolencia</h2>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        Últimas semanas, por ciudad. Sirve para ver picos (por ejemplo en época de lluvias).
      </p>

      {cargando ? (
        <div className="mt-3 h-16 animate-pulse rounded-lg bg-muted" aria-hidden="true" />
      ) : filas.length === 0 ? (
        <p className="mt-3 text-xs text-muted-foreground">Todavía no hay búsquedas registradas.</p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-muted-foreground">
                <th className="py-1 pr-2 font-medium">Dolencia · ciudad</th>
                {semanas.map((s) => (
                  <th key={s} className="px-1.5 py-1 text-right font-medium">{corta(s)}</th>
                ))}
                <th className="px-1.5 py-1 text-right font-medium">Clics test</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f.clave} className="border-t border-border">
                  <td className="py-1.5 pr-2 text-foreground">{f.clave}</td>
                  {semanas.map((s) => (
                    <td key={s} className="px-1.5 py-1.5 text-right tabular-nums text-foreground">
                      {f.busquedas[s] || '·'}
                    </td>
                  ))}
                  <td className="px-1.5 py-1.5 text-right">
                    <span className="inline-flex items-center gap-1 tabular-nums text-muted-foreground">
                      <MousePointerClick className="h-3 w-3" /> {f.clics}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}