import { Link } from 'react-router-dom';
import { iconoDolencia } from '@/lib/dolencias';

// Fila de la portada con las dolencias marcadas "mostrar en portada".
export default function DolenciasFrecuentes({ dolencias = [] }) {
  const lista = (dolencias || []).filter((d) => d.mostrar_en_portada).slice(0, 6);
  if (!lista.length) return null;

  return (
    <section className="mt-5">
      <div className="flex items-end justify-between gap-2">
        <h2 className="text-base font-bold tracking-tight text-foreground">Dolencias frecuentes</h2>
        <Link to="/dolencias" className="text-xs font-medium text-primary underline underline-offset-4">
          Ver todas
        </Link>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {lista.map((d) => {
          const Icono = iconoDolencia(d.icono);
          return (
            <Link key={d.id} to={`/dolencias/${d.id}`} className="surface surface-hover flex items-center gap-2.5 p-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <Icono className="h-4 w-4 text-primary" />
              </span>
              <span className="min-w-0 truncate text-sm font-semibold text-foreground">
                {d.nombre_corto || d.nombre}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}