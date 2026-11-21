import { etiquetaCorta } from '@/lib/servicios';

// Chips desplazables para filtrar farmacias por servicio.
export default function ServicioChips({ servicios = [], activo = '', onSelect }) {
  if (!servicios.length) return null;
  return (
    <div className="-mx-4 mt-3 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="flex w-max gap-2 pb-1">
        <button
          type="button"
          aria-pressed={!activo}
          onClick={() => onSelect('')}
          className={`chip ${!activo ? 'chip-activo' : ''}`}
        >
          Todos
        </button>
        {servicios.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={activo === s.id}
            onClick={() => onSelect(activo === s.id ? '' : s.id)}
            className={`chip ${activo === s.id ? 'chip-activo' : ''}`}
          >
            {etiquetaCorta(s)}
          </button>
        ))}
      </div>
    </div>
  );
}