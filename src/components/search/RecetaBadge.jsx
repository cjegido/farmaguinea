import Icono from '@/components/icons/Icono';

// Etiqueta para los medicamentos que necesitan receta medica.
export default function RecetaBadge({ className = '' }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-amber-200 ${className}`}>
      <Icono nombre="prescription" size={14} /> Requiere receta
    </span>
  );
}