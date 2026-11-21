import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

// Fila de la portada con las dolencias marcadas "mostrar en portada".
export default function DolenciasFrecuentes({ dolencias = [] }) {
  const lista = (dolencias || []).filter((d) => d.mostrar_en_portada).slice(0, 6);
  if (!lista.length) return null;

  return (
    <section className="mt-6">
      <h2 className="rotulo mb-1">Dolencias frecuentes</h2>
      <div className="sm:grid sm:grid-cols-2 sm:gap-x-6">
        {lista.map((d) => (
          <Link key={d.id} to={`/dolencias/${d.id}`} className="fila">
            <span className="min-w-0 flex-1 truncate text-[17px] font-semibold text-foreground">
              {d.nombre_corto || d.nombre}
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        ))}
      </div>
      <Link to="/dolencias" className="mt-3 inline-flex h-11 items-center text-[15px] font-medium text-primary">
        Ver todas las dolencias
      </Link>
    </section>
  );
}