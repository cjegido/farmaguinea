import { FileText } from 'lucide-react';

// Etiqueta para los medicamentos que necesitan receta medica.
// Texto de 13px en color de aviso, con icono pequeno y sin caja.
export default function RecetaBadge({ className = '' }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 text-[13px] leading-none text-warning ${className}`}>
      <FileText className="h-4 w-4" aria-hidden="true" /> Requiere receta
    </span>
  );
}