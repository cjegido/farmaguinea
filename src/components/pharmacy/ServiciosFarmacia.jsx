import { xaf } from '@/lib/servicios';

// Bloque "Servicios" de la ficha pública: filas de texto con el precio a la derecha.
export default function ServiciosFarmacia({ items = [] }) {
  if (!items.length) return null;
  return (
    <ul className="mt-1">
      {items.map(({ servicio, registro }) => {
        const detalle = [registro.notas, registro.horario].filter(Boolean).join(' · ');
        return (
          <li key={servicio.id} className="fila">
            <span className="min-w-0 flex-1">
              <span className="block text-[17px] font-semibold leading-tight text-foreground">{servicio.nombre}</span>
              {detalle && <span className="mt-0.5 block text-[15px] text-muted-foreground">{detalle}</span>}
            </span>
            <span className="num shrink-0 text-[15px] font-semibold text-foreground">
              {registro.precio_xaf ? `${xaf(registro.precio_xaf)} XAF` : <span className="font-normal text-muted-foreground">A consultar</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}