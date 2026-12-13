import { iconoDeServicio, xaf } from '@/lib/servicios';

// Bloque "Servicios" de la ficha pública de la farmacia.
export default function ServiciosFarmacia({ items = [] }) {
  if (!items.length) return null;
  return (
    <ul className="mt-3 grid gap-2 sm:grid-cols-2">
      {items.map(({ servicio, registro }) => {
        const Icono = iconoDeServicio(servicio);
        const detalle = [registro.notas, registro.horario].filter(Boolean).join(' · ');
        return (
          <li key={servicio.id} className="flex items-start gap-2.5 rounded-lg border border-border p-2.5">
            <span className="icono-tile icono-servicio">
              <Icono size={26} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium leading-tight text-foreground">{servicio.nombre}</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {registro.precio_xaf ? <span className="font-semibold text-foreground">{xaf(registro.precio_xaf)} XAF</span> : 'Precio a consultar'}
                {detalle ? ` · ${detalle}` : ''}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}