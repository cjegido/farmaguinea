import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';
import Icono from '@/components/icons/Icono';

const PRECIOS = [
  { value: 0, label: 'Sin límite' },
  { value: 3000, label: 'Hasta 3.000 XAF' },
  { value: 5000, label: 'Hasta 5.000 XAF' },
  { value: 10000, label: 'Hasta 10.000 XAF' },
  { value: 20000, label: 'Hasta 20.000 XAF' },
];

export const FILTROS_VACIOS = { abierta: false, guardia: false, verificada: false, precio: 0, barrio: '' };

// Hoja de filtros que sube desde abajo.
export default function FilterSheet({ open, onOpenChange, filtros, setFiltros, barrios = [] }) {
  const set = (clave, valor) => setFiltros({ ...filtros, [clave]: valor });

  const fila = (clave, titulo, detalle) => (
    <div className="flex min-h-12 items-center justify-between gap-3 border-b border-border py-2">
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">{titulo}</p>
        {detalle && <p className="text-[11px] text-muted-foreground">{detalle}</p>}
      </div>
      <Switch checked={!!filtros[clave]} onCheckedChange={(v) => set(clave, v)} aria-label={titulo} />
    </div>
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="max-h-[80vh] overflow-y-auto rounded-t-2xl pb-8">
        <SheetHeader>
          <SheetTitle>Filtrar farmacias</SheetTitle>
        </SheetHeader>

        <div className="mt-2">
          {fila('abierta', 'Abierta ahora')}
          {fila('guardia', 'De guardia', 'Abierta 24 h hoy')}
          {fila('verificada', 'Verificada', 'Documentación revisada')}
        </div>

        <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Precio total</p>
        <div className="mt-1 space-y-1">
          {PRECIOS.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => set('precio', p.value)}
              className="flex h-12 w-full items-center justify-between rounded-lg px-3 text-left text-base text-foreground hover:bg-muted"
            >
              {p.label}
              {filtros.precio === p.value && <Icono nombre="check" size={18} className="text-primary" />}
            </button>
          ))}
        </div>

        {barrios.length > 0 && (
          <>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Barrio</p>
            <select
              value={filtros.barrio}
              onChange={(e) => set('barrio', e.target.value)}
              aria-label="Barrio"
              className="mt-1 h-12 w-full rounded-lg border border-input bg-background px-3 text-base text-foreground"
            >
              <option value="">Todos los barrios</option>
              {barrios.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          </>
        )}

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={() => setFiltros(FILTROS_VACIOS)}
            className="h-12 flex-1 rounded-lg border border-input text-sm font-medium text-foreground"
          >
            Limpiar
          </button>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="h-12 flex-1 rounded-lg bg-primary text-sm font-semibold text-primary-foreground"
          >
            Ver resultados
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}