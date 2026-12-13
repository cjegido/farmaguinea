import { useEffect, useState } from 'react';
import { Input } from '@/components/ui/input';
import { DISPONIBILIDAD, etiqueta, FORMAS } from '@/lib/catalogo';

const dias = (iso) => (iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 86400000) : null);

function Frescura({ iso }) {
  const d = dias(iso);
  if (d === null) return <span className="text-muted-foreground">Sin fecha de actualización</span>;
  const texto = d <= 0 ? 'Actualizado hoy' : `Actualizado hace ${d} día${d === 1 ? '' : 's'}`;
  const tono = d <= 2 ? 'text-emerald-700' : d <= 7 ? 'text-amber-700' : 'text-muted-foreground';
  return <span className={tono}>{texto}</span>;
}

const ACTIVO = {
  si: 'border-emerald-600 bg-emerald-600 text-white',
  pocas: 'border-amber-500 bg-amber-500 text-white',
  no: 'border-red-600 bg-red-600 text-white',
};

export default function StockRow({ fila, med, onCambiar }) {
  const [precio, setPrecio] = useState(fila.precio_xaf ?? '');

  useEffect(() => { setPrecio(fila.precio_xaf ?? ''); }, [fila.precio_xaf]);

  const confirmarPrecio = () => {
    const n = Number(String(precio).replace(',', '.'));
    const valor = Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
    if (valor !== Number(fila.precio_xaf || 0)) onCambiar({ precio_xaf: valor });
    else setPrecio(fila.precio_xaf ?? '');
  };

  const detalle = med
    ? [(med.principio_activo || []).join(', '), med.concentracion, etiqueta(FORMAS, med.forma)].filter(Boolean).join(' · ')
    : '';

  return (
    <li className="p-4">
      <p className="truncate font-medium text-foreground">{med?.nombre_comercial || 'Medicamento del catálogo'}</p>
      {detalle && <p className="mt-0.5 truncate text-xs text-muted-foreground">{detalle}</p>}

      <div className="mt-3 grid grid-cols-3 gap-2">
        {DISPONIBILIDAD.map((d) => {
          const activo = fila.disponible === d.value;
          return (
            <button
              key={d.value}
              type="button"
              onClick={() => { if (!activo) onCambiar({ disponible: d.value }); }}
              aria-pressed={activo}
              className={`h-11 rounded-lg border text-sm font-semibold transition-colors ${
                activo ? ACTIVO[d.value] : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'
              }`}
            >
              {d.value === 'pocas' ? 'Pocas' : d.label}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="relative w-36">
          <Input
            value={precio}
            onChange={(e) => setPrecio(e.target.value)}
            onBlur={confirmarPrecio}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.currentTarget.blur(); } }}
            inputMode="numeric"
            aria-label="Precio en XAF"
            className="h-10 pr-12 text-right tabular-nums"
            placeholder="0"
          />
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-muted-foreground">XAF</span>
        </div>
        <span className="text-xs"><Frescura iso={fila.fecha_actualizacion} /></span>
      </div>
    </li>
  );
}