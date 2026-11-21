import { etiquetaCorta } from '@/lib/servicios';

// Chips desplazables para filtrar farmacias por servicio.
export default function ServicioChips({ servicios = [], activo = '', onSelect }) {
  if (!servicios.length) return null;
  const base = 'h-9 shrink-0 whitespace-nowrap rounded-full border px-3 text-xs font-medium';
  return (
    <div className="-mx-4 mt-3 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="flex w-max gap-1.5 pb-1">
        <button
          type="button"
          onClick={() => onSelect('')}
          className={`${base} ${!activo ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background text-foreground'}`}
        >
          Todos
        </button>
        {servicios.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => onSelect(activo === s.id ? '' : s.id)}
            className={`${base} ${activo === s.id ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background text-foreground'}`}
          >
            {etiquetaCorta(s)}
          </button>
        ))}
      </div>
    </div>
  );
}