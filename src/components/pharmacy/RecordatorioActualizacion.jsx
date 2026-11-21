import { Button } from '@/components/ui/button';
import { Clock, ArrowRight } from '@/components/icons/IconosPanel';

const DIAS_AVISO = 5;

// Aviso al entrar al panel si el stock lleva dias sin actualizarse.
export default function RecordatorioActualizacion({ items, onIrAStock }) {
  const fechas = (items || [])
    .map((i) => i.last_updated_by_pharmacy)
    .filter(Boolean)
    .sort();

  if (!fechas.length) return null;

  const ultima = fechas[fechas.length - 1];
  const dias = Math.floor((Date.now() - new Date(ultima).getTime()) / 86400000);
  if (dias < DIAS_AVISO) return null;

  return (
    <div className="mb-5 flex flex-wrap items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
      <Clock className="h-5 w-5 shrink-0 text-amber-700" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-amber-900">
          Llevas {dias} días sin actualizar tu stock
        </p>
        <p className="mt-0.5 text-xs text-amber-800">
          Los ciudadanos ven tus datos como «sin confirmar» y dejas de aparecer en los primeros resultados.
        </p>
      </div>
      <Button size="sm" onClick={onIrAStock}>
        Actualizar mi stock <ArrowRight className="h-4 w-4" />
      </Button>
    </div>
  );
}